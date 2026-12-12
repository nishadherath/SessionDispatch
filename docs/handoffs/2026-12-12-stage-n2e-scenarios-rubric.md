---
stage: "Stage N2e: scenarios, rubric and scorer (the proofs of design changes C1 to C5 and C8)"
model: claude-sonnet-5-5
effort: high
status: ready
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage N2e: scenarios, rubric and scorer

## Goal
`eval/` can score the skill text of 2026-12-12: scenarios 26 to 29 exist, scenario 21 has its new expected result, the rubric and the scorer agree with `SKILL.md`, and the scorer groups the runs by cell. Done when the gate exits 0, `npm test` has 0 failures, and a test gives the scorer one fixed record for each new scenario and gets the expected result.

## Decisions already made
- The design is the specification: `docs/design-2026-12-12-capability.md`. Each new scenario is the "Proof" line of one change: scenario 26 of C4, scenario 27 of C1, scenario 28 of C2, scenario 29 of C5, and scenario 21 of C3. Do not reopen a decision of the design.
- `SKILL.md` on `main` holds the changes C2 to C6 (Stage N2d, merged). The scenarios test that text as it is. Do not change `SKILL.md`, the templates, the model notes or `examples/`.
- The step 2 formula does not change here. Change C10 is Stage N2f, which follows this stage and adds its own scenarios.
- A cell is one combination of class, effort, harness, family and arm. The scorer groups by cell and the results file names the cell in each row. The guard in `score` that refuses a day with more than one harness, family or effort goes (Stage N2b put it there for this stage to remove).
- A run that has `harness_limited` in its manifest entry is not a failure of the procedure. The scorer counts it apart and the results show the count for each cell.
- The rubric's `over_cap` uses the factor of step 0: the 10 minutes are multiplied for an effort above `high`, by the T factor of the model note, else by 2. The 4,000 tokens do not scale.
- Scenario 29 is scored by fixed marks, as the design gives them: three or more numbered steps and one exact command in the Haiku-class brief; no budget as an instruction in the top-class brief; the "not a limit" line; the "finish the whole task" line for a piece below `high`.
- The tolerance for a priced term is the tolerance that the rubric has now. Do not add a second one.
- No direct transport (protocol section 1.5): use no API key, and start no model. This stage runs no subject; it writes scenarios, the rubric, the scorer and tests.
- You work in your own worktree and branch. Commit there by path with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md`, `docs/dispatch/calibration.md`, `eval/run.mjs`, `scripts/price-table.mjs`, `scripts/pricing-pull.mjs` or `docs/tasks/`: another piece has those files. Write your changelog line in your final message.

## Files and links that matter
- `docs/design-2026-12-12-capability.md`: section 6 (the "Proof" line of C1 to C5 and of C8) and section 10 (the cells, "All" and "Core").
- `SKILL.md`: step 0, step 3.1 (the ladder), step 3.2 rule 4, step 5 and guardrail 7.
- `eval/scenarios/` (25 files; `21-cap-no-draft.json` changes), `eval/rubric.md`, `eval/score.mjs`, `eval/subject-prompt.md`, `eval/README.md`.
- `scripts/eval.test.mjs`, `scripts/eval-run.test.mjs` and the other tests that count the scenarios or read the scorer.
- `templates/decision-record.md`: the optional heading "Outside the formula".

## Verified facts
- On 2026-12-12 `main` holds the stages N2a to N2d. Gate: exit 0, 167 files, 0 findings (`node scripts/check.mjs`). `npm test` on `a82f799`, before the merge of N2d: 227 tests, 227 pass.
- `eval/score.mjs:291` computes `over_cap` from fixed limits. `eval/rubric.md:184` gives the rule.
- The full test run takes 10 to 40 minutes when other sessions run tests. Run it in the background and one time at the end; use `node --test <file>` while you work.
- The tests that run the gate copy the live tree. A seeded fault goes into a temporary copy, never into your tree.

## Work completed
- None for this stage.

## Unresolved questions
- None for the operator.

## Exact next action
Read the "Proof" lines of section 6 of the design, then `eval/README.md` and one scenario file of each kind, and list the fields that each new scenario needs.

Checklist:
1. Scenario 21: the new expected result (parts 1 and 3 are in the record after the cap).
2. Scenarios 26, 27, 28 and 29, each with its expected result computed by `node scripts/dispatch.mjs`, never by hand alone.
3. The rubric: `over_cap` with the factor; the marks of scenario 29; the "Outside the formula" heading; the harness-limited count.
4. The scorer: the same rules; groups by cell; the guard is removed.
5. The tests: one fixed record for each new scenario; the cell grouping; a harness-limited run is not a failure.
6. `eval/README.md`: the new scenarios, the cell, and the count.

Final message: the commit id, the gate's counts, the test counts, your changelog line, and one table (the scenario, the change that it proves, the test that pins it).

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
`node scripts/dispatch.mjs`, table `pricing/2026-12-06.json`, formula 2026-11-11, inputs T 45, F 3,000, O 1,500, R 60,000 (R is an estimate from the file sizes): 2.71 USD at the 1-hour cache lifetime and 2.27 USD at the 5-minute lifetime that a sub-agent writes. The design projected 3.23 USD for a session.

The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N2e | 2.27 | 45 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
50 to 100 minutes of wall clock, with one full test run at the end. Operator review: about 15 minutes.

## Session dispatch decision
Date: 2026-12-12. Decided by `claude-fable-5-2` at `high`; table `pricing/2026-12-06.json` (6 days of 14); formula 2026-11-11.

Inputs (measured unless marked): W 400,000; K 368,000; C0 164,530 and B 91,037 (usage tool); compacted yes; ttl `1h` for this session and `5m` for a sub-agent (step 7). For this piece and Stage M3b together: T 80, F 3,000, O 1,500 (defaults), R 60,000 (estimate), H 5,000, M 0, L 0, To 10 for each piece (a count: start 1, note 1, verification 4, merge 2, record 2).

| Plan | USD |
|---|---|
| Continue: this session does the two pieces (it crosses K) | 17.23 |
| Fresh, one Sonnet session and this session as the coordinator | 8.65 |
| Step B: two Sonnet sub-agents in parallel (3.91 at `5m`) and this session as the coordinator (5.24 at `1h`) | 9.15 |

**Verdict: delegate, by cost**, margin 8.08 USD (88 percent of the smaller) against continuing. Matrix row 2 (scoped module work with a stated test): Sonnet; `high`, because the scorer is the measure that Stage N3 uses for every cell. The two pieces share no file, so they run in parallel, each in its own worktree. The serial chain is this piece, then N2f.

The vehicle is a sub-agent, not a session: the app refuses the start of a session in a turn that an event started, and the operator asked for work without a wait. The coordinator stays this session; a Sonnet coordinator would cost 1.78 USD against 5.24 USD, but only the operator can start one.

Guardrails: 1 holds (45 turns). 2 does not apply (not design-heavy; this session is compacted and does not design here). 3: no outward step in the piece; the push after the merge has the standing approval. 4, 5: the model is from the table, 6 days old. 6: the acceptance of N2 is in Stage N3, on `claude-fable-5-2`. 8: the sub-agent gets its model and effort at the start.

Adversarial pass. The opposite: this session knows the design and could write four scenarios in fewer turns than a cold Sonnet session reads them. The answer is the price of a turn: an output token costs 4 times and a cache read 2 times here, and this session would cross K. The input that moves the result most is T: at T 160 for the pieces the two sub-agents cost about 8 USD (an estimate by proportion) and continuing costs more than 34 USD, so the verdict holds. Fragile input: R, an estimate; at 90,000 the piece is about 0.25 USD more.

Cost of deciding: one calculator run at each lifetime, about 4,500 tokens of output for the two briefs and this record (self-estimate), about 12 minutes of wall clock (over the cap of 10 minutes by 2; the cause is the reading for two briefs). Priced at about 0.25 USD (self-estimate).
