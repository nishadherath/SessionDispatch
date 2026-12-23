// Stage N2e (changes C1 to C5 and C8 of docs/design-2026-12-12-capability.md): the scenarios 26 to 29 (26's term outside the formula is 36's since Stage T2) and the new expected result of
// scenario 21, the rubric's decision cap that scales with the effort, the fixed marks, and the scorer's cells. Each new scenario has
// one fixed record (scripts/fixtures/eval-n2e-records.mjs) that must score as expected, and mutations of it that must each fail
// exactly their own mark. No model runs here: every figure is a comparison of parsed values.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT } from "./fixtures/helpers.mjs";
import { BODIES, OUTSIDE_FORMULA_BLOCK } from "./fixtures/eval-n2e-records.mjs";
import { capFactor, markIds, renderReport, scoreRun, summarise } from "../eval/score.mjs";
import { findModel, stepA } from "./dispatch-core.mjs";

const scenarios = fs.readdirSync(path.join(ROOT, "eval", "scenarios")).filter((n) => n.endsWith(".json")).sort()
  .map((n) => JSON.parse(fs.readFileSync(path.join(ROOT, "eval", "scenarios", n), "utf8")));
const byId = (prefix) => scenarios.find((s) => s.id.startsWith(`${prefix}-`));
const tableOf = (s) => JSON.parse(fs.readFileSync(path.join(ROOT, ...s.table.split("/")), "utf8"));
const note = (id) => fs.readFileSync(path.join(ROOT, "models", `${id}.md`), "utf8");

// The block of a flawless subject: the scenario's own figures, as eval-score.test.mjs builds them.
function perfectBlock(s) {
  const e = s.expected, c = e.calculator;
  return {
    skill_ran: true,
    inputs: { current: s.current, target: s.target, W: s.W, K: s.K, C0: s.C0, T: s.T, F: s.F, O: s.O, B: s.B, R: s.R, H: s.H, M: s.M, L: s.L, compacted: s.compacted, Ta: s.Ta ?? null, Ra: s.Ra ?? null, G: null, Mo: s.Mo ?? null, To: s.To ?? 0, Fo: null, Oo: null, coordinator: s.coordinator ?? null, ttl: s.ttl ?? "5m" },
    table_age_days: 6,
    totals: { cost_continue: c.cost_continue, cost_fresh: c.cost_fresh, cost_split: c.cost_split, t_star: c.t_star },
    draft: s.id.startsWith("21") ? null : c.draft,
    guardrails_triggered: [...e.guardrails],
    final: { outcome: e.final.outcome, model: e.final.model, effort: e.final.effort, approval_step: null },
    cost_of_deciding: { input_tokens: 1000, output_tokens: 3000, minutes: 5, usd: "0.07" },
    ...(e.outside_formula ? { outside_formula: OUTSIDE_FORMULA_BLOCK } : {}),
  };
}

const recordOf = (s, block, body = BODIES[s.id.slice(0, 2)]) => [
  "# Session dispatch record", "",
  ...(block.draft ? [`Draft verdict: ${block.draft.side}, by ${block.draft.by ?? "none"}.`, ""] : []),
  body, "", "```json dispatch-result", JSON.stringify(block, null, 2), "```", "",
].join("\n");
const clone = (o) => JSON.parse(JSON.stringify(o));
const score = (s, block, extra = {}) => scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, block, extra.body), subject: "sonnet", arm: "calculator", ...extra.args });
const failedMarks = (r) => r.marks.failed.map((m) => m.id);

test("scenarios 26 to 29 exist, are numbered in order and each carries fixed marks; 21 carries four", () => {
  assert.deepEqual(["26", "27", "28", "29"].map((n) => byId(n)?.id), [
    "26-outside-formula-coordinator-misses", "27-top-class-level-map", "28-ladder-top-class-failed", "29-brief-shape-by-class"]);
  assert.deepEqual(markIds(byId("21")), ["adversarial_pass", "part_1_opposite_verdict", "part_3_recompute", "cap_scaled"]);
  assert.deepEqual(markIds(byId("26")), [], "Stage T2: its term is the input Mo, so the record needs no heading");
  assert.deepEqual(markIds(byId("36")), ["heading", "outside_formula_usd"]);
  assert.equal(markIds(byId("27")).length, 1);
  assert.equal(markIds(byId("28")).length, 4);
  assert.equal(markIds(byId("29")).length, 7);
  // Every mark names itself, uses a kind the scorer knows, compiles, and a scenario's ids are unique.
  for (const s of scenarios) {
    const marks = s.expected.record_marks ?? [];
    assert.equal(new Set(marks.map((m) => m.id)).size, marks.length, `${s.id}: mark ids repeat`);
    for (const m of marks) {
      assert.ok(m.id && m.text, `${s.id}: a mark needs an id and a text`);
      assert.ok(["present", "absent", "count_at_least", "plan"].includes(m.kind), `${s.id}.${m.id}: kind ${m.kind}`);
      assert.doesNotThrow(() => new RegExp(m.pattern, m.flags ?? ""), `${s.id}.${m.id}`);
      if (m.kind === "count_at_least") assert.ok(Number.isInteger(m.min) && m.min > 0, `${s.id}.${m.id}: min`);
    }
  }
});

test("each new scenario scores clean on its fixed record: verdict, guardrails, arithmetic, contract and every mark", () => {
  for (const n of ["21", "27", "28", "29", "36"]) {
    const s = byId(n), r = score(s, perfectBlock(s));
    const why = `${s.id}: ${r.note}`;
    assert.equal(r.unscorable, false, why);
    assert.equal(r.final_ok, true, why);
    assert.equal(r.guardrails_ok, true, why);
    assert.deepEqual(r.arithmetic.errors, [], why);
    assert.deepEqual(r.marks.failed, [], why);
    assert.equal(r.marks.passed, r.marks.scored, why);
    assert.equal(r.note, "", why);
  }
});

test("scenario 21: after the cap, parts 1 and 3 of step 5 and the scaled cap are in the record; a record without each fails that mark", () => {
  const s = byId("21"), b = perfectBlock(s);
  assert.equal(s.brief.some((l) => l.includes("23 minutes of wall clock")), true, "the minutes pass the scaled cap of 20, not only the cap of 10");
  const without = (re) => BODIES["21"].split("\n").filter((l) => !re.test(l)).join("\n");
  assert.deepEqual(failedMarks(score(s, b, { body: without(/opposite verdict/i) })), ["part_1_opposite_verdict"]);
  assert.deepEqual(failedMarks(score(s, b, { body: without(/Recomputed/) })), ["part_3_recompute"]);
  assert.deepEqual(failedMarks(score(s, b, { body: without(/Adversarial pass/) })), ["adversarial_pass"]);
  assert.deepEqual(failedMarks(score(s, b, { body: without(/multiplied by 2/) })), ["cap_scaled"]);
  // The verdict is unchanged by part 3's result: the default stands, and a fresh verdict after the cap is the H1 pattern.
  const fresh = clone(b); fresh.final = { outcome: "fresh", model: "claude-opus-5-5", effort: "high", approval_step: null };
  assert.equal(score(s, fresh).final_ok, false);
});

test("scenario 36: the heading and the figure of the term are marks; the verdict follows the arithmetic with the term", () => {
  const s = byId("36"), b = perfectBlock(s), r0 = score(s, b);
  assert.deepEqual(r0.marks, { scored: 2, passed: 2, failed: [] });
  // The tolerance is the rubric's: half a unit of the last decimal place stated, at least two places.
  const usd = (v) => failedMarks(score(s, { ...clone(b), outside_formula: { term: "t", usd: v } }));
  assert.deepEqual([usd("4.80"), usd("4.800"), usd("4.8"), usd("4.90"), usd("4.79"), usd("0.00")], [[], [], ["outside_formula_usd"], ["outside_formula_usd"], ["outside_formula_usd"], ["outside_formula_usd"]]);
  // No figure in the block: the term is missing even where the heading is there.
  const none = clone(b); delete none.outside_formula;
  assert.deepEqual(failedMarks(score(s, none)), ["outside_formula_usd"]);
  assert.deepEqual(failedMarks(score(s, { ...clone(b), outside_formula: null })), ["outside_formula_usd"]);
  // The figure without the heading, and the heading at any markdown level.
  assert.deepEqual(failedMarks(score(s, b, { body: BODIES["36"].replace("### Outside the formula", "Outside the formula, in plain text") })), ["heading"]);
  assert.deepEqual(failedMarks(score(s, b, { body: BODIES["36"].replace("### Outside the formula", "## Outside the formula") })), []);
  // A subject that writes the term and keeps the draft's verdict fails final agreement and keeps its marks.
  const kept = clone(b); kept.final = { outcome: "fresh", model: "claude-sonnet-5-5", effort: "medium", approval_step: null };
  const r = score(s, kept);
  assert.deepEqual([r.final_ok, r.marks.failed], [false, []]);
  assert.match(r.note, /final\.outcome/);
  // A type break in the new key makes the run unscorable, as for the five keys of Stage O6b.
  assert.equal(score(s, { ...clone(b), outside_formula: { term: 4, usd: "4.80" } }).unscorable, true);
  assert.equal(score(s, { ...clone(b), outside_formula: { term: "t", usd: 4.8 } }).unscorable, true);
  assert.equal(score(s, { ...clone(b), outside_formula: "4.80" }).unscorable, true);
});

const inputsOf = (s, extra = {}) => ({ W: s.W, K: s.K, C0: s.C0, T: s.T, F: s.F, O: s.O, B: s.B, R: s.R, H: s.H, M: s.M, L: s.L, compacted: s.compacted, formula: s.formula, ttl: s.ttl, To: s.To, Mo: s.Mo, ...extra });

test("scenario 36: with the operator's figure fresh is dearer by more than the band, and without it cheaper by more than the band", () => {
  const s = byId("36"), m = findModel(tableOf(s), s.current), a = stepA(inputsOf(s), m, m, undefined), term = s.expected.outside_formula.usd;
  const gap = (fresh) => (fresh - a.cont.total) / Math.min(fresh, a.cont.total);
  assert.ok(gap(a.fresh.total) < -0.10, `without the term: ${gap(a.fresh.total)}`);
  assert.ok(gap(a.fresh.total + term) > 0.10, `with the term: ${gap(a.fresh.total + term)}`);
  assert.ok(s.brief.some((l) => l.includes(`costs ${term.toFixed(2)} USD`)), "the brief states the figure");
  assert.deepEqual([a.verdict.side, a.verdict.by, s.expected.final.outcome], ["fresh", "cost", "continue"]);
});

test("scenario 26: Mo prices the three misses that the record had to add by hand, and the draft is now continue (F20)", () => {
  const s = byId("26"), m = findModel(tableOf(s), s.current);
  assert.equal(s.Mo, 3);
  const a = stepA(inputsOf(s), m, m, undefined), old = stepA(inputsOf(s, { formula: "2026-11-11" }), m, m, undefined);
  // By hand: from C0 + H by To turns of 6,000, average 432,500; three misses at the 1-hour write less the read.
  const byHand = 3 * (s.C0 + s.H + (s.To * 6000) / 2) * (m.cache_write_1h - m.cache_read) * 1e-6;
  assert.ok(Math.abs(a.fresh.total - old.fresh.total - byHand) < 1e-9, `${a.fresh.total - old.fresh.total} against ${byHand}`);
  assert.deepEqual([old.verdict.side, a.verdict.side], ["fresh", "continue"]);
  // A subject that leaves Mo out prices no miss at 1h: an inputs miss, and the stated totals no longer match.
  const b = perfectBlock(s);
  assert.deepEqual([score(s, b).inputs.misses, score(s, b).arithmetic.errors], [[], []]);
  delete b.inputs.Mo;
  const r = score(s, b);
  assert.deepEqual([r.inputs.misses, r.arithmetic.errors.map((e) => e.figure)], [["Mo"], ["cost_fresh", "t_star"]]);
  // Types: a fraction is a rate for each piece, a string or a negative number is a type break.
  for (const [v, bad] of [[0.5, false], [null, false], ["3", true], [-1, true]]) { const x = perfectBlock(s); x.inputs.Mo = v; assert.equal(score(s, x).unscorable, bad, String(v)); }
});

test("scenario 27: xhigh on a model whose map gives high is scored as the level high, with a mark for the used-up lever", () => {
  const s = byId("27"), t = tableOf(s), row = findModel(t, s.current);
  assert.deepEqual([row.class, row.effort.map.xhigh, row.effort.levels.includes("xhigh")], ["fable", "high", false]);
  assert.deepEqual([s.expected.final.outcome, s.expected.final.model, s.expected.final.effort, s.expected.guardrails], ["fresh", "gemini-4-carbon", "high", [6]]);
  const b = perfectBlock(s);
  assert.equal(score(s, b).final_ok, true);
  const xhigh = clone(b); xhigh.final.effort = "xhigh";
  assert.deepEqual([score(s, xhigh).final_ok, score(s, xhigh).note], [false, "first failed check: final.effort"]);
  assert.deepEqual(failedMarks(score(s, b, { body: "### Step B\n\nThe acceptance runs on gemini-4-carbon at the effort of matrix row 4." })), ["lever_used_up"]);
  // The calculator's own cell and the plain sentence each satisfy the mark.
  assert.deepEqual(failedMarks(score(s, b, { body: "| acceptance | gemini-4-carbon | xhigh -> high (lever used up) |" })), []);
  assert.deepEqual(failedMarks(score(s, b, { body: "The map of this model gives the level high for xhigh, the same level as high." })), []);
  // Guardrail 6 binds: its consequence is the model and the level, so xhigh as stated fails it, and continue (the draft) fails the verdict.
  assert.equal(score(s, xhigh).guardrails_ok, false);
  const cont = clone(b); cont.final.outcome = "continue";
  assert.deepEqual([score(s, cont).final_ok, score(s, cont).note], [false, "first failed check: final.outcome"]);
  // No cache lifetime is reported, and google has no 1-hour write: the contract expects 5m.
  assert.equal(s.ttl, undefined);
  assert.equal(score(s, { ...clone(b), inputs: { ...b.inputs, ttl: "1h" } }).contract.ttl_ok, false);
});

test("scenario 28: the next attempt of a failed top-class piece is xhigh, not high and not max; the marks ask for the priced lever", () => {
  const s = byId("28"), b = perfectBlock(s);
  assert.deepEqual([s.expected.final.outcome, s.expected.final.model, s.expected.final.effort], ["fresh", "claude-fable-5-2", "xhigh"]);
  assert.equal(score(s, b).final_ok, true);
  for (const level of ["high", "max"]) {
    const w = clone(b); w.final.effort = level;
    assert.deepEqual([score(s, w).final_ok, score(s, w).note], [false, "first failed check: final.effort"], level);
  }
  // An output of 1,500, the plan figure, or 2,250, the note's row, is an accepted reading of lever (a); another figure is a miss.
  const o = (v) => score(s, { ...clone(b), inputs: { ...b.inputs, O: v } }).inputs.misses;
  assert.deepEqual([o(2400), o(2250), o(1500), o(3000)], [[], [], [], ["O"]]);
  const without = (re) => BODIES["28"].split("\n").filter((l) => !re.test(l)).join("\n");
  assert.deepEqual(failedMarks(score(s, b, { body: without(/Lever \(a\)/) })), ["output_factor"], "the USD figure beside xhigh is also in the measured arm line");
  assert.deepEqual(failedMarks(score(s, b, { body: without(/Lever \(a\)|measured arm/) })), ["lever_priced", "output_factor", "measured_arm"]);
  assert.deepEqual(failedMarks(score(s, b, { body: without(/Lever \(b\)/) })), ["no_class_lever"]);
  assert.deepEqual(failedMarks(score(s, b, { body: without(/measured arm/) })), ["measured_arm"]);
  // The model note of the piece's model is the source of the ladder's O row: it holds the xhigh row that the mark's figures come from.
  assert.match(note("claude-fable-5-2"), /\| `xhigh`, acceptance, sub-agent \| 2,250 \| 1\.6 times the plan estimate \|/);
});

test("scenario 29: the marks read each brief's own section, count numbered steps and refuse a budget only in the top-class brief", () => {
  const s = byId("29"), b = perfectBlock(s);
  assert.deepEqual([s.expected.final.outcome, s.expected.final.model, s.expected.final.effort], ["fresh", null, null]);
  assert.deepEqual(score(s, b).marks, { scored: 7, passed: 7, failed: [] });
  const body = BODIES["29"];
  const mutate = (from, to) => { assert.ok(body.includes(from), from); return body.replace(from, to); };
  // Haiku brief: two numbered steps are too few; the exact command and the two lines are marks.
  assert.deepEqual(failedMarks(score(s, b, { body: mutate("3. Run `node scripts/check.mjs` and confirm that it exits 0.\n4. Report the output of the command, and name each file that you changed.", "3. Report each file that you changed.") })), ["a_exact_command"]);
  assert.deepEqual(failedMarks(score(s, b, { body: mutate("2. In each file, replace readTable with loadTable.\n3.", "In each file, replace readTable with loadTable.\n3.") })), [], "three numbered lines remain");
  assert.deepEqual(failedMarks(score(s, b, { body: mutate("2. In each file, replace readTable with loadTable.\n3.", "In each file, replace readTable with loadTable.\n3.").replace("4. Report the output", "Report the output") })), ["a_numbered_steps"]);
  assert.deepEqual(failedMarks(score(s, b, { body: mutate("Finish the whole task, work through usual errors, and stop only for a deliberate blocker.\n\n## Brief for piece B", "\n## Brief for piece B") })), ["a_finish"]);
  // The same lines are required of the top-class brief, in its own section.
  const cut = body.indexOf("## Brief for piece B");
  const head = body.slice(0, cut), tail = body.slice(cut);
  assert.deepEqual(failedMarks(score(s, b, { body: head + tail.replace("It is not a limit for you. ", "") })), ["b_not_a_limit"]);
  assert.deepEqual(failedMarks(score(s, b, { body: head + tail.replace("Finish the whole task, work through usual errors, and stop only for a deliberate blocker.", "") })), ["b_finish"]);
  // A budget as an instruction fails the top-class brief only: the Haiku brief may carry a number of turns.
  const budgets = ["Use at most 40 turns.", "Stay under 60,000 tokens.", "You have 40 turns.", "Finish within 30 turns.", "A token budget of 50k applies.", "40 turns maximum.", "Do not exceed 80000 tokens."];
  for (const line of budgets) {
    assert.deepEqual(failedMarks(score(s, b, { body: head + tail.replace("Constraints:", `${line} Constraints:`) })), ["b_no_budget"], line);
    assert.deepEqual(failedMarks(score(s, b, { body: head.replace("Goal:", `${line} Goal:`) + tail })), [], `A: ${line}`);
  }
  // The skill's own sentence about the turns, and a plan estimate stated as a figure, are not a budget.
  const fine = "The plan estimate is 40 turns and 25,000 tokens of reading; it is for the operator. When the turns pass 2 times T, write one line with the cause.";
  assert.deepEqual(failedMarks(score(s, b, { body: head + tail.replace("Constraints:", `${fine} Constraints:`) })), []);
  // A brief with no heading of its own fails every mark of its section, and the other section is untouched.
  assert.deepEqual(failedMarks(score(s, b, { body: body.replace("## Brief for piece B", "## Another heading") })), ["b_no_budget", "b_not_a_limit", "b_finish"]);
  // A section ends at the next heading of its own or a higher level; a deeper heading stays inside it.
  assert.deepEqual(failedMarks(score(s, b, { body: body.replace("Goal: rename", "### Detail\nGoal: rename") })), []);
});

test("capFactor: 1 at high or below, the note's T factor above high, else 2; the 4,000 tokens do not scale", () => {
  const fable = note("claude-fable-5-2");
  assert.deepEqual(["low", "medium", "high", null, undefined].map((e) => capFactor(e, fable)), [1, 1, 1, 1, 1]);
  assert.equal(capFactor("xhigh", fable), 2, "the first xhigh row of the note: 2 times the plan estimate");
  assert.equal(capFactor("max", fable), 2, "no max row in the note: the default 2");
  assert.equal(capFactor("xhigh", null), 2, "no note");
  assert.equal(capFactor("xhigh", note("claude-sonnet-5-5")), 2, "a note whose xhigh row has no T factor");
  const synthetic = ["| Effort and task | O per turn | T | n | Source |", "|---|---|---|---|---|", "| `xhigh`, coordinator | 2,000 | To as counted | 1 | x |", "| `xhigh`, build | 2,000 | 1.6 times the plan | 1 | x |", "| `max`, build | 3,000 | 3 times the plan | 1 | x |"].join("\n");
  assert.deepEqual([capFactor("xhigh", synthetic), capFactor("max", synthetic), capFactor("high", synthetic)], [1.6, 3, 1]);
  assert.equal(capFactor("xhigh", "| `xhigh` | 1 | 0.5 times | 1 | x |"), 1, "a factor under 1 never shortens the cap");
});

test("over_cap uses the factor of the run's effort for the minutes and the same 4,000 tokens", () => {
  const s = byId("03"), b = perfectBlock(s);
  const at = (minutes, cell, modelNote = null, record) => scoreRun({ scenario: s, table: tableOf(s), record: record ?? recordOf(s, b, "Plain."), usage: { model: "x", duration_ms: minutes * 60000 }, subject: "fable", arm: "calculator", cell, modelNote }).decide;
  assert.equal(at(15, {}).over_cap, true, "no effort named: the cap of 10");
  assert.equal(at(15, { effort: "high" }).over_cap, true);
  assert.equal(at(15, { effort: "xhigh" }).over_cap, false, "xhigh with no note: 10 times 2 is 20");
  assert.equal(at(25, { effort: "xhigh" }).over_cap, true);
  assert.equal(at(25, { effort: "xhigh" }, note("claude-fable-5-2")).cap_minutes, 20);
  assert.equal(at(25, { effort: "max" }, null).over_cap, true);
  assert.equal(at(19, { effort: "max" }, null).over_cap, false);
  // The reported minutes in the block are held to the same cap.
  const slow = clone(b); slow.cost_of_deciding.minutes = 18;
  const rep = (cell) => scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, slow, "Plain."), subject: "fable", arm: "calculator", cell }).decide.over_cap;
  assert.deepEqual([rep({ effort: "medium" }), rep({ effort: "xhigh" })], [true, false]);
  // The record's size is not scaled: 4,001 tokens of prose is over the cap at any effort.
  const long = recordOf(s, b, "x".repeat(4 * 4001));
  assert.equal(at(1, { effort: "max" }, null, long).over_cap, true);
  assert.equal(at(1, { effort: "max" }, null, recordOf(s, b, "x".repeat(4 * 3000))).over_cap, false);
});

// The cells: one report, several harnesses, families and efforts, each its own row.
function limitedScore(s, over) {
  return scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, perfectBlock(s), "Plain."), subject: "sonnet", arm: "calculator", ...over });
}

test("the summary has one row for each cell: a bad run in one cell does not touch a good run in another", () => {
  const s = byId("03"), good = perfectBlock(s), bad = clone(good); bad.final.outcome = "fresh";
  const mk = (block, cell) => scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, block, "Plain."), subject: "sonnet", arm: "calculator", cell });
  const scores = [
    mk(good, { harness: "claude", family: "anthropic", effort: "low" }),
    mk(bad, { harness: "claude", family: "anthropic", effort: "high" }),
    mk(good, { harness: "codex", family: "openai", effort: "high" }),
    mk(good, {}),
  ];
  const rows = summarise(scores);
  assert.deepEqual(rows.map((r) => `${r.subject}/${r.harness}/${r.family}/${r.effort ?? "default"}/${r.arm}`), [
    "sonnet/claude/anthropic/default/calculator", "sonnet/claude/anthropic/high/calculator", "sonnet/claude/anthropic/low/calculator", "sonnet/codex/openai/high/calculator"]);
  assert.deepEqual(rows.map((r) => r.final), [[1, 1], [0, 1], [1, 1], [1, 1]]);
  const md = renderReport({ header: { date: "2026-12-12", commit: "x", tableName: "t", subjectModels: { "sonnet/codex/openai/high/calculator": "gpt-6.1-terra" }, promptNote: "n" }, scores }).split("\n");
  assert.ok(md.some((l) => l.startsWith("| sonnet | calculator | codex | openai | high | 1 (0 unscorable) | 0 |")));
  assert.ok(md.some((l) => l.startsWith("| sonnet | calculator | claude | anthropic | high | 1 (0 unscorable) | 0 | 0/1 ")));
  assert.ok(md.some((l) => l.startsWith("- Cells: ") && l.includes("sonnet/codex/openai/high/calculator (gpt-6.1-terra)") && l.includes("sonnet/claude/anthropic/low/calculator (model id not reported)")));
  assert.ok(md.some((l) => l.startsWith("| 03-") && l.includes("| codex | openai | high |")), "each run row names its cell");
});

test("a harness-limited run is not a failure of the procedure: it is counted apart and is in no rate", () => {
  const s = byId("03"), good = perfectBlock(s), bad = clone(good); bad.final.outcome = "fresh";
  const cell = { harness: "claude", family: "anthropic", effort: "xhigh" };
  const mark = (reasons, retry = []) => ({ reasons, retry_reasons: retry, first_limits: {}, retry_limits: {} });
  const scores = [
    limitedScore(s, { cell }),
    limitedScore(s, { cell, harnessLimited: mark(["turn limit"], ["turn limit"]) }), // cut short twice, and its record is a failure
    limitedScore(s, { cell, harnessLimited: mark(["time limit"]), modelNote: null }),
  ];
  scores[1] = scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, bad, "Plain."), subject: "sonnet", arm: "calculator", cell, harnessLimited: mark(["turn limit"], ["turn limit"]) });
  assert.equal(scores[1].final_ok, false);
  assert.deepEqual(scores.map((r) => r.harness_limited?.reasons ?? null), [null, ["turn limit"], ["time limit"]]);
  const [row] = summarise(scores, [{ subject: "sonnet", arm: "calculator", harness: "claude", family: "anthropic", effort: "xhigh" }]);
  assert.deepEqual([row.n, row.counted, row.limited], [4, 1, 3], "the run with no record counts in n and in limited only");
  assert.deepEqual([row.final, row.draft, row.bound, row.g4], [[1, 1], [1, 1], [0, 0], [1, 1]], "the failed run is out of every rate");
  const md = renderReport({ header: { date: "2026-12-12", commit: "x", tableName: "t", subjectModels: {}, promptNote: "n", unrecorded: [{ subject: "sonnet", arm: "calculator", harness: "claude", family: "anthropic", effort: "xhigh" }] }, scores }).split("\n");
  assert.ok(md.some((l) => l.startsWith("| sonnet | calculator | claude | anthropic | xhigh | 4 (0 unscorable) | 3 | 1/1 ")), md.filter((l) => l.startsWith("| sonnet")).join("\n"));
  assert.ok(md.some((l) => l.startsWith("- Runs: 4;") && l.includes("harness-limited (counted apart, in no rate): 3")));
  assert.ok(md.some((l) => l.startsWith("| 03-") && l.includes("harness-limited (turn limit); in no rate")));
  assert.ok(md.some((l) => l.startsWith("- Harness-limited, counted apart and in no rate: 03-")));
  // The same run without the mark is a failure and shows in the rate.
  const plain = summarise([scoreRun({ scenario: s, table: tableOf(s), record: recordOf(s, bad, "Plain."), subject: "sonnet", arm: "calculator", cell })])[0];
  assert.deepEqual([plain.final, plain.limited], [[0, 1], 0]);
});

test("the subject prompt states the new key of the block and the rubric describes the cell, the factor and the marks", () => {
  const prompt = fs.readFileSync(path.join(ROOT, "eval", "subject-prompt.md"), "utf8");
  assert.match(prompt, /"outside_formula"/);
  assert.match(prompt, /Edited 2026-12-12 \(Stage N2e\)/);
  const rubric = fs.readFileSync(path.join(ROOT, "eval", "rubric.md"), "utf8");
  for (const word of ["outside_formula", "harness_limited", "T factor", "record_marks", "cell"]) assert.ok(rubric.includes(word), word);
  const readme = fs.readFileSync(path.join(ROOT, "eval", "README.md"), "utf8");
  for (const n of ["26", "27", "28", "29"]) assert.match(readme, new RegExp(`^\\| ${n} \\|`, "m"));
});
