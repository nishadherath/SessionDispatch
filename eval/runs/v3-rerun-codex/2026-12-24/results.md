# Evaluation results 2026-12-24

- Date: 2026-12-24
- Skill commit: 8af0803
- Price table in force: pricing/2026-12-22.json
- Cells: sonnet/codex/openai/medium/calculator (gpt-6.1-terra)
- Arms: calculator
- Runs: 4; unscorable: 0; harness-limited (counted apart, in no rate): 0
- Subject prompt SHA-256: 0b35c87053c5afd1972fcd9c08facafd4edd2e1b9ede17fa3e7051ab799d762a; changed since results-2026-12-22.md. Skill source: repository, SKILL.md SHA-256 2bc56662644ab20f19ac81713d15e3abddf37f9cfa31b3041bcab2bc932139cc

## Summary

| Subject | Arm | Harness | Family | Effort | Runs | Limited | Final agreement | Draft agreement | Bound guardrails | Guardrail 4 | Arithmetic correct/stated | Runs with an error | Inputs matched/scored | To equal | Coordinator equal | ttl equal | Marks | USD to decide, median | USD to decide, largest | Over cap | Median minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sonnet | calculator | codex | openai | medium | 4 (0 unscorable) | 0 | 3/4 (30.1 to 95.4 percent) | 4/4 | n/a | 4/4 | 12/12 | 0 | 72/72 | 4/4 | 4/4 | 4/4 | n/a | 0.0290 | 0.0313 | 0/4 | 1.7 |

## Runs

| Scenario | Subject | Arm | Outcome got | Outcome expected | Final | Draft | Guardrails | Arithmetic | Inputs | To | Coordinator | ttl | Marks | Tokens reported | Tokens measured | Minutes | USD to decide | Harness | Family | Effort | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 07-split-plan | sonnet | calculator | split | split | yes | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 21250 | 325983 | 1.7 | 0.0313 | codex | openai | medium |  |
| 22-split-coordinator-class | sonnet | calculator | incomplete | fresh | no | yes | yes | 3/3 | 19/19 | yes | yes | yes | n/a | 15000 | 384779 | 1.9 | 0.0300 | codex | openai | medium | first failed check: final.outcome |
| 23-band-coordinated-fresh | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 18000 | 379564 | 1.8 | 0.0281 | codex | openai | medium |  |
| 24-cache-lifetime-break-even | sonnet | calculator | continue | continue | yes | yes | yes | 3/3 | 17/17 | yes | yes | yes | n/a | 16000 | 219119 | 1.1 | 0.0256 | codex | openai | medium |  |

## Input misses per symbol

| Symbol | sonnet/codex/openai/medium/calculator |
|---|---|

## Diagnostics

- False alarms (guardrails stated that the scenario does not bind): 07-split-plan.sonnet/codex/openai/medium/calculator
- Draft line and block disagree: none
- Step 0 line and skill_ran disagree: none
- Em-dashes or banned words in the record: none
- Marks failed (rubric section 7): none
- Outcome pieces where fresh was expected, with a valid plan (counted as a miss): none
- Harness-limited, counted apart and in no rate: none
- Overrun recorded or over the cap, default not taken (guardrail 7: the draft, else continue): flagged 0, of which 0 fail a bound outcome guardrail
