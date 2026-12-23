---
stage: "Stage V2: the price rules (P4-1, P1-6, P4-2, P4-3)"
model: claude-opus-5-6
effort: high
status: "done on 2026-12-24: gate exit 0, 439 of 439 tests, no tag"
created: 2026-12-24
from: "the session of Stage T2 (claude-opus-5-6), on the operator's words"
---

# Stage V2: the price rules

## Goal
The four findings of `docs/acceptance-2026-12-13-stage-n2.md` on the price scripts are corrected, each with a test. Done when: the gate exits 0, the full tests pass, and the changelog, this handoff and `docs/status.md` are written. No tag.

## Decisions already made
- The operator, 2026-12-24: "merge first, then do the price stage, row 2 of 'To do'". The row named Sonnet; the operator gave the stage to this Opus session.
- The calculator applies every rule of `scripts/price-table.mjs`, also to families that the run does not use. The gate and the pull do the same. A stale family that the run does not use is still not a reason to refuse.
- A `max_age_days` that the rules refuse counts as 14 in the stale check. So the plan checker and the Claude Code hook also keep the check, with no change to them.
- The pull puts the table in place with a hard link, which fails when the name is taken. Where the file system has no hard links, it makes an exclusive copy.

## Files and links that matter
- `scripts/dispatch.mjs` (`loadTable`, the piece effort), `scripts/price-table.mjs` (`maxAge`), `scripts/pricing-pull.mjs` (`writeNew`), `scripts/check-pricing.mjs`.
- `SKILL.md` step 1.4 item 2, `pricing/README.md`, `docs/tasks/price-refresh.md` step 2.

## Verified facts
- 2026-12-24, `node scripts/check.mjs`: exit 0, 209 files read, 0 findings. Full tests: 439 of 439.
- Each table in `pricing/` meets the rules on its own day, and so does the table of each scenario on the scenario's day. No recorded figure moved.
- Nine faults, each put into its own copy of the scripts: the tests found all nine.

## Work completed
- Branch `claude/stage-v2-price-rules`, merged to `main`. Stage V1 was merged before it (`ab8f7c9`).

## Unresolved questions
- The four installed copies are behind. The operator decides when to install: `node scripts/install.mjs --harness all`.
- `--table` with a file that is not named `<table_date>.json` is now refused, because the name is a rule of the table. No script or document here uses such a name.
- One Ubuntu CI failure of 2026-12-24 has no known cause (row 9 of "To do").

## Exact next action
Row 3 of "To do" in `docs/status.md`, the runner stage: read `eval/run.mjs`, `eval/score.mjs` and the findings P2-2 to P2-6 and P3-2 in `docs/acceptance-2026-12-13-stage-n2.md`.

## Cost projection
The next stage: 4 to 8 USD, an estimate from the to-do row, not from the calculator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| V2, this session, Opus high | 2 to 4 (estimate, for Sonnet) | not projected | not counted apart | about 3.34 | `node scripts/session-cost.mjs 781fa14f-fd5a-4b22-ae5a-c1a479c379c5`, less 6.838 at the end of T2 |

## Time projection
The next stage: 1 to 2 hours (estimate). The full tests take 5 to 6 minutes. Operator review: about 10 minutes.

## Session dispatch decision
The next stage goes to a fresh session on `claude-sonnet-5-6` at `high`. This session's context was 300,829 of 368,000 tokens before the last steps (measured), so one more stage would compact it. The next stage has exact findings and needs nothing from this context.
