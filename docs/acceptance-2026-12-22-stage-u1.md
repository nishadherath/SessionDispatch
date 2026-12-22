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
| F8 | medium | No record of a live run of the hook; the desktop app is not tested | CLI run done on 2026-12-22; the desktop app after the installation |
| F9 | medium, opinion | No place in the record for a disagreement of the panel or for a cut that no expert proposed | Fix: two lines in the record |
| F10 | medium, opinion | No file names a timer for the periodic report | Fix: `CronCreate` in the Claude Code adapter; other harnesses not verified |
| F11, F12 | low | A damaged last plan, or a line with a long run of spaces, lets a start pass | Fix (A1) |
| F13, F14 | low | The checker refuses three safe plans and accepts some unsafe ones | Fix (A2) |
| F15 | low | The hook command fails where the home folder has `$` in its name; a temp file stays after a write error; one backup for each run | Fix (A1); the new format of the settings file is stated in `docs/installing.md` |
| F16 | low | A fork by `start_session`, a call with no effort, and the shipped example plan pass | Fix (A1). `hand_off_to_session` stays free: the operator's change of subject starts it |
| F17 | low, opinion | Each piece's session reads and runs the whole skill again | Fix: the brief says that the decision is made |
| F18 | low, opinion | "Undo the merge" is not an exact action | Fix: exact commands |
| F19, F20 | low, opinion | A piece of exactly `a` turns ends at K with no room; the dispatcher's cache misses while it waits are not priced | Open: each changes the formula, so each needs a formula stage with its own worked example. Stage T1a ended at 98 percent of K, which supports F19 |
| F21 | low | Three forms that the skill permits fail the scorer | Fix (A3) |
| F22 | low | No changelog lines | Done in `3208233` |

## Not checked by the acceptor

A live run of the hook, any model run, the real user settings (never read or
written), the installer on POSIX, the google price rows, and the adapters of
the other harnesses.
