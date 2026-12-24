---
model: claude-opus-5-6
fetched: 2026-12-24
sources:
  - https://platform.claude.com/docs/en/build-with-claude/effort
  - https://code.claude.com/docs/en/model-config
effort_start: high
effort_switch: unmeasured
---

# Model note: claude-opus-5-6

Apply this note when this session, a piece or the coordinator runs on `claude-opus-5-6`. It gives
inputs of step 1.2 for that model by effort. It does not change the effort cell of step 3.1: no
measurement supports a change. The rest of `SKILL.md` stays in force. Write in the record that you
applied it.

## 1. Effort

1. The levels are `low`, `medium`, `high`, `xhigh` and `max` (effort page, read 2026-12-24).
2. The vendor's default is `medium` on the API (effort page) and in Claude Code (model-config page,
   "Adjust effort level"). The effort page advises `medium` first, then a test of other levels, and
   says a level does not give the same amount of thinking as on the earlier Opus model.
3. `effort_start` above is `high`, the level of the matrix row for this class. That is a choice
   against the vendor's default, not a finding: all the measured pieces ran at `high`, and no run
   compares it with `medium`.
4. No ledger row exists at `low`, `medium`, `xhigh` or `max` on this model. Do not infer a figure
   for them.
5. `effort_switch` is `unmeasured`: no probe changed this model's effort in a running session.
   Price a change as one cache miss (M + 1) until you measure it. The effort page says that
   per-message effort keeps the cache on some platforms; that is not tested here.

## 2. Inputs for step 1.2

Rows are from `docs/dispatch/calibration.md`, Stages U1 to V3. Model and effort of each
piece were read from its transcript. O is output tokens over API calls. "Calls over T" is calls
measured over T projected. This note gives a figure only from 5 pieces or more.

| Effort and task | O per turn | T | n | Source |
|---|---|---|---|---|
| `high`, build or write | 1,604 (calls-weighted mean of 320 calls); spread 1,055 to 2,405 | 0.6 to 2.1 times the plan estimate (5 pieces; the other 2 had no T) | 7 pieces | ledger rows T1a (2,143, 36 calls), T1b (1,958, 17), U1c (1,348, 124, session that also dispatched), T2 (2,405, 36, session), V2 (1,055, 36, session), V3 D and H (1,438, 53), V3 F (1,944, 18) |
| `high`, review or acceptance | keep the default: 2 pieces are too few (2,477 measured, 31 calls) | keep the plan estimate | 2 pieces | ledger rows V3 E (2,288, 19 calls), V3 J's sub-agent (2,776, 12) |
| `low`, `medium`, `xhigh`, `max` | no row | no row | 0 | no row on this model |

The `high` build mean is 1.07 times the default O of 1,500. The figures are estimates of the spread
from one project over three days, not findings. The default O in `SKILL.md` does not move: only a
formula stage can move it. In Step B, give the cost at the level you chose and at one level below it.
