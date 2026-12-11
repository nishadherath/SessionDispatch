---
stage: "Stage M6: the open defects"
model: claude-sonnet-5-5
effort: medium
status: ready
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage M6: the open defects

## Goal
Each open low defect is closed with a test that fails before the fix and passes after it, or it is closed as "not a defect" with the reason in one line. Done when the gate exits 0, `npm test` has 0 failures, and your final message lists each defect with its result and its test.

## Decisions already made
- The list (assessment of 2026-12-06, section 3, weakness 9; the text of each finding is in `docs/status-archive.md` and in the handoff or assessment of its stage):
  - F8-5.
  - F10-4: the manifest of `eval/run.mjs` does not hash `models/`.
  - F10-5: five edge cases of `checkModels`.
  - F10-7: the four adapters do not name `models/`.
  - Two harness faults from Stage F5 (`docs/assessment-2026-10-30-f5.md`).
  - `package.json` says version 0.1.0 and the newest tag is v1.2.1: set the version that the newest tag gives, and add a check in the gate so that the two cannot differ again without a finding.
  - The drift between `eval/README.md` and the code of `eval/`.
- `README.md` belongs to Stage M5, which runs at the same time. Do not change it. If a defect needs a change there, write the exact change in your final message.
- Do not change `SKILL.md`, the step 2 formula or `models/`. Stage N2 owns them. An adapter change stays a pointer; an adapter never restates the procedure (`AGENTS.md`, non-negotiable 2).
- A fix that changes what the evaluation scores must not change an existing result file in `eval/`.
- No direct transport (protocol section 1.5): use no API key.
- You work in your own worktree and branch. Commit there with `TZ=UTC`, one commit for each defect. Do not push and do not merge. Do not change `docs/status.md` or `docs/dispatch/calibration.md`: write your changelog line in your final message, and the coordinating session adds it at the merge.

## Files and links that matter
- `docs/assessment-2026-12-06.md` lines 136 to 140. `docs/status-archive.md` (search for each finding's name).
- `eval/run.mjs`, `eval/README.md`, `scripts/check.mjs` (`checkModels`), `adapters/`, `package.json`.

## Verified facts
- Gate on 2026-12-12: exit 0, 146 files, 0 findings (`node scripts/check.mjs`). Tags: v1.0.0, v1.1.0, v1.2.0, v1.2.1 (`git for-each-ref refs/tags`).
- `eval/run.mjs` line 36 permits the subject classes `haiku` and `sonnet` only. Do not change that: Stage N2 decides it.

## Work completed
- None for this stage.

## Unresolved questions
- None for the operator.

## Exact next action
Search `docs/status-archive.md` and the F8 and F10 handoffs for the text of each finding, and write the list of failing tests that you will add.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
From `node scripts/dispatch.mjs` on 2026-12-12, table `pricing/2026-12-06.json`, ttl `1h`: T 50 (estimate), F 3,000, O 1,500, B 88,413, R 55,000. The figure is for the operator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M6 | 3.50 | 50 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
45 to 80 minutes of wall clock; each test run takes about 10. Operator review: about 10 minutes.

## Session dispatch decision
Date: 2026-12-12. Decided by `claude-fable-5-2`, `high`, Claude Code desktop app; table `pricing/2026-12-06.json` (6 days of 14); formula 2026-11-11. One record covers the three parallel pieces M4, M5 and M6: it is in `docs/handoffs/2026-12-12-stage-m5-public-repository.md`. Verdict: fresh, by cost. This piece: row 2 of the matrix, Sonnet, `medium`, parallel, own worktree.
