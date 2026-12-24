---
stage: "Stage V3: the outstanding work, and the release v1.5.0"
model: claude-opus-5-6
effort: high
status: "done on 2026-12-24: gate exit 0, 522 of 523 tests pass, 1 is skipped (POSIX only), tag v1.5.0"
created: 2026-12-24
from: "the session of Stages T2 and V2 (claude-opus-5-6), on the operator's words"
---

# Stage V3: the outstanding work

## Goal
Each row of "To do" that needs no login, no new harness and no decision of the operator is done, accepted and released. Done when: the gate and the full tests pass, the acceptance has no open finding, and `v1.5.0` is on `origin`.

## Decisions already made
- The operator, 2026-12-24: "complete all outstanding work, autonomously". So D31, D32 and D33 have the recommended option A.
- The present description of the skill stays: it started the skill for each held-out prompt (`docs/dispatch/trigger-2026-12-24.md`).
- No plugin now (`docs/design-2026-12-24-plugin.md`). No Antigravity adapter: no login is confirmed (D28).
- Haiku at `low` is below the bar (8 of 10), so the class floor stays. The Codex Sonnet class is at the bar (9 of 10).

## Files and links that matter
- `docs/dispatch/2026-12-24-v3-outstanding.plan.json`: the 11 pieces. `docs/acceptance-2026-12-24-stage-v3.md`: the findings V3J-1 to V3J-15.
- `docs/audit-2026-12-24-prompt-text.md`, `docs/security-review-2026-12-24.md`, `eval/results-2026-12-24-v3.md`.

## Verified facts
- 2026-12-24, `node scripts/check.mjs`: exit 0, 0 findings. `npm test`: 522 of 523 tests pass, 1 is skipped (POSIX only).
- Sonnet 5.6 at `medium` on the new text: the verdict was right in 25 of 25 runs. Five records of the first text had a remark in the `effort` field; the text is corrected, and the runs again passed (6 of 6).
- Seeded faults of the acceptance: 99 put in, 92 caught. Each of the 7 others now has a test.

## Work completed
- Branch `claude/stage-v3-outstanding`, merged to `main`, tag `v1.5.0`.

## Unresolved questions
- D37 to D41 and the allowlist Q3 wait for the operator (`docs/status.md`). The list for Q3: `Bash(node scripts/check.mjs)`, `Bash(node scripts/dispatch.mjs *)`, `Bash(node scripts/install.mjs --check)`, `Bash(git status)`, `Bash(git log *)`. Do not add `node *`, `git push *` or `git commit *`.
- The operator: look at `approvals` in `docs/operator-preferences.json` of each project that `--seed` made before this release. An old seed copied the push approval of this repository.
- The Ubuntu failure has no proved cause (row 2 of "To do").
- Not done: a trial run of `price-reader`, `stage-builder` and `explorer` (`stage-acceptor` ran in the acceptance); the typed command `/session-dispatch` in the desktop app; a POSIX run by hand (CI runs the tests there).

## Exact next action
Read the ledger rows of Stages T2, V1, V2 and V3 in `docs/dispatch/calibration.md` and the two notes `models/claude-opus-5-5.md` and `models/claude-sonnet-5-5.md`, then write the notes for the 5.6 models with measured figures only.

## Cost projection
The next stage: Sonnet, 40 turns, 2 to 4 USD. It is an estimate from the Sonnet rows of the ledger (1.2 to 3.2 USD for 32 to 46 calls), not from the calculator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| V3, this session and its sub-agents | 21.6 to 26.6 (rows 3, 4, 7 and 8) | 425 in the plan | in the ledger, for each piece | about 60.9, before the last steps | `node scripts/session-cost.mjs 781fa14f-fd5a-4b22-ae5a-c1a479c379c5`, less 10.18 at the end of V2 |
| V3, the runs with a model | 25 to 85 (rows 5, 7 and 8: estimates) | | 49 runs of the evaluation, and the trigger runs | about 39 | `eval/results-2026-12-24-v3.md`, `docs/dispatch/trigger-2026-12-24.md` |

## Time projection
The next stage: 1 to 2 hours (estimate). Operator review of this stage: 20 to 30 minutes.

## Session dispatch decision
The next stage goes to a fresh session on `claude-sonnet-5-6` at `high`: it has exact inputs in files and needs nothing from this context, which has been compacted.
