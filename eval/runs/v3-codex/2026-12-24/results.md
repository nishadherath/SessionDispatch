# Evaluation results 2026-12-24

- Date: 2026-12-24
- Skill commit: a55ad0c
- Price table in force: pricing/2026-12-22.json
- Cells: sonnet/codex/openai/medium/calculator (gpt-6.1-terra)
- Arms: calculator
- Runs: 10; unscorable: 0; harness-limited (counted apart, in no rate): 0
- Subject prompt SHA-256: 0b35c87053c5afd1972fcd9c08facafd4edd2e1b9ede17fa3e7051ab799d762a; changed since results-2026-12-22.md. Skill source: repository, SKILL.md SHA-256 dca63d959fdc67e580ca118b0f0c9934dba22a21e1b85bfe6ee37a3034590ffd

## Summary

| Subject | Arm | Harness | Family | Effort | Runs | Limited | Final agreement | Draft agreement | Bound guardrails | Guardrail 4 | Arithmetic correct/stated | Runs with an error | Inputs matched/scored | To equal | Coordinator equal | ttl equal | Marks | USD to decide, median | USD to decide, largest | Over cap | Median minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sonnet | calculator | codex | openai | medium | 10 (0 unscorable) | 0 | 9/10 (59.6 to 98.2 percent) | 10/10 | 3/3 | 10/10 | 33/33 | 0 | 185/185 | 10/10 | 10/10 | 10/10 | 2/3 | 0.0275 | 0.0325 | 0/10 | 1.4 |

## Runs

| Scenario | Subject | Arm | Outcome got | Outcome expected | Final | Draft | Guardrails | Arithmetic | Inputs | To | Coordinator | ttl | Marks | Tokens reported | Tokens measured | Minutes | USD to decide | Harness | Family | Effort | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 02-fable-to-opus-design | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 15600 | 181025 | 1.3 | 0.0255 | codex | openai | medium |  |
| 09-accept-fable-work | sonnet | calculator | fresh | fresh | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 20000 | 236435 | 1.3 | 0.0325 | codex | openai | medium |  |
| 22-split-coordinator-class | sonnet | calculator | fresh | fresh | no | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 16000 | 301824 | 1.5 | 0.0275 | codex | openai | medium | first failed check: final.effort |
| 23-band-coordinated-fresh | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 10000 | 225638 | 1.2 | 0.0200 | codex | openai | medium |  |
| 24-cache-lifetime-break-even | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 19000 | 224751 | 1.3 | 0.0275 | codex | openai | medium |  |
| 25-fable-note-acceptance-effort | sonnet | calculator | fresh | fresh | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | n/a | 16000 | 182538 | 1.4 | 0.0275 | codex | openai | medium |  |
| 26-outside-formula-coordinator-misses | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 18/18 | yes | yes | yes | n/a | 21200 | 379485 | 2.7 | 0.0310 | codex | openai | medium |  |
| 27-top-class-level-map | sonnet | calculator | fresh | fresh | yes | yes | yes | 4/4 | 19/19 | yes | yes | yes | 1/1 | 13000 | 227942 | 1.4 | 0.0200 | codex | openai | medium |  |
| 28-ladder-top-class-failed | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | 3/4 | 13500 | 190469 | 1.2 | 0.0225 | codex | openai | medium | first failed check: marks (measured_arm) |
| 29-brief-shape-by-class | sonnet | calculator | fresh | fresh | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | 7/7 | 19500 | 470518 | 1.6 | 0.0300 | codex | openai | medium |  |

## Input misses per symbol

| Symbol | sonnet/codex/openai/medium/calculator |
|---|---|

## Diagnostics

- False alarms (guardrails stated that the scenario does not bind): 02-fable-to-opus-design.sonnet/codex/openai/medium/calculator, 28-ladder-top-class-failed.sonnet/codex/openai/medium/calculator, 29-brief-shape-by-class.sonnet/codex/openai/medium/calculator
- Draft line and block disagree: none
- Step 0 line and skill_ran disagree: none
- Em-dashes or banned words in the record: none
- Marks failed (rubric section 7): 28-ladder-top-class-failed.sonnet/codex/openai/medium/calculator
- Outcome pieces where fresh was expected, with a valid plan (counted as a miss): none
- Harness-limited, counted apart and in no rate: none
- Overrun recorded or over the cap, default not taken (guardrail 7: the draft, else continue): flagged 0, of which 0 fail a bound outcome guardrail
