---
stage: "Stage W1: the model notes for claude-opus-5-6 and claude-sonnet-5-6"
model: claude-sonnet-5-6
effort: high
status: "done on 2026-12-24: gate exit 0, 523 tests, 522 pass, 1 is skipped (POSIX only)"
created: 2026-12-24
from: "the session of Stage W1, started by the session of Stages T2, V2 and V3"
---

# Stage W1: the model notes for the 5.6 models

## Goal
`models/claude-opus-5-6.md` and `models/claude-sonnet-5-6.md` exist, with measured figures only (row 1 of "To do", flag 2 of the prompt audit). Done when: the gate and the full tests pass, and the work is committed on `claude/stage-w1-model-notes`.

## Decisions already made
- A row of a note gives a figure only from 5 pieces or more. This limit is a choice of this stage. Below it, the row keeps the default.
- The rows include Stage U1 (2026-12-22) with T2, V1, V2 and V3. The transcripts show that U1 ran on the same two models.
- `effort_start` is the level of the matrix row: `high` for Opus, `medium` for Sonnet. No measurement supports a change.
- The default O of 1,500 in `SKILL.md` does not change. Only a formula stage can change it.
- The evaluation subjects are not rows: they run the decision, not a stage.

## Files and links that matter
- `models/claude-opus-5-6.md`, `models/claude-sonnet-5-6.md`: section 2 has the rows and their sources.
- `docs/dispatch/calibration.md`: the ledger rows, and the row of this stage.

## Verified facts
- 2026-12-24, `node scripts/check.mjs`: exit 0, 232 files read, 0 findings. `npm test`: 523 tests, 522 pass, 1 is skipped (POSIX only).
- 2026-12-24, the first full run on the merged tree: 15 tests failed. The cause: they run the gate on the day of the newest table (2026-12-22), and the notes are dated 2026-12-24. The gate itself passed.
- 2026-12-24, a script over the transcripts: each piece ran on the model and at the effort that the notes state. Its output figures agree with the ledger rows.
- 2026-12-24, the two vendor pages (effort, model-config), read live: the default effort of both models is `medium` on the API and in Claude Code.
- 2026-12-24, a script over the 36 scenarios: no `current`, `target` or `coordinator` is a 5.6 model. So no `accept_inputs` changes and no figure was calculated again.

## Work completed
- Branch `claude/stage-w1-model-notes`, commit `7ddccd2`: the two notes, the changelog line, `docs/status.md`.
- Commit `5e50e1a`: `main` (decision D40, `336aa07`) merged into the branch. Both changelog entries are kept.
- The commit `test: pin the gate tests to a day no model note is after`: `scripts/check.test.mjs`, `scripts/eval.test.mjs`, `scripts/fixtures/helpers.mjs`.

## Unresolved questions
- The operator or a later stage: no run compares `high` with `medium` on Opus 5.6 (flag 3 of the prompt audit).
- Not verified: a subject that runs on Sonnet 5.6 must not apply the 5.6 note to a scenario whose session is on 5.5. A check needs model runs, so it needs the operator's yes.
- After the merge, the four installed copies are behind by the two notes.
- CI on the branch was not read.

## Exact next action
The coordinating session: merge the branch into `main` with `TZ=UTC`, then run `node scripts/install.mjs --harness all`.

## Cost projection
The merge and the installer: under 10 turns in the coordinating session, under 1 USD (estimate).

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| W1 | 2 to 4 (estimate) | 40 | 44 | 2.105 | transcript `f8f3c9cc-cfc5-4f91-9888-bd2498a71e67.jsonl`, table 2026-12-22, priced before the last commit |

## Time projection
The merge: 5 minutes (estimate). Operator review of the notes: 5 to 10 minutes.

## Session dispatch decision
Session dispatch not run: under 10 turns remain (estimate 4), no other trigger.
