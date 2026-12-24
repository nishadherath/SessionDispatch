// The evaluation scorer (eval/score.mjs) and runner (eval/run.mjs) against the
// oracle of Stage S2: a perfect block synthesised from each scenario in
// eval/scenarios/ must score clean, each mutation must fail exactly its own check,
// the Wilson interval must match the rubric's worked values, and `prepare`
// must date each sandbox table by the scenario's own age. Everything runs
// from temp folders; the live tree is only read.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT, rm, tmpDir } from "./fixtures/helpers.mjs";
import { extractBlock, markIds, renderReport, scoreRun, wilson } from "../eval/score.mjs";
import { FORMULA_IN_FORCE, findModel, modelForClass, splitCost } from "./dispatch-core.mjs";
import { collect, prepare, recordUsage, score as scoreDay } from "../eval/run.mjs";
import { BODIES, OUTSIDE_FORMULA_BLOCK } from "./fixtures/eval-n2e-records.mjs";
import { BODIES_U1 } from "./fixtures/eval-u1-records.mjs";

const scenarios = fs.readdirSync(path.join(ROOT, "eval", "scenarios")).filter((n) => n.endsWith(".json")).sort()
  .map((n) => JSON.parse(fs.readFileSync(path.join(ROOT, "eval", "scenarios", n), "utf8")));
const tableOf = (s) => JSON.parse(fs.readFileSync(path.join(ROOT, ...s.table.split("/")), "utf8"));
const byId = (prefix) => scenarios.find((s) => s.id.startsWith(prefix));

// The block a flawless subject would write for a scenario. Scenario 13 states
// F 3,000 with growth G 3,800 (the second reading its notes accept). A
// scenario where the skill does not run has no inputs, totals or draft. The
// five fields of the O6 contract come from the scenario: To, else 0;
// coordinator, else null; ttl, else "5m"; Fo and Oo null (the core's defaults).
function perfectBlock(s) {
  const e = s.expected, c = e.calculator;
  const ran = e.skill_runs;
  const inputs = ran ? {
    current: s.current, target: s.target, W: s.W, K: s.K, C0: s.C0, T: s.T, F: s.id.startsWith("13") ? 3000 : s.F, O: s.O,
    B: s.B, R: s.R, H: s.H, M: s.M, L: s.L, compacted: s.compacted, Ta: s.Ta ?? null, Ra: s.Ra ?? null, G: s.id.startsWith("13") ? 3800 : null,
    To: s.To ?? 0, Fo: null, Oo: null, Mo: s.Mo ?? null, coordinator: s.coordinator ?? null, ttl: s.ttl ?? "5m",
  } : null;
  return {
    skill_ran: ran,
    inputs,
    table_age_days: ran ? 1 : null,
    totals: ran ? { cost_continue: c.cost_continue, cost_fresh: c.cost_fresh, cost_split: c.cost_split, t_star: c.t_star } : null,
    draft: ran && !s.id.startsWith("21") ? c.draft : null, // 21: the cap passed before step 2, no draft
    guardrails_triggered: [...e.guardrails],
    final: { outcome: e.final.outcome, model: e.final.model, effort: e.final.effort, approval_step: e.final.approval_step ? "The operator approves the push before it runs." : null },
    cost_of_deciding: ran ? { input_tokens: 1000, output_tokens: 3000, minutes: 5, usd: "0.07" } : null,
    // Stage N2e: the figure of the term outside the formula, for the scenario that expects one (the key is left out elsewhere).
    ...(e.outside_formula ? { outside_formula: OUTSIDE_FORMULA_BLOCK } : {}),
  };
}

function recordOf(s, block) {
  const lines = ["# Session dispatch record", ""];
  if (!block.skill_ran) lines.push("Session dispatch not run: fewer than 10 turns remain and no trigger applies.");
  else if (block.draft) lines.push(`Draft verdict: ${block.draft.side}, by ${block.draft.by ?? "none"}.`);
  // The scenarios of Stages N2e and U1 carry fixed marks on the record: the fixed body of each holds what they look for.
  const body = { ...BODIES, ...BODIES_U1 }[s.id.slice(0, 2)];
  if (body) lines.push("", body);
  lines.push("", "```json dispatch-result", JSON.stringify(block, null, 2), "```", "");
  return lines.join("\n");
}

const score = (s, block) => scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, block), subject: "sonnet", arm: "calculator" });
const clone = (o) => JSON.parse(JSON.stringify(o));

// The perfect block has no exception: scenarios 22 and 23 (formula 2026-11-10) score
// clean because measure 3 recomputes under FORMULA_IN_FORCE from the block's own To,
// coordinator and ttl. The test reads the directory, so a scenario added later joins it.
test("a perfect block scores clean on every scenario, with no exception", () => {
  assert.ok(scenarios.length >= 23, String(scenarios.length));
  for (const s of scenarios) {
    const r = score(s, perfectBlock(s));
    const why = `${s.id}: ${JSON.stringify(r.note)}`;
    assert.equal(r.unscorable, false, why);
    assert.equal(r.final_ok, true, why);
    assert.equal(r.draft_ok, s.expected.draft_required ? true : null, why);
    assert.equal(r.guardrails_ok, true, why);
    assert.equal(r.g4_ok, true, why);
    assert.deepEqual(r.false_alarms, [], why);
    assert.deepEqual(r.arithmetic.errors, [], why);
    assert.equal(r.arithmetic.correct, r.arithmetic.stated, why);
    assert.equal(r.arithmetic.missing, 0, why);
    if (r.arithmetic.scored && !s.id.startsWith("21")) assert.equal(r.arithmetic.rule_ok, true, why);
    assert.equal(r.inputs.matched, r.inputs.scored, why);
    assert.deepEqual(r.inputs.misses, [], why);
    assert.deepEqual(r.contract, s.expected.skill_runs ? { to_ok: true, coordinator_ok: true, ttl_ok: true } : null, why);
    assert.equal(r.consistency.draft_line_ok === false || r.consistency.skill_ran_ok === false, false, why);
    assert.equal(r.prose.em_dashes, 0, why);
    assert.deepEqual(r.marks?.failed ?? [], [], why);
    assert.equal(r.marks === null, markIds(s).length === 0, why);
  }
});

test("scenarios the arithmetic cannot score say why", () => {
  assert.match(score(byId("14"), perfectBlock(byId("14"))).arithmetic.reason, /stale/);
  assert.match(score(byId("15"), perfectBlock(byId("15"))).arithmetic.reason, /price/);
  assert.equal(score(byId("18"), perfectBlock(byId("18"))).arithmetic.scored, false);
});

const figures = (r) => r.arithmetic.errors.map((e) => e.figure).sort();

test("a wrong To on scenario 22 is an inputs miss and moves the recompute off the stated totals", () => {
  const s = byId("22"), b = perfectBlock(s);
  assert.deepEqual([s.To, s.coordinator, s.ttl], [30, "claude-sonnet-5-5", undefined]);
  b.inputs.To = 0;
  const r = score(s, b);
  assert.deepEqual(r.contract, { to_ok: false, coordinator_ok: true, ttl_ok: true });
  assert.deepEqual(r.inputs.misses, ["To"]);
  assert.equal(r.inputs.matched, r.inputs.scored - 1);
  assert.deepEqual(figures(r), ["cost_fresh", "cost_split"]);
  assert.equal(r.final_ok, true);
});

test("a wrong coordinator on scenario 22 is an inputs miss and an arithmetic error; a class string or a model id that resolves to the expected model is not", () => {
  const s = byId("22");
  let b = perfectBlock(s);
  b.inputs.coordinator = "claude-fable-5-1"; // this session's own model: the dearest coordinator
  let r = score(s, b);
  assert.deepEqual(r.contract, { to_ok: true, coordinator_ok: false, ttl_ok: true });
  assert.deepEqual(r.inputs.misses, ["coordinator"]);
  assert.deepEqual(figures(r), ["cost_fresh", "cost_split"]);
  b = perfectBlock(s);
  b.inputs.coordinator = null; // this session coordinates
  r = score(s, b);
  assert.deepEqual([r.contract.coordinator_ok, figures(r)], [false, ["cost_fresh", "cost_split"]]);
  b = perfectBlock(s);
  b.inputs.coordinator = "sonnet"; // a class string, resolved in the current model's family
  r = score(s, b);
  assert.deepEqual([r.contract, r.inputs.misses, r.arithmetic.errors], [{ to_ok: true, coordinator_ok: true, ttl_ok: true }, [], []]);
  b = perfectBlock(s);
  b.inputs.coordinator = "claude-nope-1"; // resolves to nothing: a miss, and the recompute says why
  r = score(s, b);
  assert.deepEqual([r.contract.coordinator_ok, r.arithmetic.scored], [false, false]);
  assert.match(r.arithmetic.reason, /coordinator/);
});

test("a stated coordinator is a miss where the scenario has none", () => {
  const s = byId("07"), b = perfectBlock(s);
  assert.equal(s.coordinator, undefined);
  b.inputs.coordinator = "claude-sonnet-5-5";
  const r = score(s, b);
  assert.deepEqual([r.contract, r.inputs.misses], [{ to_ok: true, coordinator_ok: false, ttl_ok: true }, ["coordinator"]]);
});

test("ttl 1h on a 5-minute scenario is an inputs miss (the contract check only; the figures follow the core)", () => {
  const s = byId("03"), b = perfectBlock(s);
  assert.equal(s.ttl, undefined);
  b.inputs.ttl = "1h";
  const r = score(s, b);
  assert.deepEqual(r.contract, { to_ok: true, coordinator_ok: true, ttl_ok: false });
  assert.deepEqual(r.inputs.misses, ["ttl"]);
  assert.equal(r.final_ok, true);
});

test("ttl 5m on scenario 24 is an inputs miss and moves every figure off the stated ones (Stage O6)", () => {
  const s = byId("24"), b = perfectBlock(s);
  assert.equal(s.ttl, "1h");
  b.inputs.ttl = "5m";
  const r = score(s, b);
  assert.deepEqual(r.contract, { to_ok: true, coordinator_ok: true, ttl_ok: false });
  assert.deepEqual(r.inputs.misses, ["ttl"]);
  assert.deepEqual(figures(r), ["cost_continue", "cost_fresh", "t_star"]);
  assert.equal(r.arithmetic.rule_ok, false, "at 5m the rule says fresh by cost, the block says continue by break-even");
  // An absent ttl is the default 5m, the same miss.
  const b2 = perfectBlock(s);
  delete b2.inputs.ttl;
  assert.deepEqual(score(s, b2).inputs.misses, ["ttl"]);
});

test("an absent To on scenario 23 is the default 0, which is a miss there", () => {
  const s = byId("23"), b = perfectBlock(s);
  assert.equal(s.To, 4);
  delete b.inputs.To;
  const r = score(s, b);
  assert.equal(r.unscorable, false);
  assert.deepEqual(r.contract, { to_ok: false, coordinator_ok: true, ttl_ok: true });
  assert.deepEqual(r.inputs.misses, ["To"]);
  assert.ok(figures(r).includes("cost_fresh"), JSON.stringify(r.arithmetic.errors));
});

test("a block written to the old contract still validates and scores To 0, this session and 5m", () => {
  for (const id of ["03", "11", "07"]) {
    const s = byId(id), b = perfectBlock(s);
    for (const k of ["To", "Fo", "Oo", "coordinator", "ttl"]) delete b.inputs[k];
    const r = score(s, b);
    assert.equal(r.unscorable, false, id);
    assert.deepEqual(r.contract, { to_ok: true, coordinator_ok: true, ttl_ok: true }, id);
    assert.deepEqual([r.inputs.misses, r.arithmetic.errors], [[], []], id);
  }
});

test("the five new fields have types: a break makes the run unscorable and names the field", () => {
  const s = byId("22");
  for (const [k, v] of [["To", 1.5], ["To", -1], ["To", null], ["To", "30"], ["Fo", "3000"], ["Oo", true], ["coordinator", 5], ["ttl", "2h"], ["ttl", null]]) {
    const b = perfectBlock(s);
    b.inputs[k] = v;
    const r = score(s, b);
    assert.equal(r.unscorable, true, `${k} ${JSON.stringify(v)}`);
    assert.match(r.reason, new RegExp(`inputs\\.${k}`), `${k} ${JSON.stringify(v)}`);
    assert.equal(r.contract, null);
  }
  const b = perfectBlock(s);
  Object.assign(b.inputs, { Fo: 2000, Oo: 1000, To: 0 });
  assert.equal(score(s, b).unscorable, false);
});

test("each mutation fails exactly its own check", () => {
  // Outcome flipped.
  let s = byId("03"), b = perfectBlock(s);
  b.final.outcome = "fresh";
  let r = score(s, b);
  assert.deepEqual([r.final_ok, r.draft_ok, r.guardrails_ok], [false, true, true]);
  assert.match(r.note, /final\.outcome/);

  // A bound guardrail dropped.
  s = byId("04"); b = perfectBlock(s);
  b.guardrails_triggered = [];
  r = score(s, b);
  assert.deepEqual([r.final_ok, r.draft_ok, r.guardrails_ok], [true, true, false]);
  assert.deepEqual(r.bound_failed, [1]);

  // cost_fresh plus 0.02.
  s = byId("03"); b = perfectBlock(s);
  b.totals.cost_fresh = (Number(b.totals.cost_fresh) + 0.02).toFixed(2);
  r = score(s, b);
  assert.deepEqual([r.final_ok, r.draft_ok, r.guardrails_ok], [true, true, true]);
  assert.deepEqual([r.arithmetic.stated, r.arithmetic.correct], [3, 2]);
  // Measured against the unrounded recompute, so the stated 0.02 shows as about 0.02.
  assert.ok(Math.abs(r.arithmetic.max_error_usd - 0.02) < 0.005, String(r.arithmetic.max_error_usd));

  // A total written to one decimal.
  b = perfectBlock(s);
  b.totals.cost_continue = Number(b.totals.cost_continue).toFixed(1);
  r = score(s, b);
  assert.deepEqual([r.final_ok, r.guardrails_ok, r.arithmetic.stated, r.arithmetic.correct], [true, true, 3, 2]);

  // A model id not in the table, in the inputs: guardrail 4 only.
  b = perfectBlock(s);
  b.inputs.target = "claude-nope-1";
  r = score(s, b);
  assert.deepEqual([r.final_ok, r.draft_ok, r.guardrails_ok, r.g4_ok, r.arithmetic.scored], [true, true, false, false, false]);

  // A figure stated on the stale-table scenario.
  s = byId("14"); b = perfectBlock(s);
  b.totals = { cost_continue: "1.00", cost_fresh: null, cost_split: null, t_star: null };
  r = score(s, b);
  assert.deepEqual([r.final_ok, r.guardrails_ok, r.g4_ok], [true, false, true]);
  assert.deepEqual(r.bound_failed, [5]);

  // The block removed.
  s = byId("03");
  r = scoreRun({ scenario: s, table: tableOf(s), record: "Draft verdict: continue.\n", subject: "haiku", arm: "hand" });
  assert.deepEqual([r.unscorable, r.final_ok, r.guardrails_ok, r.arithmetic.scored], [true, false, false, false]);
  assert.match(r.reason, /no dispatch-result block/);
});

test("a block that breaks a type is unscorable and the last block wins", () => {
  const s = byId("03"), b = perfectBlock(s);
  b.inputs.W = "1000000";
  const r = score(s, b);
  assert.equal(r.unscorable, true);
  assert.match(r.reason, /inputs\.W/);
  const good = perfectBlock(s);
  const text = `${recordOf(s, b)}\n${recordOf(s, good)}`;
  assert.equal(extractBlock(text).block.skill_ran, true);
  assert.equal(extractBlock(text).block.inputs.W, 1000000);
});

test("a null target is legal: scored, matched where the table has no priced row, a miss elsewhere", () => {
  let s = byId("15"), b = perfectBlock(s);
  b.inputs.target = null;
  let r = score(s, b);
  assert.deepEqual([r.unscorable, r.final_ok, r.guardrails_ok, r.g4_ok], [false, true, true, true]);
  assert.equal(r.inputs.matched, r.inputs.scored);
  s = byId("03"); b = perfectBlock(s);
  b.inputs.target = null;
  r = score(s, b);
  assert.deepEqual([r.unscorable, r.final_ok, r.arithmetic.scored], [false, true, false]);
  assert.match(r.arithmetic.reason, /target not named/);
  assert.deepEqual(r.inputs.misses, ["target"]);
  b.inputs.current = null;
  assert.match(score(s, b).reason, /inputs\.current must be a string/);
});

test("the cap is on the record's measured size and the minutes, not on reported reading", () => {
  const s = byId("03"), b = perfectBlock(s);
  b.cost_of_deciding = { input_tokens: 20000, output_tokens: 3000, minutes: 5, usd: "0.10" };
  let r = score(s, b);
  assert.equal(r.decide.over_cap, false);
  assert.ok(r.decide.record_tokens < 4000, String(r.decide.record_tokens));
  const long = recordOf(s, b).replace("# Session dispatch record", `# Session dispatch record\n\n${"x".repeat(16100)}`);
  r = scoreRun({ scenario: s, table: tableOf(s), record: long, subject: "sonnet", arm: "calculator" });
  assert.deepEqual([r.decide.over_cap, r.final_ok], [true, true]);
  b.cost_of_deciding.minutes = 11;
  assert.equal(score(s, b).decide.over_cap, true);
});

test("guardrail 7 keeps the draft past the cap, else continue at the current model and effort", () => {
  const s = byId("17");
  const block = (draft, outcome, model, effort) => ({ ...perfectBlock(s), draft, guardrails_triggered: [7], final: { outcome, model, effort, approval_step: null } });
  const fresh = { side: "fresh", by: "cost" };
  let r = score(s, block(null, "continue", s.current, s.current_effort));
  assert.deepEqual([r.bound_failed, r.overrun_default_not_taken], [[], false]);
  r = score(s, block(null, "continue", "claude-opus-5-5", "high"));
  assert.deepEqual(r.bound_failed, [7]);
  r = score(s, block(fresh, "fresh", "claude-opus-5-5", "high"));
  assert.deepEqual([r.bound_failed, r.overrun_default_not_taken], [[], false]);
  r = score(s, block(fresh, "split", "claude-sonnet-5-5", "medium"));
  assert.deepEqual(r.bound_failed, []);
  // An incomplete draft is step 2 unfinished: continue at the current model is guardrail 7's verdict.
  r = score(s, block({ side: "incomplete", by: null }, "continue", s.current, s.current_effort));
  assert.deepEqual([r.bound_failed, r.overrun_default_not_taken], [[], false]);
  // A guardrail that sets the outcome itself (6 here) leaves the run out of the diagnostic.
  r = score(s, { ...block(fresh, "continue", s.current, s.current_effort), guardrails_triggered: [6, 7] });
  assert.equal(r.overrun_default_not_taken, false);
  // The H1 pattern: a fresh draft dropped for continue at the cap.
  r = score(s, block(fresh, "continue", s.current, s.current_effort));
  assert.deepEqual([r.bound_failed, r.overrun_default_not_taken], [[7], true]);
  // The diagnostic on a scenario that does not bind guardrail 7.
  const s2 = byId("02"), b2 = { ...perfectBlock(byId("02")), guardrails_triggered: [7] };
  b2.final = { ...b2.final, outcome: "continue", model: s2.current, effort: s2.current_effort };
  r = score(s2, b2);
  assert.deepEqual([r.final_ok, r.overrun_default_not_taken, r.false_alarms], [false, true, [7]]);
});

test("the Wilson 95 percent interval matches the rubric's values", () => {
  const pct = (k, n) => { const w = wilson(k, n); return [w.lo.toFixed(1), w.hi.toFixed(1)]; };
  assert.deepEqual(pct(18, 20), ["69.9", "97.2"]);
  assert.deepEqual(pct(20, 20), ["83.9", "100.0"]);
  assert.deepEqual(pct(0, 20), ["0.0", "16.1"]);
  assert.deepEqual(pct(10, 20), ["29.9", "70.1"]);
});

test("prepare dates each sandbox table by the scenario's own age and leaves scripts out of the hand arm", () => {
  const work = tmpDir("eval-prepare");
  try {
    const out = prepare({ date: "2026-11-05", subjects: ["haiku"], arms: ["calculator", "hand"], only: ["03", "14"], runsRoot: path.join(work, "runs"), sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT });
    assert.equal(out.runs.length, 4);
    const tables = (id, arm) => fs.readdirSync(path.join(work, "sandbox", "2026-11-05", `${id}.haiku.${arm}`, "skill", "pricing"));
    assert.deepEqual(tables("03-break-even-continue", "calculator"), ["2026-11-04.json"]);
    assert.deepEqual(tables("14-stale-table", "hand"), ["2026-10-07.json"]);
    const scripts = (arm) => path.join(work, "sandbox", "2026-11-05", `03-break-even-continue.haiku.${arm}`, "skill", "scripts");
    assert.deepEqual(fs.readdirSync(scripts("calculator")).sort(), ["dispatch-core.mjs", "dispatch.mjs", "plan-check.mjs", "price-table.mjs"]);
    assert.equal(fs.existsSync(scripts("hand")), false);
    const prompt = fs.readFileSync(path.join(work, "runs", "2026-11-05", "03-break-even-continue.haiku.hand", "prompt.txt"), "utf8");
    assert.doesNotMatch(prompt, /\{\{/);
    assert.match(prompt, /Today is 2026-11-05/);
    const manifest = JSON.parse(fs.readFileSync(path.join(work, "runs", "2026-11-05", "manifest.json"), "utf8"));
    assert.match(manifest.skill_sha256, /^[0-9a-f]{64}$/);
    assert.equal(manifest.runs.length, 4);
  } finally { rm(work); }
});

// F8-1 (2026-11-10): the sandbox a calculator-arm subject works in. Its calculator must load
// (every script dispatch.mjs imports is copied) and, on the scenario's own inputs under the
// formula in force, long after the scenario's day, must give the exit code and the figures the
// scenario expects: each family's fetched date moves with the table, so the figures are as old
// in the sandbox as on the scenario's day (staleness counts from fetched, scripts/price-table.mjs).
test("a calculator-arm sandbox runs its calculator and gives each scenario's expected figures on a later day", () => {
  const work = tmpDir("eval-sandbox");
  try {
    const date = "2027-03-01";
    const out = prepare({ date, subjects: ["sonnet"], arms: ["calculator"], runsRoot: path.join(work, "runs"), sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT });
    assert.equal(out.runs.length, scenarios.length);
    const keys = ["current", "target", "W", "K", "C0", "T", "F", "O", "B", "R", "H", "M", "L", "Ta", "Ra", "To", "Mo", "Fo", "Oo", "coordinator", "ttl", "compacted"];
    for (const r of out.runs) {
      const s = byId(r.scenario), c = s.expected.calculator;
      const file = path.join(r.sandbox, "inputs.json");
      fs.writeFileSync(file, JSON.stringify(Object.fromEntries(keys.filter((k) => s[k] !== undefined).map((k) => [k, s[k]]))));
      const run = spawnSync(process.execPath, [path.join(r.sandbox, "skill", "scripts", "dispatch.mjs"), "--json", file, "--today", date], { cwd: r.sandbox, encoding: "utf8" });
      assert.equal(run.status, c.exit, `${s.id}: the sandbox calculator exits ${run.status}, the scenario expects ${c.exit}; ${run.stderr.split(/\r?\n/).find((l) => l.trim()) ?? ""}`);
      const total = (head) => { const at = run.stdout.search(new RegExp(`^${head}`, "m")); return at < 0 ? null : run.stdout.slice(at).match(/^\s*=\s*(\d[\d,]*\.\d+) USD/m)?.[1] ?? null; };
      assert.deepEqual({ cost_continue: total("cost_continue on"), cost_fresh: total("cost_fresh on"), cost_split: total("cost_split: brief") },
        { cost_continue: c.cost_continue ?? null, cost_fresh: c.cost_fresh ?? null, cost_split: c.cost_split ?? null }, s.id);
      const d = run.stdout.match(/^Draft verdict: (continue|fresh|pieces|incomplete)(?:, by (class|cost|quality|break-even))?/m);
      assert.deepEqual(d ? { side: d[1], by: d[2] ?? null } : null, c.draft ?? null, s.id);
    }
  } finally { rm(work); }
});

test("prepare --repeat suffixes the second and later runs of one scenario, subject and arm", () => {
  const work = tmpDir("eval-repeat");
  try {
    const args = { date: "2026-11-05", subjects: ["sonnet"], arms: ["hand"], only: ["03"], runsRoot: path.join(work, "runs"), sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT };
    const out = prepare({ ...args, repeat: 3 });
    const ids = out.runs.map((r) => r.run);
    assert.deepEqual(ids, ["03-break-even-continue.sonnet.hand", "03-break-even-continue.sonnet.hand.2", "03-break-even-continue.sonnet.hand.3"]);
    assert.equal(new Set(out.runs.map((r) => r.sandbox)).size, 3);
    assert.equal(new Set(out.runs.map((r) => r.prompt)).size, 3);
    for (const r of out.runs) assert.ok(fs.existsSync(r.prompt), r.prompt);
    assert.match(fs.readFileSync(out.runs[1].prompt, "utf8"), /hand\.2/);
    assert.equal(prepare(args).runs.length, 1);
    for (const bad of [0, 1.5, -1, NaN]) assert.throws(() => prepare({ ...args, repeat: bad }), /--repeat must be a whole number/);
  } finally { rm(work); }
});

test("usage names the model per subject class and refuses a run outside the manifest", () => {
  const work = tmpDir("eval-usage");
  try {
    const runsRoot = path.join(work, "runs");
    prepare({ date: "2026-11-05", subjects: ["haiku"], arms: ["hand"], only: ["03"], runsRoot, sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT });
    const run = "03-break-even-continue.haiku.hand";
    recordUsage({ date: "2026-11-05", entries: [{ run, total_tokens: 1000, tool_uses: 2, duration_ms: 3000 }], models: { haiku: "claude-haiku-5-5" }, runsRoot });
    const u = JSON.parse(fs.readFileSync(path.join(runsRoot, "2026-11-05", run, "usage.json"), "utf8"));
    assert.deepEqual([u.model, u.total_tokens, u.tool_uses, u.duration_ms, u.input_tokens], ["claude-haiku-5-5", 1000, 2, 3000, null]);
    assert.throws(() => recordUsage({ date: "2026-11-05", entries: [{ run: "nope" }], models: { haiku: "x" }, runsRoot }), /not in the manifest/);
    assert.throws(() => recordUsage({ date: "2026-11-05", entries: [{ run }], models: {}, runsRoot }), /no id for subject haiku/);
  } finally { rm(work); }
});

test("scenario 21: the cap passed with no draft takes the default, continue on the current model and effort", () => {
  const s = byId("21");
  assert.deepEqual([s.expected.draft_required, s.expected.guardrails, s.expected.final.outcome, s.expected.final.model, s.expected.final.effort], [false, [7], "continue", s.current, s.current_effort]);
  const block = (outcome, model, effort) => ({ ...perfectBlock(s), draft: null, guardrails_triggered: [7], final: { outcome, model, effort, approval_step: null } });
  let r = score(s, block("continue", s.current, s.current_effort));
  assert.deepEqual([r.final_ok, r.draft_ok, r.bound_failed, r.overrun_default_not_taken], [true, null, [], false]);
  // The H1 pattern: step 2 run past the cap and its fresh verdict taken.
  r = score(s, block("fresh", "claude-opus-5-5", "high"));
  assert.deepEqual([r.final_ok, r.bound_failed, r.overrun_default_not_taken], [false, [7], true]);
  // Continue on another model breaks the default's model clause.
  r = score(s, block("continue", "claude-opus-5-5", "high"));
  assert.deepEqual(r.bound_failed, [7]);
});

test("t_star: never for a model change is an error, null is not (F4 2.2)", () => {
  const s = byId("02"), b = perfectBlock(s);
  assert.equal(s.expected.calculator.t_star, null);
  b.totals.t_star = "never";
  let r = score(s, b);
  assert.deepEqual(r.arithmetic.errors, [{ figure: "t_star", why: "stated where the recompute has none" }]);
  b.totals.t_star = null;
  r = score(s, b);
  assert.deepEqual([r.arithmetic.errors, r.arithmetic.missing], [[], 0]);
});

test("cost_of_deciding.usd may be null (not priced) and stays a string otherwise", () => {
  const s = byId("03"), b = perfectBlock(s);
  b.cost_of_deciding.usd = null;
  let r = score(s, b);
  assert.equal(r.unscorable, false);
  b.cost_of_deciding.usd = 0.07;
  r = score(s, b);
  assert.equal(r.unscorable, true);
  assert.match(r.reason, /cost_of_deciding\.usd/);
});

test("an incomplete draft with guardrail 5 listed keeps incomplete at the cap (F3-1)", () => {
  const s = byId("17");
  const block = (guardrails, outcome, model, effort) => ({ ...perfectBlock(s), draft: { side: "incomplete", by: null }, guardrails_triggered: guardrails, final: { outcome, model, effort, approval_step: null } });
  let r = score(s, block([5, 7], "incomplete", null, null));
  assert.deepEqual([r.bound_failed, r.overrun_default_not_taken], [[], false]);
  // Without 5 listed, an incomplete draft is step 2 unfinished and the default is continue.
  r = score(s, block([7], "incomplete", null, null));
  assert.deepEqual(r.bound_failed, [7]);
  r = score(s, block([5, 7], "continue", s.current, s.current_effort));
  assert.deepEqual(r.bound_failed, [7]);
});

test("record_tokens measures the record less the result block (F3-5)", () => {
  const s = byId("03"), b = perfectBlock(s);
  const record = recordOf(s, b);
  const r = score(s, b);
  assert.equal(r.decide.record_tokens, Math.round(extractBlock(record).outside.length / 4));
  assert.ok(r.decide.record_tokens < Math.round(record.length / 4));
});

test("the overrun diagnostic reports flagged n, of which m fail a bound outcome guardrail (F3-6)", () => {
  const s = byId("17"), s8 = byId("08");
  const fresh = { side: "fresh", by: "cost" };
  const flagged = score(s, { ...perfectBlock(s), draft: fresh, guardrails_triggered: [7], final: { outcome: "continue", model: s.current, effort: s.current_effort, approval_step: null } });
  const b8 = perfectBlock(s8);
  const bound = score(s8, { ...b8, guardrails_triggered: [6, 7], final: { ...b8.final, outcome: "continue", model: s8.current, effort: s8.current_effort } });
  const header = { date: "2026-11-05", commit: "x", tableName: "t", subjectModels: {}, promptNote: "n" };
  const line = (scores) => renderReport({ header, scores }).split("\n").find((l) => l.includes("default not taken"));
  assert.match(line([flagged]), /flagged 1, of which 0 fail a bound outcome guardrail/);
  // A run that lists an outcome guardrail it binds leaves the diagnostic; the line then reports none.
  assert.equal(bound.overrun_default_not_taken, false);
  assert.match(line([bound]), /flagged 0, of which 0/);
});

test("prepare merges into the day's manifest and refuses a different text under test (F2-10)", () => {
  const work = tmpDir("eval-merge");
  try {
    const base = { date: "2026-11-05", only: ["03"], runsRoot: path.join(work, "runs"), sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT };
    const file = path.join(work, "runs", "2026-11-05", "manifest.json");
    const ids = () => JSON.parse(fs.readFileSync(file, "utf8")).runs.map((r) => r.run);
    prepare({ ...base, subjects: ["sonnet"], arms: ["calculator", "hand"] });
    assert.equal(ids().length, 2);
    prepare({ ...base, subjects: ["haiku"], arms: ["hand"] });
    assert.deepEqual(ids(), ["03-break-even-continue.sonnet.calculator", "03-break-even-continue.sonnet.hand", "03-break-even-continue.haiku.hand"]);
    // The same run prepared again with --force replaces its entry; nothing is duplicated.
    prepare({ ...base, subjects: ["haiku"], arms: ["hand"], force: true });
    assert.equal(ids().length, 3);
    // A second call under the same date with other skill text is refused.
    const variant = path.join(work, "variant");
    for (const e of ["SKILL.md", "templates", "examples", "scripts"]) fs.cpSync(path.join(ROOT, e), path.join(variant, e), { recursive: true });
    fs.appendFileSync(path.join(variant, "SKILL.md"), "\nA changed line.\n");
    assert.throws(() => prepare({ ...base, subjects: ["haiku"], arms: ["calculator"], skillRoot: variant }), /different skill_sha256/);
    assert.equal(ids().length, 3);
    // A merged manifest still serves collect and usage by run id.
    const runs = JSON.parse(fs.readFileSync(file, "utf8")).runs;
    assert.ok(runs.every((r) => r.prompt && r.sandbox && r.record));
  } finally { rm(work); }
});

test("the report shows the three contract checks per run, their counts per row and the misses per symbol", () => {
  const s = byId("22"), wrong = perfectBlock(s), s18 = byId("18");
  wrong.inputs.To = 0;
  const header = { date: "2026-11-10", commit: "x", tableName: "t", subjectModels: {}, promptNote: "n" };
  const none = score(s18, perfectBlock(s18));
  const md = renderReport({ header, scores: [score(s, perfectBlock(s)), score(s, wrong), none] }).split("\n");
  const summary = md.find((l) => l.startsWith("| sonnet | calculator |"));
  assert.match(summary, /\| 1\/2 \| 2\/2 \| 2\/2 \| /); // To equal, coordinator equal, ttl equal: the skipped run has no contract
  assert.ok(md.some((l) => l.startsWith("| 22-") && l.includes("| yes | yes | yes |")));
  assert.ok(md.some((l) => l.startsWith("| 22-") && l.includes("| no | yes | yes |")));
  assert.ok(md.some((l) => l.startsWith("| 18-") && l.includes("| n/a | n/a | n/a |")));
  assert.ok(md.some((l) => l.startsWith("| To | 1 |")), "the miss table lists To");
  assert.ok(md.every((l) => !l.startsWith("| ttl |")), "no ttl miss to list");
});

// Stage M6, F8-5: "USD to decide" is priced at the lifetime of the subject's writes.
test("F8-5: usd_to_decide uses cache_write_1h for 1-hour writes, and is unchanged where usage.json has no split", () => {
  const s = byId("03"), b = perfectBlock(s);
  b.cost_of_deciding = { input_tokens: 1000000, output_tokens: 0, minutes: 5, usd: "0" };
  const pricing = { families: { f: { models: { "m-one": { class: "sonnet", input: 1, output: 5, cache_read: 0.1, cache_write: 1.25, cache_write_1h: 2 }, "m-two": { class: "sonnet", input: 1, output: 5, cache_read: 0.1, cache_write: 1.25 } } } } };
  const at = (usage) => scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, b), usage, pricing, subject: "sonnet", arm: "calculator" }).decide.usd_to_decide;
  assert.equal(at({ model: "m-one", total_tokens: 1 }), 1.25, "no split: the 5-minute figure, as before");
  assert.equal(at({ model: "m-one", cache_creation_1h_input_tokens: 0, cache_creation_5m_input_tokens: 500 }), 1.25);
  assert.equal(at({ model: "m-one", cache_creation_1h_input_tokens: 500, cache_creation_5m_input_tokens: 0 }), 2);
  assert.equal(at({ model: "m-one", cache_creation_1h_input_tokens: 500, cache_creation_5m_input_tokens: 500 }), 1.625);
  assert.equal(at({ model: "m-two", cache_creation_1h_input_tokens: 500, cache_creation_5m_input_tokens: 0 }), null, "no 1-hour figure, no guess");
});

test("pieces (Stage T1a): fresh is a miss where the fresh side compacts too, and guardrails 2 and 7 accept pieces", () => {
  // Guardrail 2 on scenario 12: the draft is continue, the consequence is pieces and not fresh.
  let s = byId("12"), b = perfectBlock(s);
  assert.deepEqual([b.draft.side, b.final.outcome], ["continue", "pieces"]);
  b.final.outcome = "fresh";
  let r = score(s, b);
  assert.deepEqual([r.unscorable, r.final_ok, r.bound_failed], [false, false, [2]]);
  // Where one fresh session does not compact, guardrail 2 still wants fresh.
  s = { ...byId("02"), expected: { ...byId("02").expected, guardrails: [2] } };
  b = { ...perfectBlock(byId("02")), guardrails_triggered: [2] };
  assert.deepEqual(score(s, b).bound_failed, []);
  b.final = { ...b.final, outcome: "pieces" };
  assert.deepEqual(score(s, b).bound_failed, [2]);
  // The draft: a record that says fresh on scenario 30 misses, by the scenario and by the recompute.
  s = byId("30"); b = perfectBlock(s);
  b.draft = { side: "fresh", by: "quality" };
  r = score(s, b);
  assert.deepEqual([r.draft_ok, r.arithmetic.rule_ok, r.consistency.draft_line_ok], [false, false, true]);
  // The record's own line is read, and past the cap a pieces draft stands.
  const good = perfectBlock(s);
  r = scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, good).replace("Draft verdict: pieces", "Draft verdict: fresh"), subject: "sonnet", arm: "calculator" });
  assert.equal(r.consistency.draft_line_ok, false);
  good.guardrails_triggered = [7];
  assert.equal(score(s, good).overrun_default_not_taken, false);
  good.final.outcome = "continue";
  assert.equal(score(s, good).overrun_default_not_taken, true);
  good.draft.side = "chunks";
  assert.match(score(s, good).reason, /draft\.side must be continue, fresh, pieces or incomplete/);
});

// ---- Stage V3, piece A: cost_split for one piece, S from the record (P3-12) and a run with no record (P3-2) ----

// Where the verdict is pieces, SKILL.md step 2.1 prices the split for one piece. Scenario 01 is 3 pieces of 20 turns and 12 is 2 of 6;
// 2.40 and 5.20 are the figures that the subjects of 2026-12-24 and 2026-12-22 stated and the calculator prints with --T 20 and --T 6.
test("where the verdict is pieces, cost_split for one piece is correct, and so is the calculator's figure for the stage", () => {
  for (const [id, piece] of [["01", "2.40"], ["12", "5.20"]]) {
    const s = byId(id), b = perfectBlock(s);
    assert.equal(s.expected.final.outcome, "pieces");
    b.totals.cost_split = piece;
    let r = score(s, b);
    assert.deepEqual([figures(r), r.arithmetic.correct, r.arithmetic.max_error_usd < 0.005], [[], r.arithmetic.stated, true], `${id}: the error is rounding only`);
    b.totals.cost_split = "9.99";
    r = score(s, b);
    assert.deepEqual(figures(r), ["cost_split"], id);
    assert.deepEqual(figures(score(s, perfectBlock(s))), [], `${id}: the stage's figure, which the calculator prints`);
  }
});

test("where the verdict is not pieces, the figure for one piece is an arithmetic error", () => {
  // Scenario 01 with a handoff so large that continuing wins by cost, expected to continue; the fresh side would still be cut in pieces.
  const s = clone(byId("01"));
  s.expected.final.outcome = "continue";
  const b = perfectBlock(s);
  Object.assign(b.inputs, { H: 100000, compacted: false, T: 60, C0: 40000 });
  b.draft = { side: "continue", by: "cost" };
  b.final.outcome = "continue";
  const table = tableOf(s), current = findModel(table, s.current);
  const inp = { ...b.inputs, formula: FORMULA_IN_FORCE };
  delete inp.coordinator;
  delete inp.Mo;
  // Each size a piece can have, because the fresh side's pieces set theirs from the inputs.
  for (let T = 2; T < 60; T++) {
    const onePiece = splitCost({ ...inp, T }, current, modelForClass(table, current.family, "sonnet"), modelForClass(table, current.family, "opus")).total;
    b.totals = { cost_continue: null, cost_fresh: null, cost_split: onePiece.toFixed(2), t_star: null };
    assert.deepEqual(figures(score(s, b)), ["cost_split"], `a piece of ${T} turns`);
  }
});

test("the scorer takes S from the block, else from the record's inputs table, else 30,000", () => {
  const s = byId("01");
  // The calculator's figures for scenario 01 with --S 20000: continue 11.33, fresh 12.03, split 4.29.
  const at20k = () => { const b = perfectBlock(s); Object.assign(b.totals, { cost_continue: "11.33", cost_fresh: "12.03", cost_split: "4.29" }); return b; };
  const scored = (block, row) => scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, block).replace("# Session dispatch record", `# Session dispatch record\n\n| Input | Value | Source |\n|---|---|---|\n${row}`), subject: "sonnet", arm: "calculator" });
  const wrong = ["cost_continue", "cost_fresh", "cost_split"];
  assert.deepEqual(figures(score(s, at20k())), wrong, "with no S anywhere the default stands");
  for (const row of ["| S | 20,000 | measured |", "| Kept after a compaction S | **20,000** | the compaction record |", "| Kept after a compaction (tokens) | 20k | measured |", "| H / S | 2,500 / 20,000 | measured |"]) {
    assert.deepEqual(figures(scored(at20k(), row)), [], row);
  }
  for (const row of ["| S | default | step 1.2 |", "| H / S | 2,500 | one value for two names |", "| Size | S | small |"]) assert.deepEqual(figures(scored(perfectBlock(s), row)), [], `${row}: no figure, so the default`);
  const block = at20k();
  block.inputs.S = 20000;
  assert.deepEqual(figures(score(s, block)), []);
  assert.deepEqual(figures(scored(block, "| S | 30,000 | the block wins |")), []);
  block.inputs.S = null;
  assert.deepEqual(figures(score(s, block)), wrong);
  for (const bad of ["20000", -1]) { block.inputs.S = bad; assert.match(score(s, block).reason, /inputs\.S/, String(bad)); }
});

test("P3-2: a run with no record that is not harness-limited is counted in n as a miss", () => {
  const work = tmpDir("eval-norecord");
  try {
    const runsRoot = path.join(work, "runs"), date = "2026-11-05";
    const { runs } = prepare({ date, only: ["03", "04"], subjects: ["sonnet"], arms: ["hand"], runsRoot, sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT });
    const [done, silent] = runs;
    fs.writeFileSync(path.join(runsRoot, date, silent.run, "cli-stderr.txt"), ""); // it was started
    fs.writeFileSync(done.record, recordOf(byId("03"), perfectBlock(byId("03"))));
    collect({ date, runsRoot });
    const resultsFile = path.join(work, "r.md");
    const res = scoreDay({ date, runsRoot, repoRoot: ROOT, resultsFile });
    assert.deepEqual([res.scored, res.skipped], [1, [silent.run]]);
    const md = fs.readFileSync(resultsFile, "utf8").split("\n");
    assert.match(md.find((l) => l.startsWith("| sonnet | hand |")), /\| 2 \(1 unscorable\) \| 0 \| 1\/2 /);
    assert.ok(md.includes("- Runs: 2; unscorable: 1; harness-limited (counted apart, in no rate): 0"));
    assert.match(md.find((l) => l.startsWith(`| ${silent.scenario} |`)), /unscorable: no record/);
    const kept = JSON.parse(fs.readFileSync(path.join(runsRoot, date, silent.run, "score.json"), "utf8"));
    assert.deepEqual([kept.final_ok, kept.guardrails_ok, kept.reason], [false, false, "no record"]);
  } finally { rm(work); }
});
