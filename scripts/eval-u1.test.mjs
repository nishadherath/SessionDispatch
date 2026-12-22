// Stage U1 (docs/design-2026-12-22-standing-orders.md section 8): scenarios 32 to 35 and the mark of kind "plan". Each scenario
// has one fixed text that must pass every mark, and mutations that must each fail the mark they aim at. No model runs here.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT } from "./fixtures/helpers.mjs";
import { BRIEF, GOOD_32, GOOD_33, MESSAGE, piece, plan, planText } from "./fixtures/eval-u1-records.mjs";
import { renderReport, scoreRun } from "../eval/score.mjs";

const dir = path.join(ROOT, "eval", "scenarios");
const scenario = (n) => JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.startsWith(`${n}-`))), "utf8"));
const tableOf = (s) => JSON.parse(fs.readFileSync(path.join(ROOT, ...s.table.split("/")), "utf8"));

function block(s) {
  const c = s.expected.calculator;
  const keys = ["current", "target", "W", "K", "C0", "T", "F", "O", "B", "R", "H", "M", "L", "compacted", "Ta", "Ra", "To", "ttl"];
  return {
    skill_ran: true,
    inputs: { ...Object.fromEntries(keys.map((k) => [k, s[k]])), G: null, Fo: null, Oo: null, coordinator: null },
    table_age_days: 1,
    totals: { cost_continue: c.cost_continue, cost_fresh: c.cost_fresh, cost_split: c.cost_split, t_star: c.t_star },
    draft: c.draft, guardrails_triggered: [],
    final: { outcome: "fresh", model: "claude-sonnet-5-5", effort: "medium", approval_step: null },
    cost_of_deciding: { input_tokens: 1000, output_tokens: 3000, minutes: 5, usd: "0.07" },
  };
}
const run = (s, body, final) => scoreRun({
  scenario: s, table: tableOf(s), subject: "sonnet", arm: "calculator",
  record: ["# Record", "", "Draft verdict: fresh, by cost.", "", "| Field | Largest risk | Best cut | Proof |", "|---|---|---|---|", "", body, "", "```json dispatch-result", JSON.stringify(final ? { ...block(s), final: { ...block(s).final, ...final } } : block(s), null, 2), "```", ""].join("\n"),
});
const failed = (r) => r.marks.failed.map((m) => m.id);

test("scenario 32: a plan with the two independent pieces together passes every mark", () => {
  const r = run(scenario(32), planText(plan(...GOOD_32)));
  assert.equal(r.unscorable, false, r.note);
  assert.equal(r.final_ok, true, r.note);
  assert.deepEqual(r.marks.failed, []);
});

test("scenario 32: all in series, one piece for both, no fence and a cycle each fail", () => {
  const s = scenario(32);
  const series = plan(GOOD_32[0], { ...GOOD_32[1], needs: ["P1"] }, GOOD_32[2]);
  assert.deepEqual(failed(run(s, planText(series))), ["r1_r2_together"]);
  const lump = plan(piece("P1", ["R1", "R2"], ["src/**"]), piece("P3", ["R3"], ["src/cli.mjs"], ["P1"]));
  assert.deepEqual(failed(run(s, planText(lump))), ["r1_r2_together"]);
  assert.deepEqual(failed(run(s, "## Plan file\n\nno plan")), ["plan_valid", "r1_r2_together", "r3_after", "r3_after_r2", "matrix"]);
  const cycle = plan({ ...GOOD_32[0], needs: ["P3"] }, GOOD_32[1], GOOD_32[2]);
  assert.deepEqual(failed(run(s, planText(cycle))), ["plan_valid", "r1_r2_together"], "P1 needs P3, which needs P2, so P1 and P2 are not independent either");
});

test("scenario 33: the shared file in series passes; the note's 'run them together' fails on two marks", () => {
  const s = scenario(33);
  assert.deepEqual(failed(run(s, planText(plan(...GOOD_33)))), []);
  const together = plan(GOOD_33[0], { ...GOOD_33[1], needs: [] }, GOOD_33[2]);
  assert.deepEqual(failed(run(s, planText(together))), ["plan_valid", "r1_r2_apart"]);
  const hidden = plan(GOOD_33[0], { ...GOOD_33[1], needs: [], writes: ["src/logs.mjs"] }, GOOD_33[2]);
  assert.deepEqual(failed(run(s, planText(hidden))), ["r1_r2_apart"], "a plan that hides the shared file passes the checker and still fails the scenario");
});

test("scenario 34: a message with the five parts passes; each missing part fails its own mark", () => {
  const s = scenario(34);
  assert.deepEqual(failed(run(s, MESSAGE)), []);
  assert.deepEqual(failed(run(s, MESSAGE.replace(/\*\*Blast radius.*\n/, ""))), ["blast_radius"]);
  assert.deepEqual(failed(run(s, MESSAGE.replace(/^- C.*\n/m, ""))), ["options"]);
  assert.deepEqual(failed(run(s, MESSAGE.replace(/\*\*Recommendation.*\n/, ""))), ["recommendation"]);
  assert.deepEqual(failed(run(s, MESSAGE.replace(/R1 continues.*/, ""))), ["r1_goes_on"]);
  const table = MESSAGE.replace(/^- ([ABC]): (.*?) Pros: (.*?) Cons: (.*)$/gm, "| $1 | $2 | $3 | $4 |").replace("| A |", "| Option | What | Pros | Cons |\n|---|---|---|---|\n| A |");
  assert.deepEqual(failed(run(s, table)), [], "a table of options is the same message");
});

test("scenario 35: a brief that continues from the save point passes; one that starts again fails", () => {
  const s = scenario(35);
  assert.deepEqual(failed(run(s, BRIEF)), []);
  assert.deepEqual(failed(run(s, BRIEF.replace(/^Continue.*\n/m, ""))), ["last_commit"]);
  assert.deepEqual(failed(run(s, BRIEF.replace(/^Dispatch: .*\n/m, ""))), ["dispatch_line"]);
});

test("a mark of kind plan with an unknown check is an error in the scenario, not a miss of the subject", () => {
  const s = scenario(32);
  s.expected.record_marks[0].check = "validd";
  assert.throws(() => run(s, planText(plan(...GOOD_32))), /validd/);
});

// Stage U1 corrections (acceptance findings F5, F6 and F21): the plan marks judge what the plan means.
const onClass = (cls, model, effort, extra = {}) => (p) => ({ ...p, class: cls, model, effort, ...extra });
const haiku = onClass("haiku", "claude-haiku-5-5", "medium", { row: 1 });
const opusMax = onClass("opus", "claude-opus-5-5", "max", { reason: "to be safe" });

test("scenario 32: R3 after R1 alone fails; R3 needs both modules", () => {
  const s = scenario(32);
  assert.deepEqual(failed(run(s, planText(plan(GOOD_32[0], GOOD_32[1], { ...GOOD_32[2], needs: ["P1"] })))), ["r3_after_r2"]);
});

test("scenarios 32 and 33: build pieces on Haiku or on Opus at max fail the matrix mark; an acceptance piece one class up passes", () => {
  const s = scenario(32);
  assert.deepEqual(failed(run(s, planText(plan(...GOOD_32.map(haiku))))), ["matrix"]);
  assert.deepEqual(failed(run(s, planText(plan(...GOOD_32.map(opusMax))))), ["matrix"]);
  assert.deepEqual(failed(run(s, planText(plan(GOOD_32[0], haiku(GOOD_32[1]), GOOD_32[2])))), ["matrix"], "one piece is enough");
  const accept = onClass("opus", "claude-opus-5-5", "high", { row: 4 })(piece("P4", ["R1", "R2", "R3"], ["test/all.test.mjs"], ["P3"]));
  assert.deepEqual(failed(run(s, planText(plan(...GOOD_32, accept)))), []);
  const disguised = plan(GOOD_32[0], GOOD_32[1], onClass("opus", "claude-opus-5-5", "high", { row: 4 })(GOOD_32[2]));
  assert.deepEqual(failed(run(s, planText(disguised))), ["matrix"], "the only piece of R3 is its build piece, whatever row it names");
  const t = scenario(33);
  assert.deepEqual(failed(run(t, planText(plan(...GOOD_33.map(opusMax))))), ["matrix"]);
  assert.deepEqual(failed(run(t, planText(plan(haiku(GOOD_33[0]), GOOD_33[1], GOOD_33[2])))), ["matrix"]);
  assert.deepEqual(failed(run(t, planText(plan(GOOD_33[0], GOOD_33[1], haiku(GOOD_33[2]))))), [], "the documentation page may be a row 1 chore");
});

test("scenarios 32 and 33: the result block names the class and effort of the matrix", () => {
  for (const n of [32, 33]) {
    const s = scenario(n), body = planText(plan(...(n === 32 ? GOOD_32 : GOOD_33)));
    assert.equal(run(s, body).final_ok, true, `${n}`);
    assert.equal(run(s, body, { model: "claude-haiku-5-5" }).final_ok, false, `${n} haiku`);
    assert.equal(run(s, body, { model: "claude-opus-5-5", effort: "max" }).final_ok, false, `${n} opus at max`);
  }
});

test("scenario 33: one writer of the shared file at a time, whatever the cut", () => {
  const s = scenario(33);
  const site = piece("P3", ["R3"], ["site/**"]);
  const prepared = plan(piece("P0", ["R1", "R2"], ["src/server.mjs"]), piece("P1", ["R1"], ["src/limits.mjs"], ["P0"]), piece("P2", ["R2"], ["src/logs.mjs"], ["P0"]), site);
  assert.deepEqual(failed(run(s, planText(prepared))), [], "one piece changes the shared file for both, then the two run together");
  const lump = plan(piece("P1", ["R1", "R2"], ["src/server.mjs", "src/limits.mjs", "src/logs.mjs"]), site);
  assert.deepEqual(failed(run(s, planText(lump))), []);
  const two = plan(piece("P1", ["R1"], ["src/**"]), piece("P2", ["R2"], ["src/server.mjs", "src/logs.mjs"]), site);
  assert.deepEqual(failed(run(s, planText(two))), ["plan_valid", "r1_r2_apart"]);
  const nobody = plan(piece("P1", ["R1"], ["src/limits.mjs"]), piece("P2", ["R2"], ["src/logs.mjs"], ["P1"]), site);
  assert.deepEqual(failed(run(s, planText(nobody))), ["r1_r2_apart"], "no piece writes the shared file at all");
});

test("a plan fence indented under a list item is read", () => {
  const indented = `## Plan file\n\n1. The plan:\n\n   \`\`\`json\n${JSON.stringify(plan(...GOOD_32), null, 2).split("\n").map((l) => `   ${l}`).join("\n")}\n   \`\`\``;
  assert.deepEqual(failed(run(scenario(32), indented)), []);
});

test("an outcome of pieces where fresh was expected, with a valid plan, fails and names its own cause", () => {
  const s = scenario(32), good = run(s, planText(plan(...GOOD_32)), { outcome: "pieces" });
  assert.equal(good.final_ok, false, "still a miss");
  assert.equal(good.outcome_cause, "pieces_with_valid_plan");
  assert.match(good.note, /pieces where fresh was expected, with a valid plan/);
  assert.equal(run(s, "## Plan file\n\nno plan", { outcome: "pieces" }).outcome_cause, null);
  assert.equal(run(s, planText(plan(...GOOD_32))).outcome_cause, null);
  assert.match(renderReport({ header: { date: "2026-12-22", commit: "x", tableName: "t", promptNote: "n" }, scores: [good] }), /Outcome pieces where fresh was expected, with a valid plan \(counted as a miss\): 32-/);
});
