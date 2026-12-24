# Evaluation results 2026-12-24

- Date: 2026-12-24
- Skill commit: 8af0803
- Price table in force: pricing/2026-12-22.json
- Cells: sonnet/claude/anthropic/medium/calculator (claude-sonnet-5-6)
- Arms: calculator
- Runs: 6; unscorable: 0; harness-limited (counted apart, in no rate): 0
- Subject prompt SHA-256: 0b35c87053c5afd1972fcd9c08facafd4edd2e1b9ede17fa3e7051ab799d762a; changed since results-2026-12-22.md. Skill source: repository, SKILL.md SHA-256 2bc56662644ab20f19ac81713d15e3abddf37f9cfa31b3041bcab2bc932139cc

## Summary

| Subject | Arm | Harness | Family | Effort | Runs | Limited | Final agreement | Draft agreement | Bound guardrails | Guardrail 4 | Arithmetic correct/stated | Runs with an error | Inputs matched/scored | To equal | Coordinator equal | ttl equal | Marks | USD to decide, median | USD to decide, largest | Over cap | Median minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sonnet | calculator | claude | anthropic | medium | 6 (0 unscorable) | 0 | 6/6 (61.0 to 100.0 percent) | 5/6 | 2/2 | 6/6 | 20/20 | 0 | 110/110 | 6/6 | 6/6 | 6/6 | n/a | 0.2110 | 0.2700 | 0/6 | 1.9 |

## Runs

| Scenario | Subject | Arm | Outcome got | Outcome expected | Final | Draft | Guardrails | Arithmetic | Inputs | To | Coordinator | ttl | Marks | Tokens reported | Tokens measured | Minutes | USD to decide | Harness | Family | Effort | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01-compacted-assessment | sonnet | calculator | pieces | pieces | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 35000 | 2691837 | 2.0 | 0.1820 | claude | anthropic | medium |  |
| 02-fable-to-opus-design | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 60000 | 3016368 | 1.8 | 0.2700 | claude | anthropic | medium |  |
| 07-split-plan | sonnet | calculator | split | split | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 53000 | 2763537 | 2.0 | 0.2600 | claude | anthropic | medium |  |
| 12-crosses-design-heavy | sonnet | calculator | pieces | pieces | yes | no | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 51000 | 1888859 | 1.9 | 0.2400 | claude | anthropic | medium | first failed check: draft |
| 23-band-coordinated-fresh | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 31000 | 2362669 | 1.3 | 0.1480 | claude | anthropic | medium |  |
| 24-cache-lifetime-break-even | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 30500 | 1843500 | 1.0 | 0.1370 | claude | anthropic | medium |  |

## Input misses per symbol

| Symbol | sonnet/claude/anthropic/medium/calculator |
|---|---|

## Diagnostics

- False alarms (guardrails stated that the scenario does not bind): 07-split-plan.sonnet/claude/anthropic/medium/calculator
- Draft line and block disagree: none
- Step 0 line and skill_ran disagree: none
- Em-dashes or banned words in the record: none
- Marks failed (rubric section 7): none
- Outcome pieces where fresh was expected, with a valid plan (counted as a miss): none
- Harness-limited, counted apart and in no rate: none
- Overrun recorded or over the cap, default not taken (guardrail 7: the draft, else continue): flagged 0, of which 0 fail a bound outcome guardrail
