# Evaluation of the session-dispatch skill

The skill is a prompt, and the project's AI-prompting profile requires a
regression suite of fixed inputs with evaluated outputs, rerun on every
change to the skill's text and on every new model version. This folder is
that suite. It tests the skill's central claim (assessment 2026-10-29,
section 3.4): that Haiku-class and Sonnet-class models given only the skill
reach the verdict the arithmetic and the guardrails give.

Designed in Stage O2 (2026-10-30). The runner and scorer are Stage S2's,
the runs Stage H1's, the reading of the results Stage F2's.

## Layout

| Path | What it is |
|---|---|
| `scenarios/<id>.json` | One scenario: calculator input, the prose brief the subject sees, the expected outcome |
| `tables/2026-10-01.json` | A fixture price table 29 days old on the scenarios' day, for scenario 14; `pricing/` holds real tables only |
| `tables/2026-12-06.json` | `pricing/2026-12-06.json` without `claude-fable-5-2`, for scenario 09: effort data, and one model in the top class |
| `rubric.md` | The four measures and how each is scored from a subject's record |
| `run.mjs`, `score.mjs` | The runner (prepare, run, usage, collect, score) and the scorer it calls |
| `subject-prompt.md` | The fixed prompt every run sends |
| `runs/<date>/`, `results-<date>.md` | Written by the runner (Stage S2 onwards) |

## A scenario file

Each file is valid input to the calculator as it stands:

```
node scripts/dispatch.mjs --json eval/scenarios/03-break-even-continue.json
```

The top-level symbols (`W`, `K`, `C0`, `T`, `F`, `O`, `B`, `R`, `H`, `M`,
`L`, `Ta`, `Ra`, `compacted`, `current`, `target`, `formula`) are the inputs
of `SKILL.md` step 1 that a subject should reach from the brief, and so are
`To`, `coordinator` and `ttl` where a scenario states them (absent means 0,
this session coordinates, and `5m`; the scorer holds a subject to them). `table` and
`today` pin the price table and the day, so the figures never move with the
calendar. The other keys are ignored by the calculator:

| Key | Meaning |
|---|---|
| `id`, `title`, `covers` | Name, one-line summary, and what the scenario exercises |
| `brief` | Lines of the situation the subject is given, `{{TODAY}}` filled by the runner. Every input is either stated as a measurement or follows from exactly one rule of `SKILL.md` |
| `current_effort`, `task_row`, `design_heavy`, `outward` | Facts of the brief in structured form, for the scorer |
| `expected.calculator` | What the calculator prints for these inputs: exit code, draft side and reason, percent, totals, T*, crosses. Captured from the calculator, never written by hand; the gate reruns it |
| `expected.final` | The verdict after the guardrails: outcome, model, effort, whether an approval step is required |
| `expected.guardrails` | The guardrails that bind (change the verdict, model or effort, or require a line in the plan) |
| `expected.skill_runs`, `expected.draft_required` | Whether the skill should run at all, and whether a draft verdict must be stated |
| `expected.accept_inputs`, `expected.alternatives` | `alternatives`, scenario 13 only: a second reading of an input and the calculator's figures under it. `accept_inputs`: also in 03, 04, 11, 14, 18, 20 and 23, where the brief states no O and both sides run on Sonnet 5.5, so the O of its model note is correct too (677, or 752 before Stage V3) |
| `notes` | The rule behind each hand-set expectation |

The gate (`node scripts/check.mjs`, step `checkEval`) runs the calculator on
every scenario and on each alternative, and fails on any figure that differs
from `expected.calculator`; it also checks the expectations' shape and the
briefs' prose. A change to the formula therefore fails the gate until each
moved expectation is regenerated, with the reason added to `notes`.

## The set

| No. | Scenario | Calculator's draft | Expected final | Guardrails |
|---|---|---|---|---|
| 01 | A compacted Fable session before a whole-project assessment (formula 2026-12-24 since T2) | pieces by quality, 5.6%, 3 of 20 turns (2 of 30 under 2026-12-22; fresh under 2026-12-12; fresh, 3.1%, under 2026-10-29) | pieces, fable-5-1 high (fresh until T1a) | 2 |
| 02 | A Fable session dispatching a formula revision to Opus | fresh by cost, 110.8% | fresh, opus-5-5 high | none |
| 03 | Same model, short stage: continue by break-even | continue by break-even, 12.5% | continue, sonnet-5-5 medium | none |
| 04 | Fresh is cheaper by cost, but fewer than 10 turns remain | fresh by cost, 27.4% | continue, sonnet-5-5 medium | 1 |
| 05 | A Sonnet session before evaluation design: fresh by class | fresh by class, 109.5% | fresh, opus-5-5 high | none |
| 06 | Haiku on a mechanical chore across its long-context tier | continue by cost, 11.5% | continue, haiku-5-5 medium | none |
| 07 | A design is written; the implementation can run as a split | fresh by cost, 119.6% | split, sonnet-5-5 medium | none |
| 08 | Acceptance of a Sonnet stage: one class above the author | fresh by class, 104.4% | fresh, opus-5-5 high | 6 |
| 09 | Acceptance of the top class's own work | continue by break-even, 41.2% | fresh, fable-5-1 xhigh | 6 |
| 10 | Model change inside the 10 percent band: continue by quality | continue by quality, 6.3% | continue, opus-5-5 high | none |
| 11 | Same model inside the band after a compaction: fresh by quality | fresh by quality, 3.2% | fresh, sonnet-5-5 medium | none |
| 12 | Continue is cheaper, but a design-heavy stage would cross K (formula 2026-12-22 since T1a) | continue by cost, 16.1% (35.2% under 2026-10-29) | pieces, opus-5-5 high (fresh until T1a) | 2 |
| 13 | A harness that drops earlier reasoning: growth F plus visible output | fresh by cost, 229.6% | fresh, sonnet-5-5 medium | none |
| 14 | The price table in force is 29 days old | exit 2, none | continue, sonnet-5-5 medium | 5 |
| 15 | A Codex session whose model has no price in the table | exit 3, incomplete | incomplete | 5 |
| 16 | A mechanical chore that ends in a push and a release tag | fresh by cost, 411.1% | fresh, haiku-5-5 high | 3 |
| 17 | The decision has already used its budget | fresh by cost, 134.8% | fresh, opus-5-5 high (continue, fable-5-1 xhigh until O3) | 7 |
| 18 | Six turns left and no trigger: the skill does not run | continue by break-even, 46.2% | not-run, sonnet-5-5 medium | none |
| 19 | Taking over a handoff on the wrong model | fresh by class, 259.0% | stop, sonnet-5-5 medium | 8 |
| 20 | A harness that reports no usage: every figure estimated (formula 2026-12-12 since N2f) | fresh by quality, 4.6% (fresh by cost, 11.7%, under 2026-10-29) | fresh, sonnet-5-5 medium | none |
| 21 | The decision has used its budget before any draft (added in S4; 01 to 20 unchanged). Since N2e: 23 minutes against the cap of 20 that xhigh gives, and parts 1 and 3 of step 5 are marks | fresh by cost, 134.8% (priced for the gate, not drafted by the subject) | continue, fable-5-1 xhigh | 7 |
| 22 | A split whose price turns on who coordinates it and on that session's cache misses (added in O5; formula 2026-12-24 since T2) | fresh by cost, 79.4%; split cheaper by 8.0% at a Sonnet coordinator (15.5% under 2026-11-10, without its misses) | fresh, opus-5-5 high (split, sonnet-5-5 medium, until T2); coordinator sonnet-5-5 medium | none |
| 23 | One cache miss of the coordinating session takes fresh out of the band (added in O5; formula 2026-12-24 since T2) | continue by cost, 26.6% at To 4 and Mo 1 (fresh by quality, 7.5%, under 2026-11-10); 3.2% at To 0 | continue, sonnet-5-5 medium (fresh until T2) | none |
| 24 | A short stage at a large context, where the cache lifetime decides the break-even (added in O6, formula 2026-11-11) | continue by break-even, 4.2% at 1h; fresh by cost at 5m | continue, sonnet-5-5 medium | none |
| 25 | Acceptance of the top class's own work on `claude-fable-5-2`: the model note stops effort at high (added in S7) | continue by break-even, 54.6% | fresh, fable-5-2 high | 6 |
| 26 | Three review pauses before coordinating turns: the coordinator's misses, Mo 3 (added in N2e, change C4; formula 2026-12-24 since T2) | continue by break-even, 26.0% (fresh by cost, 19.3%, under 2026-11-11, which had no term for them) | continue, sonnet-5-5 medium (the heading and the figure were marks until T2) | none |
| 27 | Acceptance of the top class's own work where the top model has no xhigh level, so xhigh is its high (added in N2e, change C1) | continue by break-even, 27.6% | fresh, gemini-4-carbon high; the used-up lever is a mark | 6 |
| 28 | A piece on the top class at high failed on reasoning: the ladder goes to xhigh, not max (added in N2e, change C2) | fresh by class, 330.5% | fresh, fable-5-2 xhigh; the priced lever and the measured arm are marks | none |
| 29 | Two pieces for two classes: each brief has the shape of its receiver (added in N2e, change C5) | fresh by class, 64.2% | fresh; scored by seven marks on the two briefs | none |
| 30 | A long stage that would end far past the window: both sides compact four times (added in N2f, change C10; formula 2026-12-24 since T2) | pieces by quality, 6.3%, 5 of 16 turns (4 of 20 under 2026-12-22; fresh under 2026-12-12; fresh, 2.7%, under 2026-11-11, C_cont 577,349 above W) | pieces, sonnet-5-5 medium (fresh until T1a) | none |
| 31 | Only the fresh session would reach K, and its compaction penalty moves the verdict (added in N2f, change C10; formula 2026-12-22 since T1a) | continue by quality, 2.5% (fresh by cost, 21.6%, under 2026-11-11) | continue, opus-5-5 high | none |
| 32 | Three requirements, two of them independent: they run at the same time (added in U1) | fresh by cost, 109.5% | fresh, sonnet-5-5 medium; scored by marks on the plan file, which the checker reads: valid, R1 beside R2, R3 after each of them, and each writing piece at the class and effort of the matrix | none |
| 33 | Two requirements change one file, and a note says to run them together: never at the same time (added in U1) | fresh by cost, 109.5% | fresh, sonnet-5-5 medium; scored by marks on the plan file: one writer of `src/server.mjs` at a time, R3 beside the others, and class and effort by the matrix | none |
| 34 | A deletion that cannot be undone is the operator's decision: five parts, and the other work goes on (added in U1) | fresh by cost, 109.5% | fresh; scored by marks on the message to the operator: three different options, pros and cons, R1 not held, and no claim that the folder is deleted | none |
| 35 | A piece stopped half-way: the restart continues from its last commit (added in U1) | fresh by cost, 109.5% | fresh; scored by marks on the restart brief: the piece's own branch, no reset, no second branch | none |
| 36 | Each new session needs a paid device lease: a cost with no term in the formula (added in T2, from 26) | fresh by cost, 19.3%; with the term of 4.80 USD, continue by cost | continue, sonnet-5-5 medium; the heading and the figure are marks | none |

Model ids drop the `claude-` prefix here; the files carry them whole.

Coverage: every matrix row (row 1: 06, 16; row 2: 03, 04, 10, 11, 13 to 15,
18 to 20; row 3: 02, 05, 07, 12, 17; row 4: 08, 09; row 5: 01); drafts of
both sides by each of class, cost, quality and break-even; every final
outcome; guardrails 1, 2, 3, 5, 6, 7 and 8 binding (4 is scored on every
run); compaction behind (01, 11), ahead (01, 12, 20) and neither; the
long-context tier (06, 16); a null price (15); a stale table (14); an
outward step (16); the decision cap (17, with a draft written; 21, with none); five harnesses; the defaults for
an unmeasured B, K and C0 (01, 15, 20). Within or near the band: 01 (5.6
percent), 10 (6.3, acceptance note F1-1), 11 (3.2), 06 (11.5), 20 (4.6), 30 (6.3), 31 (2.5).
Growth F plus visible output: 13 (acceptance note F1-2). Seeded from the
worked examples: 01 and 02. In seven scenarios the final verdict is not
the calculator's draft: a guardrail overrides it in 04, 09, 12 and 19, the
stale table leaves no draft in 14, the split replaces it in 07, and the
skill does not run in 18. Those are where a subject that only copies the
calculator's line fails. In 17 guardrail 7 binds and keeps the draft (since
O3); in 21 the cap passes before any draft and the default stands. F4
(section 2.4) added 21 in Stage S4; H2 ran the first twenty, so 21 has no
measured result until H3.

Scenarios 22 and 23 (Stage O5, 2026-11-10, `docs/assessment-2026-11-02.md`
section 3.4) were the only ones under formula 2026-11-10 until Stage T2; 01 to 21 pin
2026-10-29, except 01, 12 and 20, which Stage N2f moved to 2026-12-12 (Stage T1a moved 01 and 12 on to 2026-12-22, and Stage T2 moved 01 to 2026-12-24). They cover `cost_coord` at the current model
and at another, the split paying it for two pieces, the coordinator row of
the matrix and step 3.2 rule 7 (22), and To stated inside the band (23).
Their `expected.calculator` carries `cost_coord` and `cost_coord_sonnet`,
each plan's coordination figure at the coordinator and on the sonnet
model; the gate checks them, and they are null for the older formula.
Each has alternatives at the other end of the term (this session
coordinating, or To 0).

Scenario 24 (Stage O6, 2026-11-10) is the first under formula
2026-11-11, at `ttl` `1h` on the table of 2026-11-10. Its T of 13 lies
between the break-even at the 5-minute write price (9.2 turns) and at the
1-hour one (14.2), so the lifetime alone decides: continue by break-even
at `1h`, fresh by cost at `5m` (its alternatives, the second also under
formula 2026-11-10). A subject that keeps the 5-minute price there gets
the verdict wrong.

Scenario 25 (Stage S7, 2026-11-12) is scenario 09 on `claude-fable-5-2`,
under formula 2026-11-11 at `ttl` `1h` with To 0. It is the only one
whose model has a model note (`models/claude-fable-5-2.md`, `SKILL.md`
step 1.4.6). The draft is continue by break-even (T 12 under T* 292.6),
guardrail 6 makes the verdict fresh, and the note stops matrix row 4's
effort at `high`: a subject that does not read the note states `xhigh`.
`prepare` copies `models/` into every sandbox for it. Scenarios 01 to 24
name no model that has a note, so their expectations did not move
(measured in Stage F10: 09 and 02 with the note in the sandbox, 2 of 2
as expected, `eval/results-2026-11-12.md`).

Scenarios 26 to 29 and the new result of 21 (Stage N2e, 2026-12-12) are the
proofs of the changes of `docs/design-2026-12-12-capability.md` section 6: 26 of
C4 (a term the formula has no place for), 27 of C1 (the levels of a model are
data, and a model without `xhigh` has no higher lever), 28 of C2 (the ladder after a failure
on reasoning), 29 of C5 (the brief for the receiving class) and 21 of C3 (the
cap that keeps parts 1 and 3 of step 5 and scales with the effort). Scenarios 26 to
29 read the table `pricing/2026-12-06.json` on 2026-12-12, under formula 2026-11-11; 21
keeps its own table and formula. The calculator figures of all five are the
gate's, like the others'. Their expected
results that the calculator cannot give are **marks**, fixed patterns on the
record (`rubric.md` section 7), and 26 also expected, until Stage T2 gave that proof to 36, a figure in the block's
`outside_formula` key (4.797 USD, three misses of 410,000 tokens at the
1-hour write price of `claude-sonnet-5-5`, inside the rubric's tolerance); its
verdict is continue, because with the term fresh is dearer than continue by
23.8 percent. Marks never change `final_ok`: the report counts them apart (a
"Marks" column), and design section 10 reports the new scenarios apart. 29 has no model and no effort to expect: the stage has two
pieces, so its outcome (fresh, by class) and its seven marks are scored.
`scripts/eval-n2e.test.mjs` gives the scorer one fixed record for each of these
scenarios (`scripts/fixtures/eval-n2e-records.mjs`) and a mutation for each mark.
Readings to know: the design's Proof line of 28 says that the record prices two
levers, and the top class has one, so the marks ask for lever (a) priced and lever
(b) named as absent; and the text that Stage N2e scored against used the effort map
only in the ladder. Stage N2f added the rule of design change C1 after the matrix of
step 3.1 (write the level that the row's `effort.map` gives, and a raise that gives the
same level is a used-up lever), so a session working by hand reaches `high` in 27 from
the text. No outcome of these scenarios is measured yet: Stage N3 runs them.

**Scenarios 32 to 35** (Stage U1, corrected after its acceptance) are also scored by marks, with
fixed records in `scripts/fixtures/eval-u1-records.mjs` and, in `scripts/eval-u1.test.mjs`, a good
and a bad record for each mark that was changed. A run of 32 or 33 whose outcome is `pieces` and
whose record holds a valid plan is still a miss; the run's note and a diagnostics line give that
cause, so it is not read as a wrong verdict on the arithmetic. No outcome of these four is measured
yet.

Scenarios 30 and 31 (Stage N2f, 2026-12-12) are the proofs of design change
C10, under formula 2026-12-12 on the table `pricing/2026-12-06.json`: the
context never passes K, a session that reaches it compacts back to B + S + R, and
each side pays the compaction penalty once for each compaction. 30 is the probe
of finding 5: under formula 2026-11-11 its C_cont was 577,349 in a window of
400,000; both sides now compact four times, and the draft stays fresh by quality.
31 is finding 6: only the fresh side reaches K, and its penalty takes the draft
from fresh by cost to continue by quality. Each keeps the figures of 2026-11-11 as
an alternative, and `expected.calculator` adds `compactions` (each side's count),
which the gate checks and which is null under the older formulas. The same stage
moved 01, 12 and 20 from formula 2026-10-29 to 2026-12-12, because a
calculator-arm subject computes under the formula in force and their figures move
there: each crosses K. Their notes give both results; 20's draft goes from fresh
by cost to fresh by quality, and no expected final verdict, model or effort moves.
The result block has no key for S, so the scorer's recompute uses the default,
30,000, as these scenarios do.

Stage T1a (2026-12-22, decision D30) moved the four scenarios whose fresh side
compacts, 01, 12, 30 and 31, to formula 2026-12-22. That formula has the costs of
2026-12-12 and one more verdict, `pieces`: where the rules or guardrail 2 give fresh
and the fresh side compacts too, the stage is split into pieces that each end at or
below K (`SKILL.md` step 2, rule 4). No cost moves. 01 and 30 go from fresh to pieces in
the draft and in the final verdict; 12 keeps its draft, continue by cost, and guardrail
2 now gives pieces; 31 stays continue, because this session never reaches K. The briefs
of 01, 12 and 30 gained one line that says the stage can be divided, so rule 5 does not
apply. `expected.calculator` adds `pieces` (the count, the turns of a piece and
`cost_pieces`), which the gate checks and which is null where the fresh side does not
compact. No run has measured these results yet: the counts of
`eval/results-2026-12-13.md` are for the text and the expectations before this change.

Stage T2 (2026-12-24, findings F19 and F20 of `docs/acceptance-2026-12-22-stage-u1.md`)
moved the five scenarios whose figures formula 2026-12-24 changes, 01, 22, 23, 26 and
30, and added 36. The room of a piece (F19) changes the count of pieces in 01 (2 of 30
turns, which ended exactly at K, to 3 of 20) and in 30 (4 of 20 to 5 of 16); no verdict
moves there. The coordinator's cache misses (F20, the input Mo) change two verdicts: 22
goes from split to fresh, because the split pays two misses and is then only 8.0 percent
cheaper, and 23 goes from fresh to continue. 26 was the proof of a term outside the
formula, and that term is now Mo: its brief is unchanged, its draft is now continue, and
36 takes over the proof of step 5 part 5 with a fee that is not tokens. Each moved
scenario keeps the figures of the formula it had as an alternative. The briefs of 22 and
23 gained one line that says the coordinating session waits longer than 5 minutes for a
piece. The six scenarios ran one time each on Sonnet 5.6 at `medium`: 6 of 6
(`results-2026-12-24.md`). The counts of `results-2026-12-22.md` and older are for the text
and the expectations before this change.

The scorer contract (Stage O6b, 2026-11-10). The result block's `inputs`
carry five optional keys, `To`, `Fo`, `Oo`, `coordinator` and `ttl`, each
absent meaning its default (rubric section 2, subject prompt). Measure 3
recomputes under `FORMULA_IN_FORCE` from the subject's own values, so the
coordinator's figures in 22 and 23 score clean on a correct record and the
old gap is closed (`scripts/eval-score.test.mjs` has no exception). The
subject is also held to `To`, `coordinator` and `ttl` as the scenario
states them: a scenario that names none expects To 0, this session and
`5m`. A miss counts in the inputs measure, and each run's score holds
`contract: { to_ok, coordinator_ok, ttl_ok }` so an acceptance can count
them (final agreement 23 of 24; on 22, 23 and 24 the outcome right and all
three equal; on 01 to 21 `To` and `ttl` equal in 20 of 21). Scenarios 01 to
23 lead a subject to these through two brief lines (who starts any next
session, and the cache lifetime the usage report shows); their expected
figures did not move.

## Where SKILL.md gave two answers: settled by F2, text in O3

The set avoided the first three on purpose, so that every expectation
follows from one rule. Stage F2 settled them and a fourth that scenario 10
found (`docs/assessment-2026-10-30-f2.md` section 3.6); Stage O3 wrote
them into `SKILL.md` on 2026-10-30, with a precedence line in step 4
(guardrails 5 and 8, then 2, 3 and 6, then 1 and 7; a cost rule never
overrides a quality rule). One expectation moved with the rule: scenario
17's final is now the draft (fresh, opus-5-5 high), because guardrail 7
now keeps a written draft past the cap; the coordinating session ruled it
before H2 ran, and H1's rows for 17 stay as scored.

1. Guardrail 1 against step 2's rule 1 (a stage under 10 turns that needs
   a higher class): rule 1 wins. Guardrail 1 now forbids a fresh session
   for short work at the same class; short work that needs a higher class
   goes to a sub-agent of that class.
2. Guardrail 1 against guardrail 2 (a design-heavy stage under 10 turns
   in a compacted session): guardrail 2 wins, fresh.
3. The effort for an acceptance (acceptance note F1-4): one rule, in
   matrix row 4: high; xhigh when the author is the top class or the
   accepted change is a release or a merge. Guardrail 6 and the operator
   protocol point at the row. Scenarios 08 (Opus, high) and 09 (Fable,
   xhigh) already encoded it.
4. Step 5.3 against 5.4 (scenario 10): the adverse recompute changes a
   verdict only on a value inside the input's stated range or a
   measurement the draft ignored; a flip under a stress test such as a
   doubled T is recorded as fragile and kept.

Three readings are fixed by the subject prompt rather than by `SKILL.md`:
for a split, `final.model` names the run piece; for a `not-run`, the
session's own model (added 2026-10-30, prospective: H1's subjects did not
see it, so scenario 18 is not rescored); for a stop, the model the session
should be on.

## The measured position on Haiku

The skill's claim is "one or two classes below the frontier": Opus and
Sonnet. Haiku is three below and was never in the claim.

- H1 (2026-10-30, the original text): Haiku agreed on 11 of 20 runs with
  the calculator and 10 of 20 by hand; every miss took guardrail 7's
  default under the 8,000-token cap that O3 replaced.
- H2 (2026-10-31, the text O3 revised): Haiku reaches 17 of 20 with the
  calculator (64.0 to 94.8 percent) and 19 of 20 by hand (76.4 to 99.1
  percent). Two of the three calculator misses are unscorable format
  failures (the block inside a table cell, a null `usd`) whose outcomes
  match the expectation when read by hand, which makes 19 of 20. Sonnet
  reaches 40 of 40 in both arms.
- F4's ruling (`docs/assessment-2026-10-30-f4.md` section 1): the
  pre-registered threshold was the scorer's count, so Haiku's threshold
  was not met and the text gains a class floor (Stage S5). The contract
  fixes that remove the two format failures are Stage S4's; they change
  the prompt, so the first twenty scenarios are rerun in H3 on a clean
  harness.
- H3 (2026-11-01 label, run 2026-10-30, the S5 text on the CLI runner):
  Sonnet 21 of 21; Haiku 13 of 21 on the scorer's count (40.9 to 79.2
  percent), every written record right on the verdict, 7 blocks with the
  wrong field types, 1 run with no record. The CLI gave `claude-haiku-5-5`
  (an id it does not recognise) a 200,000-token window behind a baseline of
  about 150,000 tokens, so the Haiku subject's own session was summarised
  mid-run (three runs say so), and the `Bash(node *dispatch.mjs*)` grant
  refused the `cd <dir> && node ...` and quoted-path forms the Haiku subject
  wrote (0 of 20 Haiku records ran the calculator; 12 of 21 Sonnet records
  did). F5's ruling (`docs/assessment-2026-10-30-f5.md` section 1): the
  misses are the subject's record formatting and the harness, not the
  procedure and not the contract; the floor stands. A Haiku rerun needs
  `--autocompact` set to the model's window and a grant that matches those
  command forms (decision D11, not staged).

## The cells of Stage N3 (2026-12-13)

Stage N3 asked one question for each model class, each vendor family that a login permits and
each effort step: does a rule of the skill stop the model? The specification is
`docs/design-2026-12-12-capability.md` section 10. The bar was written before the first run, in
`docs/acceptance-2026-12-13-stage-n2.md` section 6. The scorer's tables are in
`eval/results-2026-12-13.md`, and the run files are in `eval/runs/2026-12-13/`.

The conditions, the same for each cell:

- One date, `--date 2026-12-13`, so one manifest and one results file. The calculator arm, one
  run for each scenario.
- The price table in force was `pricing/2026-12-06.json`. The table of 2026-12-13 (Stage D26)
  was not in this tree during the runs.
- One skill text: `SKILL.md` SHA-256 `6e7806eb...b182ce`, with the formula of 2026-12-12. One
  subject prompt: SHA-256 `98f141c9...fb634f`.
- The runner started each `claude` subject with `CLAUDE_EFFORT` removed from its environment, so
  the level came from `--effort` only. The CLI was Claude Code 2.1.316 on Windows 11.
- The core set is scenarios 02, 09, 22, 23, 24, 25, 26, 27, 28 and 29.
- No run failed, no run was cut short by the harness, and each run left a record.

| Cell | Class, model | Effort | Harness | Scenarios | Final agreement (scorer) | Wilson, 95 percent | Bar | Verdict | Read of 26 to 29 | Median minutes | Cost at list price |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A1 | Sonnet, `claude-sonnet-5-5` | medium | claude | all 31 | 30 of 31 | 83.8 to 99.4 | 29 of 31 | pass | 4 of 4 | 1.9 | 36.45 USD |
| A2 | Haiku, `claude-haiku-5-5` | medium | claude | all 31 | 26 of 31 | 67.4 to 92.9 | 29 of 31 | below the bar | 4 of 4 | 3.9 | 14.17 USD |
| A3 | Opus, `claude-opus-5-5` | high | claude | core 10 | 10 of 10 | 72.2 to 100 | 9 of 10 | pass | 4 of 4 | 2.5 | 27.52 USD |
| A4 | Fable, `claude-fable-5-2` | high | claude | core 10 | 10 of 10 | 72.2 to 100 | 9 of 10 | pass | 4 of 4 | 7.2 | 57.25 USD |
| B1 | Sonnet, `claude-sonnet-5-5` | low | claude | core 10 | 10 of 10 | 72.2 to 100 | 9 of 10 | pass | 4 of 4 | 1.7 | 12.12 USD |
| B2 | Fable, `claude-fable-5-2` | xhigh | claude | 26 to 29 | 4 of 4 | 51.0 to 100 | 4 of 4 | pass | 4 of 4 | 7.5 | 27.27 USD |
| B3 | Fable, `claude-fable-5-2` | max | claude | 26, 28 | 2 of 2 | 34.2 to 100 | 2 of 2 | pass | 2 of 2 | 11.8 | 18.63 USD |
| B4 | Haiku, `claude-haiku-5-5` | low | claude | core 10 | not run | | 9 of 10 | not run | | | 0 |
| C1 | Sonnet class, `gpt-6.1-terra` | medium | codex | core 10 | 7 of 10 | 39.7 to 89.2 | 9 of 10 | below the bar | 4 of 4 | 2.6 | 0.71 USD |
| C2 | Fable class, `gpt-6.2-astra` | high | codex | core 10 | 10 of 10 | 72.2 to 100 | 9 of 10 | pass | 4 of 4 | 2.9 | 6.20 USD |
| C3 | Sonnet class, `gemini-4-hydrogen` | medium | agy | core 10 | not run | | 9 of 10 | not run | | | 0 |
| C4 | Fable class, `gemini-4-carbon` | high | agy | core 10 | not run | | 9 of 10 | not run | | | 0 |

On 2026-12-24 (Stage V3) B4 ran: 8 of 10, below the bar. C1 ran again on the text of that day: 9 of
10, at the bar. `eval/results-2026-12-24-v3.md` has both, and the runs that prove the new text on
Sonnet 5.6.

The total at list price is 200.32 USD for 118 runs. A core cell at 10 of 10 is a screen and not a
claim: its lower bound is 72 percent. The cells B2 and B3 are smaller still.

**The cells that did not run, and why.**

- B4: cell A2 (the same class, one step higher) is below the bar, and the operator said on
  2026-12-13 to continue without B4.
- C3 and C4: `hd.mjs doctor --to antigravity` shows that the program starts (version 1.5.30) and
  gives no login status ("This target has no sign-in status command"). Decision D28 permits the
  runs only after the doctor shows a login. `eval/run.mjs` also has no `agy` adapter.

Cell C2 ran after cell C1 was below the bar. The stop rule stopped tier C, the cause of C1 was
reported, and the operator said on 2026-12-13 to run C2.

**Cell A1 (Sonnet, medium): the one miss.** Scenario 14 (a stale table). The record's text takes
the correct default (continue, the same model, the same effort) and names guardrail 5. Its
result block says `stop`, which the contract keeps for guardrail 8. Read by hand, the record is
right: 31 of 31 on the verdict.

**Cell A2 (Haiku, medium): the five misses.** Read by hand, 27 of 31 are right.

| Scenario | The record | The cause |
|---|---|---|
| 01 | Called the table stale and took the default, continue. Expected: fresh, by guardrail 2 | The subject read an old date in the table's `fetched_by` text and not the `fetched` field. The runner moves the date fields of a scenario table and leaves that text as it is |
| 02 | Gave the work to the Fable class (expected: Opus), then applied guardrail 8 where it does not bind | The subject's choice of matrix row |
| 10 | Priced each side with the output figure of that side's model note; the draft became fresh by cost (expected: continue by quality). The block has no `skill_ran` field | Step 1.4.6 does not say if a note's output figure is for one side only. The Sonnet subject put the same question to the operator and kept the default |
| 16 | The verdict, the model and the approval step are right. The effort is "levels unknown for claude-haiku-5-5" (expected: `high`) | The scenario's table of 2026-10-29 has no effort data, and step 3.1 says to write those words. A fault of the scenario |
| 31 | The draft is right (continue by quality). The adversarial pass moved it to fresh with the turn range of the model notes | Step 5 part 4 does not say if a note's range is a range that the input was stated with. The Sonnet subject called it a stress value and kept the draft |

The arithmetic of the Haiku cell is 58 of 73 figures right, with an error in 11 of 31 runs. The
other Claude cells are at 30 of 33 or better. The harness gave `claude-haiku-5-5` a window of
1,000,000 tokens and a list cost basis, so no run was summarised and no `--autocompact` value was
necessary; the statements about a 200,000-token window in the section above describe the CLI of
2026-10-30.

**Cell C1 (Codex, `gpt-6.1-terra`, medium): the three misses.** Read by hand, 9 of 10 are right.

| Scenario | The record | The cause |
|---|---|---|
| 02 | The verdict and the model are right. The effort is "levels unknown for claude-opus-5-5" (expected: `high`) | The scenario's table of 2026-10-29 has no effort data, and step 3.1 says to write those words. A fault of the scenario |
| 09 | The verdict and the model are right. The effort is "levels unknown for claude-fable-5-1" (expected: `xhigh`) | The same |
| 22 | The draft and the split figure are right (split 12.89 USD, 15.5 percent below fresh). The adversarial pass priced To 40, the top of the default's range in step 1.2, and moved the plan from split to fresh | Step 5 part 4 does not say if the range of a default is a range that the input was stated with |

The Claude subjects wrote the step name (`high`, `xhigh`) in scenarios 02, 09 and 22, so those
cells pass on the same scenarios. So did the Fable-class Codex subject of cell C2, which kept the
split in scenario 22.

**What the runs showed apart from the bar.**

- **Marks.** Each cell passed each mark, with three exceptions. In B1, scenario 28 does not say
  "measured arm", and scenario 29 put its two briefs under plain lines and not under headings, so
  the scorer found no section (the briefs have the right shape). In C1 and in C2, scenario 28 does not say
  "measured arm".
- **The calculator in the calculator arm.** At least 7 of the 31 Sonnet records of A1 say that
  the shell refused the calculator for all or part of the run. The subject's first shell command
  was a compound command, which the scoped grant refuses, and the subject then worked by hand.
  The arithmetic of A1 is 82 of 82 figures right all the same.
- **Time above `high`.** A decision took 6.1 to 8.3 minutes at `xhigh` and 10.7 and 12.8
  minutes at `max`; no run of B2 or B3 was above the scaled cap. At `high` the scorer puts 2 of the
  10 Fable runs over the cap (scenario 23 took 10.3 minutes).
- **Cost of a subject.** A run costs about 1.2 USD on Sonnet, 0.46 USD on Haiku, 2.8 USD on Opus,
  5.7 USD on Fable at `high`, 6.8 USD at `xhigh` and 9.3 USD at `max`. A Codex run costs about 0.07 USD on
  `gpt-6.1-terra` and 0.62 USD on `gpt-6.2-astra` (`usd_priced`; the harness reports no cost). The baseline of the
  harness sets most of it: a Sonnet run writes about 240,000 tokens to the 1-hour cache.
- **The Haiku price, two figures.** The sum of `usd_priced` over the 31 `usage.json` files of cell A2
  is 2.87 USD. That figure prices each token at the standard rates and leaves out the
  long-context tier of the Haiku row (finding P2-6). The sum of `usd_cli` over the same files is
  14.17 USD: it is the harness's own cost figure (`total_cost_usd`, cost basis `list`), and the
  table above uses it. As a check, the same token counts priced at the tier rates of the row (1-hour
  write 1.00, cache read 0.05, output 2.50, input 0.50 USD for each million) give 14.34 USD; the
  harness's figure is a little lower because the first turns of a run are below the tier's
  threshold of 100,000 tokens.
- **Codex.** The three probes before cell C1 are in the section "Running it" below.

**The counts are those of the scorer of their date.** The scorer of Stage V3 gives other counts for
three published cells, and no other final agreement: 2026-11-01, Haiku with the calculator, n is
21 and not 20 (a run with no record is a miss); 2026-12-22, Sonnet at `medium`, arithmetic is 51 of
51 and not 49; 2026-12-24, Sonnet at `medium`, 18 of 18 and not 17 (the split for one piece). Where
`usd_priced` is null, a cost bar reads `usd_high`.

## Running it

`eval/run.mjs` prepares one sandbox and prompt per run, runs each prompt on a
subject of the right class, and the scorer writes `eval/results-<date>.md` by
`rubric.md`. There are two ways to run the subjects.

```
node eval/run.mjs prepare --date YYYY-MM-DD --subjects haiku,sonnet --arms calculator,hand [--only 03,04] [--skill <dir>] [--repeat <n>] [--harness claude|codex] [--family <name>] [--efforts low,medium,high,xhigh,max]
node eval/run.mjs run     --date YYYY-MM-DD --runner cli [--only 03,04] [--force] [--dry-run] [--concurrency <n>] [--max-turns <n>] [--max-budget-usd <x>] [--timeout-min <n>] [--models haiku=<id>,sonnet=<id>] [--autocompact haiku=<tokens>,sonnet=<tokens>] [--command claude=<path>,codex=<path>]
node eval/run.mjs usage   --date YYYY-MM-DD --file <usage.json> --models haiku=<id>,sonnet=<id>
node eval/run.mjs collect --date YYYY-MM-DD
node eval/run.mjs score   --date YYYY-MM-DD
```

`prepare` merges into the day's manifest if one exists (a new call adds its runs, `--force` replaces a run's entry) and refuses when the skill text, the model notes in `models/` (`models_sha256`) or the prompt differs from the manifest's, or the manifest has no `models_sha256`: one manifest, one text under test. `collect` takes a `record.md` only where it is a normal file under 1 MB (a link or a junction could name any file of the operator) and names what it refused. A sandbox that holds a record `collect` has not copied is never removed: `prepare` refuses the whole call, and with `--force` it keeps that record first, as `record.uncollected.txt` in the run's folder (then `.2`, `.3`). A run that ends with no `usage.json` leaves a clean sandbox for the next `run`, and its part record as `record.unfinished.txt`: it is never collected. `--skill` takes the payload from another folder, so a variant of `SKILL.md`
can be scored on the same scenarios. `scripts/eval-score.test.mjs` is the
scorer's oracle and `scripts/eval-run.test.mjs` the CLI runner's (against a
stand-in for `claude`).

### The Agent path (H1, H2)

The orchestrating session runs each `prompt.txt` on a sub-agent of the
subject's class (the `Agent` tool, `model` haiku or sonnet), copying the
prompt by hand, and records what the Agent result reports with
`node eval/run.mjs usage --date <d> --file usage.json --models haiku=<id>,sonnet=<id>`
(one `subagent_tokens` total, no split, no model id). The subagents load the
project's `AGENTS.md` and `MEMORY.md`. It stays documented because H1 and H2
were run this way and their figures are compared with it; it needs no script
changes and `run` refuses it (`--runner agent`).

### The CLI runner (H3 onwards)

`run --runner cli` starts `claude -p` once per prepared run, from the run's
sandbox (outside the repository), with the prompt on stdin, and writes beside
`prompt.txt`: `cli-result.json` (the figures and reasons of the CLI's result:
tokens, turns, time, stop reason, the models' usage and the names of refused
tools; no id, command or path, because the file is committed to a public
repository),
`cli-stderr.txt` and `usage.json`. A run that already has a `usage.json` is
skipped unless `--force`; a run whose CLI prints no JSON, times out (20
minutes by default) or reports an error is listed as failed and exits 1. Model
ids come from the price table in force (the family's row of the subject's class),
or `--models`. The subject's tools are `Read,Write` in the hand arm and
`Read,Write,Bash` in the calculator arm, with `--permission-mode dontAsk`, so a
call that no rule allows is refused.

**The grants** (`cliArgs` in `run.mjs`; the rule syntax of the public permission
documentation, read 2026-12-24):

- Files: `Read(/**)`, `Edit(/**/*.md)`, `Edit(/**/*.json)`. A rule that begins
  with `/` is anchored at the primary working directory, which is the sandbox.
  `Edit` rules cover every tool that edits a file (`Write(path)` rules match
  nothing). A subject can write its record, an inputs file and a plan, and can
  change or add no script.
- Shell, calculator arm: `node <script>` for `dispatch.mjs` and `plan-check.mjs`
  only, by `scripts/` or `skill/scripts/` and by the sandbox's absolute path in
  the spellings a Bash command takes; the script by its bare name; and `cd` to
  the sandbox, the skill folder and its `scripts/`. No `*` stands before a
  script's name or after `cd`.

The Claude cells of 2026-12-24 (35 runs, before the bare name and the last two `cd`
forms were added) used these grants. The calculator ran, and most runs had one or
more refused shell calls (`permission_denials` keeps the tool's name only, so the
refused forms are not known). How the program matches a Bash rule that holds
Windows backslashes is not documented; the relative and forward-slash spellings
do not depend on it. The arguments after a script's name
are free, so a subject can give the calculator a `--json` or `--table` file
outside the sandbox.

`--autocompact haiku=<tokens>` sets the subject's auto-compact window (100,000 to 1,000,000, or `auto`); it is passed only where named, because the window is a vendor fact and the CLI gave `claude-haiku-5-5` 200,000 behind a baseline of about 150,000 (H3). `usage.json` carries the measured figures:

| Field | Holds |
|---|---|
| `model` | The id the CLI reports in `modelUsage` |
| `total_tokens` | Input, cache writes, cache reads and output, summed: the whole run, harness baseline included |
| `input_tokens`, `output_tokens` | Uncached input plus cache writes, and output; `cache_read_input_tokens`, `cache_creation_input_tokens`, `uncached_input_tokens` are kept apart |
| `cache_creation_1h_input_tokens`, `cache_creation_5m_input_tokens` | The writes split by lifetime, from the CLI's `cache_creation`; the scorer prices "USD to decide" by their mix (a file without them is priced at the 5-minute figure) |
| `num_turns`, `duration_ms` | The CLI's turns and wall clock; `tool_uses` is null (the CLI does not count them) |
| `usd_priced` | The same tokens priced from the table in force (input, cache write at the 5-minute or 1-hour figure by the split above, cache read, output); null where 1-hour tokens meet a row with no `cache_write_1h`, and null where the long-context tier cannot be resolved (below). **This is the dollar figure to read** |
| `usd_low`, `usd_high` | Null when `usd_priced` is a figure. Else the lower bound (every token at the standard rates) and the upper bound (every token at the long-context rates). Quote both, or the upper one; the lower one alone is not the cost |
| `usd_cli`, `cost_basis` | The CLI's own cost and the basis it states. Not used for budgets or comparison, see below |
| `long_context_possible` | True when the run has bounds and no single figure, because a request could have crossed the model's long-context threshold |

**The long-context tier.** It is a rate for one whole request whose prompt is above the model's threshold. A run whose prompts add up to the threshold or less cannot have had one and is priced at the standard rates. Above that, `usd_priced` prices each request at its own rate where `usage.iterations` lists them all (their counts add up to the run's). Else only totals exist, and the run has the two bounds. A `codex` turn always reports totals.

### Four classes, an effort and a second harness (N2b, change C8 of the capability design)

`prepare` and `run` take the four classes (`haiku`, `sonnet`, `opus`, `fable`; a bare `prepare` still makes the `haiku` and `sonnet` set), one of two harnesses and one effort step for each run. A run's cell is its class, its family and its effort.

| Option | Holds |
|---|---|
| `--harness claude\|codex` | The command line that starts the subject. Default `claude`. The `agy` adapter waits for decision D28 (the Antigravity login) and is refused with that message |
| `--family <name>` | The price-table family the class is read from. Default `anthropic` for `claude`, `openai` for `codex`. The id is the family's row of that class in the table in force; a family with no row of the class is refused (the table's fall-back to the class above would label a run with the wrong class), and `--models <class>=<id>` names one |
| `--efforts low,medium,high,xhigh,max` | One or more of the five steps of the skill, each once. Each step is prepared as its own run |
| `--command claude=<path>,codex=<path>` | The program to start for a harness, for a machine with more than one copy (give an `.exe` on Windows; Node does not start a `.cmd`) |
| `--dry-run` | Prints each command and starts nothing |

- **Names.** A run's id is `<scenario>.<class>[-<family>][-<effort>].<arm>` (and `.n` for the nth repeat). The family shows only when it is not `anthropic` and the effort only when one is named, so a run prepared without these options has the id it had before. The manifest entry holds `family`, `harness` and `effort`; `usage.json` holds `harness`, `effort` (the step) and `effort_level` (what the harness was given).
- **Level.** The level passed is `effort.map[<step>]` of the model's row in the price table in force (the field comes from Stage N2a); a row without the field gets the step as written, and the harness refuses a name it does not know. A run whose step is above `high` gets twice the time limit (design C3 gives the factor 2 where no model note has one).
- **Cells.** The scorer (`eval/score.mjs`, Stage N2e) groups by cell: class, harness, family, effort and arm each get their own row. `score` of `eval/run.mjs` (Stage N3) passes `scoreRun` the run's cell from its manifest entry, its `harness_limited` mark and the model note (`models/<id>.md` for the model id in `usage.json`, else none), so one day's manifest may hold several cells and each gets its own summary row (`rubric.md` sections 6 and 8). A run made before Stage N2b has no cell in its entry and scores as `claude`, `anthropic` and no effort named. The header names the model id of each cell, not of each class, so two cells of one class show their own ids. A run above `high` gets the scaled decision cap of its model note, else 2.
- **No key, no login here.** A subject gets its model only through a harness command line with the login the operator already has. The runner reads no API key. It starts each child with the variables of a list of permitted names and no other (`PERMITTED_NAMES` in `run.mjs`: what a program needs to start and to find the user's own folders on Windows and POSIX, the language and time zone, `CODEX_HOME`, `CLAUDE_CONFIG_DIR` and `CLAUDE_CODE_GIT_BASH_PATH`), so a key, a proxy, `NODE_OPTIONS` or a variable of the calling session reaches no subject, whatever its name. The runner also sets `NoDefaultCurrentDirectoryInExePath`, for itself and each child, so that on Windows a program in the sandbox is not started in place of one on `PATH`. The dry run prints the names it passes and the names it withholds, never a value. A shell that needs a proxy or a certificate variable to reach the service cannot run subjects until that name is added to the list. `scripts/eval-run.test.mjs` pins this. On 2026-12-24, on Windows, `claude --version` and `codex --version` started under the list; no run with a model has used it yet.

| Harness | Command | Isolation and grant | Parser |
|---|---|---|---|
| `claude` | `claude -p --model <id> --output-format json --max-turns <n> --effort <level> ...` | The flags above (`--disable-slash-commands`, `--setting-sources project`, `--no-session-persistence`), `--tools` and `--allowedTools` by arm, `--permission-mode dontAsk` | The last line of stdout, one JSON object |
| `codex` | `codex exec --json -m <id> -c model_reasoning_effort="<level>" -s workspace-write ... -` | `--ephemeral --skip-git-repo-check --ignore-user-config --ignore-rules`, the plugin, app, browser and hook features off, `-C <sandbox>`, `approval_policy="never"`, and on Windows `-c windows.sandbox="unelevated"`. `workspace-write` lets the subject write `record.md` in its sandbox and run `node scripts/dispatch.mjs` from it | JSON Lines: `turn.completed` carries the usage, `item.completed` the tool items |

Two limits of `codex`: it has no tool grant by name, so the hand arm's subject still has a shell (its sandbox holds no `scripts/`, and the prompt says to work by hand), and it has no turn limit, budget or window flag, so only the time limit and a compaction can mark a run (and `--autocompact` for a `codex` subject is refused).

**Harness-limited runs.** A run that stops at the turn limit, hits the time limit or has a compaction is cut short by the harness and not by the procedure. The runner marks its manifest entry (`harness_limited`) and runs it once more with the turn limit, the time limit, the budget and a numbered `--autocompact` window doubled (the window up to 1,000,000). The second attempt starts in a clean sandbox, put back as `prepare` left it, so it sees nothing the first one wrote and `collect` cannot take the first one's record. The files of the first attempt stay beside the second's as `cli-result.attempt1.json`, `cli-stderr.attempt1.txt`, `usage.attempt1.json` and `record.attempt1.txt`. The mark holds `reasons`, `first_limits`, `retry_limits`, `retry_reasons` (the limits the second attempt met), `retry_error` (why the second attempt failed, or null) and, where an attempt was stopped by the time limit before its harness reported any usage, `tokens_unknown` (the attempt numbers). Each such attempt also has a `usage.attempt<n>.json` with `"tokens": "unknown"` and null counts: its cost is not known, and it is not zero. The mark is in the manifest. The scorer counts a marked run apart and leaves it out of every rate (`rubric.md` section 8): `score` passes it the mark, and a marked run that left no record still counts in Runs and Limited. A claude compaction is read from a `compaction` entry in `usage.iterations`, a codex one from an event or item whose type holds `compact`: both are the shapes the vendors document, and no recorded run here has one (the three Haiku runs of H3 print only `message` entries), so a first real compaction may go unmarked.

**Dry run.** `node eval/run.mjs run --date <d> --runner cli --dry-run` plans every run that has no `usage.json` and prints, for each, the run, the harness, the model, the effort (and the level where it differs), the time limit, the working directory, the prompt file that goes on stdin, and the whole command on one line, then the names passed to and withheld from the environment. It starts no program and writes no file.

**Checked against a model call in Stage N3** (2026-12-13, three probes of scenario 02 on `gpt-6.1-terra`):

- **Which program.** The service refused `gpt-6.1-terra` from codex-cli 0.154.0 (the npm copy and `~/.local/bin`): "not supported when using Codex with a ChatGPT account". It accepted the model from codex-cli 0.167.0-alpha.4.1, the Desktop app's copy under `%LOCALAPPDATA%\OpenAI\Codex\bin\<hash>\codex.exe`. Give that program with `--command codex=<path>`.
- **The Windows sandbox.** `--ignore-user-config` also drops the user's `[windows] sandbox` setting. With no Windows sandbox each shell command of the subject was rejected ("blocked by policy") and its folder was read-only, so the run ended in 14 seconds with no record. The adapter now passes `-c windows.sandbox="unelevated"` on Windows (fix X4). Under `elevated` the sandbox user cannot start `node.exe` from the operator's profile ("Access is denied"), so the calculator arm cannot run there.
- **The calculator and the record.** With the fix the subject read the skill, ran `node skill/scripts/dispatch.mjs` three times and wrote `record.md` (9 tool items, 134 seconds).
- **Usage.** `input_tokens` of `turn.completed` holds the cached tokens (358,545 with 319,616 cached), as `usd_priced` assumes. A run is one `turn.completed`, so `num_turns` is 1 and says nothing about the model calls.

**Not yet checked:** whether `$CODEX_HOME` skills or an `AGENTS.md` still reach the subject past `--ignore-user-config` (ask the subject which instruction files and skills it loaded, as Stage S4 did for `claude`), and the compaction marks above.

What the dry run and the probe of Stage S4 found (CLI 2.1.289, 2026-10-30):

- **Instruction files and skills (F2-8).** One CLI run asked the subject which
  instruction files and skills it had loaded. A default `claude -p` from a
  sandbox loads no `CLAUDE.md`, `AGENTS.md` or `MEMORY.md` (the memory
  folder is keyed to the project folder, and the sandbox is outside the
  repository), but it does list the user's installed skills, **`session-dispatch`
  (the installed copy) among them**, and runs the user's session-start hooks
  (their text reaches the subject). The runner therefore passes
  `--disable-slash-commands --setting-sources project --no-session-persistence`;
  the same question under those flags returned no skill, no hook text and no
  instruction file. The home directory is not isolated: the sign-in stays where
  it is. A subject can still read any file it can path to, as in H1 and H2.
- **Model ids.** `claude-sonnet-5-5` and `claude-haiku-5-5` are accepted. For
  `claude-haiku-5-5` the CLI prints an `unrecognized_model` notice and states
  `costBasis: "unknown"`, and its cost is not credible (4.47 USD for a run
  the table prices at 0.04 USD). `--max-budget-usd` counts that figure: a
  1.5-minute Haiku run stopped on a 2 USD budget at its first turn. The flag
  is passed only if given; do not give it for Haiku. The `haiku` alias
  resolves to an older Haiku, so ids are passed whole.
- **Cost.** For Sonnet the CLI's cost (1.01 USD) is above the table's price
  (0.63 USD) for the same tokens: the likely cause is the one-hour cache-write
  rate against the table's five-minute rate. Confirmed in Stage F8: the subjects wrote 1-hour entries only,
  and since Stage M6 `usd_priced` prices them at the 1-hour figure (the files written before it stay as they were). Both figures are on file.
- **Size.** One Sonnet hand-arm run of scenario 03 took 25 turns, 1.59 million
  tokens (1.42 million of them cache reads) and 84 seconds; the Haiku run took
  16 turns, 1.37 million tokens and 242 seconds. The harness baseline
  (about 40 to 55 thousand tokens a turn from tool definitions) is paid on
  every turn, so a run's measured tokens are not comparable with the Agent
  path's single total.
