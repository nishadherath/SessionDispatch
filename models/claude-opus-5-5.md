---
model: claude-opus-5-5
fetched: 2026-12-12
sources:
  - https://platform.claude.com/docs/en/build-with-claude/effort
  - https://code.claude.com/docs/en/model-config
effort_start: high
effort_switch: unmeasured
---

# Model note: claude-opus-5-5

Apply this note when this session, a piece or the coordinator runs on `claude-opus-5-5`. It gives
three inputs of step 1.2 for that model by effort. It does not change the effort cell of step 3.1:
no measurement supports a change. The rest of `SKILL.md` stays in force. Write in the record that
you applied it.

## 1. Effort

1. The levels are `low`, `medium`, `high`, `xhigh` and `max` (both pages, read 2026-12-12).
2. The vendor's default is `medium` on the API (effort page) and `medium` in Claude Code
   (model-config page, "Adjust effort level"). `effort_start` above is `high`, the level of the
   matrix row for this class. That is a cost choice against the vendor's default, not a limit: all
   six measured pieces ran at `high`, and no row shows `medium` is worse or better.
3. No ledger row exists at `low`, `medium`, `xhigh` or `max` on this model. Do not infer a figure
   for them.
4. `effort_switch` is `unmeasured`: no probe changed this model's effort in a running session.
   Price a change as one cache miss (M + 1) until you measure it.

## 2. Inputs for step 1.2

Rows are from `docs/dispatch/calibration.md`, up to 2026-12-13; later Opus rows ran on a newer
model. "Calls over T" is calls measured over T projected.

| Effort and task | O per turn | T | n | Source |
|---|---|---|---|---|
| `high`, build or write | 1,230 (calls-weighted mean of 460 calls); spread 662 to 2,088 | 0.8 to 2.1 times the plan estimate | 5 rows | ledger rows O1 (2,088, 49 calls, 0.82 over T 60), O5 (1,371, 101, 1.12 to 1.68), O6 (1,203, 120, 1.0 over T 120), N2d (662, 45, T not given), N2f (1,041, 145, sub-agent, 2.07) |
| `high`, adversarial acceptance | 919 | 2.1 times the plan estimate | 1 row | ledger row M3 acceptance (52 calls over T 25) |
| `low`, `medium`, `xhigh`, `max` | no row | no row | 0 | no row on this model |

The default O of 1,500 is 1.2 times the `high` build mean. All six rows together give 1,199 (512
calls). These are estimates of the spread from one project, not findings. In Step B, give the cost at the level you chose and at one
level below it.
