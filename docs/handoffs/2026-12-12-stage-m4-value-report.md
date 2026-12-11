---
stage: "Stage M4: the value report (does a decision pay?)"
model: claude-sonnet-5-5
effort: medium
status: ready
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage M4: the value report

## Goal
One script, `scripts/value-report.mjs`, with tests, and its first output, `docs/dispatch/value-report-2026-12-12.md`. The script reads each "Session dispatch decision" record in `docs/handoffs/` and `docs/dispatch/`, and the ledger `docs/dispatch/calibration.md`. It reports: the number of decisions; the verdicts by type (continue, fresh, split; by class, cost, quality, break-even, guardrail, default); for each decision the two costs and the margin where the record gives them; the cost of deciding where the record gives it; the projected and the measured cost of each stage where the ledger gives them; and the totals. Done when the gate exits 0, `npm test` has 0 failures, and the output file exists and names each record that the script could not read, with the reason.

## Decisions already made
- The rule is set before the script runs (assessment of 2026-12-06, section 5): if the decisions cost more in total than the margins that they found, the trigger of step 0 in `SKILL.md` moves up from 10 turns. You do not change `SKILL.md`. Your output file states the two totals and says which side is larger. The coordinating session reads it and decides.
- A figure that a record does not give stays empty and is counted as "not recorded". The script never estimates a figure.
- Standard library only, Node 20, paths through `path.join`. No vendor fact and no price in the script: a price comes from the table through `scripts/price-table.mjs`.
- No direct transport (protocol section 1.5): use no API key.
- You work in your own worktree and branch. Commit there with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `docs/status.md` or `docs/dispatch/calibration.md`: write your changelog line in your final message, and the coordinating session adds it at the merge.

## Files and links that matter
- `docs/handoffs/*.md` and `docs/dispatch/*.md`: the records. `templates/decision-record.md`: the shape of a record. Older records have older shapes.
- `docs/dispatch/calibration.md`: the ledger. `scripts/session-cost.mjs` and its test: an example of a script that reads project files.

## Verified facts
- Gate on 2026-12-12: exit 0, 146 files, 0 findings (`node scripts/check.mjs`).
- The assessment of 2026-12-06 counted 23 records. Count them again.

## Work completed
- None for this stage.

## Unresolved questions
- None for the operator.

## Exact next action
List the files that hold a "Session dispatch decision" heading, and read three of them of different dates to see the shapes.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
From `node scripts/dispatch.mjs` on 2026-12-12, table `pricing/2026-12-06.json`, ttl `1h`: T 40 (estimate), F 3,000, O 3,000, B 88,413, R 45,000. The figure is for the operator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M4 | 3.71 | 40 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
40 to 70 minutes of wall clock; each test run takes about 10. Operator review: about 10 minutes.

## Session dispatch decision
Date: 2026-12-12. Decided by `claude-fable-5-2`, `high`, Claude Code desktop app; table `pricing/2026-12-06.json` (6 days of 14); formula 2026-11-11. One record covers the three parallel pieces M4, M5 and M6: it is in `docs/handoffs/2026-12-12-stage-m5-public-repository.md`. Verdict: fresh, by cost. This piece: row 2 of the matrix, Sonnet, `medium`, parallel, own worktree.
