---
stage: "Stage V1: the Tests step of CI is green on the three systems"
model: claude-sonnet-5-6
effort: high
status: "done on 2026-12-24 on the branch claude/suspicious-solomon-9f80fa: gate exit 0, 434 of 434 tests, CI green at 83e2eff, not merged"
created: 2026-12-24
from: "a side session that the coordinating session started (claude-sonnet-5-6), which did the stage"
---

# Stage V1: CI green

## Goal
The `Tests` step of `.github/workflows/ci.yml` passes on Windows, Linux and macOS. CI on `main` was red from `80c7c4b` to `695a3a0` (each completed run that was read).

## Decisions already made
- Fix the cause, not the strictness of a test. No test is skipped on a platform.
- `scripts/main-module.mjs` compares real paths on both sides. `plan-check.mjs` and `dispatch-hook.mjs` already did, and stay as they are.
- The dry-run test now asserts the exact last-message path. `shellText` is correct to quote a path with `~`.
- CI names each failing test in an annotation, because the job log needs a sign-in.
- No tag and no pull request, on the instruction of the task.

## Files and links that matter
- `scripts/main-module.mjs`, `scripts/main-module.test.mjs`.
- `scripts/eval-run.test.mjs`, the test "C8: the dry run prints one complete command".
- `scripts/fixtures/helpers.mjs` (`copyTree`), `.github/workflows/ci.yml`.

## Verified facts
- 2026-12-24, Node 22.23.3 on Windows, `TEMP` as a junction and as an 8.3 short path: 398 of 399 tests (without `check.test.mjs`) before the fix. The same one test failed in the two runs, for two causes.
- 2026-12-24, a junction: `price-alarm`, `session-cost` and `value-report` exited 0 with no output on Node 22 and Node 26, before the fix.
- 2026-12-24, after the fix: 434 of 434 on Node 22 (junction, and short path) and on Node 26. `node scripts/check.mjs`: exit 0, 207 files read, 0 findings.
- 2026-12-24, `copyTree`: 2,369 files to 250, 4.5 s to 0.9 s on this computer. The gate output on the two copies is byte-identical, on the day and on a stale day. `graft/` was not in this worktree, so that exclusion rests on `.gitignore`.
- 2026-12-24, CI run 51446790987 (`83e2eff`): four jobs green. Tests on Windows took about 2 minutes; at `695a3a0` the job took 4.4 minutes.
- macOS: the cause is inferred from the junction run. The old job logs were not read.

## Work completed
- `526b07c`: the main-module check, the test fix, `copyTree`, the changelog line.
- `83e2eff`: the annotation step in CI.

## Unresolved questions
- One Ubuntu run failed and the next one passed (run 51443741909, at `526b07c`). Its `Tests` step took 204 s; a green one takes about 40 s. The name of the test is not known. Who can answer: the operator, from the job log. A later failure names the test itself.
- The merge of the branch into `main`: the operator, or the coordinating session.
- The installed copies still have the old `session-cost.mjs`. Run `node scripts/install.mjs --harness all` after the merge.

## Exact next action
Merge `refs/heads/claude/suspicious-solomon-9f80fa` into `main`, then run `node scripts/check.mjs` and `npm test`.

## Cost projection
The next stage (the merge and the install): under 1 USD (estimate). Row 2 of "To do" stays at 2 to 4 USD (estimate).

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| V1, this session, Sonnet high | none given | not projected | 63 | 2.506 | `node scripts/session-cost.mjs 27531666-e8ba-44b6-85b2-76024457a620` |

## Time projection
The next stage: 10 to 15 minutes; the full tests take about 5 minutes of it. Operator review: about 5 minutes.

## Session dispatch decision
Session dispatch not run: another session started this one for one task, and the next action is a merge of less than ten turns.
