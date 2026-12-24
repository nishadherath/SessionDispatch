---
model: claude-sonnet-5-6
fetched: 2026-12-24
sources:
  - https://platform.claude.com/docs/en/build-with-claude/effort
  - https://code.claude.com/docs/en/model-config
effort_start: medium
effort_switch: unmeasured
---

# Model note: claude-sonnet-5-6

Apply this note when this session, a piece or the coordinator runs on `claude-sonnet-5-6`. It gives
inputs of step 1.2 for that model by effort. It does not change the effort cell of step 3.1: no
measurement supports a change. The rest of `SKILL.md` stays in force. Write in the record that you
applied it.

## 1. Effort

1. The levels are `low`, `medium`, `high`, `xhigh` and `max` (effort page, read 2026-12-24).
2. The vendor's default is `medium` on the API (effort page) and in Claude Code (model-config page,
   "Adjust effort level"). The effort page says the levels are calibrated differently from the
   earlier Sonnet model, that at `low` the model checks its work less, and to try `high` and
   `xhigh` before `max`.
3. `effort_start` above is `medium`, the level of the matrix row for this class and the vendor's
   default.
4. No ledger row exists at `low`, `xhigh` or `max` on this model. Do not infer a figure for them.
5. `effort_switch` is `unmeasured`: no probe changed this model's effort in a running session.
   Price a change as one cache miss (M + 1) until you measure it. The effort page says that
   per-message effort keeps the cache on some platforms; that is not tested here.

## 2. Inputs for step 1.2

Rows are from `docs/dispatch/calibration.md`, Stages U1 to V3. Model and effort of each
piece were read from its transcript. O is output tokens over API calls. "Calls over T" is calls
measured over T projected. This note gives a figure only from 5 pieces or more.

| Effort and task | O per turn | T | n | Source |
|---|---|---|---|---|
| `medium`, build or write | keep the default: 2 pieces are too few (740 measured, 54 calls) | keep the plan estimate | 2 pieces | ledger rows U1a (635, 22 calls), V3 B (812, 32) |
| `high`, build or write | 2,093 (calls-weighted mean of 344 calls); spread 723 to 3,610 | 0.5 to 1.0 times the plan estimate (9 pieces; the tenth had no T) | 10 pieces | ledger rows U1b (2,566, 33 calls), U1d (2,677, 26), U1 fixes A1 (3,229, 20), A2 (2,289, 22), A3 (3,610, 23), V3 A (2,471, 44), V3 C (1,758, 33), V3 G (1,312, 34), V3 K (2,413, 46), V1 (723, 63, session) |
| `low`, `xhigh`, `max` | no row | no row | 0 | no row on this model |

The `high` build mean is 1.4 times the default O of 1,500, so the default reads low there. The 9
sub-agent pieces give 2,401 and the 1 session gives 723. The figures are estimates of the spread
from one project over three days, not findings. The default O in `SKILL.md` does not move: only a
formula stage can move it. In Step B, give the cost at the level you chose and at one level below it.

The evaluation subjects of 2026-12-22 and 2026-12-24 are not rows: they run the decision, not a
stage, and their records count command line turns, not API calls.
