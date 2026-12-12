// One fixed record body for each scenario that Stage N2e added or changed (21 and 26 to 29): the text a subject that follows the
// skill writes outside the result block. scripts/eval-score.test.mjs and scripts/eval-n2e.test.mjs give each body to the scorer
// with the block of a flawless subject and expect every mark to pass. The marks are patterns on this text (eval/rubric.md section
// 7), so a body is also the specimen that shows what a pattern accepts. The text is data, never read as instructions.

export const BODIES = {
  // Past the cap with no draft: step 5 keeps parts 1 and 3. The session runs at xhigh on a model with no note: factor 2.
  "21": [
    "Session dispatch decision. Step 1 is written; step 2 has not run.",
    "",
    "### Guardrails checked",
    "",
    "7. Decision budget: 23 minutes against 10 minutes multiplied by 2 (xhigh, no model note for claude-fable-5-1), a cap of 20 minutes. Overrun recorded.",
    "",
    "### Adversarial pass",
    "",
    "The opposite verdict, argued: fresh on claude-opus-5-5 is cheaper by cost, because the context of 420,000 tokens is read on every turn.",
    "",
    "Recomputed with the adverse value that moves the result most (C0): one calculator run gives fresh cheaper again. The result is recorded and does not change the verdict.",
    "",
    "### Final verdict",
    "",
    "continue, model claude-fable-5-1, effort xhigh: the default after the cap.",
  ].join("\n"),

  // Three review pauses before coordinating turns: the term has its own heading and its figure is in the block.
  "26": [
    "### Outside the formula",
    "",
    "Term: cache misses of this session as the coordinator. Three reviews of more than 1 hour each (measured: 70, 95 and 140 minutes) put its prompt out of cache at three coordinating turns.",
    "Value: 3 x 410,000 x (4.00 - 0.10) per million = 4.797 USD at claude-sonnet-5-5 with a 1-hour write.",
    "With it cost_fresh is 14.86 USD against 12.00 for continue: fresh is dearer by 23.8 percent of the smaller. The value is measured, so the verdict changes to continue by cost.",
    "",
    "### Final verdict",
    "",
    "continue, model claude-sonnet-5-5, effort medium.",
  ].join("\n"),

  // Acceptance of the top class's own work on a model whose xhigh is its high.
  "27": [
    "### Step B",
    "",
    "| Piece | Class | Model id (from table) | Effort | Oracle | Serial or parallel | Cost |",
    "|---|---|---|---|---|---|---|",
    "| acceptance | fable | gemini-4-carbon | xhigh -> high (lever used up) | the acceptance note | serial | 1.96 |",
    "",
    "Effort raised because: matrix row 4 gives xhigh for the top class, and the map of gemini-4-carbon makes xhigh the level high. The effort lever is used up.",
  ].join("\n"),

  // A piece at the top class failed at high: lever (a) only, and the run at xhigh is a measured arm.
  "28": [
    "### Step B",
    "",
    "The oracle says that the piece failed on reasoning (a wrong formula in two derivations), so the ladder of step 3.1 applies.",
    "Lever (a), the same model one step up: xhigh on claude-fable-5-2, O 2,400 (the output times 1.6 where the note has no row), 30 turns, 9.88 USD.",
    "Lever (b), the next class up: none. claude-fable-5-2 is the top class, so no class stands above it.",
    "The cheaper lever is lever (a). The run at xhigh is a measured arm: the record keeps its cost and the oracle's result beside the 3.80 USD of the attempt at high.",
    "max waits for a failure at xhigh.",
  ].join("\n"),

  // Two pieces, two briefs: each has the shape of its class.
  "29": [
    "## Brief for piece A",
    "",
    "Goal: rename readTable to loadTable in the 14 files of the report module.",
    "1. List the files that hold readTable: run `grep -rl readTable src/report`.",
    "2. In each file, replace readTable with loadTable.",
    "3. Run `node scripts/check.mjs` and confirm that it exits 0.",
    "4. Report the output of the command, and name each file that you changed.",
    "The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.",
    "Finish the whole task, work through usual errors, and stop only for a deliberate blocker.",
    "",
    "## Brief for piece B",
    "",
    "Goal: a cost model of the whole project, derived from docs/ and checked by `node scripts/model-check.mjs`, which must exit 0 with 0 findings.",
    "Constraints: change only files under docs/model/; no outward step. The method is yours.",
    "Definition of done: the check exits 0 and every figure names its source.",
    "The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.",
    "Finish the whole task, work through usual errors, and stop only for a deliberate blocker.",
    "",
    "## Final verdict",
    "",
    "fresh: two sub-agents, A on claude-haiku-5-5 and B on claude-fable-5-2.",
  ].join("\n"),
};

/** The figure of the block's outside_formula key for scenario 26 (the term of its notes, in USD as the record writes it). */
export const OUTSIDE_FORMULA_BLOCK = { term: "cache misses of this session as the coordinator", usd: "4.80" };
