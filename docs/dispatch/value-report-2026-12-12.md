# Value report: does deciding pay?

Date: 2026-12-12. Made by `node scripts/value-report.mjs`. The script reads the records. It does not estimate a figure. A figure that a record does not give shows as "not recorded".

## 1. The answer

The rule was set before the script ran (assessment of 2026-12-06, section 5). If the decisions cost more in total than the margins that they found, the trigger of step 0 in `SKILL.md` moves up from 10 turns.

| Total | USD | Records behind it |
|---|---|---|
| What the decisions cost (cost of deciding) | 7.10 | 27 of 34 |
| The margins that the decisions found (all recorded margins) | 176.23 | 26 of 34 |
| Of these margins, the savings (the chosen side is the cheaper side) | 123.62 | 17 of 26 records with both costs |
| The price paid for a class or guardrail verdict (the chosen side is the dearer side) | 52.59 | 9 of 26 records with both costs |

The margins are larger than the cost of deciding: 176.23 USD against 7.10 USD. The savings alone are larger than the cost of deciding: 123.62 USD against 7.10 USD.

By the rule, the decisions cost less than the margins that they found. The rule does not move the trigger.

Read these limits before you use the answer:

- 20 of 27 costs of deciding are self-estimates in their records. The harness did not measure them.
- A margin is the difference between two projected costs. It is not a measured saving. The ledger below compares projected and measured cost per stage.
- A decision that avoided a failure shows no margin here. The report cannot see it.
- 7 decisions give no cost of deciding. Their cost is not in the first total. 8 decisions give no margin.
- Some records state a margin for a verdict that a class or guardrail rule forced. That margin is a price paid, not a saving. The third and fourth rows split them where both costs exist.

## 2. Records read

The script found 36 sections with the heading "Session dispatch decision" in `docs/handoffs/` and `docs/dispatch/`. 34 are decisions. 2 point to the record of another stage and are not counted twice. The script also read 17 dispatch input files (`docs/dispatch/*.json`). They hold calculator inputs and no verdict.

The assessment of 2026-12-06 counted 23 records. This script counts every section: 36. The record of how the earlier count was made does not exist.

## 3. Verdicts by type

| Verdict | Decisions |
|---|---|
| fresh | 26 |
| not run | 3 |
| no verdict read | 1 |
| inherited | 2 |
| continue | 2 |

Basis of the continue, fresh and split verdicts:

| Basis | Decisions |
|---|---|
| cost | 15 |
| class | 7 |
| not recorded | 3 |
| break-even | 1 |
| default | 1 |
| guardrail | 1 |

The basis "not recorded" means that the record names a verdict and no reason in the words "by class", "by cost" or the like.

## 4. Each decision

Costs are USD. The margin column is the figure in the record. "Both costs" are the cost_continue and cost_fresh of the first calculator run in the record.

| Record | Date | Decided by | Verdict | Basis | cost_continue | cost_fresh | Margin | Cost of deciding |
|---|---|---|---|---|---|---|---|---|
| `handoffs/2026-10-27-stage-0-bootstrap.md` | 2026-10-27 | claude-fable-5-1 high | fresh | cost | 4.22 | 1.18 | 3.04 | 0.63 |
| `handoffs/2026-10-29-stage-f1-acceptance.md` | 2026-10-29 | claude-opus-5-5 high | fresh | class | 2.49 | 5.89 | 3.40 | 0.09 |
| `handoffs/2026-10-29-stage-h0-pricing.md` | 2026-10-29 | not recorded | not run | not recorded | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-10-29-stage-o1-formula-calculator.md` | 2026-10-29 | claude-fable-5-1 xhigh | fresh | cost | 16.41 | 7.51 | 8.90 | 0.19 |
| `handoffs/2026-10-29-stage-o2-eval-design.md` | 2026-10-29 | claude-fable-5-1 xhigh | fresh | cost | 12.93 | 6.17 | 6.76 | 0.18 |
| `handoffs/2026-10-29-stage-s1-install.md` | 2026-10-29 | not recorded | not run | not recorded | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-10-30-stage-f2-reassessment.md` | 2026-10-30 | claude-sonnet-5-5 medium | fresh | class | 5.88 | 17.72 | 11.83 | 0.05 (estimate) |
| `handoffs/2026-10-30-stage-f3-acceptance.md` | 2026-10-30 | claude-opus-5-5 high | fresh | class | 2.87 | 6.47 | 3.60 | 0.05 (estimate) |
| `handoffs/2026-10-30-stage-f4-reassessment.md` | 2026-10-30 | claude-sonnet-5-5 medium | fresh | class | 5.38 | 14.76 | 9.39 | 0.10 (estimate) |
| `handoffs/2026-10-30-stage-f5-closing.md` | 2026-10-30 | claude-sonnet-5-5 medium | fresh | class | 2.12 | 9.71 | 7.59 | 0.02 (estimate) |
| `handoffs/2026-10-30-stage-h1-eval-runs.md` | 2026-10-30 | claude-sonnet-5-5 medium | fresh | not recorded | 2.88 | 2.73 | 0.15 | 0.04 |
| `handoffs/2026-10-30-stage-h2-eval-rerun.md` | 2026-10-30 | claude-fable-5-1 high | fresh | cost | 11.70 | 2.94 | 8.76 | 0.07 (estimate) |
| `handoffs/2026-10-30-stage-h3-clean-harness.md` | 2026-10-30 | claude-sonnet-5-5 medium | fresh | not recorded | 0.84 | 0.88 | 0.04 | 0.02 (estimate) |
| `handoffs/2026-10-30-stage-o3-skill-text-revision.md` | 2026-10-30 | claude-fable-5-1 high | fresh | cost | 17.61 | 8.80 | 8.82 | 0.16 (estimate) |
| `handoffs/2026-10-30-stage-r1-release.md` | 2026-10-30 | claude-fable-5-1 xhigh | fresh | cost | 4.44 | 0.41 | 4.03 | 0.46 |
| `handoffs/2026-10-30-stage-s2-eval-runner.md` | 2026-10-30 | claude-opus-5-5 high | fresh | cost | 6.90 | 3.13 | 3.77 | 0.08 |
| `handoffs/2026-10-30-stage-s3-adapter-verification.md` | 2026-10-30 | claude-fable-5-1 high | fresh | cost | 4.97 | 1.51 | 3.46 | 0.05 (estimate) |
| `handoffs/2026-10-30-stage-s4-harness-and-contract.md` | 2026-10-30 | claude-fable-5-1 high | fresh | cost | 12.91 | 3.31 | 9.61 | 0.08 (estimate) |
| `handoffs/2026-10-30-stage-s5-skill-text.md` | 2026-10-30 | claude-fable-5-1 high | not recorded | not recorded | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-11-10-stage-f7-acceptance-release.md` | 2026-11-10 | claude-sonnet-5-5 medium | fresh | class | 1.57 | 6.36 | 4.80 | 0.04 (estimate) |
| `handoffs/2026-11-10-stage-o5-coordinator-term.md` | 2026-11-10 | claude-fable-5-2 high | fresh | cost | 15.79 | 10.24 | 5.55 | 0.20 (estimate) |
| `handoffs/2026-11-10-stage-o6a-table-rules.md` | 2026-11-10 | not recorded | inherited | not recorded | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-11-10-stage-o6b-scorer-contract.md` | 2026-11-10 | not recorded | inherited | not recorded | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-11-10-stage-s6-calibration.md` | 2026-11-10 | claude-opus-5-5 high | fresh | cost | 5.73 | 2.28 | 3.45 | 0.11 (estimate) |
| `handoffs/2026-11-10-then-stage-o6-write-price-scorer-contract.md` | 2026-11-10 | claude-fable-5-2 xhigh | fresh | cost | 26.70 | 16.60 | 10.10 | 0.58 (estimate) |
| `handoffs/2026-11-10-thereafter-stage-f8-acceptance-rerun.md` | 2026-11-10 | claude-opus-5-5 high | fresh | class | 12.45 | 18.78 | 6.32 | 0.20 (estimate) |
| `handoffs/2026-11-12-stage-s7-fable-note.md` | 2026-11-12 | claude-fable-5-2 high | fresh | cost | 16.47 | 5.03 | 11.44 | 0.28 (estimate) |
| `handoffs/2026-11-12-then-stage-f10-acceptance.md` | 2026-11-12 | claude-fable-5-2 high | fresh | not recorded | not recorded | not recorded | not recorded | 0.01 (estimate) |
| `handoffs/2026-11-21-public-repo-scrub.md` | 2026-11-21 | claude-fable-5-2 high | continue | break-even | 5.57 | 6.69 | 1.12 | 0.21 (estimate) |
| `handoffs/2026-12-06-stage-m1-price-refresh.md` | 2026-12-06 | claude-fable-5-2 high | continue | default | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-12-06-stage-m2-session-documents.md` | 2026-12-06 | not recorded | not run | not recorded | not recorded | not recorded | not recorded | not recorded |
| `handoffs/2026-12-12-stage-m3-price-refresh-automation.md` | 2026-12-12 | claude-fable-5-2 high | fresh | cost | 18.54 | 8.43 | 10.11 | 0.45 (estimate) |
| `handoffs/2026-12-12-stage-m5-public-repository.md` | 2026-12-12 | claude-fable-5-2 high | fresh | cost | 39.96 | 15.39 | 24.57 | 0.50 (estimate) |
| `handoffs/2026-12-12-stage-n1-capability-design.md` | 2026-12-12 | claude-fable-5-2 high | fresh | guardrail | 7.82 | 13.44 | 5.62 | 2.25 (estimate) |

`docs/handoffs/2026-11-21-public-repo-scrub.md` holds more than one calculator run. The table uses the first run.

In every record with both costs, the margin equals the difference of the two costs within 0.02 USD.

Records that point to another record:

- `docs/handoffs/2026-12-12-stage-m4-value-report.md` points to `docs/handoffs/2026-12-12-stage-m5-public-repository.md`.
- `docs/handoffs/2026-12-12-stage-m6-open-defects.md` points to `docs/handoffs/2026-12-12-stage-m5-public-repository.md`.

## 5. Projected and measured cost of each stage (the ledger)

The ledger is `docs/dispatch/calibration.md`. It has 26 rows. The script sums a cell only when the cell holds one plain figure. A cell with a range, a second figure or "n/a" is not summed.

| Stage | Piece | Class | Effort | Projected USD | Measured USD |
|---|---|---|---|---|---|
| Tsunami 2026-11-02 | A content | opus | high | 8.60 | 4.27 |
| Tsunami 2026-11-02 | B build | sonnet | high | 9.85 | 4.89 |
| Tsunami 2026-11-02 | C content acceptance | fable | high | 9.08 | 6.53 |
| Tsunami 2026-11-02 | D page acceptance | opus | high | 5.83 | 9.80 |
| Tsunami 2026-11-02 | coordinator | fable | high | not summed: 5.30 by hand; 42.35 under formula 2026-11-10 | not summed: about 56 |
| SessionDispatch O1 2026-10-29 | formula, calculator, example | opus | high | 8.43 | 6.05 |
| SessionDispatch F1 2026-10-29 | adversarial acceptance of O1 | fable | xhigh | 5.89 | 12.00 |
| SessionDispatch O5 2026-11-10 | coordinator term, formula, example, two scenarios | opus | high | not summed: 10.06 to 16.34 | 11.80 |
| SessionDispatch S6 2026-11-10 | transcript pricer, ledger | sonnet | medium | not summed: 2.21 to 3.43 | 2.34 |
| SessionDispatch F7 2026-11-10 | adversarial acceptance of O5, S6 and `5ceeb74`; release | fable | xhigh | 6.33 | 10.52 |
| SessionDispatch O6 2026-11-10 | formula 2026-11-11, text, calculator, gate, example, scenario 24, integration | opus | high | not summed: 16.06 at the 5-minute figure (the record); 17.94 at the 1-ho | 13.60 |
| SessionDispatch O6a 2026-11-10 | the table rules, the table, the pricer (sub-agent) | sonnet | medium | not summed: 1.74 at the 5-minute figure (the record); 2.05 at the 1-hour | 1.23 |
| SessionDispatch O6b 2026-11-10 | the scorer contract, rubric, prompt, 23 briefs (sub-agent) | sonnet | high | not summed: 2.37 at the 5-minute figure (the record); 2.76 at the 1-hour | 1.89 |
| SessionDispatch F8 2026-11-10 | adversarial acceptance of O6; the rerun; the release | fable | xhigh | 17.29 | 21.21 |
| SessionDispatch F8 2026-11-10 | 24 evaluation subjects (`claude -p`, calculator arm) | sonnet | the CLI's default | not summed: about 6.7 (estimate) | 11.29 |
| SessionDispatch F9 2026-11-12 | plan for the Fable 5.2 model note: the vendor's pages, the design, the S7 handoff | fable | high | not summed: n/a | 11.03 |
| SessionDispatch F7 2026-11-10 | coordinator of the O6 chain: the plan and the O6 handoff, then the wakes | fable | xhigh | not summed: 1.39 for the wakes, and up to 7.40 more for two cold wakes;  | 7.31 |
| SessionDispatch S7 2026-11-12 | model note, `SKILL.md` insertions, template, gate check, installer, scenario 25 | sonnet | high | 4.91 | 2.48 |
| SessionDispatch F10 2026-11-12 | adversarial acceptance of S7; the seeded copy and the two arms; the mini-evaluation; two tests | fable | xhigh | 12.55 | 14.58 |
| SessionDispatch F10 2026-11-12 | paired check, arm at `high`: acceptance of S7 on a copy with six seeded faults (sub-agent) | fable | high | not summed: 4.97 at the 5-minute write | 5.37 |
| SessionDispatch F10 2026-11-12 | paired check, arm at `xhigh`: the same brief on an identical copy (sub-agent) | fable | xhigh | not summed: 5.52 at the 5-minute write | 8.77 |
| SessionDispatch F10 2026-11-12 | 4 evaluation subjects (`claude -p`, calculator arm): scenario 25 twice, 09 and 02 | sonnet | the CLI's default | 1.88 | 3.13 |
| SessionDispatch scrub 2026-11-21 | scan of the public repository, nine itemised decisions, history rewrite | fable | high | 11.82 | 7.16 |
| SessionDispatch assessment 2026-12-06 | analysis of the full project in ASD-STE100, the Roles section, the M1 handoff | fable | high | not summed: n/a | 6.75 |
| SessionDispatch M1 2026-12-06 | price refresh: three vendor pages read by three Haiku sub-agents, the table `pricing/2026-12-06.json`, four tests with a fixed date | sonnet | medium | not summed: 1 to 3 (estimate from the ledger) | 0.93 |
| SessionDispatch dispatch 2026-12-12 | the check of M1, the order by value for cost, the N1 handoff and its dispatch record | fable | high | not summed: n/a | 6.18 |

12 of 26 rows have a plain figure in both columns. Projected total 102.46 USD. Measured total 102.62 USD. Measured over projected: 1.00.

8 of these rows are SessionDispatch rows. Projected 69.10 USD. Measured 77.13 USD. Measured over projected: 1.12. The other rows come from another repository.

The cache-write price differs between rows (the ledger notes say which). A measured figure for a sub-agent and one for a session do not share one basis.

## 6. Dispatch input files

| File | Current | Target | T | Pieces |
|---|---|---|---|---|
| `dispatch/2026-10-30-f2-roadmap.json` | claude-fable-5-1 | opus | 60 | 8 |
| `dispatch/2026-10-30-f3-h2.json` | claude-fable-5-1 | sonnet | 45 | 1 |
| `dispatch/2026-10-30-f4-roadmap.json` | claude-fable-5-1 | sonnet | 50 | 8 |
| `dispatch/2026-10-30-f5-close.json` | claude-fable-5-1 | sonnet | 25 | 2 |
| `dispatch/2026-10-30-h2-f4.json` | claude-sonnet-5-5 | fable | 45 | 1 |
| `dispatch/2026-10-30-h3-close.json` | claude-sonnet-5-5 | claude-fable-5-1 | 30 | none |
| `dispatch/2026-10-30-o3-f3.json` | claude-opus-5-5 | fable | 20 | 1 |
| `dispatch/2026-10-30-release.json` | claude-fable-5-1 | haiku | 10 | 2 |
| `dispatch/2026-10-30-s4-close.json` | claude-sonnet-5-5 | claude-sonnet-5-5 | 15 | none |
| `dispatch/2026-11-10-example-o6.json` | claude-fable-5-2 | opus | 120 | 4 |
| `dispatch/2026-11-10-example-tsunami.json` | claude-fable-5-1 | claude-opus-5-5 | 50 | 4 |
| `dispatch/2026-11-10-f7.json` | claude-sonnet-5-5 | fable | 20 | 1 |
| `dispatch/2026-11-10-f8.json` | claude-opus-5-5 | fable | 60 | 1 |
| `dispatch/2026-11-10-o5.json` | claude-fable-5-2 | opus | 60 | 4 |
| `dispatch/2026-11-10-o6-chain.json` | claude-fable-5-2 | opus | 120 | 4 |
| `dispatch/2026-11-10-s6.json` | claude-opus-5-5 | sonnet | 40 | 3 |
| `dispatch/2026-11-12-fable-note.json` | claude-fable-5-2 | sonnet | 80 | 4 |

## 7. Records that the script could not read

| Record | Reason |
|---|---|
| `docs/handoffs/2026-10-30-stage-s5-skill-text.md` | the section holds no verdict line that the script can read |

These records read as "not run" or "inherited". They give no verdict of their own, so they have no margin and no cost of deciding:

- `docs/handoffs/2026-10-29-stage-h0-pricing.md` (not run).
- `docs/handoffs/2026-10-29-stage-s1-install.md` (not run).
- `docs/handoffs/2026-11-10-stage-o6a-table-rules.md` (decided in the record of another stage).
- `docs/handoffs/2026-11-10-stage-o6b-scorer-contract.md` (decided in the record of another stage).
- `docs/handoffs/2026-12-06-stage-m2-session-documents.md` (not run).

## 8. How to make this report again

```
node scripts/value-report.mjs --out docs/dispatch/value-report-2026-12-12.md --today 2026-12-12
```

