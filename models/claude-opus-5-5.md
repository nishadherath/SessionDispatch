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
   three measured pieces ran at `high`, and no row shows `medium` is worse or better.
3. No ledger row exists at `low`, `medium`, `xhigh` or `max` on this model. Do not infer a figure
   for them.
4. `effort_switch` is `unmeasured`: no probe changed this model's effort in a running session.
   Price a change as one cache miss (M + 1) until you measure it.

## 2. Inputs for step 1.2

Rows are from `docs/dispatch/calibration.md`. "Calls over T" is calls measured over T projected.

| Effort and task | O per turn | T | n | Source |
|---|---|---|---|---|
| `high`, build or write | 1,427 (calls-weighted mean of 270 calls); spread 1,203 to 2,088 | 0.8 to 1.7 times the plan estimate | 3 rows | ledger rows O1 (2,088, 49 calls, 0.82 over T 60), O5 (1,371, 101 calls, 1.12 to 1.68 over T 60 to 90), O6 (1,203, 120 calls, 1.0 over T 120) |
| `low`, `medium`, `xhigh`, `max` | no row | no row | 0 | no row on this model |

The default O of 1,500 is 1.05 times the `high` mean. These are estimates of the spread from three
builds in one project, not findings. In Step B, give the cost at the level you chose and at one
level below it.
