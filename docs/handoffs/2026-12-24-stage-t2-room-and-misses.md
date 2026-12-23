---
stage: "Stage T2: the room of a piece and the dispatcher's cache misses (F19, F20)"
model: claude-opus-5-6
effort: high
status: "done on 2026-12-24: gate exit 0, 432 of 432 tests, no tag"
created: 2026-12-24
from: "the operator's session of 2026-12-24 (claude-opus-5-6), which did the stage"
---

# Stage T2: formula 2026-12-24

## Goal
Findings F19 and F20 of `docs/acceptance-2026-12-22-stage-u1.md` are corrected in the formula, the calculator and the text. Done when: the gate exits 0, the full tests pass, and the changelog, the worked example, this handoff and `docs/status.md` are written. The older formulas give their old figures with `--formula`. No tag.

## Decisions already made
- The operator, 2026-12-24: do row 1 of "To do"; "Do not make a tag."
- F19: the room is E = max(G, H), one more turn or the handoff, because T does not count the handoff. A piece holds floor((K - B - R - E) / G) turns. E has no price.
- One fresh session that ends below K but inside the room stays one session. The calculator prints "No room" and the record says that the verdict is fragile. Reason: two pieces cost more than a small overrun, and rule 4 starts only when the fresh side compacts.
- F20: Mo is an input for each piece, not a constant, because the lifetime of the cache and the length of the waits decide it. Default 1 at `5m`, 0 at `1h`. It can be a fraction where pieces share a wait. It is not on the continue side.

## Files and links that matter
- `SKILL.md` steps 1.2, 1.3, 2 and 3.3; `scripts/dispatch-core.mjs` (`pieceRoom`, `coordMisses`, `coordContinues`).
- `examples/2026-12-24-sessiondispatch-stage-t1-again.md` and its input `docs/dispatch/2026-12-24-example-t1-again.json`.
- `docs/dispatch/calibration.md`: the measurements for Mo, two notes of Stage T2.
- `eval/README.md`: which scenarios moved and why.

## Verified facts
- 2026-12-24, `node scripts/check.mjs`: exit 0, 206 files read, 0 findings. Full tests: 432 of 432.
- The example: 27.10, 23.66 and 37.51 USD, 3 pieces of 24 turns. With `--formula 2026-12-22`: 27.10, 18.66 and 22.03 USD, 2 pieces of 36 turns, 963 tokens below K.
- Eleven faults, each put into its own copy of the tree: the tests of the core and the calculator found all eleven. The copy with no fault passed.
- With a 1-hour cache, 0 misses in 83 waits of 5 to 60 minutes; 9 misses in 9 waits of more than 60 minutes (this project's dispatcher transcripts).

## Work completed
- The branch `claude/stage-t2-room-and-misses`, merged to `main`: the formula, the calculator, the gate, the text, the templates, the scenarios, the example and the records.
- Also corrected: a table with no 1-hour price gives exit 3, not a stack trace, when a coordinator is priced.

## Unresolved questions
- D36 is closed: the operator said "Run, then install" on 2026-12-24. 6 of 6 on Sonnet 5.6 at `medium`, 8.86 USD (`eval/results-2026-12-24.md`); the four copies are current.
- Scenario 22 is close to the 10 percent line (8.0 percent). A later run can give split; read its record before the text is changed.
- The `5m` default of Mo is not measured; it comes from the length of the pieces. A later formula stage can move it when the ledger has a dispatcher that writes 5-minute entries.

## Exact next action
Row 2 of "To do" in `docs/status.md`, the price stage: read `scripts/price-table.mjs` and the findings P4-1, P1-6, P4-2 and P4-3 in `docs/acceptance-2026-12-13-stage-n2.md`.

## Cost projection
The next stage: 2 to 4 USD, an estimate from the to-do row, not from the calculator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| T2, this session, Opus high | 8 to 12 (estimate) | not projected | 36 | 6.700 | `node scripts/session-cost.mjs 781fa14f-fd5a-4b22-ae5a-c1a479c379c5` |

## Time projection
The next stage: 30 to 60 minutes (estimate). The full tests take most of the wall clock. `scripts/check.test.mjs` took 10 minutes in series and 8 minutes in six parts: each test copies about 4,400 files, and most of them are in `eval/runs/` (saved runs) and `graft/` (an index that is not in Git). A filter in `copyTree` (`scripts/fixtures/helpers.mjs`) is the likely cure; it is not tested. Operator review: about 10 minutes.

## Session dispatch decision
The next stage goes to a fresh session on `claude-sonnet-5-6` at `high`. It is a change to scripts with exact findings (matrix class sonnet), and it needs nothing from this context. The calculator did not run for it: the class rule decides, and no turn count is known.
