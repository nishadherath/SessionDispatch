# Live status

The rolling view of the work: done, in progress, left to do, each with a
time estimate, and the decisions waiting on the operator. The session
doing the work updates it at every stage boundary and whenever an
estimate moves by more than a quarter (AGENTS.md rule 11). Handoffs in
`docs/handoffs/` are the per-stage snapshots; the roadmap and its
arithmetic are in the newest `docs/assessment-YYYY-MM-DD.md`.

Last updated: 2026-12-26, eightieth update, by the scheduled price refresh session (claude-opus-5-6).
Done since the last update: the price table of 2026-12-26. All six families were read live and no figure changed. The operator decided on 2026-12-26 to remove the row `gemini-4-argon` ("Remove the row"), because the Google page no longer lists it. The release is `v1.6.1`. CI refused the first two pushes of the day, because they ran before midnight UTC and the table date was then in the future. The operator keeps the refresh at 09:00.
Done on 2026-12-24: the release `v1.6.0`. It holds decision D40, the model notes of Stage W1 and the price table of 2026-12-24. The operator said: "Once all the work is done, commit, merge to main, tag and push. Once the push is confirmed, delete any unused work trees and/or branches. install."
The CI run on `6830338` passed on Ubuntu, on Windows and on Node 20. GitHub cancelled its macOS job, so macOS is not confirmed.
The evaluation has no run on `gpt-6.3-astra` and `gemini-helium`. The session chose their classes (`fable` and `sonnet`), and the operator can change them.
Session dispatch: continue on the same model. Fewer than 10 turns remained, so guardrail 1 refuses a handoff.

## Dashboards

- `docs/status.md` (this file): work done, work in progress, work to do, decisions.
- `docs/dispatch/calibration.md`: the cost ledger. It shows the projected cost and the measured cost of each stage.
- `docs/handoffs/`: one file for each stage. The file of the active stage has the status `ready` or `in-progress`.
- `docs/assessment-2026-12-12.md`: the order of the stages in force, by value for cost: M2 to M7 and N1 to N3.
- `docs/optimisation-2026-12-19.md`: the skills and Claude Code features that cut cost, the measured baseline, and the stages Q1 to Q10.
- `docs/assessment-2026-12-06.md`: the analysis in force for the other questions: deliverables, how it works, assessment, status and decisions D21 to D25.
- `docs/assessment-2026-11-12.md`: the plan for the Fable 5.2 model note, its stages and decision D17.
- `models/<model id>.md`: the model notes (Fable 5.2, and Opus and Sonnet 5.5 and 5.6). The skill reads a note only when a session, a piece or a coordinator runs on that model.
- `docs/acceptance-2026-11-10-f8.md`: the F8 acceptance of Stage O6, its findings, and the rerun against its thresholds.
- `docs/acceptance-2026-11-10-f7.md`: the F7 acceptance, its findings, and decisions D14 and D15.
- `eval/results-<date>.md`: the evaluation results. The newest file is `eval/results-2026-12-24-v3.md`.

## Done

Older rows are in `docs/status-archive.md`.

| Stage | Date | Result |
|---|---|---|
| Stage T2: the room of a piece and the dispatcher's misses (F19, F20) | 2026-12-24 | Formula 2026-12-24, input Mo, `examples/2026-12-24-sessiondispatch-stage-t1-again.md`, scenario 36. 432 of 432 tests. 6.700 USD measured, 8 to 12 estimated. Handoff: `docs/handoffs/2026-12-24-stage-t2-room-and-misses.md`. |
| Stage V1: CI green | 2026-12-24 | A shared main-module check, one test corrected, a smaller tree copy, failing tests named in CI. 434 of 434 tests. 2.506 USD measured. Handoff: `docs/handoffs/2026-12-24-stage-v1-ci-green.md`. |
| Stage V2: the price rules (P4-1, P1-6, P4-2, P4-3) | 2026-12-24 | The calculator applies the table rules, the pull never replaces a table, `--age` validates. 439 of 439 tests. About 3.34 USD measured. Handoff: `docs/handoffs/2026-12-24-stage-v2-price-rules.md`. |
| Stage V3: the outstanding work | 2026-12-24 | The runner and the scorer, the gate checks, the Haiku cell at `low` and the Codex cell again, the event scripts and sub-agent files (Q1 to Q5), the trigger measurement, the audit, its proof, the security review and the plugin design (Q6 to Q10). 522 of 523 tests pass, 1 is skipped (POSIX only). Acceptance: `docs/acceptance-2026-12-24-stage-v3.md`. Handoff: `docs/handoffs/2026-12-24-stage-v3-outstanding-work.md`. |
| Stage W1: the notes for the 5.6 models | 2026-12-24 | `models/claude-opus-5-6.md` and `models/claude-sonnet-5-6.md`. Merged into `main` on 2026-12-24. An output figure at `high` only for build work. Handoff: `docs/handoffs/2026-12-24-stage-w1-model-notes.md`. |

## In progress

| Stage | Session | Class, effort | Where | Estimate |
|---|---|---|---|---|
| No stage is in progress | | | | |

The dated install history is in `docs/status-archive.md`.

## To do

The old rows 1 to 9 are in `docs/status-archive.md`. The weekly price refresh is a scheduled task and has no row.

| Order | Stage | Class, effort | Estimate | Waits for |
|---|---|---|---|---|
| 2 | The Ubuntu failure of 2026-12-24 (run 51443741909, `Tests`): the cause is not proved. Two tests that depended on the clock are corrected (V3J-15 and the time-limit test). It did not come back in run 51496358864, where the only red tests were the two named above. A new red run on Ubuntu opens this row again; CI now names the failing test | sonnet, medium | under 1 USD (estimate) | a new failure |
| 3 | An adapter and the cells for Antigravity | sonnet, high | 3 to 6 USD and the runs (estimate) | a login that the operator confirms (D28) |
| 4 | A measured check of a class of deepseek, kimi or glm | a stage after a harness for the family is installed | not projected | a harness for the family |
| 5 | The plugin package (`docs/design-2026-12-24-plugin.md`) | opus, high | 4.59 USD (projection; 3 to 8) | D37 |

## Decisions waiting

Closed decisions (D1 to D36, and D40) are in `docs/status-archive.md`. D2 (ASD-STE100) is "yes" since 2026-12-12 (`docs/operator-preferences.json`).

- D37 to D39, the plugin: when to build it (recommended: not now, only when a second person or computer needs it), its form (recommended: the repository root), and if its start check is on at installation (recommended: yes). Set out in `docs/design-2026-12-24-plugin.md`.
- D41 Finding V3E-14 (`docs/security-review-2026-12-24.md`): 215 old raw evaluation files in the public repository hold session ids and local paths, and no key. A: leave them (recommended: a removal from the history is a rewrite and a force push, and the data has low value to others). B: remove them from the newest tree only. C: rewrite the history. New files do not hold these fields.
- Q3, the permission allowlist: the operator adds it by hand, because a session must not widen its own permissions. The list is in the handoff of Stage V3.
