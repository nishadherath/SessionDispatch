#!/usr/bin/env node
// The value report (Stage M4): does deciding pay? It reads each "Session dispatch decision"
// record in docs/handoffs/ and docs/dispatch/, the dispatch input files (docs/dispatch/*.json)
// and the ledger docs/dispatch/calibration.md, and counts: the decisions, their verdicts by
// type, the two costs and the margin of each, the cost of deciding, and the projected and the
// measured cost of each stage.
//
// Rules the code keeps:
//  - A figure that a record does not give stays null and is counted as "not recorded". Nothing
//    here estimates a figure, converts a currency or reads a price: the records already hold
//    their USD figures, so this script needs no price table.
//  - A record that the script cannot read is named with the reason in the report.
//  - The output is ASD-STE100 prose: short sentences, simple present, one fact each.
//
// The rule under test (assessment of 2026-12-06, section 5): if the decisions cost more in total
// than the margins that they found, the trigger of SKILL.md step 0 moves up from 10 turns. The
// report states both totals and which one is larger. It does not change SKILL.md.
//
// Usage: node scripts/value-report.mjs [--root <dir>] [--out <file>] [--today YYYY-MM-DD] [--json]
// Exit 0 report written; 1 an input error.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEADING = "## Session dispatch decision";
const BASES = ["class", "cost", "quality", "break-even", "guardrail", "default"];
const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const num = (s) => Number(String(s).replace(/,/g, ""));
const round = (n, d = 2) => (n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d);
const usd = (n) => (n === null || n === undefined ? "not recorded" : `${n.toFixed(2)} USD`);
const rel = (root, file) => path.relative(root, file).split(path.sep).join("/");

/** The text of the decision section: from its heading to the next level-2 heading. */
export function decisionSection(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === HEADING);
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) if (/^## /.test(lines[i])) { end = i; break; }
  return lines.slice(start + 1, end).join("\n");
}

const baseOf = (s) => {
  const m = /\bby (class|cost|quality|break-even|guardrail|default)\b/i.exec(s ?? "");
  return m ? m[1].toLowerCase() : null;
};

/** The figure that a cost term names: the window of text after the term, up to the next term. */
function termCost(section, term) {
  const at = section.indexOf(term);
  if (at < 0) return null;
  let win = section.slice(at + term.length);
  const stop = win.search(/cost_fresh|cost_continue|cost_split|cost_pieces|Draft verdict|\n\n|[;,.] T\* |\nT\* /);
  if (stop >= 0) win = win.slice(0, stop);
  win = win.slice(0, 400);
  const eq = [...win.matchAll(new RegExp(String.raw`=\s*${NUM}\s*USD`, "g"))];
  if (eq.length) return num(eq[eq.length - 1][1]);
  const colon = [...win.matchAll(new RegExp(String.raw`:\s*${NUM}\s*USD`, "g"))];
  if (colon.length) return num(colon[colon.length - 1][1]);
  const plain = [...win.matchAll(new RegExp(String.raw`${NUM}\s*USD`, "g"))];
  if (plain.length) return num(plain[plain.length - 1][1]);
  const first = new RegExp(String.raw`^\W*(?:on [\w.-]+[ :(]*)?${NUM}(?![\d.]*\s*[%])`).exec(win);
  if (first) return num(first[1]);
  const bare = new RegExp(String.raw`=\s*${NUM}\s*$`).exec(win.trim());
  return bare ? num(bare[1]) : null;
}

/** The cost of deciding: a "Priced" table row, else a "Deciding cost" or "Cost of deciding" sentence. */
function decidingCost(section) {
  const row = /^\|\s*Priced\s*\|([^|\n]*)\|([^\n]*)$/m.exec(section);
  if (row) {
    const cell = row[1];
    const together = new RegExp(String.raw`together ${NUM} USD`).exec(cell);
    let value = null;
    if (together) value = num(together[1]);
    else {
      const eq = [...cell.matchAll(new RegExp(String.raw`=\s*${NUM}\s*USD`, "g"))];
      if (eq.length) value = num(eq[eq.length - 1][1]);
      else {
        const colon = new RegExp(String.raw`:\s*${NUM}\s*USD`).exec(cell);
        const any = colon ?? new RegExp(String.raw`${NUM}\s*USD(?! per)`).exec(cell);
        if (any) value = num(any[1]);
      }
    }
    if (value !== null) {
      const plus = new RegExp(String.raw`plus[^.|]*?${NUM}\s*USD`).exec(cell);
      if (plus) value += num(plus[1]);
      return { usd: round(value, 4), estimate: /estimate|about/i.test(cell + row[2]), source: cell.trim() };
    }
  }
  const sent = /(?:[Dd]eciding cost|[Cc]ost of deciding):([^\n]*)/.exec(section);
  if (sent) {
    const all = [...sent[1].matchAll(new RegExp(String.raw`${NUM}\s*USD(?! per)`, "g"))];
    if (all.length) return { usd: num(all[all.length - 1][1]), estimate: /estimate|about/i.test(sent[1]), source: sent[1].trim() };
  }
  return null;
}

/** One decision record from its section text. Returns the fields; a null field is "not recorded". */
export function parseDecision(section, fileName) {
  const out = {
    date: null, decider: null, effort: null, kind: "decision", pointer: null,
    verdict: null, basis: null, draftVerdict: null, draftBasis: null,
    costContinue: null, costFresh: null, margin: null, deciding: null, runs: 0,
  };
  const dateM = /Date:\s*(\d{4}-\d{2}-\d{2})/.exec(section) ?? /^(\d{4}-\d{2}-\d{2})/.exec(fileName);
  out.date = dateM ? dateM[1] : null;
  const by = /Decided by:?\s*(?:Stage \w+ \()?`?([\w.-]+)`?\)?,\s*(?:effort\s*)?`?(\w+)`?/.exec(section);
  if (by) { out.decider = by[1]; out.effort = by[2]; }

  const point = /One record covers[^.]*?it is in `([^`]+)`/.exec(section);
  if (point) { out.kind = "pointer"; out.pointer = point[1]; }
  else if (/Session dispatch not run|^\s*Not run\b/m.test(section)) out.kind = "not-run";
  else if (/^\s*Decided in [^\n]* Step B/m.test(section)) out.kind = "inherited";

  const drafts = [...section.matchAll(/[Dd]raft verdict(?: for each)?:?\s*(continue|fresh|pieces|split)\b/g)];
  out.runs = drafts.length;
  let marginZone = null;
  if (drafts.length) {
    const d = drafts[0];
    out.draftVerdict = d[1].toLowerCase();
    marginZone = section.slice(d.index, d.index + 300);
    out.draftBasis = baseOf(marginZone);
  } else {
    const v = /verdict is (fresh|continue|pieces|split) (by \w[\w-]*)/.exec(section);
    if (v) { out.draftVerdict = v[1]; out.draftBasis = baseOf(v[2]); marginZone = section.slice(v.index, v.index + 300); }
  }
  const mm = new RegExp(String.raw`margins? ${NUM} USD`).exec(marginZone ?? "") ?? new RegExp(String.raw`margins? ${NUM} USD`).exec(section);
  if (mm) out.margin = num(mm[1]);

  // The final verdict: the body of the "Final verdict" heading, else a "Verdict:" or "Final verdict:" line.
  let finalText = null;
  const head = /^###\s+Final verdict[^\n]*\n+([^\n]+)/m.exec(section);
  if (head) finalText = head[1];
  else {
    const bold = /\*\*Verdict:\s*([^*\n]+)\*\*/.exec(section);
    const line = /(?:^|\n)(?:Final verdict|Verdict):\s*([^\n]+)/.exec(section);
    finalText = bold ? bold[1] : line ? line[1] : null;
  }
  if (finalText) {
    const w = /^\W*(?:Final verdict:?\s*)?(continue|fresh|pieces|split)\b/i.exec(finalText.replace(/\*+/g, ""));
    if (w) out.verdict = w[1].toLowerCase();
    out.basis = baseOf(finalText.slice(0, 300));
  }
  if (!out.verdict && out.draftVerdict) out.verdict = out.draftVerdict;
  if (!out.basis && out.verdict && out.verdict === out.draftVerdict) out.basis = out.draftBasis;
  if (!out.verdict && out.kind === "decision" && /default is: continue/.test(section)) { out.verdict = "continue"; out.basis = "default"; }
  // A long record can contain the words "not run" in another sense: a verdict that the script read wins.
  if (out.kind === "not-run" && out.draftVerdict) out.kind = "decision";
  if (out.kind === "not-run" && !out.verdict) out.verdict = "not run";
  if (out.kind === "inherited" && !out.verdict) out.verdict = "inherited";

  if (/cost_continue/.test(section)) out.costContinue = termCost(section, "cost_continue");
  if (/cost_fresh/.test(section)) out.costFresh = termCost(section, "cost_fresh");
  if (out.costContinue === null && out.costFresh === null) {
    // Older records write "Continue on Fable: ... 4.22 USD. Fresh on Sonnet: ... 1.18 USD".
    const c = /\b[Cc]ontinue on /.exec(section);
    const f = /\b[Ff]resh on /.exec(section);
    if (c && f && f.index > c.index) {
      const first = (txt) => { const m = new RegExp(String.raw`${NUM}\s*USD`).exec(txt); return m ? num(m[1]) : null; };
      out.costContinue = first(section.slice(c.index, f.index));
      const tail = section.slice(f.index);
      const end = tail.search(/Draft verdict|T\* /);
      out.costFresh = first(end > 0 ? tail.slice(0, end) : tail.slice(0, 600));
    }
  }
  out.deciding = decidingCost(section);
  return out;
}

/** A record's way of being unread: the reason, or null when the script read a verdict. */
function unreadReason(rec) {
  if (rec.kind === "pointer" || rec.kind === "not-run" || rec.kind === "inherited") return null;
  if (!rec.verdict) return "the section holds no verdict line that the script can read";
  return null;
}

/** Records from docs/handoffs/*.md and docs/dispatch/*.md (the ledger and the guide are not records). */
export function readRecords(root) {
  const records = [];
  const skipped = [];
  const unread = [];
  const sources = [
    ["handoffs", (n) => n.endsWith(".md") && n !== "README.md"],
    ["dispatch", (n) => n.endsWith(".md") && n !== "calibration.md" && !/^value-report-/.test(n)],
  ];
  for (const [folder, keep] of sources) {
    const dir = path.join(root, "docs", folder);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter(keep).sort()) {
      const file = path.join(dir, name);
      let text;
      try { text = fs.readFileSync(file, "utf8"); } catch (e) { unread.push({ file: rel(root, file), reason: `the file does not open (${e.code ?? e.message})` }); continue; }
      const section = decisionSection(text);
      if (section === null) { skipped.push({ file: rel(root, file), reason: `no "${HEADING.slice(3)}" heading` }); continue; }
      const rec = { file: rel(root, file), ...parseDecision(section, name) };
      const reason = unreadReason(rec);
      if (reason) unread.push({ file: rec.file, reason });
      records.push(rec);
    }
  }
  return { records, skipped, unread };
}

/** The dispatch input files: JSON with the inputs of one calculator run. They hold no verdict. */
export function readInputs(root) {
  const dir = path.join(root, "docs", "dispatch");
  const inputs = [];
  const unread = [];
  if (!fs.existsSync(dir)) return { inputs, unread };
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const file = path.join(dir, name);
    try {
      const j = JSON.parse(fs.readFileSync(file, "utf8"));
      inputs.push({ file: rel(root, file), current: j.current ?? null, target: j.target ?? null, T: j.T ?? null, pieces: Array.isArray(j.pieces) ? j.pieces.length : 0 });
    } catch (e) { unread.push({ file: rel(root, file), reason: `the file is not valid JSON (${e.message})` }); }
  }
  return { inputs, unread };
}

const PLAIN = /^(\d[\d,]*(?:\.\d+)?)(?:\s*\([^)]*\))?$/;
const cellFigure = (cell) => { const m = PLAIN.exec(cell.trim()); return m ? num(m[1]) : null; };

/** The ledger's main table: one row per piece, projected and measured USD where a cell holds one plain figure. */
export function readLedger(root) {
  const file = path.join(root, "docs", "dispatch", "calibration.md");
  if (!fs.existsSync(file)) return { rows: [], unread: [{ file: rel(root, file), reason: "the ledger does not exist" }] };
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const head = lines.findIndex((l) => /^\|\s*Stage\s*\|/.test(l));
  if (head < 0) return { rows: [], unread: [{ file: rel(root, file), reason: "no table with a Stage column" }] };
  const names = lines[head].split("|").slice(1, -1).map((c) => c.trim());
  const col = (n) => names.indexOf(n);
  const iProj = col("Projected USD");
  const iMeas = col("Measured USD");
  const unread = [];
  if (iProj < 0 || iMeas < 0) return { rows: [], unread: [{ file: rel(root, file), reason: "the table has no Projected USD or Measured USD column" }] };
  const rows = [];
  for (let i = head + 2; i < lines.length && lines[i].startsWith("|"); i += 1) {
    const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length !== names.length) { unread.push({ file: `${rel(root, file)} line ${i + 1}`, reason: `the row has ${cells.length} cells and the header has ${names.length}` }); continue; }
    rows.push({
      stage: cells[col("Stage")], piece: cells[col("Piece")], cls: cells[col("Class")], effort: cells[col("Effort")],
      projectedText: cells[iProj], measuredText: cells[iMeas],
      projected: cellFigure(cells[iProj]), measured: cellFigure(cells[iMeas]),
      own: /^SessionDispatch/.test(cells[col("Stage")]),
    });
  }
  return { rows, unread };
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const tally = (items, keyFn) => { const m = new Map(); for (const it of items) { const k = keyFn(it); m.set(k, (m.get(k) ?? 0) + 1); } return m; };

/** All the totals. Every sum names its count, so a reader sees how many records stand behind it. */
export function summarise({ records, inputs, ledger }) {
  const real = records.filter((r) => r.kind !== "pointer");
  const verdicts = tally(real, (r) => r.verdict ?? "no verdict read");
  const byBasis = tally(real.filter((r) => ["continue", "fresh", "pieces", "split"].includes(r.verdict)), (r) => r.basis ?? "not recorded");
  const withBoth = real.filter((r) => r.costContinue !== null && r.costFresh !== null);
  const withMargin = real.filter((r) => r.margin !== null);
  const deciding = real.filter((r) => r.deciding !== null);
  // A saving: the chosen side is the cheaper side of the two recorded costs. A price paid: it is the dearer side.
  // Pieces and a split have a third cost (cost_pieces, cost_split), so neither counts here.
  const chosenSaving = (r) => {
    if (r.costContinue === null || r.costFresh === null) return null;
    if (r.verdict === "fresh") return r.costContinue - r.costFresh;
    if (r.verdict === "continue") return r.costFresh - r.costContinue;
    return null;
  };
  const savings = withBoth.map((r) => ({ r, net: chosenSaving(r) })).filter((x) => x.net !== null);
  const saved = savings.filter((x) => x.net > 0);
  const paid = savings.filter((x) => x.net < 0);
  const mismatched = withBoth.filter((r) => r.margin !== null && Math.abs(Math.abs(r.costContinue - r.costFresh) - r.margin) > 0.02);
  const pairs = ledger.filter((l) => l.projected !== null && l.measured !== null);
  const pairsOwn = pairs.filter((l) => l.own);
  const decCost = sum(deciding.map((r) => r.deciding.usd));
  const marginAll = sum(withMargin.map((r) => r.margin));
  return {
    decisions: real.length, pointers: records.length - real.length, inputFiles: inputs.length,
    verdicts: Object.fromEntries(verdicts), byBasis: Object.fromEntries(byBasis),
    withBothCosts: withBoth.length, withMargin: withMargin.length, withDeciding: deciding.length,
    decidingEstimates: deciding.filter((r) => r.deciding.estimate).length,
    notRecorded: { margin: real.length - withMargin.length, costs: real.length - withBoth.length, deciding: real.length - deciding.length },
    totals: {
      decidingUsd: round(decCost, 4),
      marginsRecordedUsd: round(marginAll, 2),
      savedUsd: round(sum(saved.map((x) => x.net)), 2), savedCount: saved.length,
      paidUsd: round(sum(paid.map((x) => -x.net)), 2), paidCount: paid.length,
      netUsd: round(sum(savings.map((x) => x.net)), 2),
    },
    mismatched: mismatched.map((r) => r.file),
    ledger: {
      rows: ledger.length, pairs: pairs.length,
      projectedUsd: round(sum(pairs.map((l) => l.projected)), 2), measuredUsd: round(sum(pairs.map((l) => l.measured)), 2),
      ownPairs: pairsOwn.length, ownProjectedUsd: round(sum(pairsOwn.map((l) => l.projected)), 2), ownMeasuredUsd: round(sum(pairsOwn.map((l) => l.measured)), 2),
      notPlain: ledger.length - pairs.length,
    },
  };
}

// ---- The report. Static sentences are short and in the simple present (ASD-STE100). ----

const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
const cell = (s) => String(s ?? "not recorded").replace(/\|/g, "/");
const side = (a, b) => (a > b ? "larger" : a < b ? "smaller" : "equal");

export function renderReport({ today, records, skipped, unread, inputs, inputUnread, ledger, ledgerUnread, sum: s }) {
  const o = [];
  const real = records.filter((r) => r.kind !== "pointer");
  o.push(`# Value report: does deciding pay?`, "");
  o.push(`Date: ${today}. Made by \`node scripts/value-report.mjs\`. The script reads the records. It does not estimate a figure. A figure that a record does not give shows as "not recorded".`, "");

  o.push(`## 1. The answer`, "");
  const dec = s.totals.decidingUsd;
  const m = s.totals.marginsRecordedUsd;
  const sv = s.totals.savedUsd;
  o.push(`The rule was set before the script ran (assessment of 2026-12-06, section 5). If the decisions cost more in total than the margins that they found, the trigger of step 0 in \`SKILL.md\` moves up from 10 turns.`, "");
  o.push(table(["Total", "USD", "Records behind it"], [
    ["What the decisions cost (cost of deciding)", dec.toFixed(2), `${s.withDeciding} of ${s.decisions}`],
    ["The margins that the decisions found (all recorded margins)", m.toFixed(2), `${s.withMargin} of ${s.decisions}`],
    ["Of these margins, the savings (the chosen side is the cheaper side)", sv.toFixed(2), `${s.totals.savedCount} of ${s.withBothCosts} records with both costs`],
    ["The price paid for a class or guardrail verdict (the chosen side is the dearer side)", s.totals.paidUsd.toFixed(2), `${s.totals.paidCount} of ${s.withBothCosts} records with both costs`],
  ]), "");
  o.push(`The margins are ${side(m, dec)} than the cost of deciding: ${m.toFixed(2)} USD against ${dec.toFixed(2)} USD. The savings alone are ${side(sv, dec)} than the cost of deciding: ${sv.toFixed(2)} USD against ${dec.toFixed(2)} USD.`, "");
  o.push(m > dec && sv > dec
    ? `By the rule, the decisions cost less than the margins that they found. The rule does not move the trigger.`
    : `By the rule, the decisions cost more than the margins that they found in at least one reading. The coordinating session decides about the trigger.`, "");
  o.push(`Read these limits before you use the answer:`, "");
  o.push(`- ${s.decidingEstimates} of ${s.withDeciding} costs of deciding are self-estimates in their records. The harness did not measure them.`);
  o.push(`- A margin is the difference between two projected costs. It is not a measured saving. The ledger below compares projected and measured cost per stage.`);
  o.push(`- A decision that avoided a failure shows no margin here. The report cannot see it.`);
  o.push(`- ${s.notRecorded.deciding} decisions give no cost of deciding. Their cost is not in the first total. ${s.notRecorded.margin} decisions give no margin.`);
  o.push(`- Some records state a margin for a verdict that a class or guardrail rule forced. That margin is a price paid, not a saving. The third and fourth rows split them where both costs exist.`, "");

  o.push(`## 2. Records read`, "");
  o.push(`The script found ${records.length} sections with the heading "${HEADING.slice(3)}" in \`docs/handoffs/\` and \`docs/dispatch/\`. ${s.decisions} are decisions. ${s.pointers} point to the record of another stage and are not counted twice. The script also read ${s.inputFiles} dispatch input files (\`docs/dispatch/*.json\`). They hold calculator inputs and no verdict.`, "");
  o.push(`The assessment of 2026-12-06 counted 23 records. This script counts every section: ${s.decisions + s.pointers}. The record of how the earlier count was made does not exist.`, "");

  o.push(`## 3. Verdicts by type`, "");
  o.push(table(["Verdict", "Decisions"], Object.entries(s.verdicts).map(([k, v]) => [k, v])), "");
  o.push(`Basis of the continue, fresh, pieces and split verdicts:`, "");
  o.push(table(["Basis", "Decisions"], Object.entries(s.byBasis).map(([k, v]) => [k, v])), "");
  o.push(`The basis "not recorded" means that the record names a verdict and no reason in the words "by class", "by cost" or the like.`, "");

  o.push(`## 4. Each decision`, "");
  o.push(`Costs are USD. The margin column is the figure in the record. "Both costs" are the cost_continue and cost_fresh of the first calculator run in the record.`, "");
  o.push(table(["Record", "Date", "Decided by", "Verdict", "Basis", "cost_continue", "cost_fresh", "Margin", "Cost of deciding"],
    real.map((r) => [
      `\`${cell(r.file.replace(/^docs\//, ""))}\``, cell(r.date), cell(r.decider ? `${r.decider} ${r.effort}` : null), cell(r.verdict), cell(r.basis),
      r.costContinue === null ? "not recorded" : r.costContinue.toFixed(2), r.costFresh === null ? "not recorded" : r.costFresh.toFixed(2),
      r.margin === null ? "not recorded" : r.margin.toFixed(2),
      r.deciding === null ? "not recorded" : `${r.deciding.usd.toFixed(2)}${r.deciding.estimate ? " (estimate)" : ""}`,
    ])), "");
  const multi = real.filter((r) => r.runs > 1);
  if (multi.length) o.push(`${multi.map((r) => `\`${r.file}\``).join(", ")} ${multi.length === 1 ? "holds" : "hold"} more than one calculator run. The table uses the first run.`, "");
  if (s.mismatched.length) {
    o.push(`In these records the margin differs from the difference of the two costs by more than 0.02 USD. The table shows both as written: ${s.mismatched.map((f) => `\`${f}\``).join(", ")}.`, "");
  } else o.push(`In every record with both costs, the margin equals the difference of the two costs within 0.02 USD.`, "");
  const ptr = records.filter((r) => r.kind === "pointer");
  if (ptr.length) {
    o.push(`Records that point to another record:`, "");
    for (const p of ptr) o.push(`- \`${p.file}\` points to \`${p.pointer}\`.`);
    o.push("");
  }

  o.push(`## 5. Projected and measured cost of each stage (the ledger)`, "");
  o.push(`The ledger is \`docs/dispatch/calibration.md\`. It has ${s.ledger.rows} rows. The script sums a cell only when the cell holds one plain figure. A cell with a range, a second figure or "n/a" is not summed.`, "");
  o.push(table(["Stage", "Piece", "Class", "Effort", "Projected USD", "Measured USD"],
    ledger.map((l) => [cell(l.stage), cell(l.piece), cell(l.cls), cell(l.effort),
      l.projected !== null ? l.projected.toFixed(2) : `not summed: ${cell(l.projectedText).slice(0, 60)}`,
      l.measured !== null ? l.measured.toFixed(2) : `not summed: ${cell(l.measuredText).slice(0, 60)}`])), "");
  const L = s.ledger;
  o.push(`${L.pairs} of ${L.rows} rows have a plain figure in both columns. Projected total ${L.projectedUsd.toFixed(2)} USD. Measured total ${L.measuredUsd.toFixed(2)} USD.${L.projectedUsd > 0 ? ` Measured over projected: ${(L.measuredUsd / L.projectedUsd).toFixed(2)}.` : ""}`, "");
  o.push(`${L.ownPairs} of these rows are SessionDispatch rows. Projected ${L.ownProjectedUsd.toFixed(2)} USD. Measured ${L.ownMeasuredUsd.toFixed(2)} USD.${L.ownProjectedUsd > 0 ? ` Measured over projected: ${(L.ownMeasuredUsd / L.ownProjectedUsd).toFixed(2)}.` : ""} The other rows come from another repository.`, "");
  o.push(`The cache-write price differs between rows (the ledger notes say which). A measured figure for a sub-agent and one for a session do not share one basis.`, "");

  o.push(`## 6. Dispatch input files`, "");
  o.push(table(["File", "Current", "Target", "T", "Pieces"], inputs.map((i) => [`\`${i.file.replace(/^docs\//, "")}\``, cell(i.current), cell(i.target), cell(i.T), i.pieces || "none"])), "");

  o.push(`## 7. Records that the script could not read`, "");
  const all = [...unread, ...skipped.map((k) => ({ file: k.file, reason: k.reason })), ...inputUnread, ...ledgerUnread];
  const noHeading = skipped.length;
  if (unread.length + inputUnread.length + ledgerUnread.length === 0) o.push(`Every section that the script found gives a verdict, a pointer or a "not run" statement.`, "");
  if (unread.length + inputUnread.length + ledgerUnread.length > 0) {
    o.push(table(["Record", "Reason"], [...unread, ...inputUnread, ...ledgerUnread].map((u) => [`\`${u.file}\``, u.reason])), "");
  }
  if (noHeading) {
    o.push(`Files with no decision section (not records): ${skipped.map((k) => `\`${k.file}\``).join(", ")}.`, "");
  }
  const noRun = real.filter((r) => r.kind === "not-run" || r.kind === "inherited");
  if (noRun.length) {
    o.push(`These records read as "not run" or "inherited". They give no verdict of their own, so they have no margin and no cost of deciding:`, "");
    for (const r of noRun) o.push(`- \`${r.file}\` (${r.kind === "not-run" ? "not run" : "decided in the record of another stage"}).`);
    o.push("");
  }
  void all;

  o.push(`## 8. How to make this report again`, "");
  o.push("```", `node scripts/value-report.mjs --out docs/dispatch/value-report-${today}.md --today ${today}`, "```", "");
  return o.join("\n");
}

export function buildReport(root, today) {
  const { records, skipped, unread } = readRecords(root);
  const { inputs, unread: inputUnread } = readInputs(root);
  const { rows: ledger, unread: ledgerUnread } = readLedger(root);
  const s = summarise({ records, inputs, ledger });
  return { records, skipped, unread, inputs, inputUnread, ledger, ledgerUnread, sum: s, today };
}

const HELP = `Usage: node scripts/value-report.mjs [flags]

  --root <dir>      the repository to read (default: this one)
  --out <file>      write the report there (default: print it)
  --today YYYY-MM-DD the date in the report (default: the local day)
  --json            print the totals as JSON instead of the report

Exit 0 report made; 1 an input error.`;

function main() {
  let args;
  try { args = parseArgs({ options: { root: { type: "string" }, out: { type: "string" }, today: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean" } } }).values; }
  catch (e) { console.error(`${e.message}\n\n${HELP}`); return 1; }
  if (args.help) { console.log(HELP); return 0; }
  const root = path.resolve(args.root ?? ROOT);
  if (!fs.existsSync(path.join(root, "docs"))) { console.error(`${root} has no docs folder. Pass --root with the repository folder.`); return 1; }
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  const today = args.today ?? `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) { console.error(`--today must be YYYY-MM-DD, not "${today}".`); return 1; }
  const data = buildReport(root, today);
  const body = args.json ? JSON.stringify(data.sum, null, 2) : renderReport(data);
  if (args.out) { fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true }); fs.writeFileSync(args.out, `${body}\n`); console.log(`Report written to ${args.out}`); }
  else console.log(body);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
