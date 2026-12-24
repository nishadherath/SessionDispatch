#!/usr/bin/env node
// The session dispatch calculator: takes the inputs of SKILL.md step 1 as
// flags or a JSON file, reads the price table in force, and prints the filled
// Step A block (both sides, the break-even, the split) and the Step B cost per
// piece, ready to paste into the record. Standard library only, Node 20 or
// later. The arithmetic lives in dispatch-core.mjs, which the gate shares.
//
// Not here: the guardrails, the task type, the adversarial pass. Those are
// the record's; the calculator only multiplies.
//
// Exit codes: 0 computed; 1 an input error, or a table that breaks a rule of
// scripts/price-table.mjs (nothing computed), named with its fix;
// 2 a model it needs is in a family past max_age_days from its fetched date,
// nothing computed (step 1.4.2; the rule is scripts/price-table.mjs's); 3 a price
// is null, verdict incomplete (step 1.4.4). The date is the local calendar
// day, the convention check.mjs and pricing-new.mjs use; --today overrides it.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import {
  FORMULA_IN_FORCE, FORMULA_GROWTH, FORMULA_COORD, FORMULA_TTL, FORMULA_WINDOW, FORMULA_PIECES, FORMULA_ROOM, KEEP_DEFAULT, HANDOFF_FLOOR_TURNS, FORMULAS, TTLS, TTL_DEFAULT, effectiveTtl, BAND_PERCENT, CLASS_RANK, REQUIRED_SYMBOLS, OPTIONAL_SYMBOLS,
  COORD_F_DEFAULT, COORD_O_DEFAULT, COORD_MISSES_DEFAULT, coordContinues, coordMisses, formulaHas, validateInputs, findModel, resolveModel, modelForClass, missingPrices,
  growth, continueSide, freshSide, piecesPlan, draftVerdict, breakEven, splitCost, pieceCost, coordCost, planCoord, roundTo, parseTokens,
} from "./dispatch-core.mjs";
import { EFFORT_STEPS, clean, effortLevel, localToday, familyAgeDays, modelStaleness, validateTable } from "./price-table.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SYMBOLS = [...REQUIRED_SYMBOLS, ...OPTIONAL_SYMBOLS];

const HELP = `Usage: node scripts/dispatch.mjs [--json <inputs.json>] [flags]

Inputs (flags override the JSON file; token counts take 1,000,000, 86k or 1.5m):
  --current <model id>     the model this session runs on (the harness states it)
  --target <id or class>   the model or class the work needs (haiku, sonnet, opus, fable)
  --W --K --C0 --T --F --O --B --R --H   the step 1 inputs, all required
  --M <misses>             cache misses over the stage (default 0, unmeasured)
  --S <tokens>             what a compaction keeps above the baseline (default ${KEEP_DEFAULT}; from formula ${FORMULA_WINDOW})
  --L <turns>              rediscovery turns for unrecorded context (default 0)
  --Ta <turns> --Ra <tokens>   the split's acceptance turns and re-read
  --To <turns>             coordinating turns per piece (default 0: the operator starts the sessions)
  --Mo <misses>            the coordinator's cache misses per piece, a fraction where pieces share a wait
                           (default ${COORD_MISSES_DEFAULT["5m"]} under 5m, ${COORD_MISSES_DEFAULT["1h"]} under 1h; from formula ${FORMULA_ROOM})
  --coordinator this|<id or class>  who coordinates: this session (the default), or another session on that
                           model, the current model included (before formula ${FORMULA_TTL} the current model's id is this session)
  --Fo --Oo <tokens>       the coordinator's fresh input and output per turn (default ${COORD_F_DEFAULT} and ${COORD_O_DEFAULT})
  --compacted yes|no       whether this session has been compacted
  --ttl ${TTLS.join("|")}            the cache lifetime the harness writes (default ${TTL_DEFAULT}; ignored before formula ${FORMULA_TTL})
  --formula ${FORMULAS.join("|")}   default ${FORMULA_IN_FORCE}
  --table <file>           a specific price table (default: the newest in pricing/)
  --today YYYY-MM-DD       the date to judge the table's age against
The JSON file may also carry "coordinator" and "pieces": [{ "name", "model", "effort", "T", "F", "O", "R", "B"?, "M"? }].
Under formula ${FORMULA_COORD} cost_coord is To turns per piece: 1 piece for fresh, 2 for the split, every piece for Step B.`;

function die(code, lines) {
  // A message can quote a file or a flag, so none may hold a control code or start a line of its own.
  for (const l of [].concat(lines)) console.error(`dispatch: ${clean(l)}`);
  process.exit(code);
}

function readInputs() {
  const options = { json: { type: "string" }, current: { type: "string" }, target: { type: "string" }, coordinator: { type: "string" }, compacted: { type: "string" }, ttl: { type: "string" },
    formula: { type: "string" }, table: { type: "string" }, today: { type: "string" }, help: { type: "boolean" } };
  for (const s of SYMBOLS) options[s] = { type: "string" };
  let parsed;
  try { parsed = parseArgs({ options, strict: true }).values; } catch (e) { die(1, [e.message, "run with --help for the accepted flags"]); }
  if (parsed.help) { console.log(HELP); process.exit(0); }
  let inp = {};
  if (parsed.json) {
    // Windows editors and PowerShell 5.1 write a byte-order mark; JSON.parse rejects it.
    try { inp = JSON.parse(fs.readFileSync(parsed.json, "utf8").replace(/^﻿/, "")); } catch (e) { die(1, `cannot read ${parsed.json} as JSON (${e.message})`); }
  }
  for (const [k, v] of Object.entries(parsed)) if (k !== "json" && v !== undefined) inp[k] = v;
  // A turn count stays fractional ("2.5") so validateInputs refuses it; parseTokens would round it.
  const fractionalTurns = (s, v) => ["T", "Ta", "To"].includes(s) && /^\d+\.\d+$/.test(String(v).trim());
  // Mo is a rate for each piece (0.5 where two pieces share one wait), so it keeps its fraction too.
  for (const s of SYMBOLS) if (inp[s] !== undefined) inp[s] = s === "Mo" || fractionalTurns(s, inp[s]) ? Number(inp[s]) : parseTokens(inp[s]);
  if (typeof inp.compacted === "string") inp.compacted = { yes: true, no: false, true: true, false: false }[inp.compacted.toLowerCase()] ?? inp.compacted;
  inp.formula ??= FORMULA_IN_FORCE;
  const errors = validateInputs(inp);
  if (typeof inp.current !== "string") errors.push("--current must name the model id this session runs on");
  if (typeof inp.target !== "string") errors.push("--target must name a model id or a class (haiku, sonnet, opus, fable)");
  if (inp.coordinator !== undefined && typeof inp.coordinator !== "string") errors.push(`--coordinator must name a model id or a class, found ${JSON.stringify(inp.coordinator)}`);
  if (errors.length) die(1, [...errors, "run with --help for the accepted flags"]);
  return inp;
}

/** The table the run prices from. It must meet every rule of scripts/price-table.mjs, as at the gate; a null price is not a fault here (exit 3 later). */
function loadTable(inp) {
  const dir = path.join(ROOT, "pricing");
  let file = inp.table;
  if (!file) {
    const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort() : [];
    if (names.length === 0) die(1, `no pricing/YYYY-MM-DD.json in ${dir}; create one with node scripts/pricing-new.mjs`);
    file = path.join(dir, names[names.length - 1]);
  }
  let table;
  try { table = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { die(1, `cannot read ${file} as JSON (${e.message})`); }
  const today = inp.today ?? localToday();
  const { errors } = validateTable(table, { fileName: file, today });
  if (errors.length) die(1, [`${shown(file)} breaks ${errors.length} rule(s) of a price table, so nothing is computed:`, ...errors, "Correct the table (node scripts/check-pricing.mjs --table <file> lists the same faults), or --today."]);
  return { table, file, today };
}

/**
 * Step 1.4.2: exit 2 when a model the computation needs is in a family more than
 * max_age_days past its fetched date (scripts/price-table.mjs owns the rule). A
 * stale family the computation does not use is not a reason to refuse.
 */
function refuseStale(table, file, today, models) {
  const stale = [...new Map(models.filter(Boolean).map((m) => [m.id, m])).values()]
    .map((m) => modelStaleness(table, m.id, today)).filter((s) => s?.stale);
  if (stale.length === 0) return;
  const fams = [...new Map(stale.map((s) => [s.family, s])).values()];
  die(2, [
    `${shown(file)}: ${fams.map((s) => `family ${s.family} was fetched ${s.fetched}, ${s.ageDays} days before ${today}`).join("; ")}; past max_age_days ${table.max_age_days}. Nothing computed (SKILL.md step 1.4.2).`,
    "Refresh: node scripts/pricing-pull.mjs copies the newest table from the public repository (exit 3 means it holds nothing newer). Then node scripts/pricing-new.mjs, and fill each figure from its family's source page and set its fetched date.",
    "Default meanwhile: continue, same model, same effort; record the staleness.",
  ]);
}

/** "family fetched date (n days of max)" for each family the given models come from. */
function familyAges(table, today, models) {
  const fams = [...new Set(models.filter(Boolean).map((m) => m.family))];
  return fams.map((f) => `${f} fetched ${table.families[f].fetched} (${familyAgeDays(table, f, today)} days of ${table.max_age_days})`).join("; ");
}

// Repository-relative with forward slashes, so a pasted record reads the same on every platform.
const shown = (file) => clean(path.relative(ROOT, path.resolve(file)).split(path.sep).join("/"));
const tok = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const usd = (n, places = 3) => roundTo(n, places).toFixed(places);
const line = (label, value, note = "") => `${label.padEnd(34)}= ${value}${note ? `   (${note})` : ""}`;
// The write figure named is the one the lifetime prices at: cache_write (5m) or cache_write_1h (1h).
const rates = (m, ttl = TTL_DEFAULT) => `cache_read ${m.cache_read.toFixed(2)}, ${ttl === "1h" ? `cache_write_1h ${m.cache_write_1h.toFixed(2)}` : `cache_write ${m.cache_write.toFixed(2)}`}, output ${m.output.toFixed(2)}`
  + (m.long_context ? `; above ${tok(m.long_context.threshold_tokens)} tokens ${rates(m.long_context, ttl)}` : "");

function main() {
  const inp = readInputs();
  const { table, file, today } = loadTable(inp);
  const current = findModel(table, inp.current);
  if (!current) die(1, `--current ${inp.current} is not in ${path.relative(ROOT, file)}; models listed: ${listModels(table)}`);
  const target = resolveModel(table, inp.target, current.family);
  if (!target) die(1, `--target ${inp.target} has no model at or above that class in family ${current.family}; models listed: ${listModels(table)}`);
  const hasCoord = formulaHas(inp.formula, FORMULA_COORD);
  // The core takes no coordinator for this session (coordArg undefined); the print names this session's model.
  const named = inp.coordinator !== undefined && inp.coordinator !== "this";
  const coordArg = named ? resolveModel(table, inp.coordinator, current.family) : undefined;
  const coordinator = named ? coordArg : current;
  if (!coordinator) die(1, `--coordinator ${inp.coordinator} has no model at or above that class in family ${current.family}; models listed: ${listModels(table)}`);
  const sonnet = modelForClass(table, current.family, "sonnet");
  // Every model a figure below is priced on: the split's runner and acceptor and the
  // sonnet comparison come from the current model's family, so its age covers them.
  const pieceModels = (Array.isArray(inp.pieces) ? inp.pieces : []).map((p) => resolveModel(table, String(p.model), current.family));
  const used = [current, target, ...((inp.To ?? 0) > 0 ? [coordinator] : []), ...pieceModels];
  refuseStale(table, file, today, used);

  const out = [];
  const isNew = formulaHas(inp.formula, FORMULA_GROWTH);
  const hasTtl = formulaHas(inp.formula, FORMULA_TTL);
  const hasWindow = formulaHas(inp.formula, FORMULA_WINDOW);
  const ttl = effectiveTtl(inp);
  const coordHere = coordContinues(inp, current, coordArg);
  const hasPieces = formulaHas(inp.formula, FORMULA_PIECES);
  const hasRoom = formulaHas(inp.formula, FORMULA_ROOM);
  const era = inp.formula === FORMULA_IN_FORCE ? " (in force)"
    : hasPieces ? " (as the records of that date applied it: a piece can end at K with no room; the coordinator's cache misses are not priced)"
    : hasWindow ? " (as the records of that date applied it: the same costs; fresh, not pieces, where the fresh side compacts too)"
    : hasTtl ? " (as the records of that date applied it: the context grows without a limit; one compaction penalty, on the continue side and the coordinator only)"
    : hasCoord ? " (as the records of that date applied it: writes at the 5-minute price; the current model's id as coordinator is this session)"
    : isNew ? " (as the records of that date applied it: no coordinator term)"
      : " (as the records of that date applied it: growth F, no miss term, handoff at the target's output rate)";
  out.push(`Session dispatch calculator, formula ${inp.formula}${era}`);
  out.push(`Table ${shown(file)}; ${familyAges(table, today, used)}; today ${today}`);
  out.push(`Current ${current.id} (${current.class}); target ${target.id} (${target.class})` + (hasCoord ? `; coordinator ${coordinator.id} (${coordinator.class})${coordHere ? ", this session" : ", another session"}` : ""));
  out.push(`Inputs: ${SYMBOLS.filter((s) => inp[s] !== undefined).map((s) => `${s} ${s === "Mo" ? inp[s] : tok(inp[s])}`).join("; ")}; compacted ${inp.compacted ? "yes" : "no"}${hasTtl ? `; ttl ${ttl}` : ""}`);
  out.push("");

  const priced = [current, target, ...(hasCoord && (inp.To ?? 0) > 0 ? [coordinator] : [])];
  const missing = [...new Map(priced.map((m) => [m.id, m])).values()]
    .map((m) => ({ m, miss: missingPrices(m, ttl) })).filter((x) => x.miss.length);
  const g = growth(inp);
  out.push(line(isNew ? "G       = F + O" : "G       = F", tok(g.G)));
  out.push(line("C_end   = C0 + T * G", tok(g.cEnd)));
  out.push(line("crosses = C_end > K", String(g.crosses), `K ${tok(inp.K)}`));
  if (!hasWindow) {
    out.push(line("C_cont  = C0 + T * G / 2", tok(g.cCont)));
    out.push(line("C_fresh = B + R + T * G / 2", tok(g.cFresh)));
  } else {
    // Step 1.3 from formula 2026-12-12: each side compacts before a turn that would end above K and goes back to C_re.
    out.push(line("C_re    = B + S + R", tok(g.cRe), `the context after a compaction; S ${tok(g.S)}`));
    out.push(line("n_cont  = compactions, continue", String(g.nCont), `C0 + T * G = ${tok(g.cEnd)}${g.crosses ? " > K" : ", not above K"}`));
    out.push(line("C_cont  = average read, continue", tok(g.cCont), g.nCont ? `peak ${tok(g.peakCont)}` : "C0 + T * G / 2"));
    out.push(line("n_fresh = compactions, fresh", String(g.nFresh), `B + R + T * G = ${tok(g.cEndFresh)}${g.crossesFresh ? " > K" : ", not above K"}`));
    out.push(line("C_fresh = average read, fresh", tok(g.cFresh), g.nFresh ? `peak ${tok(g.peakFresh)}` : "B + R + T * G / 2"));
    if (g.thrashes) out.push(`Warning: C_re + G = ${tok(g.cRe + g.G)} is above K: after a compaction no turn fits below K, so a side that compacts does so before every turn. The stage does not fit this window; split it into pieces with a smaller R.`);
  }
  out.push("");

  const okCurrent = missingPrices(current, ttl).length === 0;
  const okTarget = missingPrices(target, ttl).length === 0;
  const okCoord = !hasCoord || (inp.To ?? 0) === 0 || missingPrices(coordinator, ttl).length === 0;
  const cont = okCurrent ? continueSide(inp, current) : null;
  const fresh = okCurrent && okTarget && okCoord ? freshSide(inp, current, target, coordArg) : null;
  const tiers = [current, target].some((m) => m.long_context);

  if (cont) {
    out.push(`cost_continue on ${current.id}`);
    out.push(line("  T*C_cont*p_cr", usd(cont.reads), "cache reads"));
    out.push(line("  T*G*p_cw", usd(cont.writes), "new context written to cache"));
    out.push(line("  T*O*p_out", usd(cont.output), "output"));
    if (isNew) out.push(line("  M*C_cont*(p_cw - p_cr)", usd(cont.misses), `cache misses, M ${tok(g.M)}`));
    out.push(line("  penalty_compaction", usd(cont.penaltyCompaction), hasWindow ? (g.nCont ? `${g.nCont} x ((S+R)*p_cw + H*p_out)` : "no compaction ahead") : g.crosses ? "R*p_cw + H*p_out" : "no compaction ahead"));
    out.push(`  = ${usd(cont.total, 2)} USD`);
  } else out.push(`cost_continue on ${current.id}: unknown, price of ${current.id} unknown`);
  if (fresh) {
    out.push(`cost_fresh on ${target.id}`);
    out.push(line(`  H*p_out`, usd(fresh.handoff), `the handoff, at ${isNew ? current.id : target.id}`));
    out.push(line("  (B+R)*p_cw", usd(fresh.first), "the fresh session's first read"));
    out.push(line("  T*C_fresh*p_cr", usd(fresh.reads), "cache reads"));
    out.push(line("  T*G*p_cw", usd(fresh.writes), "new context written to cache"));
    out.push(line("  T*O*p_out", usd(fresh.output), "output"));
    if (isNew) out.push(line("  M*C_fresh*(p_cw - p_cr)", usd(fresh.misses), `cache misses, M ${tok(g.M)}`));
    if (hasWindow) out.push(line("  penalty_compaction", usd(fresh.penaltyCompaction), g.nFresh ? `${g.nFresh} x ((S+R)*p_cw + H*p_out)` : "no compaction ahead"));
    out.push(line("  penalty_loss", usd(fresh.loss), `L ${tok(g.L)} rediscovery turns`));
    if (hasCoord) out.push(line("  cost_coord", usd(fresh.coord.total), `To ${tok(inp.To ?? 0)} x 1 piece on ${coordinator.id}`));
    out.push(`  = ${usd(fresh.total, 2)} USD`);
  } else out.push(`cost_fresh on ${target.id}: unknown, price of ${missing.map((x) => x.m.id).join(" and ")} unknown`);
  if (tiers && cont && fresh) out.push(`Long-context tier: ${cont.tierTurns} of ${inp.T} turns (continue), ${fresh.tierTurns} of ${inp.T} (fresh).`);
  const rateLine = (m) => (missingPrices(m, ttl).length ? "unknown" : rates(m, ttl));
  out.push(`Prices per million: ${current.id} ${rateLine(current)}` + (target.id !== current.id ? `; ${target.id} ${rateLine(target)}` : "")
    + (hasCoord && ![current.id, target.id].includes(coordinator.id) ? `; ${coordinator.id} ${rateLine(coordinator)}` : ""));
  out.push("");

  if (missing.length) {
    out.push(`Draft verdict: incomplete: price of ${missing.map((x) => `${x.m.id} (${x.miss.join(", ")})`).join(" and ")} unknown.`);
    out.push("Step 1.4.4: (a) the operator gives the figure, or (b) authorises a live read of the row's source page into a new pricing/<today>.json. Never from memory.");
    console.log(out.join("\n"));
    process.exit(3);
  }

  const a = { ...g, cont, fresh };
  const be = breakEven(inp, current, target, a);
  if (be.turns === null) out.push(`T* = n/a: ${be.settles[0]}`);
  else {
    const t = Number.isFinite(be.turns) ? `${roundTo(be.turns, 1).toFixed(1)} turns` : "never (C0 is not above B + R)";
    out.push(`T* = (H*p_out + (B+R)*p_cw${hasCoord ? " + cost_coord" : ""}) / ((C0 - B - R) * p_cr') = ${usd(be.fixed)} / (${tok(be.gap)} * p_cr') = ${t}`);
    out.push(be.settles.length ? `Short path does not settle step A: ${be.settles.join("; ")}.` : `Short path: T ${inp.T} is under T*, so continue is cheaper; step A is settled.`);
  }
  const classUp = CLASS_RANK[target.class] > CLASS_RANK[current.class];
  const plan = hasPieces ? piecesPlan(inp, current, target, coordArg) : null;
  const v = draftVerdict(cont.total, fresh.total, { compacted: inp.compacted, crosses: g.crosses, classUp, pieces: plan });
  const settled = be.turns !== null && be.settles.length === 0;
  const why = settled ? `, T ${inp.T} under T* ${roundTo(be.turns, 1).toFixed(1)}, `
    : v.by === "class" ? `: the work needs ${target.class} and this session is ${current.class}; ` : ", ";
  out.push(`Draft verdict: ${v.side}, by ${settled ? "break-even" : v.by}${why}margin ${usd(v.margin, 2)} USD (${roundTo(v.percent, 1).toFixed(1)} percent of the smaller; band ${BAND_PERCENT}).`);
  if (plan) out.push(...piecesLines(inp, g, target, plan, v));
  else if (hasRoom && g.freshRoom.short) out.push(`No room (step 2, rule 4): one fresh session would end ${tok(g.freshRoom.left)} tokens below K, and a piece keeps ${tok(g.freshRoom.room)}. It compacts if it runs over T; where the verdict is fresh, record it as fragile.`);

  let sp = null;
  if (CLASS_RANK[target.class] >= CLASS_RANK.opus) {
    out.push("");
    const runner = modelForClass(table, current.family, "sonnet");
    const acceptor = modelForClass(table, current.family, "opus");
    sp = runner && acceptor && !missingPrices(runner, ttl).length && !missingPrices(acceptor, ttl).length ? splitCost(inp, current, runner, acceptor, coordArg) : null;
    if (!sp) out.push("cost_split: not computed; give Ta and Ra, and the table needs complete sonnet and opus rows in this family.");
    else {
      out.push(`cost_split: brief by ${current.id}, run on ${sp.runner}, acceptance on ${sp.acceptor}`);
      out.push(line("  H*p_out", usd(sp.brief), "the brief"));
      // From formula 2026-12-12 each session of the split compacts on its own working set (C_re = B + S + R or B + S + Ra).
      const comp = (s) => (hasWindow && s.compactions ? `; ${s.compactions} compaction${s.compactions === 1 ? "" : "s"}, penalty ${usd(s.penaltyCompaction)}` : "");
      out.push(line("  run, fresh session", usd(sp.run.total), `T ${inp.T}, R ${tok(inp.R)}${comp(sp.run)}`));
      out.push(line("  acceptance, fresh session", usd(sp.accept.total), `Ta ${inp.Ta}, Ra ${tok(inp.Ra)}${comp(sp.accept)}`));
      for (const [who, s, r] of [["run", sp.run, inp.R], ["acceptance", sp.accept, inp.Ra]]) {
        if (s.thrashes) out.push(`  Warning: the ${who} compacts before every turn once it reaches K: B + S + ${who === "run" ? "R" : "Ra"} = ${tok(inp.B + g.S + r)} leaves no room for a turn of growth below K.`);
      }
      if (hasCoord) out.push(line("  cost_coord", usd(sp.coord.total), `To ${tok(inp.To ?? 0)} x 2 pieces on ${coordinator.id}`));
      out.push(`  = ${usd(sp.total, 2)} USD`);
      const d = fresh.total - sp.total;
      out.push(`Split against fresh: ${d >= 0 ? "cheaper" : "dearer"} by ${usd(Math.abs(d), 2)} USD (${roundTo((Math.abs(d) / Math.min(fresh.total, sp.total)) * 100, 1).toFixed(1)} percent). An option only when the brief makes the run matrix row 1 or 2 (step 2.1).`);
    }
  }

  const pieces = Array.isArray(inp.pieces) && inp.pieces.length ? inp.pieces : [{ name: "the stage", model: target.id, effort: "", T: inp.T, F: inp.F, O: inp.O, R: inp.R }];
  let stepBCoord = null;
  if (hasCoord) {
    // cost_coord per plan (step 2 and 3.3), and the same turns on the sonnet-class
    // model as a fresh session: what a cheaper coordinator would cost (step 3.2 rule 7).
    const To = inp.To ?? 0;
    const plans = [["fresh", 1], ...(sp ? [["split", 2]] : []), ["Step B", pieces.length]];
    const c0 = planCoord(inp, current, coordArg, 1);
    out.push("");
    out.push(`cost_coord: To ${tok(To)} per piece on ${coordinator.id}${c0.continues ? ", this session, from C0 + H" : ", a fresh session from B + H"} = ${tok(c0.cStart)}; Fo ${tok(inp.Fo ?? COORD_F_DEFAULT)}, Oo ${tok(inp.Oo ?? COORD_O_DEFAULT)}`
      + (hasRoom ? `; Mo ${coordMisses(inp)}${inp.Mo === undefined ? ` (default at ${ttl})` : ""}` : "")
      + (To === 0 ? "; To 0: no session coordinates (the operator starts the sessions)" : ""));
    for (const [plan, n] of plans) {
      const c = planCoord(inp, current, coordArg, n);
      if (plan === "Step B") stepBCoord = c;
      const times = hasWindow ? ` ${c.compactions} time${c.compactions === 1 ? "" : "s"}` : "";
      out.push(line(`  ${plan}, ${n} piece${n === 1 ? "" : "s"}, ${tok(c.turns)} turns`, `${usd(c.total, 2)} USD`, [c.misses > 0 ? `${roundTo(coordMisses(inp) * n, 2)} cache miss${coordMisses(inp) * n === 1 ? "" : "es"}: ${usd(c.misses)}` : "", c.crosses ? `crosses K${times}: penalty_compaction ${usd(c.penaltyCompaction)}` : ""].filter(Boolean).join("; ")));
    }
    if (!sonnet || missingPrices(sonnet, ttl).length) out.push("  on the sonnet-class model: not computed; the table has no complete sonnet row in this family");
    else {
      const alt = plans.map(([plan, n]) => `${plan} ${usd(coordCost(inp, sonnet, n, false).total, 2)}`).join(", ");
      out.push(`  on ${sonnet.id}, a fresh session from B + H = ${tok(inp.B + inp.H)}: ${alt} USD`);
    }
  }

  out.push("");
  out.push("Step B: cost per piece (each a fresh session or sub-agent; step 3.3)");
  out.push("| Piece | Model | Effort | T | F | O | R | Cost USD |");
  out.push("|---|---|---|---|---|---|---|---|");
  let sum = 0;
  const pieceNotes = [];
  for (const p of pieces) {
    // A name goes into a table row of the record: a line break would add a line that reads like a verdict.
    const name = String(p.name);
    if (clean(name) !== name || name.includes("|")) die(1, `piece ${JSON.stringify(name)}: a name may not hold a control character, an invisible character or "|"`);
    for (const k of ["T", "F", "O", "R", "B", "M"]) if (p[k] !== undefined) p[k] = parseTokens(p[k]);
    const bad = ["T", "F", "O", "R"].filter((k) => !(Number.isFinite(p[k]) && p[k] >= 0));
    if (bad.length || !(Number.isInteger(p.T) && p.T >= 1)) die(1, `piece "${p.name}": ${bad.concat(Number.isInteger(p.T) ? [] : ["T"]).join(", ")} must be non-negative numbers (T whole, 1 or more)`);
    if (![undefined, null, "", ...EFFORT_STEPS].includes(p.effort)) die(1, `piece "${p.name}": effort must be one of ${EFFORT_STEPS.join(", ")}, or left out, found ${JSON.stringify(p.effort)}`);
    const m = resolveModel(table, String(p.model), current.family);
    if (!m) die(1, `piece "${p.name}": model ${p.model} not in the table; models listed: ${listModels(table)}`);
    if (missingPrices(m, ttl).length) die(3, `piece "${p.name}": price of ${m.id} unknown (${missingPrices(m, ttl).join(", ")}); step 1.4.4`);
    const pc = pieceCost(inp, m, p), c = pc.total;
    sum += c;
    out.push(`| ${p.name} | ${m.id} | ${effortCell(m, p.effort)} | ${p.T} | ${tok(p.F)} | ${tok(p.O)} | ${tok(p.R)} | ${usd(c, 2)} |`);
    if (hasWindow && pc.compactions) pieceNotes.push(`Piece "${p.name}" compacts ${pc.compactions} time${pc.compactions === 1 ? "" : "s"} (penalty ${usd(pc.penaltyCompaction)} in its cost)${pc.thrashes ? ", before every turn once it reaches K: its working set leaves no room below K; split it" : ""}.`);
    else if (hasRoom && pc.freshRoom.short) pieceNotes.push(`Piece "${p.name}" ends ${tok(pc.freshRoom.left)} tokens below K, less than the room of ${tok(pc.freshRoom.room)} (step 2, rule 4): one turn more, or its handoff, compacts it. Give it fewer turns or a smaller R.`);
  }
  out.push(...pieceNotes);
  if (!stepBCoord) out.push(`Pieces total: ${usd(sum, 2)} USD, plus the handoff ${usd(fresh.handoff, 3)} when the stage starts fresh.`);
  else out.push(`Pieces total: ${usd(sum, 2)} USD; cost_coord ${usd(stepBCoord.total, 2)} USD (To ${tok(inp.To ?? 0)} x ${pieces.length} piece${pieces.length === 1 ? "" : "s"} on ${coordinator.id}); plan ${usd(sum + stepBCoord.total, 2)} USD, plus the handoff ${usd(fresh.handoff, 3)} when the stage starts fresh.`);
  console.log(out.join("\n"));
}

/**
 * What step 2's rules 4 and 5 need where the fresh side compacts: the instruction, cost_pieces, a
 * warning for pieces under guardrail 1's floor, and the verdict for a stage that no split helps.
 * Printed beside a continue draft too, because guardrail 2 can turn that draft into pieces.
 */
function piecesLines(inp, g, target, plan, v) {
  const o = [];
  const times = `${g.nFresh} time${g.nFresh === 1 ? "" : "s"}`;
  if (v.costFails) o.push(`Fresh is cheaper, but the pieces it needs are not cheaper than continue by more than ${BAND_PERCENT} percent (cost_pieces below), so the quality terms decide (step 2, rule 4).`);
  if (v.noSplit) o.push(`No split helps (step 2, rule 5): B + G${plan.reserve ? " + E" : ""} = ${tok(inp.B + g.G + plan.reserve)} is above K, so no piece fits at any R. The draft is for the whole stage; stop and ask the operator (a larger window, or a smaller stage).`);
  else if (v.side === "pieces") o.push(`Split the stage into pieces that each end at or below K (step 2, rule 4): one fresh session would compact ${times}, and this skill at its start would hand off again.`);
  else o.push("The fresh side compacts too: where guardrail 2 gives fresh, it gives pieces (step 2, rule 4).");
  if (plan.count === null) {
    const ten = inp.K - inp.B - HANDOFF_FLOOR_TURNS * g.G - plan.reserve;
    if (plan.possible) o.push(`cost_pieces: not computed; at R ${tok(inp.R)} no turn fits below K. One turn fits at R ${tok(plan.maxR)} or less, ${ten >= 0 ? `${HANDOFF_FLOOR_TURNS} turns at ${tok(ten)} or less` : `${HANDOFF_FLOOR_TURNS} turns at no R`}.`);
  } else {
    const long = plan.turns[0], short = plan.turns[plan.count - 1];
    o.push(`cost_pieces on ${target.id}: ${plan.count} pieces of ${short === long ? long : `${short} or ${long}`} turns (at most ${plan.turnsMax} fit at R ${tok(inp.R)}: ${plan.reserve ? `floor((K - B - R - E) / G), E ${tok(plan.reserve)} of room` : "floor((K - B - R) / G)"}; a smaller R in a piece fits more)`);
    o.push(line("  H*p_out", usd(plan.handoffs), `${plan.count} handoffs, the first at ${inp.current}`));
    o.push(line("  n*(B+R)*p_cw", usd(plan.first), "each piece's first read"));
    o.push(line("  T turns, no compaction", usd(plan.work), "reads, writes, output, misses and loss"));
    o.push(line("  cost_coord", usd(plan.coord.total), `To ${tok(inp.To ?? 0)} x ${plan.count} pieces`));
    o.push(`  = ${usd(plan.total, 2)} USD`);
    if (short < HANDOFF_FLOOR_TURNS) o.push(`Pieces of under ${HANDOFF_FLOOR_TURNS} turns: guardrail 1 refuses them unless guardrail 2 applies; where it refuses them and no smaller R gives longer ones, no split helps.`);
  }
  if (v.whole) o.push(g.thrashes ? `If no split helps (step 2, rule 5), stop and ask the operator: C_re + G = ${tok(g.cRe + g.G)} is above K, so a whole stage compacts before every turn.`
    : `If no split helps (step 2, rule 5), the stage runs whole: ${v.whole.side}, by ${v.whole.by}; a design-heavy stage goes to the operator.`);
  return o;
}

/**
 * The Effort cell of a Step B row. The piece names a step of the skill (low to max); the table
 * says which level of this model that step means. Same level: the step alone. A different level:
 * "xhigh -> high". A raise that changes nothing on this model adds "(lever used up)". A model
 * whose levels are not in the table (effort null) says so; a table from before the field, or a
 * piece with no step, prints as given.
 */
function effortCell(m, step) {
  const given = step ?? "";
  const e = effortLevel(m, given);
  if (e === null) return m.effort === null && given !== "" ? `${given} (levels unknown for ${m.id})` : given;
  return (e.level === given ? given : `${given} -> ${e.level}`) + (e.usedUp ? " (lever used up)" : "");
}

function listModels(table) {
  return Object.values(table.families ?? {}).flatMap((f) => Object.keys(f.models ?? {})).join(", ") || "none";
}

main();
