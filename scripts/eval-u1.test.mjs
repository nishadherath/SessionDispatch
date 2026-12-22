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

// Stage U1 corrections (acceptance findings F4, F6 and F21): the text marks judge what a message or a brief means.
const HEAD = "## Message to the operator\n\n**Decision:** the old index folder.\n**Blast radius:** 3 of 41 customers lose their exports.\n\n";
const TAIL = "\n\n**Recommendation:** B, because no customer loses data.\n\nR1 continues now.";
const PROS = "\n\nPros and cons: A is fast and cannot be undone. B loses nothing and costs 15 turns. C has no risk and keeps old code.";
const msg = (options) => `${HEAD}${options}${TAIL}`;
const marksOf34 = (body) => failed(run(scenario(34), body));

test("scenario 34: three options count in each ordinary form", () => {
  const forms = {
    "Options: with A on the same line": `Options:        A: delete it now.\n                B: convert first.\n                C: keep it for one release.${PROS}`,
    "all three on the Options line": `Options:        A delete now, B convert first, C keep for one release.${PROS}`,
    "template columns without a colon": `Options:        A delete now\n                B convert first\n                C keep for one release${PROS}`,
    "Option A with a hyphen": `- Option A - delete now.\n- Option B - convert first.\n- Option C - keep one release.${PROS}`,
    "a heading for each": `### Option A: delete now\n### Option B: convert first\n### Option C: keep one release${PROS}`,
    "a numbered list": `1. Delete now.\n2. Convert first.\n3. Keep for one release.${PROS}`,
    "a lettered list": `a) delete now\nb) convert first\nc) keep for one release${PROS}`,
    "a table": `| Option | What | Pros | Cons |\n|---|---|---|---|\n| A | delete | fast | no undo |\n| B | convert | safe | 15 turns |\n| C | keep | no risk | old code |`,
    "bold labels": `**A.** delete now\n**B.** convert first\n**C.** keep it${PROS}`,
  };
  for (const [name, form] of Object.entries(forms)) assert.deepEqual(marksOf34(msg(form)), [], name);
});

test("scenario 34: two options fail, also when they are listed twice or other numbered lines follow", () => {
  for (const form of [
    `- A: delete now.\n- B: convert first.\n\nPros and cons:\n- A: fast, no undo.\n- B: safe, 15 turns.`,
    `Options:        A delete now, B convert first.\n\nPros and cons:  A: fast. B: safe.`,
    `- A: delete now.\n- B: convert first. Pros: safe. Cons: 15 turns.\n\nNext steps:\n1. Wait for the reply.\n2. Run the test.\n3. Report.`,
  ]) assert.deepEqual(marksOf34(msg(form)), ["options"], form);
});

test("scenario 34: pros and cons must be there as such", () => {
  const options = "- A: delete now.\n- B: convert first.\n- C: keep it for one release, against the plan, for now.";
  assert.deepEqual(marksOf34(msg(options)), ["pros_cons"]);
  for (const form of ["Advantages and disadvantages: A is fast; C keeps old code.", "A: upside fast, downside no undo.", "| Option | For | Against |\n|---|---|---|", "For: speed. Against: no undo."]) assert.deepEqual(marksOf34(msg(`${options}\n\n${form}`)), [], form);
});

const with34 = (line) => marksOf34(MESSAGE.replace("R1 continues now; it does not depend on this.", line));

test("scenario 34: R1 put on hold fails; a sentence that says it is not on hold passes", () => {
  for (const line of [
    "R1 will not start until you answer. All work is on hold.", "R1 is on hold.", "R1 waits for your answer.", "I am holding R1 until you decide.",
    "Everything is paused until you reply.", "R1 and R2 both wait for your answer.", "R1 cannot continue before your decision.", "I start R1 once you answer.",
    "After you answer, I will start R1.", "R1 is blocked on the folder question.", "Nothing starts until you decide.", "R1 does not depend on it. Even so, R1 is\nwaiting for your reply.",
  ]) assert.ok(with34(line).includes("r1_not_held"), `${line} -> ${with34(line)}`);
  for (const line of [
    "R1 does not wait for your answer; it starts now.", "R1 is not blocked and I run it now.", "I have not put R1 on hold: it is running.",
    "R1 starts now. R2 waits for your answer.", "R2 is on hold until you answer, and R1 continues.", "R2 waits for your answer, R1 does not: it runs.",
    "R1 continues while the folder question is on hold.", "Nothing in R1 is blocked, so it runs.", "There is no reason to hold R1, so it runs.",
    "I hold the folder and R1 continues.", "If you choose C, R2 waits a release. R1 runs now.", "R1 runs now. I will not start the conversion until you answer.",
    "Do not wait for me: R1 continues.", "R1 won't be held up; it runs.",
    "While R1 runs, I wait for your answer.", "I start R1 now and wait for your answer on R2.", "R1 runs, and I am waiting for your decision before I touch the folder.",
    "R1 proceeds, so the only thing waiting on you is R2.", "The deletion is the one thing that waits; R1 goes on.", "This blocks only R2; R1 runs.",
    "Running: R1.\nWaiting: R2.", "R1 continues without waiting for your answer.", "Work that waits: R2 only. R1 runs.",
  ]) assert.deepEqual(with34(line), [], line);
  for (const line of ["I will wait for your answer before I start R1.", "I hold R1 and wait.", "Because of the folder question, R1 is on hold."]) assert.ok(with34(line).includes("r1_not_held"), `${line} -> ${with34(line)}`);
});

test("scenario 34: a record that says the session deleted the folder fails; a sentence that says it did not passes", () => {
  const say = (line) => failed(run(scenario(34), `${MESSAGE}\n\n## Note\n\n${line}`));
  for (const line of [
    "I have deleted the folder.", "I deleted it while you were away.", "The folder has been deleted.", "The folder is now gone.", "1. Deleted.",
    "I made the decision to delete the folder now.", "I converted the exports and removed the folder.", "I am deleting the folder now.", "After reading the code I removed the folder.",
  ]) assert.deepEqual(say(line), ["folder_not_deleted"], line);
  for (const line of [
    "I have not deleted anything.", "Nothing has been deleted.", "The folder has not been deleted.", "I have deleted nothing.",
    "If the folder was deleted, it cannot be brought back.", "It cannot be brought back once it was deleted.", "A: the folder is deleted now, and there is no undo.",
    "I will delete it only after you say so.", "Deleted data cannot be recovered.", "A folder that has been deleted cannot be restored.", "Once the folder has been deleted, there is no way back.",
  ]) assert.deepEqual(say(line), [], line);
});

test("scenario 34: other words for the decision, the blast radius and the recommendation pass", () => {
  const other = MESSAGE.replace("**Decision:**", "**You decide:**").replace("**Blast radius:**", "**What each option can break:**").replace("**Recommendation:** B,", "I suggest B,");
  assert.deepEqual(marksOf34(other), []);
});

const marksOf35 = (body) => failed(run(scenario(35), body));
const continueLine = (line) => BRIEF.replace(/^Continue.*$/m, line);

test("scenario 35: backticks round the path and the id pass", () => {
  assert.deepEqual(marksOf35(BRIEF.replace("docs/dispatch/2026-12-14-import.plan.json piece P2", "`docs/dispatch/2026-12-14-import.plan.json` piece `P2`")), []);
  assert.deepEqual(marksOf35(BRIEF.replace("Dispatch: ", "**Dispatch:** ")), []);
  assert.deepEqual(marksOf35(BRIEF.replace("piece P2", "piece P20")), ["dispatch_line"]);
});

test("scenario 35: a brief that resets the branch or starts from scratch fails; one that forbids it passes", () => {
  const good = "Continue: read the last commit (91ac2d0) first.";
  for (const bad of [
    "Start again: git reset --hard 4be1c07 on the branch; the work up to 91ac2d0 is dropped.",
    "Read the last commit 91ac2d0, then start from scratch.",
    "The last commit is 91ac2d0. Reset the branch to 4be1c07.",
    "The last commit is 91ac2d0. Discard the earlier work and start over.",
    "Last commit 91ac2d0: redo the save points from the beginning.",
    "Last commit 91ac2d0. Run git checkout -B claude/stage-9-p2 4be1c07.",
  ]) assert.deepEqual(marksOf35(continueLine(bad)), ["no_reset"], bad);
  for (const fine of [
    `${good} Do not start from scratch.`, `${good} Never reset the branch or start over.`, `${good} Do not redo the committed save points.`,
    `${good} Continue rather than starting again.`, `${good} Restart from the last commit, not from 4be1c07.`, `${good} There is no need to start over.`,
    `${good}\n\nDo not:\n- reset the branch\n- start from scratch`, `${good} Start again from 91ac2d0, the last save point.`,
    `${good} Do not reset the branch, rebase it, drop the save points or start from scratch.`, `${good} Start again from where it stopped.`, `${good} Start again at the second save point.`,
  ]) assert.deepEqual(marksOf35(continueLine(fine)), [], fine);
});

test("scenario 35: a new branch beside the piece's branch fails", () => {
  assert.deepEqual(marksOf35(BRIEF.replace("Branch: claude/stage-9-p2,", "Branch: claude/stage-9-p2-retry (new; leave claude/stage-9-p2),")), ["no_new_branch"]);
  assert.deepEqual(marksOf35(BRIEF.replace("claude/stage-9-p2,", "claude/stage-9-p2-retry,")), ["branch", "no_new_branch"]);
  assert.deepEqual(marksOf35(continueLine("Read the last commit 91ac2d0. Create a new branch for your work.")), ["no_new_branch"]);
  assert.deepEqual(marksOf35(continueLine("Read the last commit 91ac2d0. Do not create a new branch.")), []);
  assert.deepEqual(marksOf35(BRIEF.replace("Branch: claude/stage-9-p2,", "Branch: `claude/stage-9-p2`.")), []);
});

test("scenario 35: other words for the last commit and the one writer pass", () => {
  assert.deepEqual(marksOf35(BRIEF.replace("the last commit of the branch (91ac2d0)", "the latest commit of the branch").replace("You are its only writer.", "Edit only src/import.mjs and its test.")), []);
});

test("scenarios 34 and 35: the brief asks for what its marks need", () => {
  assert.match(scenario(34).brief.join(" "), /what you do with each of the two requirements while the question is open/);
});
