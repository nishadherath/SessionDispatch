---
model: claude-sonnet-5-5
fetched: 2026-12-12
sources:
  - https://platform.claude.com/docs/en/build-with-claude/effort
  - https://code.claude.com/docs/en/model-config
effort_start: medium
effort_switch: unmeasured
---

# Model note: claude-sonnet-5-5

Apply this note when this session, a piece or the coordinator runs on `claude-sonnet-5-5`. It gives
three inputs of step 1.2 for that model by effort. It does not change the effort cell of step 3.1:
no measurement supports a change. The rest of `SKILL.md` stays in force. Write in the record that
you applied it.

## 1. Effort

1. The levels are `low`, `medium`, `high`, `xhigh` and `max` (both pages, read 2026-12-12).
2. The vendor's default is `high` on the API (effort page) and `medium` in Claude Code
   (model-config page, "Adjust effort level"). `effort_start` above is `medium`, the level of the
   matrix row for this class, and all the measured pieces ran at `medium` or `high`.
3. No ledger row exists at `low`, `xhigh` or `max` on this model. Do not infer a figure for them.
4. `effort_switch` is `unmeasured`: no probe changed this model's effort in a running session.
   Price a change as one cache miss (M + 1) until you measure it.

## 2. Inputs for step 1.2

Rows are from `docs/dispatch/calibration.md`, up to 2026-12-13; later Sonnet rows ran on a newer
model. "Calls over T" is calls measured over T projected.

| Effort and task | O per turn | T | n | Source |
|---|---|---|---|---|
| `medium`, build or write | 677 (calls-weighted mean of 354 calls); spread 383 to 1,234 | 0.5 to 2.0 times the plan estimate | 8 rows | ledger rows S6 (623, 72 calls, 1.2 to 1.8 over T), O6a (970, 41, sub-agent, 0.68), M1 (445, 20, 0.50), M2 (383, 24, 0.60), M4 (1,234, 33, 0.83), M6 (742, 66, 1.32), N2c (524, 38, 0.84), D26 (454, 60, sub-agent, 2.0) |
| `high`, build or write | 1,124 (calls-weighted mean of 427 calls); spread 691 to 1,896 | 0.6 to 2.0 times the plan estimate | 8 rows | ledger rows S7 (899, 48 calls, 0.60), O6b (1,138, 48, sub-agent, 0.69), M3 build (1,147, 34, 0.57), M5 (691, 58, 1.16), N2a (1,005, 43, 0.78), N2b (1,896, 46, 0.77), N2e (1,437, 92, sub-agent, 2.04), M3b (699, 58, sub-agent, 1.66) |
| `low`, `xhigh`, `max` | no row | no row | 0 | no row on this model |

The default O of 1,500 is 2.2 times the `medium` mean and 1.3 times the `high` mean. These are
estimates of the spread from builds by one author, not findings. In Step B, give the cost at the
level you chose and at one level below it.

The 24 evaluation subjects of F8 and the 4 of F10 ran at the command line's default level, which
the runner did not record. They are not rows here.
