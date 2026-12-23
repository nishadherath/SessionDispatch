# Live status

The rolling view of the work: done, in progress, left to do, each with a
time estimate, and the decisions waiting on the operator. The session
doing the work updates it at every stage boundary and whenever an
estimate moves by more than a quarter (AGENTS.md rule 11). Handoffs in
`docs/handoffs/` are the per-stage snapshots; the roadmap and its
arithmetic are in the newest `docs/assessment-YYYY-MM-DD.md`.

Last updated: 2026-12-24, seventy-fifth update, by the session of Stages T2 and V2 (claude-opus-5-6, high).
Done since the last update: Stage V1 is merged into `main` at `ab8f7c9` (434 of 434 tests on `main`), and Stage V2, the price stage (row 2). P4-1 and P1-6: the calculator refuses a table that breaks a rule, and a piece effort that is not one of the five steps. P4-2: two pulls at one time do not replace each other's table. P4-3: `check-pricing.mjs --age` refuses a table that is not valid.
Gate exit 0 (209 files read, 0 findings). Full tests: 439 of 439. Cost: about 3.34 USD at list price, with the reading of the D36 runs and the merge of V1; the estimate was 2 to 4 on Sonnet.
Open: the four installed copies are behind (the scripts of V1 and V2, one sentence of `SKILL.md`). No tag was made, on the operator's instruction.

## Dashboards

- `docs/status.md` (this file): work done, work in progress, work to do, decisions.
- `docs/dispatch/calibration.md`: the cost ledger. It shows the projected cost and the measured cost of each stage.
- `docs/handoffs/`: one file for each stage. The file of the active stage has the status `ready` or `in-progress`.
- `docs/assessment-2026-12-12.md`: the order of the stages in force, by value for cost: M2 to M7 and N1 to N3.
- `docs/optimisation-2026-12-19.md`: the skills and Claude Code features that cut cost, the measured baseline, and the stages Q1 to Q10.
- `docs/assessment-2026-12-06.md`: the analysis in force for the other questions: deliverables, how it works, assessment, status and decisions D21 to D25.
- `docs/assessment-2026-11-12.md`: the plan for the Fable 5.2 model note, its stages and decision D17.
- `models/claude-fable-5-2.md`: the model note. The skill reads it only when a session, a piece or a coordinator runs on `claude-fable-5-2`.
- `docs/acceptance-2026-11-10-f8.md`: the F8 acceptance of Stage O6, its findings, and the rerun against its thresholds.
- `docs/acceptance-2026-11-10-f7.md`: the F7 acceptance, its findings, and decisions D14 and D15.
- `eval/results-<date>.md`: the evaluation results. The newest file is `eval/results-2026-12-24.md`.

## Done

Older rows are in `docs/status-archive.md`.

| Stage | Date | Result |
|---|---|---|
| Stage T1: the verdict `pieces` (D30) | 2026-12-22 | Formula 2026-12-22, `cost_pieces`, `examples/2026-12-22-sessiondispatch-stage-t1.md`, the text items R7, P1-2 and A3. 12.75 USD measured, 15.74 projected for the two pieces. |
| Stage U1: the standing orders | 2026-12-22 | `SKILL.md`, `templates/dispatch-run.md`, `scripts/plan-check.mjs`, `scripts/dispatch-hook.mjs`, scenarios 32 to 35, the price table of 2026-12-22. Handoff: `docs/handoffs/2026-12-22-stage-u1-standing-orders.md`. |
| Stage T2: the room of a piece and the dispatcher's misses (F19, F20) | 2026-12-24 | Formula 2026-12-24, input Mo, `examples/2026-12-24-sessiondispatch-stage-t1-again.md`, scenario 36. 432 of 432 tests. 6.700 USD measured, 8 to 12 estimated. Handoff: `docs/handoffs/2026-12-24-stage-t2-room-and-misses.md`. |
| Stage V1: CI green | 2026-12-24 | A shared main-module check, one test corrected, a smaller tree copy, failing tests named in CI. 434 of 434 tests. 2.506 USD measured. Handoff: `docs/handoffs/2026-12-24-stage-v1-ci-green.md`. |
| Stage V2: the price rules (P4-1, P1-6, P4-2, P4-3) | 2026-12-24 | The calculator applies the table rules, the pull never replaces a table, `--age` validates. 439 of 439 tests. About 3.34 USD measured. Handoff: `docs/handoffs/2026-12-24-stage-v2-price-rules.md`. |

## In progress

| Stage | Session | Class, effort | Where | Estimate |
|---|---|---|---|---|
| No stage is in progress | | | | |

The dated install history is in `docs/status-archive.md`.

## To do

From `docs/design-2026-12-12-capability.md` section 10 and from the reports of the stages. Stage N2 is built and accepted, and Stage N3 is done. The rows 1 to 5 come from the findings of `docs/acceptance-2026-12-13-stage-n2.md` and from the causes in `eval/README.md`; each finding has its owner there.

| Order | Stage | Class, effort | Estimate | Waits for |
|---|---|---|---|---|
| 1 | Done: Stage T2, 2026-12-24 (F19, F20). The numbers of the other rows stay | | | |
| 2 | Done: Stage V2, 2026-12-24 (P4-1, P1-6, P4-2, P4-3) | | | |
| 3 | Runner stage: `cost_split` is recomputed for the stage where the skill prices one piece (scenarios 01 and 12, 2026-12-22); the retry of a harness-limited run (P2-2), a second `prepare` (P2-3), the withheld-name list (P2-4), the tests of the runner (P2-5), the long-context price in `usd_priced` (P2-6), a run with no record in n (P3-2), the scorer takes S from the record, an Antigravity adapter | sonnet, high | 4 to 8 USD (estimate) | none; the adapter needs an Antigravity login |
| 4 | Gate and scenarios: a gate check of the Model and effort section of each adapter (P1-1); scenarios 02 and 09 get a table with effort data (R6); the two model notes follow the ledger (P1-3, P1-4) | sonnet, medium | 2 to 3 USD (estimate) | none |
| 5 | The cells that did not run: Haiku at `low`; the Codex Sonnet-class cell again after row 4; the Antigravity cells | fable, high, as coordinator | 5 to 20 USD of runs (estimate) | rows 3 and 4; the operator's yes for the runs |
| 6 | A measured check of a class of deepseek, kimi or glm | a stage after a harness for the family is installed | not projected | a harness for the family |
| 7 | Stages Q1 to Q5 of `docs/optimisation-2026-12-19.md`: prune the baseline, the allowlist, four event scripts, the size of this file, four sub-agent files | sonnet, medium | 5.57 USD (projection); 20 to 45 min each | D31 |
| 9 | The one Ubuntu failure of 2026-12-24 (run 51443741909, `Tests`, 204 s): find the test from the job log, or from the annotation of a later failure | sonnet, medium | under 1 USD (estimate) | the operator's copy of the log, or a new failure |
| 8 | Stages Q6 to Q10 of the same file: the trigger measurement, the audit against the latest models, its proof, the security scan, the plugin design | sonnet and opus, high | 10.06 USD (projection) without runs; Q6 runs 6 to 24 USD and Q8 cells 14 to 40 USD (estimate) | D32; the operator's yes |

The history of the earlier chains is in `docs/status-archive.md`.

## Decisions waiting

Closed decisions (D1 to D30 and D34 to D36) are in `docs/status-archive.md`. D2 (ASD-STE100) is now "yes",
since 2026-12-12 (`docs/operator-preferences.json`).

- D31 Where the connector and plugin pruning is stored (A: `.claude/settings.local.json`, recommended; B: the shared file; C: none), D32 the spend for the trigger measurement (A: 2 iterations, cap 25 USD, recommended; B: none; C: 60 USD), D33 the always-loaded kit (A: keep, trim only this file, recommended; B: lazy load; C: B with a test). Set out in the five-part shape in `docs/optimisation-2026-12-19.md` section 7. All three wait for the operator.
