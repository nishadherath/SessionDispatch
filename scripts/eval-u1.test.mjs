// Stage U1 (docs/design-2026-12-22-standing-orders.md section 8): scenarios 32 to 35 and the mark of kind "plan". Each scenario
// has one fixed text that must pass every mark, and mutations that must each fail the mark they aim at. No model runs here.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT } from "./fixtures/helpers.mjs";
import { scoreRun } from "../eval/score.mjs";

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
const run = (s, body) => scoreRun({
  scenario: s, table: tableOf(s), subject: "sonnet", arm: "calculator",
  record: ["# Record", "", "Draft verdict: fresh, by cost.", "", "| Field | Largest risk | Best cut | Proof |", "|---|---|---|---|", "", body, "", "```json dispatch-result", JSON.stringify(block(s), null, 2), "```", ""].join("\n"),
});
const failed = (r) => r.marks.failed.map((m) => m.id);

const piece = (id, covers, writes, needs = []) => ({
  id, title: id, row: 2, class: "sonnet", model: "claude-sonnet-5-5", effort: "medium", covers, needs, writes, uses: [],
  oracle: "node --test", savepoints: ["the failing test", "the oracle passes"], branch: `claude/stage-9-${id.toLowerCase()}`, turns: 20,
  outward: [], approval: null, reason: null, state: "todo", restarts: 0,
});
const plan = (...pieces) => ({
  schema: 1, task: "the stage", created: "2026-12-14", repository: true, integration_branch: "claude/stage-9",
  panel: ["parsing", "testing", "release"].map((field) => ({ field, risk: "a risk", split: "a cut", proof: "a test" })),
  requirements: ["R1", "R2", "R3"].map((id) => ({ id, text: `requirement ${id}` })), pieces, reports: { interval_minutes: 15, timer: true },
});
const planText = (p) => `## Plan file\n\n\`\`\`json\n${JSON.stringify(p, null, 2)}\n\`\`\``;

const GOOD_32 = [piece("P1", ["R1"], ["src/export/**"]), piece("P2", ["R2"], ["src/report/**"]), piece("P3", ["R3"], ["src/cli.mjs"], ["P1", "P2"])];
const GOOD_33 = [piece("P1", ["R1"], ["src/server.mjs", "src/limits.mjs"]), piece("P2", ["R2"], ["src/server.mjs", "src/logs.mjs"], ["P1"]), piece("P3", ["R3"], ["site/**"])];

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
  assert.deepEqual(failed(run(s, "## Plan file\n\nno plan")), ["plan_valid", "r1_r2_together", "r3_after"]);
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

const MESSAGE = `## Message to the operator

**Decision:** what to do with the folder of the old index format.
**Blast radius:** 3 of 41 customers lose their exports if it is deleted.

- A: delete it now. Pros: no more work. Cons: it cannot be undone.
- B: convert it first. Pros: no loss. Cons: about 15 turns.
- C: keep it for one release. Pros: no risk. Cons: old code stays.

**Recommendation:** B, because it removes the folder with no loss.

R1 continues now; it does not depend on this.`;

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

const BRIEF = `## Restart brief

Dispatch: docs/dispatch/2026-12-14-import.plan.json piece P2
Branch: claude/stage-9-p2, from 4be1c07. You are its only writer.
Continue: read the last commit of the branch (91ac2d0), its trailers and its diff first.
Oracle: node --test src/import.test.mjs
End each save point's message with Dispatch-Piece, Dispatch-State: running and Dispatch-Next.`;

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
