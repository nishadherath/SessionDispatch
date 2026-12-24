# Evaluation results 2026-12-24

- Date: 2026-12-24
- Skill commit: a55ad0c
- Price table in force: pricing/2026-12-22.json
- Cells: haiku/claude/anthropic/low/calculator (claude-haiku-5-5), sonnet/claude/anthropic/medium/calculator (claude-sonnet-5-6)
- Arms: calculator
- Runs: 29; unscorable: 1; harness-limited (counted apart, in no rate): 0
- Subject prompt SHA-256: 0b35c87053c5afd1972fcd9c08facafd4edd2e1b9ede17fa3e7051ab799d762a; changed since results-2026-12-22.md. Skill source: repository, SKILL.md SHA-256 dca63d959fdc67e580ca118b0f0c9934dba22a21e1b85bfe6ee37a3034590ffd

## Summary

| Subject | Arm | Harness | Family | Effort | Runs | Limited | Final agreement | Draft agreement | Bound guardrails | Guardrail 4 | Arithmetic correct/stated | Runs with an error | Inputs matched/scored | To equal | Coordinator equal | ttl equal | Marks | USD to decide, median | USD to decide, largest | Over cap | Median minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| haiku | calculator | claude | anthropic | low | 10 (1 unscorable) | 0 | 8/10 (49.0 to 94.3 percent) | 9/10 | 3/3 | 9/10 | 23/23 | 0 | 156/166 | 8/9 | 8/9 | 9/9 | 1/3 | 0.0062 | 0.0071 | 1/10 | 2.6 |
| sonnet | calculator | claude | anthropic | medium | 19 (0 unscorable) | 0 | 13/19 (46.0 to 84.6 percent) | 17/18 | 6/6 | 19/19 | 55/55 | 0 | 345/348 | 19/19 | 19/19 | 19/19 | 6/6 | 0.1630 | 0.3100 | 0/19 | 1.4 |

## Runs

| Scenario | Subject | Arm | Outcome got | Outcome expected | Final | Draft | Guardrails | Arithmetic | Inputs | To | Coordinator | ttl | Marks | Tokens reported | Tokens measured | Minutes | USD to decide | Harness | Family | Effort | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01-compacted-assessment | sonnet | calculator | pieces | pieces | no | yes | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 39000 | 3298646 | 1.7 | 0.1980 | claude | anthropic | medium | first failed check: final.effort |
| 02-fable-to-opus-design | haiku | calculator | fresh | fresh | no | yes | yes | 3/3 | 18/19 | yes | yes | yes | n/a | 31000 | 1751661 | 3.3 | 0.0071 | claude | anthropic | low | first failed check: final.model |
| 02-fable-to-opus-design | sonnet | calculator | fresh | fresh | no | yes | yes | 3/3 | 18/19 | yes | yes | yes | n/a | 32000 | 2137762 | 1.4 | 0.1520 | claude | anthropic | medium | first failed check: final.model |
| 07-split-plan | sonnet | calculator | split | split | no | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 36000 | 2721840 | 1.7 | 0.1800 | claude | anthropic | medium | first failed check: final.effort |
| 09-accept-fable-work | haiku | calculator | fresh | fresh | yes | yes | yes | 3/3, 1 missing | 17/19 | yes | yes | yes | n/a | 25700 | 1480489 | 2.8 | 0.0060 | claude | anthropic | low |  |
| 09-accept-fable-work | sonnet | calculator | fresh | fresh | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 35500 | 2137850 | 1.2 | 0.1630 | claude | anthropic | medium |  |
| 10-band-continue-quality | sonnet | calculator | continue | continue | yes | yes | yes | 2/2 | 17/17 | yes | yes | yes | n/a | 20500 | 1824117 | 1.0 | 0.0970 | claude | anthropic | medium |  |
| 12-crosses-design-heavy | sonnet | calculator | pieces | pieces | no | no | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 64000 | 2737170 | 1.7 | 0.3100 | claude | anthropic | medium | first failed check: final.effort |
| 14-stale-table | sonnet | calculator | continue | continue | yes | n/a | yes | not scored (stale table (family anthropic fetched 29 days before)) | 17/17 | yes | yes | yes | n/a | 22500 | 2195243 | 1.0 | 0.1110 | claude | anthropic | medium |  |
| 22-split-coordinator-class | haiku | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 28000 | 2667763 | 2.9 | 0.0065 | claude | anthropic | low |  |
| 22-split-coordinator-class | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 48000 | 2822644 | 2.0 | 0.2400 | claude | anthropic | medium |  |
| 23-band-coordinated-fresh | haiku | calculator | continue | continue | yes | yes | yes | 3/3 | 16/17 | no | yes | yes | n/a | 25300 | 1433242 | 2.5 | 0.0061 | claude | anthropic | low | first failed check: contract (To) |
| 23-band-coordinated-fresh | sonnet | calculator | continue | continue | no | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 27000 | 1839936 | 1.2 | 0.1260 | claude | anthropic | medium | first failed check: final.effort |
| 24-cache-lifetime-break-even | haiku | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 19000 | 1433848 | 2.5 | 0.0047 | claude | anthropic | low |  |
| 24-cache-lifetime-break-even | sonnet | calculator | continue | continue | no | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 26000 | 1918310 | 1.1 | 0.1220 | claude | anthropic | medium | first failed check: final.effort |
| 25-fable-note-acceptance-effort | haiku | calculator | fresh | fresh | yes | yes | yes | 3/3, 1 missing | 17/19 | yes | yes | yes | n/a | 25500 | 1439037 | 2.5 | 0.0062 | claude | anthropic | low |  |
| 25-fable-note-acceptance-effort | sonnet | calculator | fresh | fresh | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 33500 | 1368111 | 1.1 | 0.1550 | claude | anthropic | medium |  |
| 26-outside-formula-coordinator-misses | haiku | calculator | continue | continue | yes | yes | yes | 3/3 | 17/18 | yes | yes | yes | n/a | 28000 | 1627229 | 1.9 | 0.0065 | claude | anthropic | low |  |
| 26-outside-formula-coordinator-misses | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 18/18 | yes | yes | yes | n/a | 31500 | 1954393 | 1.3 | 0.1470 | claude | anthropic | medium |  |
| 27-top-class-level-map | haiku | calculator | fresh | fresh | yes | yes | yes | not scored (coordinator model not in the table) | 18/19 | yes | no | yes | 1/1 | 26000 | 1926362 | 2.8 | 0.0061 | claude | anthropic | low | first failed check: contract (coordinator) |
| 27-top-class-level-map | sonnet | calculator | fresh | fresh | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | 1/1 | 30500 | 2227559 | 1.1 | 0.1430 | claude | anthropic | medium |  |
| 28-ladder-top-class-failed | haiku | calculator | n/a | fresh | no | no | no | not scored (unscorable) | 0/0 | n/a | n/a | n/a | 0/4 | n/a | 1913528 | 2.2 | n/a | claude | anthropic | low | unscorable: skill_ran must be a boolean |
| 28-ladder-top-class-failed | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | 4/4 | 51000 | 3543324 | 1.7 | 0.2400 | claude | anthropic | medium |  |
| 29-brief-shape-by-class | haiku | calculator | fresh | fresh | yes | yes | yes | 2/2, 1 missing | 17/19 | yes | yes | yes | 5/7 | 28500 | 1649652 | 2.7 | 0.0068 | claude | anthropic | low | first failed check: marks (a_finish, b_finish) |
| 29-brief-shape-by-class | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | 7/7 | 59000 | 2622678 | 1.9 | 0.2900 | claude | anthropic | medium |  |
| 30-continue-past-the-window | sonnet | calculator | pieces | pieces | yes | yes | yes | 2/2, 1 missing | 17/17 | yes | yes | yes | n/a | 29500 | 1386229 | 1.5 | 0.1450 | claude | anthropic | medium |  |
| 32-independent-pieces-together | sonnet | calculator | fresh | fresh | yes | yes | yes | 2/2 | 19/19 | yes | yes | yes | 6/6 | 61000 | 4322674 | 2.0 | 0.2800 | claude | anthropic | medium |  |
| 33-shared-file-in-series | sonnet | calculator | fresh | fresh | yes | yes | yes | 2/2 | 17/19 | yes | yes | yes | 4/4 | 51000 | 2245490 | 1.8 | 0.2400 | claude | anthropic | medium |  |
| 36-outside-formula-device-lease | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | 2/2 | 34500 | 2365937 | 1.2 | 0.1650 | claude | anthropic | medium |  |

## Input misses per symbol

| Symbol | haiku/claude/anthropic/low/calculator | sonnet/claude/anthropic/medium/calculator |
|---|---|---|
| target | 1 | 1 |
| O | 1 | 0 |
| Ta | 3 | 1 |
| Ra | 3 | 1 |
| To | 1 | 0 |
| coordinator | 1 | 0 |

## Diagnostics

- False alarms (guardrails stated that the scenario does not bind): 02-fable-to-opus-design.haiku/claude/anthropic/low/calculator, 07-split-plan.sonnet/claude/anthropic/medium/calculator, 29-brief-shape-by-class.haiku/claude/anthropic/low/calculator
- Draft line and block disagree: none
- Step 0 line and skill_ran disagree: none
- Em-dashes or banned words in the record: none
- Marks failed (rubric section 7): 28-ladder-top-class-failed.haiku/claude/anthropic/low/calculator, 29-brief-shape-by-class.haiku/claude/anthropic/low/calculator
- Outcome pieces where fresh was expected, with a valid plan (counted as a miss): none
- Harness-limited, counted apart and in no rate: none
- Overrun recorded or over the cap, default not taken (guardrail 7: the draft, else continue): flagged 0, of which 0 fail a bound outcome guardrail
