// Stage M4: the value report. The fixtures are small synthetic trees under the temp folder, one
// record in each shape that the live records use. The expected figures are worked by hand in the
// comments, not read back from the script.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT, run, tmpDir, rm } from "./fixtures/helpers.mjs";
import { buildReport, decisionSection, parseDecision, readLedger, readRecords, summarise } from "./value-report.mjs";

const SCRIPT = path.join(ROOT, "scripts", "value-report.mjs");
const write = (root, rel, text) => {
  const file = path.join(root, ...rel.split("/"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

// Shape 1, the compact record: costs in a "Calculator:" line, a "Final verdict and cost of deciding" body.
const COMPACT = `# Handoff A
## Session dispatch decision
Date: 2026-10-30. Decided by: claude-sonnet-5-5, effort medium, in Claude Code.

### Step A and B
Calculator: G 5,500; cost_continue 5.88, cost_fresh 17.72 USD on Fable; T* n/a. Draft verdict: fresh, by class (margin 11.83 USD, 201 percent of the smaller).

### Final verdict and cost of deciding
Fresh, claude-fable-5-1, effort high. Deciding cost: about 5,000 tokens read, about 6 minutes, about 0.05 USD (estimate), inside the cap.

## Next section
Nothing here is read: cost_continue 99 USD.
`;

// Shape 2, the full record: sum lines, a "Priced" row, a final verdict that differs from the draft.
const FULL = `# Handoff B
## Session dispatch decision
Date: 2026-11-10. Decided by: claude-opus-5-5, effort high, in Claude Code (desktop app).

### Step A: continue or hand off
\`\`\`
cost_continue on claude-opus-5-5 = 3.628 + 0.900 + 1.200 = 5.73 USD
cost_fresh on claude-sonnet-5-5  = 0.070 + 0.308 = 0.38 + 1.90 = 2.28 USD
\`\`\`
Draft verdict: continue, by cost, margin 3.45 USD (151.2 percent of the smaller).

### Final verdict
Fresh by the operator's stage rule, model claude-sonnet-5-5, effort medium.

### Cost of deciding
| Row | Value | Source |
|---|---|---|
| Priced | 4,000 x 5e-6 + 4,500 x 20e-6 = 0.11 USD | table, self-estimate |
`;

// Shape 3: a "not run" record, a pointer, an inherited record, and a section with no verdict.
const NOT_RUN = `## Session dispatch decision\nSession dispatch not run: under 10 turns remain.\n`;
const POINTER = `## Session dispatch decision\n\nDate: 2026-12-12. Decided by \`claude-fable-5-2\`, \`high\`, Claude Code. One record covers the three parallel pieces: it is in \`docs/handoffs/b.md\`. Verdict: fresh, by cost.\n`;
const INHERITED = `## Session dispatch decision\nDecided in the O6 handoff's Step B (\`docs/handoffs/b.md\`): this piece on claude-sonnet-5-5. Nothing here changes it.\n`;
const EMPTY = `## Session dispatch decision\nDate: 2026-10-30. Decided by: claude-fable-5-1, effort high. Priced as a piece of a roadmap.\n`;
const NO_HEADING = `# A handoff with no decision section\n`;

const LEDGER = `# Calibration ledger

| Stage | Piece | Class | Effort | T projected | Calls measured | Cache write per call | Output per call | Projected USD | Measured USD | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Other repo | A | opus | high | 50 | n/a | n/a | n/a | 8.00 | 4.00 | x |
| SessionDispatch O1 | B | opus | high | 60 | 49 | 1 | 1 | 8.43 (quote 7 to 12) | 6.05 | x |
| SessionDispatch S6 | C | sonnet | medium | 40 | 72 | 1 | 1 | 2.21 to 3.43 | 2.34 | x |
| SessionDispatch F9 | D | fable | high | n/a | 23 | 1 | 1 | n/a | 11.03 | x |
`;

function tree() {
  const root = tmpDir("vr");
  write(root, "docs/handoffs/2026-10-30-a.md", COMPACT);
  write(root, "docs/handoffs/2026-11-10-b.md", FULL);
  write(root, "docs/handoffs/2026-11-11-notrun.md", NOT_RUN);
  write(root, "docs/handoffs/2026-12-12-pointer.md", POINTER);
  write(root, "docs/handoffs/2026-11-12-inherited.md", INHERITED);
  write(root, "docs/handoffs/2026-10-31-empty.md", EMPTY);
  write(root, "docs/handoffs/2026-10-01-none.md", NO_HEADING);
  write(root, "docs/handoffs/README.md", `## Session dispatch decision\nThe filled template.\n`);
  write(root, "docs/dispatch/calibration.md", LEDGER);
  write(root, "docs/dispatch/2026-10-30-x.json", JSON.stringify({ current: "claude-opus-5-5", target: "fable", T: 20, pieces: [{ name: "p" }] }));
  write(root, "docs/dispatch/2026-10-30-bad.json", "{ not json");
  return root;
}

test("the decision section stops at the next level-2 heading", () => {
  const s = decisionSection(COMPACT);
  assert.ok(s.includes("Final verdict and cost of deciding"));
  assert.ok(!s.includes("99 USD"));
  assert.equal(decisionSection(NO_HEADING), null);
});

test("the compact shape gives its costs, margin, verdict, basis and cost of deciding", () => {
  const r = parseDecision(decisionSection(COMPACT), "2026-10-30-a.md");
  assert.equal(r.date, "2026-10-30");
  assert.equal(r.decider, "claude-sonnet-5-5");
  assert.equal(r.effort, "medium");
  assert.equal(r.costContinue, 5.88);
  assert.equal(r.costFresh, 17.72);
  assert.equal(r.margin, 11.83);
  assert.equal(r.verdict, "fresh");
  assert.equal(r.basis, "class");
  // The last USD figure in the sentence is 0.05; "about 5,000 tokens" is not a USD figure.
  assert.deepEqual([r.deciding.usd, r.deciding.estimate], [0.05, true]);
});

test("a sum line gives its total, and a final verdict that differs from the draft wins", () => {
  const r = parseDecision(decisionSection(FULL), "2026-11-10-b.md");
  assert.equal(r.costContinue, 5.73);
  assert.equal(r.costFresh, 2.28);
  assert.equal(r.draftVerdict, "continue");
  assert.equal(r.verdict, "fresh");
  // The final text gives no "by <basis>", and the verdicts differ, so the basis is not recorded.
  assert.equal(r.basis, null);
  assert.deepEqual([r.deciding.usd, r.deciding.estimate], [0.11, true]);
});

test("a figure that a record does not give stays null", () => {
  const r = parseDecision(decisionSection(EMPTY), "2026-10-31-empty.md");
  assert.equal(r.verdict, null);
  for (const k of ["costContinue", "costFresh", "margin", "deciding"]) assert.equal(r[k], null, k);
});

test("not run, pointer and inherited records are recognised; a verdict inside a long record wins over the words 'not run'", () => {
  assert.equal(parseDecision(decisionSection(NOT_RUN), "x.md").kind, "not-run");
  const p = parseDecision(decisionSection(POINTER), "x.md");
  assert.deepEqual([p.kind, p.pointer], ["pointer", "docs/handoffs/b.md"]);
  assert.equal(parseDecision(decisionSection(INHERITED), "x.md").kind, "inherited");
  const mixed = `## Session dispatch decision\nSession dispatch not run for the first piece.\nDraft verdict: fresh, by cost, margin 1.50 USD.\n`;
  assert.equal(parseDecision(decisionSection(mixed), "x.md").kind, "decision");
});

test("records are read from both folders; the guide, the ledger and files with no heading are not records", () => {
  const root = tree();
  try {
    const { records, skipped, unread } = readRecords(root);
    assert.equal(records.length, 6); // a, b, notrun, pointer, inherited, empty
    assert.deepEqual(skipped.map((k) => k.file), ["docs/handoffs/2026-10-01-none.md"]);
    assert.deepEqual(unread.map((u) => u.file), ["docs/handoffs/2026-10-31-empty.md"]);
  } finally { rm(root); }
});

test("the ledger sums only cells that hold one plain figure", () => {
  const root = tree();
  try {
    const { rows } = readLedger(root);
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map((r) => [r.projected, r.measured]), [[8, 4], [8.43, 6.05], [null, 2.34], [null, 11.03]]);
    assert.deepEqual(rows.map((r) => r.own), [false, true, true, true]);
  } finally { rm(root); }
});

test("the totals are the hand sums of the records", () => {
  const root = tree();
  try {
    const { sum } = buildReport(root, "2026-12-12");
    // Decisions: a, b, notrun, inherited, empty = 5; the pointer is not counted.
    assert.equal(sum.decisions, 5);
    assert.equal(sum.pointers, 1);
    assert.equal(sum.inputFiles, 1);
    assert.deepEqual(sum.verdicts, { fresh: 2, "not run": 1, inherited: 1, "no verdict read": 1 });
    // Cost of deciding: 0.05 (a) + 0.11 (b) = 0.16. Margins: 11.83 (a) + 3.45 (b) = 15.28.
    assert.equal(sum.totals.decidingUsd, 0.16);
    assert.equal(sum.totals.marginsRecordedUsd, 15.28);
    // a chose fresh at 17.72 against 5.88: a price paid of 11.84. b chose fresh at 2.28 against 5.73: a saving of 3.45.
    assert.deepEqual([sum.totals.savedUsd, sum.totals.savedCount, sum.totals.paidUsd, sum.totals.paidCount], [3.45, 1, 11.84, 1]);
    assert.equal(sum.totals.netUsd, -8.39);
    assert.equal(sum.withDeciding, 2);
    assert.equal(sum.decidingEstimates, 2);
    // Ledger: pairs (8, 4) and (8.43, 6.05): projected 16.43, measured 10.05. Own pair: B only.
    assert.deepEqual([sum.ledger.pairs, sum.ledger.projectedUsd, sum.ledger.measuredUsd], [2, 16.43, 10.05]);
    assert.deepEqual([sum.ledger.ownPairs, sum.ledger.ownProjectedUsd, sum.ledger.ownMeasuredUsd], [1, 8.43, 6.05]);
  } finally { rm(root); }
});

test("the report names each record that it could not read, with the reason, and states both totals", () => {
  const root = tree();
  try {
    const out = path.join(root, "report.md");
    const r = run(SCRIPT, ["--root", root, "--out", out, "--today", "2026-12-12"]);
    assert.equal(r.status, 0, r.stderr);
    const text = fs.readFileSync(out, "utf8");
    assert.ok(text.includes("`docs/handoffs/2026-10-31-empty.md` | the section holds no verdict line that the script can read"));
    assert.ok(text.includes("`docs/dispatch/2026-10-30-bad.json` | the file is not valid JSON"));
    assert.ok(text.includes("against 0.16 USD"), "the cost of deciding is stated");
    assert.ok(/The margins are (larger|smaller|equal) than the cost of deciding: 15\.28 USD against 0\.16 USD/.test(text));
    assert.ok(text.includes("not recorded"));
    assert.ok(!text.includes("—"), "no em-dash");
  } finally { rm(root); }
});

test("the script reads no price, no environment key and no network", () => {
  const src = fs.readFileSync(SCRIPT, "utf8");
  assert.ok(!/process\.env/.test(src));
  assert.ok(!/node:(http|https|net|dns)|fetch\(/.test(src));
  assert.ok(!/pricing/.test(src.replace(/\/\/.*$/gm, "")));
});

test("a folder with no docs gives exit 1 and names the fix; a bad date gives exit 1", () => {
  const root = tmpDir("vr-empty");
  try {
    const r = run(SCRIPT, ["--root", root]);
    assert.equal(r.status, 1);
    assert.ok(/no docs folder/.test(r.stderr));
    assert.equal(run(SCRIPT, ["--today", "12-12-2026"]).status, 1);
  } finally { rm(root); }
});

test("on the live tree every section is read, pointed or named as unread; no total is negative or NaN", () => {
  const { records, unread, sum } = buildReport(ROOT, "2026-12-12");
  assert.ok(records.length >= 30, `${records.length} sections`);
  for (const u of unread) assert.ok(u.reason.length > 0);
  for (const v of Object.values(sum.totals)) assert.ok(Number.isFinite(v));
  assert.ok(sum.totals.decidingUsd >= 0 && sum.totals.marginsRecordedUsd >= 0);
});

test("a pieces verdict is read with its basis, and counts as neither a saving nor a price paid", () => {
  const text = "## Session dispatch decision\nDate: 2026-12-22. Decided by `claude-opus-5-6`, `high`.\ncost_continue = 10.38 USD\ncost_fresh = 11.03 USD\ncost_pieces = 11.26 USD\n"
    + "Draft verdict: pieces, by quality, margin 0.65 USD (6.3 percent of the smaller).\n\n### Final verdict\n\nPieces, by quality, model claude-sonnet-5-5.\n";
  const r = parseDecision(decisionSection(text), "2026-12-22-x.md");
  assert.deepEqual([r.draftVerdict, r.verdict, r.basis, r.costContinue, r.costFresh, r.margin], ["pieces", "pieces", "quality", 10.38, 11.03, 0.65]);
  const s = summarise({ records: [{ file: "x", ...r }], inputs: [], ledger: [] });
  assert.deepEqual([s.verdicts, s.byBasis], [{ pieces: 1 }, { quality: 1 }]);
  assert.deepEqual([s.totals.savedCount, s.totals.paidCount], [0, 0]);
});
