---
stage: "Stage U1: the operator's three standing orders in each run of the skill"
model: claude-opus-5-6
effort: high
status: "done on 2026-12-22: merged to main at 0c4943f, copies and hook installed"
created: 2026-12-22
from: "the operator's session of 2026-12-22 (claude-opus-5-6), which is also the dispatcher"
---

# Stage U1: standing orders, plan checker and hook

## Goal
Each run of `/session-dispatch` applies the three orders of `docs/operator-protocol.md` section 1.6. Done when: `SKILL.md` has the block before step 0; `node scripts/plan-check.mjs` refuses each fault of the design's section 3; the hook refuses an agent without a valid plan in a live run; the gate exits 0 and the full tests pass; the Sonnet cell passes its bar; the acceptance has no open high finding; the four copies are current.

## Decisions already made
- The operator, 2026-12-22: "Yes, with the hook" (decision D34, option A). The approval covers the plan, its costs (about 35 USD, a rough estimate, without Stage T1) and the change of the user settings.
- All design decisions: `docs/design-2026-12-22-standing-orders.md` section 2.

## Files and links that matter
- `docs/design-2026-12-22-standing-orders.md`: the contract. Read it first.
- `docs/handoffs/2026-12-13-stage-t1-both-sides-compact.md`: Stage T1, which runs first in `SKILL.md` step 2.

## Verified facts
- `main` was at `bcdba62` on `origin` at the start; the gate gave exit 2 for the stale google family only (186 files, 1 finding), and the four copies were current.
- The Claude Code pages on skills, hooks, sub-agents and worktrees were read on 2026-12-22. A sub-agent's worktree starts from the remote default branch unless `worktree.baseRef` is `head`.

## Work completed
- The design. The other pieces are in the table below.

## Unresolved questions
- D35, how much more a cut made only for speed may cost: decided by the operator on 2026-12-22, "Up to double" (it was 10 percent). Evidence: `eval/results-2026-12-22.md`.
- Does `UserPromptExpansion` run in the desktop app? Not tested: only the operator can type the command. The other half of the hook works there (a Skill call by the model arms the session, and a start without a plan is refused).

## Exact next action
None in this stage. The next stage is row 1 of "To do" in `docs/status.md` (the formula stage, F19 and F20). The operator chose the version tag `v1.4.0`.

## Cost projection
Rough estimates from the calculator's figures for pieces of 30 to 60 turns; low confidence.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| U1a prices, Sonnet medium | 1 | 30 | 22 | 0.70 | sub-agent |
| T1a, Opus high | 7.87 | 30 | 36 | 10.43 | sub-agent |
| T1b, Opus high | 7.87 | 30 | 17 | 2.32 | sub-agent |
| U1b checker, Sonnet high | 3 | 45 | 33 | 1.98 | sub-agent |
| U1c text and dispatcher, this session, Opus | 8 | 60 | 124 at the merge | 15.51 | `scripts/session-cost.mjs` |
| U1d hook, Sonnet high | 2 | 35 | 26 | 1.55 | sub-agent |
| U1e 17 runs, Sonnet medium | 16 for 14 runs | n/a | 17 runs | 23.59 | `eval/run.mjs` |
| U1f acceptance, Fable high | 5 | 25 | 40 | 9.75 | sub-agent |
| Corrections A1 to A3, Sonnet high | not projected | 105 | 65 | 4.82 | three sub-agents |
| U1g second look, Fable high | not projected | 20 | 40 | 6.48 | sub-agent |

## Time projection
The serial chain: T1a, then the text and T1b, then the runs, then the acceptance. The full test run takes 15 to 30 minutes each time and is the largest part. Operator review: about 10 minutes.

## Session dispatch decision
Continue in this session as the dispatcher, pieces to sub-agents. The operator named the dispatcher (order 3). Context at the start of the stage 161,120 of 368,000 tokens (measured); not compacted. The pieces and classes follow the matrix: rows 2, 3 and 4.
