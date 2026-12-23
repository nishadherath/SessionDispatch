# Acceptance of Stage U1 and Stage T1, 2026-12-22

By a fresh sub-agent on `claude-fable-5-2` at `high`, on the branch
`claude/stage-u1` at `d1baed8`. It wrote none of the work.

**Verdict: refused as it stood**, with two high findings (F1, F2). Accepted
with no finding of weight: the verdict `pieces` of Stage T1 (one case
computed by hand that no test has), the core of `scripts/plan-check.mjs`,
the installer's handling of the settings file, and the two new Claude price
rows. Gate at that commit: exit 0, 198 files, 0 findings. The dispatcher's
full test run on the same commit: 366 of 366.

## Findings and what was decided

| Id | Severity | Finding | Decision |
|---|---|---|---|
| F1 | high | No text or code says that each writing piece needs its own worktree. Two agents in one checkout share one HEAD: one piece's save point went to the other's branch with half-written files (reproduced) | Fix: text, and the hook refuses such a start (piece A1) |
| F2 | high | An armed session has no exit, so the operator's own later work (`/code-review`, a security scan) is refused; a workflow called by name cannot satisfy the refusal; a sub-agent's Skill call arms the main session | Fix (A1). The exit belongs to the operator only: a typed `/session-dispatch off`. The proposed exit in the prompt (`Dispatch: none, <reason>`) is not built: the model could use it to go round the operator's orders |
| F3 | medium | The evaluation's calculator arm does not permit `plan-check.mjs` | Fix (A3) |
| F4 | medium | Scenario 34: the skill's own form for options fails the mark | Fix (A3) |
| F5 | medium | Scenario 33: the best cut (one piece changes the shared file) fails the mark | Fix (A3) |
| F6 | medium | Scenarios 32 to 35: bad records pass (a missing dependency, the wrong class, no pros and cons, a reset branch) | Fix (A3) |
| F7 | medium | The same piece can start twice; a third restart passes | Fix (A1) |
| F8 | medium | No record of a live run of the hook; the desktop app is not tested | Done on 2026-12-22 in the CLI and in the desktop app; the typed command is not tested in the app |
| F9 | medium, opinion | No place in the record for a disagreement of the panel or for a cut that no expert proposed | Fix: two lines in the record |
| F10 | medium, opinion | No file names a timer for the periodic report | Fix: `CronCreate` in the Claude Code adapter; other harnesses not verified |
| F11, F12 | low | A damaged last plan, or a line with a long run of spaces, lets a start pass | Fix (A1) |
| F13, F14 | low | The checker refuses three safe plans and accepts some unsafe ones | Fix (A2) |
| F15 | low | The hook command fails where the home folder has `$` in its name; a temp file stays after a write error; one backup for each run | Fix (A1); the new format of the settings file is stated in `docs/installing.md` |
| F16 | low | A fork by `start_session`, a call with no effort, and the shipped example plan pass | Fix (A1). `hand_off_to_session` stays free: the operator's change of subject starts it |
| F17 | low, opinion | Each piece's session reads and runs the whole skill again | Fix: the brief says that the decision is made |
| F18 | low, opinion | "Undo the merge" is not an exact action | Fix: exact commands |
| F19, F20 | low, opinion | A piece of exactly `a` turns ends at K with no room; the dispatcher's cache misses while it waits are not priced | Corrected on 2026-12-24 in Stage T2 (formula 2026-12-24, `examples/2026-12-24-sessiondispatch-stage-t1-again.md`). Until then open: each changes the formula, so each needs a formula stage with its own worked example. Stage T1a ended at 98 percent of K, which supports F19 |
| F21 | low | Three forms that the skill permits fail the scorer | Fix (A3) |
| F22 | low | No changelog lines | Done in `3208233` |

## Not checked by the acceptor

A live run of the hook, any model run, the real user settings (never read or
written), the installer on POSIX, the google price rows, and the adapters of
the other harnesses.

## The second look, 2026-12-22

By another fresh sub-agent on `claude-fable-5-2` at `high`, at `71870b9`,
after the corrections of pieces A1 to A3. The dispatcher's full test run on
that commit: 421 of 421. Result: F1 and F2 were closed for the main case and
open at an edge. The findings, all corrected by the dispatcher:

| Id | Severity | Finding | Correction |
|---|---|---|---|
| N1 | medium to high | After the operator's `off`, the model's next `Skill` call armed the session again | `off` holds until the operator's own command; a live run shows it |
| N2 | medium to high | `start_session` with `use_worktree` left out can share the checkout | Only `use_worktree: true` passes |
| N3 | medium | The restart of a piece with "the same brief" fails, because the branch exists or is in use | Exact order in the run guide, section 5 |
| N4 | medium | Going back after a failed merge can lose other changed files | The tree must be clean, and `git reset --merge` |
| N5 | medium | After a revert, a second merge of the branch leaves out the earlier files | The revert is reverted first; exact commands |
| N6 | medium | The live run was older than the corrections | A live run of the installed form came after `71870b9` (`44bc6e8`), and one more for N1 |
| N7 | low to medium | A `Worktree:` line could name a folder of the same checkout | The tops of the two checkouts are compared |
| N8 | low | `git worktree add -b` and the brief's `git switch -c` collide | `git worktree add --detach` |

The dispatcher ran the sequences of N3, N4 and N5 in a throwaway repository
after the correction: each kept the files. The hook's tests: 59 of 59. Left
as they are: a piece with an outward step always has an `approval`, so the
hook's restart limit does not reach it; a workflow with a plan line gets no
check of worktree or model (design, section 6). No third look by a fresh
session was made.
