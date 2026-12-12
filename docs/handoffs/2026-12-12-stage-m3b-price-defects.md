---
stage: "Stage M3b: the four open findings of the acceptance of Stage M3 (A7 code part, A9, A10, A11)"
model: claude-sonnet-5-5
effort: high
status: ready
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage M3b: the open price defects

## Goal
The four findings that the acceptance of Stage M3 left open are closed, each with one commit and one test. Done when the gate exits 0, `npm test` has 0 failures, and your final message has one table: the finding, the commit, the test that fails without the fix.

## Decisions already made
- The findings and their probes are in `docs/acceptance-2026-12-12-stage-m3.md`, section 2 (rows A7, A9, A10, A11) and section 3.
- **A7, code part.** Decision of the coordinating session, as chief architect: the table rules in `scripts/price-table.mjs` refuse a `max_age_days` above 14. A value from 1 to 14 stays valid, so a copy can be stricter. The reason: `AGENTS.md` non-negotiable 3 gives 14 days as the limit, and one owner keeps it. The gate, the validator and the pull command all use these rules, so all three refuse the changed limit. The number 14 is the limit of the procedure, not a vendor fact; give it one named constant.
- **A9.** Step 2 of `docs/tasks/price-refresh.md` must not ask the model to count days. Give it one command that prints the age in days of the oldest priced family, so the model compares two numbers. Put the command where it has one owner (an option of an existing script is better than a new script).
- **A10.** `scripts/pricing-pull.mjs` uses `redirect: "manual"` and accepts a redirect only to the same host. It checks `content-length` against the size cap before it reads the body, and it keeps the cap on the bytes that it reads.
- **A11.** The `finally` removes the temporary file only when this run made it.
- The exit codes of `scripts/pricing-pull.mjs` stay as they are: 0 written, 1 usage, 3 current or held, 4 unreadable, 5 invalid, 6 write fault. A refused redirect is "unreadable" (4).
- Standard library only, Node 20 or later. Windows is the primary platform: paths through `path.join`.
- No direct transport to a model, and no API key (protocol section 1.5). The tests of the pull command use a local server or a stub, never the network.
- You work in your own worktree and branch. Commit there by path with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md`, `docs/dispatch/calibration.md`, `SKILL.md` or anything under `eval/`: another piece has those files. Write your changelog line in your final message.

## Files and links that matter
- `docs/acceptance-2026-12-12-stage-m3.md`: rows A7, A9, A10, A11 and section 3.
- `scripts/price-table.mjs` (line 177: the rule for `max_age_days`) and `scripts/price-table.test.mjs`.
- `scripts/pricing-pull.mjs` (lines 85, 94 to 95, 151) and `scripts/pricing-pull.test.mjs`.
- `docs/tasks/price-refresh.md` (step 2, lines 32 to 35) and `pricing/README.md`, `docs/installing.md` where they name the steps.

## Verified facts
- On 2026-12-12 `main` holds the stages N2a to N2d. Gate: exit 0, 167 files, 0 findings (`node scripts/check.mjs`). `npm test` on `a82f799`: 227 tests, 227 pass.
- Each table under `pricing/` has `max_age_days` 14 on 2026-12-12 (check this first with a search; if one does not, stop and report).
- The full test run takes 10 to 40 minutes when other sessions run tests. Run it in the background and one time at the end; use `node --test <file>` while you work.
- The tests that run the gate copy the live tree. A seeded fault goes into a temporary copy, never into your tree.

## Work completed
- None for this stage.

## Unresolved questions
- None for the operator. The decision on A7 is in the stage report for the operator to see.

## Exact next action
Read the four rows of the acceptance record, then write the failing test for A7 in `scripts/price-table.test.mjs`.

Checklist:
1. A7: the test, the rule, one commit.
2. A10: the tests (a redirect to another host is refused with exit 4; a `content-length` above the cap is refused before the read), the fix, one commit.
3. A11: the test (a file of the same name that the run did not make stays), the fix, one commit.
4. A9: the command, its test, the new text of step 2, one commit.
5. The gate, then one full `npm test`.

Final message: the commit ids, the gate's counts, the test counts, your changelog line, and the table of the goal.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
`node scripts/dispatch.mjs`, table `pricing/2026-12-06.json`, formula 2026-11-11, inputs T 35, F 3,000, O 1,500, R 45,000 (R is an estimate from the file sizes): 1.99 USD at the 1-hour cache lifetime and 1.64 USD at the 5-minute lifetime that a sub-agent writes.

The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M3b | 1.64 | 35 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
40 to 80 minutes of wall clock, with one full test run at the end. Operator review: about 10 minutes.

## Session dispatch decision
Date: 2026-12-12. One record covers this piece and Stage N2e: `docs/handoffs/2026-12-12-stage-n2e-scenarios-rubric.md`, section "Session dispatch decision" (decided by `claude-fable-5-2` at `high`, table `pricing/2026-12-06.json`, formula 2026-11-11). Verdict for this piece: delegate, by cost; matrix row 2 (scoped module work with a stated test), Sonnet; `high`, because the pull command reads from the network and the table rules are a public interface (the raise rule of step 3.1). It runs in parallel with N2e as a sub-agent in its own worktree: the two pieces share no file.
