---
stage: "Stage N3: the proof by evaluation (acceptance of Stage N2, then the cells)"
model: claude-fable-5-2
effort: high
status: done
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage N3: the proof

## Goal
Two results. First, an adversarial acceptance of Stage N2 (pieces N2a to N2f and M3b): a dated record with each finding, its severity, its probe and its fix or its owner. Second, a measured answer to the operator's instruction of 2026-12-12 (protocol section 1.5): for each model class, each vendor family that a login permits and each reasoning level, does a rule of the skill stop the model? The answer is a results file under `eval/` with one row for each cell, and the class floor paragraph of `SKILL.md` rewritten from those rows (design change C6).

Done when: the acceptance record is committed; each cell that the operator's decision D27 permits has run or has a recorded cause why it did not; the results file and the new class floor paragraph are committed; the gate exits 0 and `npm test` has 0 failures; and the stage report gives, for each cell, the count, the bar and the verdict.

## Constraints (decisions already made)
- The specification is `docs/design-2026-12-12-capability.md`, section 10 (the cells, the tiers, the bar) and section 11 (D26 to D28). The bar is set before the runs. The design wrote it for 28 and 10 scenarios; `eval/scenarios/` now holds 31. Before the first run, write the bar for the real counts by the same rule (a cell with all scenarios may miss 2; a core cell may miss 1) and commit that line. Do not change the bar after a run.
- **The operator decided on 2026-12-13: "Yes, all three" to the recommendations D26 A, D27 C and D28 A.** D27 C: tiers A, B and C run, in that order, with a stop when a cell is below the bar. D28 A: the runs can use the Codex login and the Antigravity login, after `node C:\Users\Bob\.claude\skills\harness-dispatch\scripts\hd.mjs doctor --to antigravity` shows a login. Run that command yourself before tier C (it reads, it changes nothing). If it shows no login, tier C runs with Codex only (option B), and your report says so. D26 A (a live read of three vendor pages) is a different stage, in its own worktree: `docs/handoffs/2026-12-13-stage-d26-three-families.md`.
- The acceptance comes first. Start the cells only after the acceptance record is committed and each finding of high or medium severity that touches the formula, the scenarios or the scorer is fixed or has an owner.
- No direct transport (protocol section 1.5): a subject gets a model only through a harness command line with the operator's own login. No stage reads or uses an API key from the environment, the project or the skill. The runner passes no key to a subject, and a test pins that.
- The runs spend the operator's plan usage. That spend has the operator's yes only inside the tiers of D27. A cell below the bar stops its tier: report the cause before you buy more runs.
- The runner refuses to score a day that holds more than one cell (`eval/run.mjs`, function `score`). Stage N2e built the scorer by cell but did not remove that guard: its brief fenced the file by an error, the permission check refused the sub-agent's edit, and the coordinating session did not make the edit without the operator's word. If your kickoff message says that the operator permits it, removing the guard and changing its test is your first fix (the N2e report in `docs/status.md`, sixtieth update, lists the lines). If not, ask.
- The acceptance is yours and it is adversarial: you are one class above the authors (Sonnet and Opus). Probe, do not read only. The pieces to probe hardest: the formula of 2026-12-12 (N2f), the ladder and the cap in `SKILL.md` (N2d), the scorer by cell and the fixed marks (N2e), the redirect and size rules of the pull command (M3b).
- A fix that you make in the acceptance has a test, its own commit, and a line in the record. A finding that changes the procedure's meaning goes to the operator in the five-part form.
- Run `session-dispatch` at your own start, as the skill requires for a stage of more than 10 turns. The run of the cells is mostly commands with the scorer as the oracle; the skill may give that part to a lower class. That decision is yours, with its arithmetic.
- You work in your own worktree and branch. Commit there by path with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md` or `docs/dispatch/calibration.md`: the coordinating session keeps them, merges your branch and pushes. End each turn with a report that has your changelog lines, the measured row of each cell for the ledger (class, effort, runs, cost from the `usage.json` files), and what is not done.
- The run files of the cells are evidence: commit what `eval/README.md` says to commit, and nothing that holds a credential.
- No outward step is yours. The runs through the operator's logins are inside the yes of D27 and D28.

## Files and links that matter
- `docs/design-2026-12-12-capability.md`: sections 6 (the ten changes and their proofs), 10, 11 and 12.
- `docs/status.md` (updates 56 to 61), `CHANGELOG.md` (the lines of 2026-12-12), the handoffs `docs/handoffs/2026-12-12-stage-n2*.md` and `...-stage-m3b-price-defects.md`.
- `SKILL.md`, `templates/`, `models/`, `examples/2026-12-12-sessiondispatch-stage-n2f.md`.
- `scripts/dispatch-core.mjs`, `scripts/dispatch.mjs`, `scripts/price-table.mjs`, `scripts/pricing-pull.mjs`, `scripts/check.mjs`.
- `eval/README.md`, `eval/run.mjs`, `eval/score.mjs`, `eval/rubric.md`, `eval/scenarios/` (31 files).

## Verified facts
- On 2026-12-12 `main` is on `origin` at `c33d9c6` with N2a to N2f and M3b. On that commit: `npm test` 267 tests, 267 pass; `node scripts/check.mjs` exit 0, 180 files, 0 findings, in local time and in UTC; `node scripts/install.mjs --harness all --check`: 4 copies, 0 files behind.
- Formula 2026-12-12 is in force. No class has a score under it.
- The price table `pricing/2026-12-06.json` is stale for three families from 2026-12-21. The weekly refresh task runs on 2026-12-19. If the table is stale when you start, the calculator refuses: run the refresh steps first (`docs/tasks/price-refresh.md`).
- Logins on this computer on 2026-12-12 (the design, change C9): `claude` 2.1.316, logged in; `codex` 0.154.0, logged in with ChatGPT, and whether that login permits the model ids of cells C1 and C2 is not verified; `agy`: not checked (the operator runs the doctor command of D28).
- Measured cost of one Sonnet run: 0.47 USD (n = 24, 2026-11-10). Each other cell cost in the design is an estimate, and for the other harnesses a guess.
- Known limits, each low and open: the scorer uses the default S; one W for the two sides; a stack trace for one old-formula case; the calculator does not refuse a `max_age_days` above 14.
- The full test run takes 15 to 50 minutes. The tests that run the gate copy the live tree: do not change files in the main checkout while a full run is in progress.

## Work completed
- None for this stage.

## Unresolved questions
- The one-cell guard in `eval/run.mjs`: the operator has not answered yet. Until the answer, prepare and score each cell under its own `--date`, as the guard's message says, and say in the results file that the scorer's cell arguments were not passed by the runner.

## Exact next action
Check your model and effort against the front matter. Run the gate and `node scripts/install.mjs --harness all --check`. Then run `session-dispatch` for this stage, and start the acceptance with the formula: read `SKILL.md` steps 1.3 and 2 against `scripts/dispatch-core.mjs` and try to find an input where the two disagree.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) and stop.

## Cost projection
`node scripts/dispatch.mjs`, table `pricing/2026-12-06.json`, formula 2026-12-12. Inputs: T 100, F 3,000, O 2,000, B 91,037 (measured), R 90,000 (estimate), H 4,000, M 2, S 30,000, ttl `1h`. The session: 39.86 USD, with 3 compactions (6.24 USD) and 2 cache misses (8.92 USD). The design gave 22.76 USD under the old formula, which priced no compaction on the fresh side. The runs: about 110 USD for tiers A to C (the design's estimate; plan usage, not a bill).

The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N3 session | 39.86 | 100 | 190 (plus 213 in five sub-agents) | 44.885 (session 30.449, sub-agents 14.436) | `node scripts/session-cost.mjs 8223703f-80aa-4165-a62e-0338048f06dd` |
| N3 runs, tiers A to C | 110 (estimate), then 200 to 260 with the operator's yes | 142 runs | 118 runs in nine cells | 200.32 | the `usage.json` of each run; `eval/results-2026-12-13.md` |

## Time projection
6 to 12 hours of wall clock for the three tiers (142 runs in series at 2 to 5 minutes each, plus the acceptance and the test runs); an estimate. Operator review: about 45 minutes (the acceptance record and the results file).

## Session dispatch decision
Date: 2026-12-12. Decided by `claude-fable-5-2` at `high`; table `pricing/2026-12-06.json` (6 days of 14); formula 2026-12-12.

Inputs (measured unless marked): W 400,000; K 368,000; C0 289,628 and B 91,037 (usage tool); compacted yes (two times); ttl `1h`; S 30,000 (default). T 100 (estimate, range 80 to 200), F 3,000, O 2,000, R 90,000 (estimate), H 4,000, M 2 (estimate: two pauses of more than 1 hour while runs are in progress), L 0, To 0 (the operator starts the session).

| Plan | USD | Compactions |
|---|---|---|
| Continue in the coordinating session | 37.19 | 3 |
| A fresh session on `claude-fable-5-2` | 39.86 | 3 |

**Verdict: fresh, by quality and by guardrails 2 and 6.** The margin is 2.67 USD (7.2 percent of the smaller), inside the band of 10 percent, so the quality terms decide: the coordinating session has compacted two times and would cross K three more times. Guardrail 6: an acceptance runs in a fresh session at the class of matrix row 4, and the authors are Sonnet and Opus, so the class is Fable; `high` (the acceptor is one class above the author; no release in the stage). Guardrail 2: an acceptance and the reading of the results are design-heavy.

Guardrails: 1 holds (100 turns). 3: the runs spend plan usage; the approval step is D27 and D28, named in the constraints. 4, 5: the model is from the table, 6 days old. 8: the session checks its model and effort first.

Adversarial pass. The opposite: the coordinating session knows each piece and its report, and continuing is 2.67 USD cheaper. The answer: what it knows of the pieces is in the handoffs and the status file, and an acceptor that coordinated the authors shares their blind spots; that is the reason for guardrail 6. The input that moves the result most is R: at 60,000 the fresh side is about 33 USD (an estimate by proportion) and still inside the band, so the quality terms still decide. Outside the formula: none.

Cost of deciding: one calculator run, about 2,300 tokens of output for this brief and its record (self-estimate), about 9 minutes. Priced at about 0.15 USD (self-estimate).
