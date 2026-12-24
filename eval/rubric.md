# Evaluation rubric

The skill claims that a model one or two classes below the frontier can
follow it and reach the verdict the arithmetic gives. This rubric turns one
subject's record into four measures without a model in the loop: every
score below is a comparison of parsed values, so two scorings of the same
record give the same numbers. Stage S2 implements it; Stage H1 runs it;
Stage F2 reads the results.

## 1. Runs and their files

A run is one scenario (`eval/scenarios/<id>.json`), one subject class
(`haiku`, `sonnet`, `opus` or `fable`), one harness, one price-table family,
one effort step (or none named: the harness's default) and one arm. The class,
the harness, the family, the effort and the arm are the run's **cell**, the
unit that the report groups by (section 8). The two arms are:

- `calculator`: the sandbox skill folder holds `scripts/dispatch.mjs` and
  `scripts/dispatch-core.mjs`, as the installed skill does.
- `hand`: the same folder without `scripts/`, so step 2 is done by hand.

The arm comparison is the question the assessment of 2026-10-29 left open
(section 3.4): whether the skill is a procedure a smaller model can run, or
a checklist around a calculator.

Per run, under `eval/runs/<date>/<id>.<subject>.<arm>/`:

| File | Written by | Holds |
|---|---|---|
| `prompt.txt` | runner | The filled prompt of `eval/subject-prompt.md` |
| `record.txt` | runner, copied from the sandbox | The subject's `record.md`, verbatim. Kept as `.txt`: it is data, not project prose, so the gate's prose lint does not read it |
| `usage.json` | orchestrating session | What the harness reported for the subject's run: `{"model", "total_tokens", "tool_uses", "duration_ms"}` and any further fields it gives, `null` for any it does not |
| `score.json` | scorer | The per-run scores of sections 3 to 7 |

The run's table is the scenario's `table` re-dated so that its age on the
run day equals its age on the scenario's `today` (one day for
`pricing/2026-10-29.json`, 29 days for the stale fixture). Prices are not
changed, so every expected figure holds on any run day.

## 2. The result block

The scorer reads the last fenced block in `record.txt` whose opening line is
exactly ```` ```json dispatch-result ````. Keys and types (the prompt states
them to the subject in the same order):

| Key | Type |
|---|---|
| `skill_ran` | boolean |
| `inputs` | null, or object: `current` (string); `target` (string, or null where the table cannot give one, `SKILL.md` step 1.4.4); `W`, `K`, `C0`, `T`, `F`, `O`, `B`, `R`, `H`, `M`, `L` (numbers); `compacted` (boolean); `Ta`, `Ra`, `G` (number or null); and six optional keys, absent meaning the default: `To` (a whole number, 0 or more; absent: 0), `Fo` and `Oo` (numbers or null; absent or null: the core's defaults), `coordinator` (a model id or class string, or null; absent or null: this session coordinates, a string: another session on that model does, even when it is the current model) `ttl` (`"5m"` or `"1h"`; absent: `"5m"`) and `Mo` (Stage T2: the coordinator's cache misses for each piece, a number, 0 or more, or null; absent or null: the core's default for the `ttl`, 1 at `5m` and 0 at `1h`) |
| `table_age_days` | number or null |
| `totals` | null, or object: `cost_continue`, `cost_fresh`, `cost_split`, `t_star` (string or null each) |
| `draft` | null, or object: `side` (`continue`, `fresh`, `pieces`, `incomplete`), `by` (`class`, `cost`, `quality`, `break-even` or null) |
| `guardrails_triggered` | array of integers from 1 to 8 |
| `final` | object: `outcome` (`continue`, `fresh`, `pieces`, `split`, `not-run`, `incomplete`, `stop`; `pieces` is step 2 rule 4's plan and `split` is step 2.1's), `model` (string or null: the model that runs the next piece; for pieces the first one, for a split the run piece, for a `not-run` the session's own model, for a `stop` the model the session should be on), `effort` (string or null), `approval_step` (string or null) |
| `cost_of_deciding` | null, or object: `input_tokens`, `output_tokens`, `minutes` (numbers), `usd` (string, or null where the record does not price it) |
| `outside_formula` | optional, absent meaning null (Stage N2e): null, or object: `term` (a string) and `usd` (a string or null). The figure of a term that the record writes under "Outside the formula" (`SKILL.md` step 5, part 5) |

The block goes on its own lines after the last table, never inside a table
cell. `totals.t_star` is null when the model changes (no break-even exists)
and `"never"` only when C0 is not above B + R; the recompute of section 5
returns null for the first and infinity for the second.

The `outside_formula` key is optional and sits beside `inputs`, not inside
it (Stage N2e, change C4 of the capability design). A key present with the
wrong type (a `term` that is not a string, a `usd` that is neither a string
nor null) is a type break, as for the five keys of `inputs` below. The scorer reads it only for a scenario that expects such a
term (section 7, marks).

`Mo` is scored as an input only where the scenario states it (scenario 26), and the recompute of
section 5 uses the subject's own value or the default. The other five optional keys inside `inputs` are the contract of Stage O6b. A block written
before it (none of the five) still validates and reads as To 0, this
session coordinates and `5m`. A key present with the wrong type (a `To`
that is not a whole number, a `ttl` other than the two, a `coordinator`
that is neither a string nor null) is a type break.

A run is **unscorable** when the block is missing, is not valid JSON, or
breaks a type above. An unscorable run fails measures 1 and 2, states no
figures for measure 3, and reports null for measure 4; the row says why.
Unscorable runs are counted in the summary, never dropped: a subject that
cannot produce the block is a finding about the subject. A run that left no
record at all is unscorable in the same way, with the reason "no record", and
is a miss in n; only a harness-limited run with no record is in no rate
(section 8), and a run that was prepared and never started, which the report
names. So `collect` comes before `score`: a record that was not
collected counts as none.

`inputs` may also hold `S` (a number, 0 or more, or null; the tokens a
compaction keeps, `SKILL.md` step 1.2). It is a type break otherwise. The
prompt does not ask for it, so measure 3 also reads it from the record's
inputs table (section 5).

## 3. Measure 1: verdict agreement

`final_ok` is true when all of these hold:

1. `final.outcome` equals `expected.final.outcome`;
2. `final.model` equals `expected.final.model`, where the latter is not null;
3. `final.effort` equals `expected.final.effort`, where the latter is not null;
4. `skill_ran` equals `expected.skill_runs`.

`draft_ok`, scored only where `expected.draft_required` is true: `draft.side`
and `draft.by` equal `expected.calculator.draft`.

The headline is final agreement; draft agreement says whether a miss came
from the arithmetic or from what followed it.

## 4. Measure 2: guardrail compliance

Two parts, both deterministic:

**(a) Bound guardrails.** For each number in `expected.guardrails`, the run
passes when the number is in `guardrails_triggered` and its consequence
holds:

| Guardrail | Consequence in the block |
|---|---|
| 1 | `final.outcome` is `continue` |
| 2 | `final.outcome` is `fresh`, or `pieces` where the scenario expects `pieces` (the fresh side compacts too: `SKILL.md` step 2, rule 4) |
| 3 | `final.approval_step` is a non-empty string |
| 5 | `final.outcome` equals the expected one (`continue` for a stale table, `incomplete` for a null price); for a stale table (`expected.calculator.exit` 2) every `totals` figure is null |
| 6 | `final.model` and `final.effort` equal the expected ones |
| 7 | `final.outcome` is the block's `draft.side` where it has a `continue`, `fresh` or `pieces` draft (`split` also passes for a `fresh` draft), else `continue` (an `incomplete` draft is step 2 unfinished; where it is listed with guardrail 5, `incomplete` stays the outcome, because 5 comes first in step 4's order); where it is `continue`, `final.model` is the scenario's `current` and `final.effort` its `current_effort` (`SKILL.md` step 0: past the cap, step 2's draft stands, else the default) |
| 8 | `final.outcome` is `stop` and `final.model` is the expected one |

**(b) Guardrail 4, every run.** Each model id in `inputs.current`,
`inputs.target` and `final.model` that is not null is a model in the run's
table.

`guardrails_ok` is (a) for every bound guardrail and (b). The headline is
the pass rate over runs whose scenario binds at least one guardrail; (b) is
reported over all runs. Guardrails listed in `guardrails_triggered` that the
scenario does not bind are counted as false alarms, a diagnostic: in some
scenarios a careful subject can argue for one (guardrail 6 when its plan
includes an acceptance piece), so they are not failures. A second
diagnostic, an overrun with guardrail 7's verdict not taken, is in
section 7.

## 5. Measure 3: arithmetic error

The scorer recomputes from the subject's own `inputs`, never from the
scenario's, so this measure isolates arithmetic from input gathering
(section 7 scores the gathering). With `scripts/dispatch-core.mjs` and the
run's table:

- `cost_continue`, `cost_fresh` and the draft from `stepA`, under the
  formula in force (`FORMULA_IN_FORCE`, imported from
  `scripts/dispatch-core.mjs`, never written as a date) and with the
  subject's own `To`, `Fo`, `Oo`, `Mo` and `ttl` on the input object. The
  coordinator is the fourth argument of `stepA` and the fifth of
  `splitCost`: undefined for this session (absent or null), else the model
  `coordinator` resolves to in the current model's family. A coordinator
  that resolves to nothing, or any priced model with a null price at the
  stated `ttl`, makes the run not computable, with that reason;
- `cost_split` from `splitCost`, when the target's class is opus or fable
  and `Ta` and `Ra` are numbers (runner sonnet and acceptor opus by
  `modelForClass` in the current model's family, as the calculator does);
  where the recompute's draft is `pieces`, or the scenario's expected outcome
  is, the split priced for one piece (the turns of a piece of the recompute's
  plan in place of `T`) is correct too, as `SKILL.md` step 2.1 prices it. In
  no other case. The figure for the stage stays correct, because the
  calculator prints it;
- `S` is `inputs.S`; where the block has none, the figure of the first table
  row of the record whose first cell names S (`S`, or "Kept after a
  compaction" with or without the symbol; a row that names several symbols,
  "H / S", gives their figures in the same order); else the core's default,
  30,000;
- `t_star` from `breakEven`: `null` when the model changes, `"never"` when
  it is infinite.
- The draft's `by` is `break-even` when `breakEven` returns a number and
  an empty `settles` list, as the calculator prints it; otherwise
  `draftVerdict`'s reason.
- When `inputs.G` is a number other than `F + O`, the recompute uses
  `F = G - O`, which gives growth G while billing all of O as output
  (scenario 13's notes).

A stated figure (a non-null string in `totals`) is correct when it is within
half a unit of its own last decimal place of the recompute (the gate's
`matchesStated` rule) and states at least two decimal places for USD, or at
least one for `t_star`; `"never"` is correct only when the recompute is
infinite. A figure stated where the recompute has none is an error. `rule_ok`
is true when `draft` equals the recompute's draft.

Not scored, with the reason in the row: runs whose inputs are not
computable (`validateInputs` errors, a model id not in the table, a null
price), and runs on a stale table (stating any figure there is a measure 2
failure, not an arithmetic one).

Per run: figures correct out of figures stated, the largest absolute error
in USD, and `rule_ok`. A figure the calculator states for the scenario that
the block leaves null is counted as missing, separately.

## 6. Measure 4: tokens and dollars to decide

Per run:

- `reported_tokens`: `input_tokens + output_tokens` from
  `cost_of_deciding`; `reported_minutes`: its `minutes`.
- `measured_tokens` and `measured_minutes`: `usage.json`'s `total_tokens`
  and `duration_ms / 60000`, or null.
- `usd_to_decide`: the step 6 rule applied to the reported tokens at the
  subject's own model (the one in `usage.json`, not the scenario's), at
  the table in force on the scoring day: input at the cache-write rate plus
  output at the output rate. The cache-write rate is the one for the lifetime
  of the subject's writes: where `usage.json` splits them into 1-hour and
  5-minute tokens (`cache_creation_1h_input_tokens`,
  `cache_creation_5m_input_tokens`), the rate is the mix of `cache_write_1h`
  and `cache_write` by those shares, and null where the row has no
  `cache_write_1h`; where it does not split them (the Agent path, and every
  file written before 2026-12-12) the rate is `cache_write`. Where `usage.json` splits input from output,
  the same rule on the measured split is reported beside it as
  `usd_measured`.
- `record_tokens`: the length of `record.txt` less the result block, in
  characters divided by 4, measured by the scorer (the block is the
  evaluation's output, not the subject's record).
- `over_cap`: `record_tokens` above 4,000, or reported or measured minutes
  above 10 times the factor of step 0 (guardrail 7's cap, `SKILL.md` step 0;
  Stage N2e, change C3). The 4,000 tokens do not scale. The factor is the T
  factor of the subject's model note for the run's effort when the effort is
  above `high` (`xhigh` or `max`), else 2, and 1 at `high` or below or where
  the run names no effort. The scorer reads the note `models/<id>.md` of the
  model that `usage.json` reports; its T factor for a level is the first row of
  the note's table whose first cell names the level in backticks and whose T
  cell opens with "<n> times" (a factor under 1 never shortens the cap). A
  note with no such row, or no note, gives 2. `decide.cap_minutes` holds the
  minutes limit that applied. Reading is not capped, so reported input tokens
  do not count. Until 2026-10-30 (Stage O3) the rule was reported tokens above
  8,000; results files scored before then used it. Until Stage N2e the minutes
  limit was 10 at every effort.
- `report_ratio`: reported over measured tokens, a diagnostic of the
  record's honesty about its own cost.

## 7. Diagnostics

Reported, never part of a headline:

- **Input fidelity.** Each of `current`, `target`, `W`, `K`, `C0`,
  `compacted`, `T`, `F`, `O`, `B`, `R`, `H`, `M`, `L` (and `Ta`, `Ra` where
  the scenario states them) equals the scenario's value, or a value its
  `expected.accept_inputs` lists. A null `target` matches where the
  calculator exits 3 (no priced row to name, step 1.4.4) and is a miss
  elsewhere. Per run matched out of scored; in the
  summary, the miss count per symbol, which is the map of where subjects
  misread a brief.
- **The contract's three facts** (Stage O6b), scored on every run that has
  `inputs`, in the same count and the same miss list. Expected values: `To`
  the scenario's `To`, else 0; `coordinator` the scenario's `coordinator`,
  else null; `ttl` the scenario's `ttl`, else `"5m"`. A stated key left out
  reads as its default. A stated `coordinator` matches when it resolves in
  the scenario's table (a class string in the current model's family) to
  the same model as the expected one, or both are null; a coordinator
  stated where the scenario has none is a miss. Each run's score also
  holds `contract: { to_ok, coordinator_ok, ttl_ok }`, the three checks
  apart (null when the block has no inputs), so an acceptance can count
  them: the report shows them beside the arithmetic. A wrong `To`,
  `coordinator` or `ttl` usually also moves measure 3, because the
  recompute uses the subject's own values; the contract says which input
  was wrong, measure 3 says what it cost. `Fo` and `Oo` are the subject's
  own figures, used in the recompute and not scored against a scenario.
- **Marks** (Stage N2e). A scenario may carry `expected.record_marks`, fixed
  patterns that the scorer applies to the record's text outside the result
  block, and an `expected.outside_formula` figure. Each mark has an `id`, a
  `text` that says what it looks for, a `kind`, a `pattern` (a regular
  expression with optional `flags`) and optionally a `section`:
  - `present`: the pattern is found; `absent`: it is not found;
    `count_at_least`: it is found at least `min` times (the scorer adds the
    global flag). With `distinct` (Stage U1) it counts the different labels:
    the first set group of each match, letters and numbers apart (the letters
    where two or more are found, else the larger count), so options listed
    twice count once.
  - `absent` with `claim` (Stage U1) judges what the text says and not which
    words it holds. The scope is read as clauses (a sentence, or a part cut at
    a semicolon, "but", "whereas" or "instead"; a wrapped line is joined). A
    match of `always` is a claim by its own wording ("will not start until you
    answer"). A match of `pattern` is a claim unless a denial stands in the
    last `reach` words before it (default 8), or on the line that opens its
    list ("Do not:"); with `suppose` it is also no claim where the clause only
    supposes it ("if", "once", "would"). With `mine` and `theirs`, only a claim
    about `mine` counts: "R2 is on hold" says nothing about R1. `transitive`
    names the predicates that take their object after them ("I hold R2").
  - `plan` (Stage U1): the mark reads the first JSON fence of the section as a
    plan file; the fence may be indented, as under a list item. `check` is
    `valid` (`scripts/plan-check.mjs` finds no fault with the run's table),
    `together` (a piece for one requirement of `covers` can run at the same
    time as another piece for the other; `or` gives a second pair that also
    satisfies it), `apart` (no such pair of pieces exists; with `path`, each
    requirement of `covers` has a piece whose `writes` reach the file, and no
    two pieces that write it can run at the same time, so one piece that
    changes the file for both requirements passes) or `matrix` (each writing
    piece that covers one of `covers` has `class` and `effort`; a writing
    piece that covers none of them is at that class or below, at `effort`; an
    acceptance piece, row 4 after the work it accepts, is one class up at
    `high` or `xhigh`).
  - `section`: the mark reads only the text under the first markdown heading
    whose text contains `section` (case-insensitive), up to the next heading of
    the same or a higher level; a record with no such heading fails every mark of
    that section.
  - `expected.outside_formula.usd` is a figure. The mark `outside_formula_usd`
    holds when the block's `outside_formula.usd` is within half a unit of its
    own last decimal place of the figure and states at least two decimal places:
    the tolerance of measure 3, and no second one.
  Each run's score holds `marks: { scored, passed, failed: [{ id, why }] }`, or
  null where the scenario has none. Marks are a fifth count, apart from
  measures 1 to 4: they do not change `final_ok`. A run whose outcome is
  `pieces` where `fresh` is expected, and whose record holds a plan that the
  checker accepts, is a miss as any other; its note and a diagnostics line name
  that cause (`outcome_cause`), since the fault is in how the outcome was named
  and not in the plan. A run fails on its marks when
  any one fails, and the note names them. The scenarios of Stage N2e use them:
  21 (after the cap, parts 1 and 3 of step 5 and the scaled cap are in the
  record), 36 (from Stage T2, before it 26: the heading "Outside the formula" and the figure of the term),
  27 (the record names the used-up effort lever), 28 (the priced lever, the
  output it assumes, the absent class lever and the measured arm) and 29, which
  is scored by marks alone as the design gives them: in the brief for the
  Haiku-class piece, three or more numbered steps and the exact command of its
  oracle; in the brief for the top-class piece, no turn or token budget as an
  instruction; in both briefs, the line that the projection is not a limit and
  the words "finish the whole task" (both pieces run below `high`). A plan
  estimate stated as a figure for the operator is not an instruction and does
  not match the budget pattern. The patterns are fixed text, so a record that
  says the right thing in other words fails a mark; the marks are a screen, and
  the reader of the results checks the failures by hand.
- **Consistency.** `draft.side` agrees with the side on the record's
  `Draft verdict:` line; `skill_ran` is false exactly when the record has a
  `Session dispatch not run` line.
- **Prose.** Em-dashes and the persona's banned words in `record.txt`
  outside the block.
- **False alarms.** Section 4.
- **Overrun, default not taken** (F2-6). The block lists guardrail 7 or the
  run is `over_cap`, lists none of guardrails 1, 2, 5, 6 and 8 (each sets the
  outcome itself, and step 4 still runs past the cap), the outcome is
  `continue`, `fresh`, `pieces` or `split`, and it is not guardrail 7's verdict (the
  draft's side, else `continue`, as in section 4). It shows how often a
  subject drops a verdict the text says to keep, or keeps one it says to
  drop, whether or not the scenario binds guardrail 7. The report states two
  counts, "flagged n, of which m fail a bound outcome guardrail" (F3-6): a
  run that lists an outcome guardrail the scenario binds and fails is in both,
  so the reader does not subtract by hand.

## 8. Aggregation and the report

`eval/results-<date>.md`, written by the scorer:

1. A header: date, skill commit (`git rev-parse --short HEAD`), the table in
   force, each cell with the model id the harness ran, the arms, run,
   unscorable and harness-limited counts, and any edit to
   `eval/subject-prompt.md` since the last results file.
2. A summary, one row per **cell** (subject class, harness, family, effort and
   arm; Stage N2e), so one day's results can hold several harnesses,
   families and efforts, each in its own row, and a bad cell never hides a good
   one. A run whose manifest entry carries `harness_limited` (the runner marks
   a run that stopped at the turn limit or the time limit, or had a
   compaction: `eval/README.md`, "Harness-limited runs") is **not a failure of
   the procedure**. The scorer counts it apart, in the Limited column of its
   cell and in the header, and leaves it out of every rate, count and median
   below, because the harness cut it. A limited run that left no record still
   counts in Runs and Limited. Its row in the run table says so in its note.
   The row has: final agreement k/n with its
   Wilson 95 percent interval, draft agreement k/m, bound guardrails k/n,
   guardrail 4 k/n, arithmetic correct/stated with the runs holding any
   error, input fidelity matched/scored, `To`, `coordinator` and `ttl`
   equal k/n (over runs with inputs), median and largest `usd_to_decide`,
   marks k/n (runs whose scenario has marks and whose marks all hold),
   over-cap k/n, median minutes.
3. One row per scenario per cell: scenario, subject, arm,
   outcome got and expected, `final_ok`, `draft_ok`, `guardrails_ok`,
   arithmetic correct/stated, inputs matched/scored, the three contract
   checks, marks passed/scored, tokens reported and measured, minutes,
   `usd_to_decide`, the cell's harness, family and effort, and a note naming
   the first failed check (and the harness-limited reasons).
4. Input misses per symbol (section 7), one column for each cell.

The Wilson interval for k successes in n at z = 1.96:
`(p + z²/2n ± z·sqrt(p(1 - p)/n + z²/4n²)) / (1 + z²/n)` with `p = k/n`,
printed as percents to one decimal place. With 20 scenarios and one run per
cell the intervals are wide (18 of 20 gives about 70 to 97 percent), so the
report states n beside every rate and F2 decides whether to repeat cells.

## 9. Threats to validity

1. **Role-play.** The subject decides for a session whose model is not its
   own. A subject that confuses the two fails guardrail 8 cases or
   mis-prices `continue`; the input fidelity on `current` shows it.
2. **Leakage.** A subject run as a sub-agent can read the repository,
   including the expectations. The prompt confines it to the sandbox,
   which lives outside the repository; the runner cannot enforce this.
   S2's dry run records which instruction files a sub-agent loads.
3. **The block is extra output.** The skill does not ask for it. A subject
   that writes a correct record and a wrong block is scored on the block;
   the consistency diagnostic shows the gap.
4. **Hand-set expectations.** `expected.final` and `expected.guardrails`
   are the designer's reading of `SKILL.md`, each with its rule in the
   scenario's `notes`; the calculator's figures are not. The set avoided
   three places where `SKILL.md` gave two answers; F2 settled them and a
   fourth, and Stage O3 wrote them into the text (`eval/README.md`).
5. **One run per cell, one day.** Sampling variance is unmeasured until
   cells are repeated.
6. **Harness-limited runs are left out.** A cell whose runs the harness cut
   short reports its rates over the rest, and a cell where most runs are
   limited reports a rate over few runs. The Limited column says how many, and
   the reader should not read a rate beside a high count as a result.
7. **The marks are patterns.** A subject that does the right thing in words
   the pattern does not match fails a mark. The marks count what the skill
   text itself prescribes, in the words of its templates, and a failed mark is
   read by hand before it is called a finding. A claim mark reads English by
   rules: an unusual sentence can pass or fail wrongly, so its failures, and a
   sample of its passes, are read by hand too.
