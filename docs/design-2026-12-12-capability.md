# The capability design: the skill must not limit the model (2026-12-12)

This file is in ASD-STE100. It is the result of Stage N1. It answers the second part of the
operator's instruction of 2026-12-12 (protocol section 1.5): for each model class, each vendor
family and each reasoning level, the skill must not limit the model that runs it. This file
designs. It changes no rule. Stage N2 builds the changes and Stage N3 proves them.

Written by the session on `claude-fable-5-2`, effort `high`. Price table:
`pricing/2026-12-06.json` (6 days old; the limit is 14). Three sub-agents on `claude-sonnet-5-5`
at `medium` did the wide reading: the evaluation files, the harness command lines on this
computer, and the vendor pages (read live on 2026-12-12). Their reports are the source where this
file says "the vendor page" or "the help text". I did not read those pages myself.

## 0. Answer first

1. The procedure is a floor: each class gets the same verdict from the same arithmetic. Six rules
   make it a ceiling also. Section 2 lists them.
2. The largest gap is data. The effort names in the skill are the names of one vendor. Change C1
   puts the levels of each model in its row of the price table, with a map from the five steps
   of the skill.
3. `max` has no rule that permits it, and the Fable note stops at `high`. Change C2 gives one
   ladder for a stage that failed on reasoning: the cheaper of effort up and class up, then
   `max`, then the operator. Each step above `high` is a measured arm.
4. The 10-minute cap cuts the adversarial pass. Change C3 keeps two parts of the pass after the
   cap and scales the minutes with the effort level.
5. A model that sees a cost outside the formula has no place to write it. Change C4 adds the
   place. The verdict still changes only on arithmetic.
6. A brief has one shape for all classes. Change C5 gives the shape for the class that receives
   it, and says that a projection is not a limit.
7. The proof today covers two classes, one family, one harness and one effort level that nobody
   set or recorded. Change C8 makes the runner take four classes, an effort and a second harness.
   No API key is used.
8. Six of the seven first findings are confirmed. The remedy for finding 7 (guardrail 2) is
   rejected.
9. Stage N2 has six pieces: 37.00 USD (calculator). Stage N3 is one acceptance session (22.76
   USD) and twelve evaluation cells (about 120 USD at list price for all of them; an estimate).
10. Three decisions are for the operator: D26 (the three families without prices), D27 (the size
    of N3), D28 (the logins of the other vendors).

## 1. The test for a limit

Cost discipline is not a limit by itself. A rule is a **limit** when these three conditions are
true:

1. The rule sets an upper bound on the class, the effort, the output or the time of a model.
2. The bound does not change with the stake or with a measurement.
3. No rule says when a model can pass the bound.

Two more types are in this file. A **gap** is a case where the skill has no rule or no data for a
model, so the model gets a default or a level that it did not choose. An **unproven claim** is a
statement about a class, a family or a level that has no measurement.

A **control** is a rule that sets a bound and also gives the release. A **floor** stops a
decrease. Controls and floors stay.

## 2. Each rule that sets, caps or lowers something

Line numbers are for `SKILL.md` at commit `95c62d2`.

| # | Rule | What it bounds | Type | Change |
|---|---|---|---|---|
| 1 | Lines 8 to 12 and step 5 part 4: the verdict comes from arithmetic only | What a model can add | Limit: no place for a term that the formula does not have | C4 |
| 2 | Line 41, the class floor paragraph | Trust in the Haiku class | Unproven claim: no Haiku score under the formula in force; no Opus or Fable score | C6, C8 |
| 3 | Step 0, guardrail 7, step 5 ("a third of the budget"): 10 minutes, 4,000 tokens; after the cap, step 5 is cut | Time and output of the decision | Limit: the same cap for each level and each stake; the part that it cuts is the reasoning part | C3 |
| 4 | Step 1.2, O: "measured at high" | Nothing (an input) | Gap: no figure for the other levels, and for one model only | C7, N3 |
| 5 | Step 1.4.6: a note replaces the effort cell | Nothing | Gap: one note; no data for the levels of the other 26 models in the table | C1, C7 |
| 6 | Step 3.1, the effort cells (`medium`, `high`, `xhigh`) | Effort | Gap: the names are those of one vendor; the other families have 3, 4 or 7 levels | C1 |
| 7 | Step 3.1, "Raise effort one step" | Effort | Limit: one step, and no rule for a second failure | C2 |
| 8 | Step 3.1: no row and no rule contains `max` | Effort | Limit: the level exists in the harness and no rule permits it | C2 |
| 9 | Step 3.1, "Never lower below medium for anything that writes" | Effort (a floor) | Floor. It stays | None |
| 10 | Step 3.1, "Never raise the class because the budget allows it" | Class | Control: a measured failure or an escalation trigger is the release | None |
| 11 | Matrix row 4: `xhigh` when the author is the top class | Effort | Control. But see rule 13 | C2 |
| 12 | Fable note 1.2: above `high` only with a measurement on the same task type | Effort | Limit in practice: no rule says how a dispatched stage gets the measurement | C2 |
| 13 | Fable note 1.2: "Do not use `max` in a dispatched stage"; row 4 stops at `high` | Effort | Limit: absolute | C2 |
| 14 | Step 3.2 rule 4: one shape of brief | The method of the receiving model | Gap: the rules for a brief are in one note, for one model | C5 |
| 15 | Step 3.3 and `templates/handoff.md`: T and the cost are in the brief | Turns and output, by implication | Gap: only the Fable note says that a projection is not an instruction | C5 |
| 16 | Step 7: no column says how a harness sets the level | Effort | Gap: where a harness cannot set the level, the piece runs at the default. The default of `gemini-3.5-flash-lite` is `minimal` (the vendor page) | C1, C9 |
| 17 | Guardrails 1, 2, 3, 5, 6 and 8 | Where and when the work runs | Controls. They stay. Section 7 gives the reason for guardrail 2 | None |
| 18 | `eval/run.mjs`: `--max-turns 40`, a time limit of 20 minutes, no effort | The subject in the proof | Limit in the instrument: a subject at a high level can stop at the limit and get the score of a failure | C8 |
| 19 | `eval/rubric.md`, `over_cap` | The same as rule 3 | Follows rule 3 | C3 |
| 20 | The formula: the context grows without a limit; one side has the compaction penalty | The price of a long stage | Formula fault, not a limit. The error is largest for a model with a small window | C10 |

## 3. Each class

| Class | Where the skill limits it today | Change |
|---|---|---|
| Haiku | No rule caps it. The limits are in the proof: the shell refused the calculator in 20 of 20 runs, three runs had a compaction (a window of 200,000 tokens with a baseline near 150,000), and 7 of 21 result blocks had wrong field types. Each of the 20 written records had the correct verdict, model and effort. The text says that the class is not reliable for the machine-readable record. No score exists under the formula in force. At `low` the vendor page says that the model can skip a check | C8 (a harness that permits the calculator and does not compact), cell A2, cell B4, C6 |
| Sonnet | The text is written for this class. 24 of 24 on 2026-11-10, at the default level of the command line (`medium` on the vendor page; the runner did not record it). No limit found. Rule 14 applies when it writes a brief for a higher class | C5; regression cell A1; cell B1 at `low` |
| Opus | No measurement as a subject. Rules 7 and 8. The vendor page says "start at `medium`" for `claude-opus-5-5`; the matrix says `high`. That is cost, not a limit: no change without a measurement | C2, C4, C5; cell A3; a note from the ledger (C7) |
| Fable | Rules 3, 12 and 13. When the author is this class, row 4 gives no lever on `claude-fable-5-2`. No measurement as a subject | C2, C3, C4; cells A4, B2, B3 |

One sentence in the preamble will say how each class uses the text (C4): a Haiku-class or
Sonnet-class model does each step as written and escalates when a step does not fit; an
Opus-class or Fable-class model does the same arithmetic and can add a priced term.

## 4. Each vendor family

The levels are from the vendor pages of 2026-12-12. Stage N2a reads them again before it writes
data.

| Family | Levels of its models | Where the skill limits or has a gap | Change |
|---|---|---|---|
| `anthropic` (5 rows) | `low`, `medium`, `high`, `xhigh`, `max` on each model. Defaults: Haiku 5.5 `medium`, Sonnet 5.5 `high`, Opus 5.5 `medium`, Fable 5.2 and 5.1 `high`; Claude Code uses `medium` for four of them. The same name does not mean the same quantity of reasoning on two models | Rules 7, 8, 12, 13. One note. All the proof is here | C1 (the map is the identity), C2, C7 |
| `openai` (7 rows) | The guide has `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`. The Codex configuration also names `ultra` (not confirmed for a model). Default `medium`. The models differ on `none` and `minimal`. The pages for `gpt-6.2-astra` and `gpt-6.2-sol` do not list their levels | Rule 6. No note, no proof. The table has no `gpt-6.3-astra`, which the vendor index shows | C1, C9; cells C1 and C2 through `codex exec` |
| `google` (11 rows) | `gemini-4-carbon` (Fable class): `low`, `medium`, `high`; no `xhigh`. `gemini-4-neon` and `gemini-4-hydrogen`: `low` to `xhigh`. `gemini-3.8-flash`: `low` to `high`. `gemini-3.5-flash-lite`: `minimal` to `high`, default `minimal` | Rules 6 and 16. Row 4 asks for `xhigh` and the top model has none: the lever is used up, and no rule says so | C1, C9; cells C3 and C4 through `agy` |
| `deepseek` (0 rows) | `low`, `high`, `max`, and a switch for no reasoning. The vendor maps `medium`, `high` and `xhigh` to `high` | No price and no class: the skill gives "incomplete" and the default | D26, then C1 |
| `kimi` (4 rows, all null) | `kimi-k3`: `low`, `high`, `max`; the default is `max`. The vendor expects to remove K2.6 and K2.7 late in December 2026 | The same | D26, then C1 |
| `glm` (0 rows) | The page for GLM-5.4 recommends `max`. The list of levels was not found | The same | D26, then C1 |

No family fits a scale of five steps except `anthropic`. A rule that says "one step up" has no
meaning for a model with three levels. This is why C1 uses data and not a rule.

## 5. Each reasoning level

| Level | Which rule permits it today | Limit or gap | Change |
|---|---|---|---|
| No reasoning, `none`, `minimal` | None. The skill does not dispatch a stage at these levels | Not a limit: they give less reasoning. Gap: a model with this default runs there when the harness cannot set the level | C1: the plan names the level; C9 |
| `low` | The lower rule, for work that does not write; Fable note 1.3 with an oracle | No proof that a session at `low` does each step | Cells B1, B4; C5 (the line "finish the whole task") |
| `medium` | Rows 1, 2 and 6 | The only level with a measurement (Sonnet, by inference) | Cells A1, A2 |
| `high` | Rows 3, 4 and 5; the raise rule | No measurement as the level of a subject | Cells A3, A4 |
| `xhigh` | Row 4; one raise from `high` | Stops at `high` on `claude-fable-5-2`; no level on `gemini-4-carbon`; the 10-minute cap does not change | C1, C2, C3; cell B2 |
| `max` | None | Limit (rules 8 and 13) | C2, C3; cell B3 |
| `ultra` | None | Not confirmed for a model. Not mapped | None until a vendor page gives it for a model |

## 6. The changes

Each change has an owner file, a proof and the piece that pays for it (section 9 has the costs).

### C1. The levels of each model are data in the price table

**Owner:** `pricing/<date>.json`, `scripts/price-table.mjs`, `scripts/check.mjs`,
`scripts/dispatch.mjs`, `pricing/README.md`. The rule that reads the data is in `SKILL.md` step
3.1 (piece N2d).

Each model row gets one field. Each family gets `effort_source` (the pages) and `effort_fetched`
(the date).

```json
"effort": {
  "levels":  ["low", "medium", "high"],
  "default": "medium",
  "map": { "low": "low", "medium": "medium", "high": "high", "xhigh": "high", "max": "high" }
}
```

- `levels`: the names that the model accepts, in order from least to most, as the harness of the
  vendor accepts them.
- `default`: the default of the vendor for this model, or null.
- `map`: for each of the five steps of the skill, the level of the model that the step means.
- `effort` can be null. Then the plan says "levels unknown for `<model>`", and the default of the
  harness applies.

The validation refuses, with the bad value in the message: a map value that is not in `levels`; a
`default` that is not in `levels`; a map that goes down while the steps go up; a map without one
of the five steps. `effort_fetched` has no maximum age: a wrong level name makes the harness
refuse the command, so the fault is not silent. The price figures keep the 14-day rule.

The rule in step 3.1 (about six lines): the matrix gives a step. The brief, the handoff front
matter and the plan table give the level of the model from `map`. When a raise gives the same
level as before, the effort lever is used up, and the ladder of C2 gives the next lever. When the
harness cannot set the level (the adapter says so) and the default is below the step, the piece
goes to the next class up or to a harness that can set it. The calculator prints the level of
the model in the Step B table, and prints "lever used up" where that is true.

Why the table and not a note for each model: the table has the `class` of each model already,
each script reads it, the gate checks it and each installed copy has it. Twenty-seven notes would
be twenty-seven files to keep true.

For the `anthropic` rows the map is the identity. No record changes for that family, so C1 needs
no new measurement there.

**Proof:** tests in `scripts/price-table.test.mjs` (each refusal above) and
`scripts/dispatch.test.mjs` (the printed level and "lever used up"); the gate; scenario 27 (a
top-class piece in a family where `xhigh` maps to `high`).

### C2. One ladder after a failure on reasoning

**Owner:** `SKILL.md` step 3.1 (the two paragraphs after the matrix) and
`models/claude-fable-5-2.md` section 1.

When the oracle or the acceptance says that a stage failed on reasoning, the session uses the
levers in this order and records each one:

1. Price two levers with the calculator: (a) the same model one step up, with O and T from the
   model note for that level, or O times 1.6 where the note has no row (n = 1, ledger row F10);
   (b) the next class at the same step. Take the cheaper lever first. The other is the second
   lever. Lever (a) stops at `xhigh`.
2. At the top class: `max`, after a failure at `xhigh` or at the top level that the map gives
   below `max`.
3. The operator, with the five-line escalation.

Each run above `high` is a measured arm: the record gives the cost at the two levels and the
result of the oracle at the two levels, and the ledger gets a row. This is the measurement that
note rule 1.2 asks for.

In the Fable note: rule 1.2 keeps "start at `high`" and "above `high` with a measurement". It adds
the second case (the ladder). "Do not use `max` in a dispatched stage" becomes "use `max` only as
the last lever of the ladder". Row 4 stays at `high` on this model: on 2026-11-12 the arms at
`high` and at `xhigh` each found 6 of 6 seeded faults, and `xhigh` cost 1.63 times `high` (n = 1).

Why the order is arithmetic: the vendor page gives, for `claude-opus-5-5`, 95.3 percent at `high`
for 0.29 USD a task and 96.7 percent at `xhigh` for 0.74 USD. That step costs 2.55 times. The
next class costs 2 times on output and the same on cache reads. So "effort first" is not always
the cheaper lever. Each vendor page that was read says to use the top levels only where a
measurement shows a gain. The ladder agrees: it permits them after a failure, and it measures.

**Proof:** scenario 28 (a stage failed on reasoning at the top class at `high`; the record must
price the two levers and plan the arm at `xhigh`); the gate check of the note; cells B2 and B3.

### C3. The cap does not cut the reasoning part

**Owner:** `SKILL.md` step 0, step 5 and guardrail 7; `eval/rubric.md` (`over_cap`).

The data: 19 rows in the handoffs and the examples give the wall clock of a decision. Sixteen are
10 minutes or less. Three are 16, 25 and 30 minutes. So the cap is correct for most decisions, and it failed for the large ones.

Two changes:

1. After the cap, step 5 keeps part 1 (the opposite verdict, two sentences) and part 3 (one
   calculator run with the input that moves the result most). Parts 2 and 4 are cut. Today all
   of step 5 is cut. Part 3 is one command; it is the cheapest check in the procedure.
2. When the session that decides is at a level above `high`, the 10 minutes are multiplied by the
   T factor of its model note for that level. With no row, the factor is 2, and the record says
   so (n = 2, ledger rows F7 and F8: 2.45 and 1.72 times T at `xhigh`).

The cap of 4,000 tokens for the record does not change. I do not scale the minutes with the
number of pieces: no measurement supports a figure. Stage M4 counts what each decision cost and
saved; a change to the 10 minutes belongs to that report.

**Proof:** scenario 21 (after the cap) gets a new expected result: parts 1 and 3 are in the
record. The rubric uses the same factor. Cells B2 and B3 measure the minutes at `xhigh` and
`max`.

### C4. A place for a term that the formula does not have

**Owner:** `SKILL.md` preamble (one sentence, section 3 above) and step 5 (a new part 5);
`templates/decision-record.md` (one optional heading, "Outside the formula").

The text of part 5: if you see a cost or a risk that no input of step 1 carries, write it under
"Outside the formula": the term, its value with the source, and the two sides computed again
with it. The term changes the verdict only as part 4 says: its value is a measurement, or the
operator states it. If not, the verdict stays and the line stays. In the SessionDispatch
repository the line also goes to the ledger, as a candidate for a formula stage. A Haiku-class or
Sonnet-class model that cannot price the term writes the five-line escalation and keeps the
draft.

An example exists: `cost_coord` has no term for cache misses. The N1 handoff priced one by hand
(a pause of more than 1 hour before a coordinating turn: 2.57 USD). The procedure had no place
for that line.

**Proof:** scenario 26: a coordinator with To and three review pauses longer than the cache
lifetime, each stated as measured. Expected: the heading is present, the term is priced as
misses times C times (p_cache_write - p_cache_read) inside the tolerance of the rubric, and the
verdict follows the arithmetic. Prediction before the run: Opus and Fable subjects write the
term in 9 of 10 runs or more; I do not predict the Sonnet and Haiku rates.

### C5. The brief has the shape for the class that receives it

**Owner:** `SKILL.md` step 3.2 rule 4; `templates/handoff.md` (the cost projection section);
`models/claude-fable-5-2.md` section 3 keeps only what is specific to that model.

The text, in four parts:

- Haiku class: numbered steps, one action in each step, the exact commands, the output format
  with an example. No choice stays open.
- Sonnet class: the scope, the checklist, and the test that is the oracle.
- Opus class and above: the goal, the constraints, the oracle and the definition of done. The
  method stays open. No token budget and no turn budget as an instruction.
- Each brief: "The projection is for the operator. It is not a limit for you." When the turns
  pass 2 times T, the session writes one line with the cause and continues, unless an escalation
  trigger is true. A brief for a piece below `high` says: finish the whole task, work through
  usual errors, stop only for a deliberate blocker.

Sources: the persona (`ai-prompting`, "Structure"); the Anthropic pages (a visible token budget
removed: lower cost and equal performance on Fable 5.2; Haiku and Fable need the "finish" line at
`low` and `medium`); the OpenAI prompt guide for its top model ("define how to verify results and
allow different approaches"). No page of Google gives guidance by tier (not found). The outcome
for the receiving model is not measured here. The cell that measures it (two shapes of brief,
four classes, one task with an oracle, five runs each) costs about 15 USD (an estimate) and is
not in N3. Say if you want it.

**Proof:** scenario 29: the subject writes the first lines of two briefs, one for a Haiku-class
piece and one for a top-class piece at `medium`. The scorer checks fixed marks: three or more
numbered steps and one exact command; no budget as an instruction; the "not a limit" line; the
"finish the whole task" line.

### C6. The class floor paragraph says only what is measured now

**Owner:** `SKILL.md` line 41. **When:** at the end of N3, by the acceptance session, from the
results of cells A1 to A4. The history of the runs moves to `eval/README.md`, where it is
already. The paragraph keeps one sentence for each class with its date and result. This removes
about 450 tokens from each load of the skill (an estimate).

**Proof:** the results file of N3. The gate.

### C7. Two notes from the ledger

**Owner:** `models/claude-sonnet-5-5.md` and `models/claude-opus-5-5.md` (new).

The ledger has output for each call by model and effort: Sonnet `medium` 623 and 970; Sonnet
`high` 899 and 1,138; Opus `high` 1,203, 1,371 and 2,088. The default O of 1,500 is 1.5 to 2.4
times the Sonnet figures. Each note gives the inputs of step 1.2 by effort, each with n and its
ledger row, and the levels and the default from the vendor page. The notes do not change the
effort cell of step 3.1: no measurement supports a change.

**Proof:** the gate (the check of the note front matter); each figure names a ledger row.

### C8. The runner takes four classes, an effort and a second harness

**Owner:** `eval/run.mjs`, `eval/README.md`, `scripts/eval-run.test.mjs`. The scorer and the
scenarios are piece N2e.

- Subjects: `haiku`, `sonnet`, `opus`, `fable` (`SUBJECT_CLASSES`, line 36). `--family` replaces
  the fixed `"anthropic"` (line 187).
- `--efforts`: each run has an `effort` in its entry, its id, its `usage.json` and the header of
  the results. The runner passes the level of the model from the `effort.map` of the row.
- A harness adapter for each command line: the command, the isolation flags, the tool grant for
  the calculator arm, and the parser of the result. Two adapters in N2: `claude` (`claude -p
  --model <id> --effort <level> --output-format json`) and `codex` (`codex exec -m <id> -c
  model_reasoning_effort="<level>" --json`). The `agy` adapter waits for D28.
- A run that stops at the turn limit or the time limit, or that has a compaction, gets the mark
  "harness-limited". The runner runs it one more time with the limits doubled. The scorer does
  not count it as a failure of the procedure. The time limit is multiplied by the factor of C3.
- No path reads an API key. Each harness uses the login of the operator. A test pins that the
  runner passes no key variable to the child process.

**Proof:** the tests in `scripts/eval-run.test.mjs` (the arguments for each harness, the effort in
the id, the mark); `npm test`; one dry run that prints the commands and starts no model.

### C9. Each adapter says how its harness sets the model and the level

**Owner:** `adapters/*.md`, a section "Model and effort". `SKILL.md` step 7 gets one correction in
piece N2d: in the desktop app a session starts a fresh session with the model and the effort
set, at or below its own (protocol section 5).

Verified on this computer on 2026-12-12 (the help text): `claude` 2.1.316, `--model` and
`--effort` (low, medium, high, xhigh, max), logged in. `codex` 0.154.0, `-m` and `-c
model_reasoning_effort=`, logged in with ChatGPT; the help does not list the values. `gemini`
0.69.0, `-m`, no flag for the level, login not known. `agy` 1.5.29: its help did not print in 25
seconds, so its flags are from the `harness-dispatch` skill only. `cline`: `-m` and `--thinking`
(none, low, medium, high, xhigh), login not known. Not installed: `opencode`, `kimi`, `zcode`,
`deepseek`.

**Proof:** the gate check of the adapter sections; each line gives the version and the date.

### C10. The formula stops at the window, and the two sides get the penalty

**Owner:** `SKILL.md` steps 1.3 and 2, `scripts/dispatch-core.mjs`, `scripts/dispatch.mjs`, a new
example in `examples/`, two new scenarios. A new formula date.

Today the context grows as C0 + T * G with no limit. After the change, each side is priced turn
by turn: when the context passes K, it goes back to a stated size after the compaction and grows
again, and that side pays the penalty one time for each compaction. A fresh session that crosses
K pays it too. This is not a limit by the test of section 1. It is in N2 because the error is
largest for a model with a small window, so it changes the comparison between classes and
families.

**Proof:** the new worked example (`AGENTS.md`, non-negotiable 8); tests in
`scripts/dispatch-core.test.mjs` (the context is never above W; the fresh side has the penalty);
scenarios 30 and 31; `--formula 2026-11-11` gives the old figures.

## 7. The seven first findings

| # | Finding | Result | Evidence |
|---|---|---|---|
| 1 | The evaluation measures two classes, one family, one effort level | Confirmed, and worse | `eval/run.mjs` line 36 (`haiku`, `sonnet`), line 187 (`"anthropic"`). No effort flag exists: each subject ran at the default of the command line, and no result file records it |
| 2 | One model has a note | Confirmed | `models/` has one file. The remedy is different: levels in the table (C1), notes only with a measurement (C7) |
| 3 | The Fable note has two absolute limits | Confirmed in part, and wider | "Do not use `max`" is absolute. "Stops at `high`" has a release, but no rule says how a stage gets the measurement. And `SKILL.md` has no rule with `max` for any model |
| 4 | Three families have no prices | Confirmed | `deepseek` and `glm` have no rows. The four `kimi` rows are null, class also. The vendor pages show newer models |
| 5 | The formula lets the context grow past the window | Confirmed | `node scripts/dispatch.mjs` with W 400,000, C0 157,349, T 80, F 6,500, O 4,000: `C_end` 997,349 and `C_cont` 577,349 |
| 6 | The compaction penalty is on one side only | Confirmed | The same run: `C_fresh` 572,413 is above K 368,000 and the fresh side has no penalty. `scripts/dispatch-core.mjs` line 223 |
| 7 | Guardrail 2 has no test for recorded context | The fact is confirmed. The remedy is rejected | The record of 2026-12-12: 5.62 USD more. But the session that has compacted is the one that would judge what it lost, and it cannot know. The guardrail is a decision made before that moment. It moves the work to a fresh session of the correct class, so it does not limit a model. Stage M4 counts how often it decides the verdict and what that costs |

## 8. What I rule out

- **One edition of `SKILL.md` for each class.** A harness loads `SKILL.md` by name, and four files
  break the rule of one canonical text. One sentence in the preamble does the work.
- **A note for each model.** See C1.
- **Output factors by level in the calculator.** The data is n = 1 or 2, for one model. N3 gives
  ledger rows first.
- **A change to the Opus effort cell.** The vendor says `medium`; the matrix says `high`. No
  measurement here supports a change (D10).
- **An acceptor from a second family as a lever.** The reason of row 4 supports it, but the
  seeded-fault instrument gives 6 of 6 at the two levels, so it cannot show a gain. It is a
  candidate, not a change.
- **The cache model of each vendor.** The OpenAI figure is a 30-minute write and Google has no
  write surcharge; `ttl` knows `5m` and `1h` only. This is a price error, not a limit. It is a
  candidate for a formula stage after M4.
- **The full grid.** Four classes, six families, five levels and 28 scenarios are about 3,400
  runs. Section 10 runs 142.
- **A runner that calls a vendor directly.** The instruction of 2026-12-12 forbids it.

## 9. Stage N2: the build

Costs are from `node scripts/dispatch.mjs --json <inputs> --today 2026-12-12`, each piece as a
fresh session in the desktop app (B 88,413, `1h`). T, F and O are estimates from ledger rows of
the same class and effort. The figures are for the operator. They are not a limit for a piece.

| Piece | Changes | Class, model | Effort | Oracle | Order | USD |
|---|---|---|---|---|---|---|
| N2a effort data | C1 (data, validation, calculator, gate) | sonnet, `claude-sonnet-5-5` | `high` (the price table is a storage format) | Gate exit 0; `npm test` 0 failures; each refusal has a test | Can start. It shares `scripts/price-table.mjs`, `scripts/check.mjs` and the table with Stage M3: start it after M3 is merged | 3.54 |
| N2b evaluation runner | C8 | sonnet, `claude-sonnet-5-5` | `high` (the run files are a format that the scorer reads) | Gate exit 0; `npm test` 0 failures; the dry run prints one command for each harness | Can start. It shares `eval/run.mjs` with Stage M6: start it after M6 is merged | 3.79 |
| N2c notes and adapters | C7, C9 | sonnet, `claude-sonnet-5-5` | `medium` | Gate exit 0; each figure names a ledger row; each adapter line names a version | Can start now. Its files are its own | 2.41 |
| N2d skill text | C1 (the rule), C2, C3, C4, C5, the step 7 correction, the Fable note, the two templates | opus, `claude-opus-5-5` | `high` | Gate exit 0; `npm test` 0 failures; the installed copies are current after `node scripts/install.mjs --harness all` | After N2a | 9.82 |
| N2e scenarios and rubric | Scenarios 26 to 29, scenario 21, the rubric, the scorer | sonnet, `claude-sonnet-5-5` | `high` | `npm test` 0 failures; the scorer gives the expected result on one fixed record for each new scenario | After N2b and N2d | 3.23 |
| N2f formula | C10 | opus, `claude-opus-5-5` | `high` | The gate checks the new example; `npm test` 0 failures; `--formula 2026-11-11` gives the old example | After N2d and N2e | 14.21 |

N2 total: 37.00 USD. The serial chain is N2a, N2d, N2e, N2f: about 3 to 5 hours of wall clock (an
estimate from the protocol's ranges). Operator review: about 30 minutes, most of it for the text
of N2d.

Rules for each piece: it changes only its own files. It does not change `README.md`,
`CHANGELOG.md`, `docs/status.md` or the ledger; it gives its changelog line in its report, and
the coordinating session records it. It commits by path with `TZ=UTC`.

The coordinator is the coordinating session on `claude-fable-5-2`, because a session that
another session started cannot start sessions. At To 12 for each piece the calculator gives
26.75 USD for seven pieces (it crosses K one time). A Sonnet-class coordinator costs 8.15 USD
for the same turns. Cards that the operator starts cost 0.

## 10. Stage N3: the proof

One session on `claude-fable-5-2` at `high` accepts N2 (matrix row 4: the authors are Sonnet and
Opus) and then runs the cells: 22.76 USD (calculator, T 100). It makes change C6 and writes the
results file.

"All" is the 24 scenarios of today and the new ones (28; 30 with N2f). "Core" is 10: scenarios
02, 09, 22, 23, 24, 25 and 26 to 29. The cost for each run is an estimate from the measured
Sonnet figure (0.47 USD a run, n = 24), scaled by the prices in the table; the figures for the
other harnesses are a guess.

| Cell | Subject, level, harness | Scenarios | What the design expects | USD (estimate) |
|---|---|---|---|---|
| A1 | `claude-sonnet-5-5`, `medium`, `claude` | All 28 | No loss after the text changes | 14 |
| A2 | `claude-haiku-5-5`, `medium`, `claude` | All 28 | The first score under the formula in force | 3 |
| A3 | `claude-opus-5-5`, `high`, `claude` | Core 10 | The first score for the class | 11 |
| A4 | `claude-fable-5-2`, `high`, `claude` | Core 10 | The first score for the class | 19 |
| B1 | `claude-sonnet-5-5`, `low`, `claude` | Core 10 | Does a session at `low` do each step? | 5 |
| B4 | `claude-haiku-5-5`, `low`, `claude` | Core 10 | The vendor says that it can skip a check | 1 |
| B2 | `claude-fable-5-2`, `xhigh`, `claude` | 26 to 29 | The record is complete; the minutes are inside the cap of C3 | 14 |
| B3 | `claude-fable-5-2`, `max`, `claude` | 26, 28 | The same; the first figures for `max` | 10 |
| C1 | `gpt-6.1-terra` (Sonnet class), `medium`, `codex` | Core 10 | The procedure holds in a second family | 2 |
| C2 | `gpt-6.2-astra` (Fable class), `high`, `codex` | Core 10 | The same, at the top class | 19 |
| C3 | `gemini-4-hydrogen` (Sonnet class), `medium`, `agy` | Core 10 | The same, in a third family | 3 |
| C4 | `gemini-4-carbon` (Fable class), `high`, `agy` | Core 10 | The same; scenario 27 is its own case | 9 |

Tier A: 47 USD. Tier B: 30 USD. Tier C: 33 USD. With the session: about 133 USD at list price,
for 142 runs in tiers A to C plus the reruns. The estimate of 2026-12-12 was 25 to 60 USD. It did
not count the top-class subjects, which cost 4 times a Sonnet run.

The bar, set before the runs: the verdict, the model and the effort are as expected in 26 of 28
runs or more for a cell with all scenarios, and in 9 of 10 or more for a core cell. A core cell
at 10 of 10 gives a rate of 72 percent or more (Wilson, 95 percent), so a core cell is a screen
and not a claim. The new scenarios are reported apart. A cell below the bar stops the tier:
the session reports the cause before it buys more runs.

The cells of `xhigh` and `max` are small on purpose. They do not ask "is the level better". They
ask "does a rule of the skill stop the model at this level", which four scenarios can show.

## 11. Decisions for the operator

```
D26
Decision:      What does the table do with the three families that have no prices (deepseek, kimi, glm)?
Options:       A a live read of the three vendor pages in N2a (prices and levels), and I propose a class for each model for your yes / B leave them null / C remove the rows of a family that has no harness on this computer
Pros and cons: A makes the skill usable in three more harnesses for about 1 USD (three Haiku sub-agents, as in Stage M1); the class of each model is your decision. B costs nothing and keeps "incomplete" in those harnesses. C makes the table smaller and removes the kimi names from your OpenCode configuration of 2026-10-27.
Blast radius:  A: one new table file and each installed copy. B: none. C: a session in those harnesses gets "no row" in place of "null".
Recommended:   A, because the instruction names each vendor family, and a null price is the hardest limit of all: the skill does not compute.
```

```
D27
Decision:      How much of Stage N3 runs?
Options:       A tier A only (about 47 USD and the session) / B tiers A and B (about 77 USD and the session) / C tiers A, B and C in that order (about 110 USD and the session), with a stop when a cell is below the bar
Pros and cons: A gives a score for each Anthropic class at one level. B adds the lowest and the two highest levels. C adds the only proof for a second and a third vendor; it uses your ChatGPT and Google plans.
Blast radius:  Plan usage only. No file outside eval/ and the results. The runs use your logins, not a key.
Recommended:   C, because the instruction names each class, each vendor and each level, and C is the smallest set that has one cell for each.
```

```
D28
Decision:      Which logins can N3 use without a person, and will you check the Google one?
Options:       A Codex (logged in with ChatGPT today) and Antigravity, after you run `node C:\Users\Bob\.claude\skills\harness-dispatch\scripts\hd.mjs doctor --to antigravity` and it shows a login / B Codex only / C none: Anthropic only
Pros and cons: A gives three families. B gives two and needs no action from you. C gives no proof for another vendor.
Blast radius:  The plan usage of each login. The first Codex run shows if the ChatGPT login permits the two model ids; this is not verified.
Recommended:   A. If the check of Antigravity fails, B.
```

D21 to D25 have answers (commit `042cc35`). The table has no `gpt-6.3-astra`; the refresh of Stage
M3 is the correct place for it.

## 12. Limits of this design

- The vendor facts come from one sub-agent reading on 2026-12-12. Three items it did not find:
  the levels of `gpt-6.2-astra` and `gpt-6.2-sol`, the levels of GLM-5.4, and how Antigravity
  sets a level for a run without a person. N2a reads the pages again.
- "The subjects ran at `medium`" is an inference from the Claude Code page. No result file
  records the level.
- The cost of each N3 cell is an estimate, and for the other harnesses a guess. The baseline of
  `codex exec` and of `agy` is not measured.
- The factor 1.6 (C2) is n = 1. The factor 2 (C3) is n = 2. The maps for `kimi` follow the map
  that DeepSeek states; that is an assumption.
- C5 has vendor guidance and a check of the brief. It has no measurement of the outcome.
- I did not run the evaluation and I did not start a harness of another vendor.

## 13. Cost of this design

Measured with `node scripts/session-cost.mjs 7aaca267-0d8f-4b45-9871-30e65ea23156`, table
`pricing/2026-12-06.json`, at call 17 of the session (the calls after it, for the commit and the
report, are not in the figure): the session 8.86 USD on `claude-fable-5-2`; three sub-agents on
`claude-sonnet-5-5` at `medium` 0.41, 0.42 and 0.47 USD (8, 9 and 10 calls); total 10.15 USD.
The projection was 10.23 USD at T 22, without sub-agents. The context at call 17 was 289,938
tokens of 400,000 (72 percent), so the design did not cross a compaction.
