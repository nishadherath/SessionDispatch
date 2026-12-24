# Audit of the prompt text of the skill against the latest models (2026-12-24)

This file is in ASD-STE100. It is stage Q7 of `docs/optimisation-2026-12-19.md` (sections 4.1, 4.13
and 4.14), piece D of `docs/dispatch/2026-12-24-v3-outstanding.plan.json`. It does not answer the
analysis brief (protocol section 1.1), and it does not supersede `docs/assessment-2026-12-12.md`.
The name starts with `audit-`, because the newest `docs/assessment-*.md` is the analysis in force.

Decision of the coordinating session, 2026-12-24: 15 findings accepted. V3D-11 was accepted by the operator later that day (D40); it waited for the operator, because it
makes the scope of the standing orders smaller. Flag 1 of section 4 is accepted too.
The runs found a fault in the diff of V3D-3: subjects put the remark in the `effort` field. The text in
force says that such a field holds one word (`eval/results-2026-12-24-v3.md`).

## 0. Answer first

- The text is in good condition. It has almost no pressure words, and the calculator does the arithmetic.
- There are 16 findings, in order of value. I recommend 15. V3D-11 is for the operator.
- The two best findings are places where a measured miss points at the words: V3D-1 (which output
  figure to use) and V3D-2 (the word "stop" for a stale table).
- `SKILL.md` becomes about 540 tokens shorter if all 16 are applied (estimate: 2,173 characters
  divided by 4). The cuts are V3D-7, V3D-12 and V3D-13, about 970 tokens. The other findings add about 430.
- I applied all 16 in a scratch clone at `6f66cdb`, in the order of this file. The gate gave exit 0.
  Its tests gave 438 of 439. The one failure is also in `6f66cdb` without my changes: the test "the gate
  agrees on 2026-11-18" (`scripts/price-table.test.mjs` 171) removes the newer price tables, but keeps
  `docs/dispatch/2026-12-24-v3-outstanding.plan.json`, whose model ids are not in the older table.
- This audit did not run your code or prompts, so it has not measured what any change does on your
  project. Test each change before you rely on it. "Run" here means an evaluation run of the skill.

| Field | Value |
|---|---|
| Text | `SKILL.md`, `templates/*.md`, `eval/subject-prompt.md`, `models/*.md`, at commit `6f66cdb` |
| Target models | Claude Opus 5.6, Sonnet 5.6, Haiku 5.5, Fable 5.2 |
| Guide | the prompt audit of the `claude-api` skill |
| Evidence | `eval/results-2026-12-13.md`, `-22.md`, `-24.md`, their records, and the causes in `eval/README.md` |
| Line numbers | `SKILL.md` at `6f66cdb`, unless a file is named |

**Meaning** says if the change alters what a model does, or only the words. **Apply** is my answer.

| Id | Lines | Subject | Meaning | Confidence | Tokens | Apply |
|---|---|---|---|---|---|---|
| V3D-1 | 296-303 | Which output figure O, and for which side | Yes | High | +70 | Yes |
| V3D-2 | 259-268 | "stop" for a stale table | Words | High | +4 | Yes |
| V3D-3 | 592-595 | "levels unknown" replaces the effort step | Yes | High | +19 | Yes |
| V3D-4 | 562 | The split has three pieces or two | Clearer | High | +18 | Yes |
| V3D-5 | 305-307 | Two rows of one class | Clearer | High | +24 | Yes |
| V3D-6 | 20-21 | What to read after a compaction | Yes | Medium | +16 | Yes |
| V3D-7 | 8-15, 103 | The class floor is history, and one sentence is false | Words | High | -378 | Yes |
| V3D-8 | 100, 505, 559, 617, 631, 656, 825 | Pointers to a file that is not installed | Words | High | +165 | Yes |
| V3D-9 | 149, 842, 846 | The start time and context are asked for too late | Yes | Medium | +32 | Yes |
| V3D-10 | 180, 296, 311 | Step 1.4 needs step 3.1 | Order only | Medium | +29 | Yes |
| V3D-11 | 113-114 | Trigger 4 includes each short read-only agent | Yes | Medium | +32 | Operator |
| V3D-12 | 511-535 | The history of the older formulas | Moved | Medium | -375 | Yes |
| V3D-13 | 77-92 | Six examples under older formulas | Words | Medium | -217 | Yes |
| V3D-14 | `templates/handoff.md` 3 | An old model id in the template | Words | High | +5 | Yes |
| V3D-15 | 600 | One reason can raise the effort twice | Clearer | Medium | +18 | Yes |
| V3D-16 | `templates/decision-record.md` 26 | The source of M | Clearer | Medium | +14 | Yes |

Apply them in this order: each diff assumes the ones before it. All token figures are estimates at
4 characters for each token.

## 1. Findings with a measured miss

### V3D-1. The text does not say when a model note's output figure applies

- **Pattern:** an ambiguous instruction where the model must choose.
- **Reason:** step 1.4.6 says that a note "can restate inputs". It does not say if the note wins over
  a figure that the plan states or that was measured. It does not say that step 2 has one O for both sides.
- **Evidence:** the brief of scenario 12 states 1,500, measured; Haiku used 1,427 from a note. In
  scenario 10, Haiku priced the two sides with two figures and the draft changed to fresh
  (`eval/README.md` names this cause).
- **Limit of the evidence:** O is a scored miss in 25 records of the three result sets. In 21 of them
  the subject used 752 from the Sonnet note. Most of those briefs state no O, so the text permits
  752 there. See flag 1 in section 4.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -298,3 +298,7 @@
    read it now and apply it, for that model only. It can restate inputs
-   of step 1.2. It changes the effort cell or a raise of step 3.1 only
+   of step 1.2: its figure replaces a default, never a figure that the
+   plan states or that was measured for this stage. Step 2 has one O for
+   both sides: use a note's O there only when both sides run on that
+   note's model, else keep the default and test the notes' figures in
+   step 5. It changes the effort cell or a raise of step 3.1 only
    where its section 1 says so in words; `effort_start` in its front
```

### V3D-2. A stale table is called a "stop", but its verdict is `continue`

- **Pattern:** one word with two meanings.
- **Reason:** step 1.4.2 says "stop", and then says to take the default. The output contract has an
  outcome `stop` that guardrail 8 uses.
- **Evidence:** the one miss of Sonnet at `medium` in 31 scenarios (2026-12-13, scenario 14). The
  record says "Rule 1.4.2 says stop", and its block has `stop` where `continue` is correct.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -258,10 +258,9 @@
    `max_age_days` (14) days past its `fetched` is stale; `table_date`
-   only names the file. If a model you need is in a stale family, stop.
-   Do not compute from it. Tell the operator the figures are stale,
-   name the refresh steps (first `node scripts/pricing-pull.mjs`, which
+   only names the file. If a model you need is in a stale family, do
+   not compute from it: the verdict is the default (continue, same
+   model, same effort) with the staleness recorded, and not
+   a stop. Tell the operator the figures are stale and name the refresh steps (first `node scripts/pricing-pull.mjs`, which
    copies the newest table from the public repository, where exit 3
    means that no newer table exists; then `node
-   scripts/pricing-new.mjs`), and take the default (continue, same
-   model, same effort) with the staleness
-   recorded. The reason: a verdict from a stale price is a guess
+   scripts/pricing-new.mjs`). The reason: a verdict from a stale price is a guess
    dressed as arithmetic. The calculator also refuses a table that
```

### V3D-3. "levels unknown" takes the place of the effort step

- **Pattern:** an instruction that a literal reader follows into a wrong field.
- **Reason:** the text says to write "levels unknown" and does not say to keep the step. The
  calculator prints both: `medium (levels unknown for <id>)` (`scripts/dispatch.mjs` 373).
- **Evidence:** two of the three misses of the Sonnet-class model of the second vendor (line 103).

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -595,3 +595,4 @@
 calculator prints it in its Step B table). Where the row's `effort` is
-null, write "levels unknown for <model id>"; the harness default
+null, write the step and after it "(levels unknown for <model id>)",
+as the calculator does; where the harness refuses the step, its default
 applies. When a raise gives the same level as before, the effort lever
```

### V3D-4. The split has "three pieces" in one line and two in all others

- **Pattern:** the text contradicts itself.
- **Reason:** line 562 says three. Lines 177, 387, 548 and 552 and the gate use two. With three, the
  coordinating turns To are counted once too often.
- **Evidence:** the records of scenarios 07 and 22 disagree. Some have 2, some have "3 (brief, run,
  acceptance)" and some have "3 (run, acceptance, coordination)". One Haiku record names the conflict.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -564,3 +564,4 @@
 save, not a plan. When it is an option and is cheaper than fresh by
-more than 10 percent, it is the plan for step 3, with three pieces.
+more than 10 percent, it is the plan for step 3, with two pieces:
+the run and the acceptance. The brief and the coordination are not pieces.
 Where the verdict is `pieces`, price this split for one piece (its T and
```

## 2. Findings about correctness, with no measured miss

### V3D-5. The price table has two rows for each Claude class

- **Pattern:** ambiguous.
- **Reason:** `pricing/2026-12-22.json` lists 5.6 and 5.5 for Opus and Sonnet, and 5.2 and 5.1 for
  Fable. "The model the table lists for that class" is then two models. The calculator takes the first row.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -309,3 +309,4 @@
 the model the table lists for that class in the family the harness
-runs.
+runs. Where the family has more than one row of the class, take the first
+row, as the calculator does.
```

### V3D-6. After a compaction the text sends the model to the part that it still has

- **Pattern:** an instruction that the harness has outgrown.
- **Reason:** Claude Code keeps the first 5,000 tokens of a skill (`docs/optimisation-2026-12-19.md`
  section 2; I did not read the vendor page again). That is about lines 1 to 229 (estimate). The
  standing orders stay, but the guardrails of step 4 go. The orders say that the guardrails stay in force.
- **Cost:** about 640 tokens for each compaction, to read step 4 again (estimate).

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -19,4 +19,5 @@
 The operator's orders for each run. They hold from the call of this skill
-until the last piece is merged. After a compaction, read this block again,
-and `templates/dispatch-run.md` when a plan is running.
+until the last piece is merged. After a compaction the harness can keep only
+the first part of this file: read this block and step 4 again, and
+`templates/dispatch-run.md` when a plan is running.
```

### V3D-7. The class floor is a history, and its last sentence is false

- **Pattern:** a historical narrative; stale text.
- **Reason:** line 103 has 2,092 characters. It says that the corrections of formula 2026-12-24 "are
  newer than every run". `eval/results-2026-12-24.md` has six runs on that formula. A running model
  needs only the floor and what to do below it. Lines 8 to 15 say the same thing about classes again.
- **Rule kept:** design change C6 asks this paragraph to say only what was measured. The new text does.

Replace lines 8 to 15 with:

```
This skill is a procedure. Follow the steps in order, write the numbers
down as you go, and do not skip a step because the answer looks obvious:
the verdict comes from arithmetic on stated inputs, not from judgement.
When a step does not fit, escalate. A cost that the formula does not have
goes in step 5, part 5.
```

Replace line 103 with:

```
**Class floor.** This procedure is for the Sonnet class and above. In the evaluations of 2026-12-13 the Claude Sonnet class met the bar on all scenarios, and the Opus and Fable classes met it on the ten core scenarios. The Haiku class did not: 26 of 31 verdicts at `medium`, and an arithmetic error in 11 of the 31 records. So where a Haiku-class model runs this procedure, keep the calculator on and have a parser check the handoff's front matter and the record's figures before anything acts on them. A Sonnet-class model of a second vendor family gave 7 of 10, also below the bar. The later rules (the verdict `pieces`, the standing orders, the room of a piece, Mo) were run on the Sonnet class only. The counts and the cause of each miss are in `eval/README.md` and `eval/results-*.md` of the SessionDispatch repository.
```

### V3D-8. Seven pointers go to a file that the reader does not have

- **Pattern:** a dead reference.
- **Reason:** the installer copies `SKILL.md`, `pricing`, `templates`, `examples`, `models` and
  `scripts` (`scripts/install.mjs` 43). The engineering persona goes only with `--seed`. In other
  projects and in the evaluation, "the persona's section 3.4" cannot be read.
- **Evidence (weak):** two records of 2026-12-13 have a banned word (scenario 13, Sonnet at `medium`;
  scenario 27, Sonnet at `low`). The subject could not see the list.
- **Risk:** the words, the format and the triggers are then in two files and can drift. A test that
  compares the word list with the gate's list removes the largest part of that risk.

In the first hunk, `<LIST>` is the quote line below the diff. The gate exempts a line that starts with `>`.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -97,4 +97,6 @@
 Prose rules for everything you write under this skill: Australian
-English, no em-dashes, no AI-telltale vocabulary (the engineering
-persona's section 14.1 lists it), numbers with their units and sources.
+English, no em-dashes, numbers with their units and sources, and none of
+these words:
+
+> <LIST>
 
@@ -505,4 +507,4 @@
    and one where C_re + G is above K (it compacts before every turn). For
-   these, stop and give the operator the five-line escalation (the
-   persona's section 3.4) with three options: a smaller stage or R, a
+   these, stop and give the operator the five-line escalation (step 4)
+   with three options: a smaller stage or R, a
    model or harness with a larger window, or a yes to the compactions.
@@ -560,3 +562,3 @@
 oracle and an observable definition of done, so that the run becomes
-matrix row 1 or 2 work (the persona's section 3.5). If it cannot, the
+matrix row 1 or 2 work. If it cannot, the
 split is a figure in the record that shows what a sharper brief would
@@ -620,4 +622,3 @@
    highest level below `max` that the map gives.
-3. The operator, with the five-line escalation (the persona's section
-   3.4).
+3. The operator, with the five-line escalation (step 4).
 
@@ -634,3 +635,3 @@
 Never raise the class because the budget allows it. Raise it on a
-measured failure or an escalation trigger (the persona's section 3.3).
+measured failure or an escalation trigger (step 4).
 
@@ -659,3 +660,3 @@
    of done, the prose rules, and what to do when blocked (the five-line
-   escalation of the persona's section 3.4). The receiving model reads
+   escalation of step 4, written out in the brief). The receiving model reads
    nothing else, so if the brief would mostly retell this session, the
@@ -781,2 +782,13 @@
 
+The five-line escalation has: the task; what was tried, with the
+commands; the evidence, quoted; the hypothesis, or "none"; the decision
+that is needed from a higher class or the operator. The
+escalation triggers of a Haiku-class or Sonnet-class model: the plan leaves a
+design choice open; a diagnosis failed twice; the change touches a public
+interface, a schema or a storage format; the definition of done cannot be
+observed; an action is irreversible; the tests are red and the fix is not
+evident; you cannot explain the code in one sentence; a claim about cost,
+speed or statistics has no measurement; the scope changed. Of an Opus-class
+model: the last three.
+
 ## 5. Step D: the adversarial pass
@@ -827,4 +839,4 @@
    candidate for a formula stage. A Haiku-class or Sonnet-class model
-   that cannot price the term writes the five-line escalation (the
-   persona's section 3.4) and keeps the draft.
+   that cannot price the term writes the five-line escalation (step 4)
+   and keeps the draft.
```

> delve, nuanced, tapestry, robust, multifaceted, landscape, "it is worth noting", "it is important to note", "let's dive in", "in today's world"

## 3. Findings about order and length

### V3D-9. The model learns in step 6 that it had to note the time in step 1

- **Pattern:** an instruction that comes too late.
- **Reason:** the rows "Context at start" and "Wall clock" (lines 842 and 846) and the 10-minute cap
  need values from the start of step 1. Step 1 does not ask for them.
- **Evidence:** in 53 records of Claude models, the stated minutes are 3.7 times the measured minutes
  (median), and more than 2 times in 51. Many records mark the figure "self-estimate".

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -148,3 +148,5 @@
 
-Write each input with its source. "Measured" means the harness
+Write down the time and the context figure now, before you read more:
+the cap of step 0 and the table of step 6 need both. Then write each
+input with its source. "Measured" means the harness
 reported it; "estimated" means you applied a rule of thumb below and
```

### V3D-10. Step 1.4 needs the result of step 3.1

- **Pattern:** the order of the steps costs a second read.
- **Reason:** line 8 says to follow the steps in order. Steps 1.4.3 and 1.4.6 need the target model.
  "Do step 3.1 first" is at line 311, after step 1.4. The notes for "each piece's model" are asked
  for before any piece exists.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -181,3 +181,3 @@
 | Coordinator and its turn sizes | Fo, Oo | The session that coordinates: this session unless the plan names another session (step 3.2, rule 7), on any model, the current one included. Its turns are writing-heavy: Fo 3,000 and Oo 3,000 unless measured (n = 1, the same stage: 6,446 tokens written and 2,825 output per call). |
-| Task type | one of the rows in step 3.1 | Decides the model class. If the stage mixes types, split it into pieces and dispatch each piece. |
+| Task type | one of the rows in step 3.1 | Read the matrix of step 3.1 now, before step 1.4: it names the target class, and step 1.4 needs it. If the stage mixes types, split it into pieces and dispatch each piece. |
 | Design-heavy | yes or no | Yes when the stage involves choosing between designs, cross-module changes, evaluation design, or an assessment. Guardrail 2 depends on this. |
@@ -296,5 +296,6 @@
    stage at the turn where the context passes the threshold.
-6. Look for `models/<model id>.md` for the model you are on, for each
-   piece's model and for the coordinator's model. Where the file exists,
-   read it now and apply it, for that model only. It can restate inputs
+6. Look for `models/<model id>.md` for the model you are on, the
+   target model and the coordinator's model now, and for each other
+   piece's model in step 3.3. Where the file exists,
+   read it and apply it, for that model only. It can restate inputs
    of step 1.2: its figure replaces a default, never a figure that the
@@ -316,4 +317,4 @@
 
-Do step 3.1 first: it names the class the work needs (the target).
-Then price each side at the model that would run it:
+Step 3.1 gave the class the work needs (the target; step 1.2, task
+type). Price each side at the model that would run it:
```

### V3D-11. Trigger 4 asks for a full record for each small read-only agent (operator decides)

- **Pattern:** a trigger that is too wide for models that follow the text literally.
- **Reason:** "Work is about to be delegated to a sub-agent" includes one search. Step 3.3 already
  says that an agent that only reads needs no plan.
- **Why the operator decides:** it makes the scope of the standing orders smaller. No run measured
  it. If the answer is yes, change "before delegating" in the pointer blocks of `adapters/` too.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -112,4 +112,5 @@
    percent of the window.
-4. Work is about to be delegated to a sub-agent, a sub-session or
-   another harness.
+4. Work that writes files, or that takes more than 10 turns, is about to
+   be delegated to a sub-agent, a sub-session or another harness. A short
+   sub-agent that only reads and answers does not call the skill.
 5. The operator asked for it, with `/session-dispatch` or in words. Then it
```

### V3D-12. The history of six older formulas is in the running text

- **Pattern:** a historical narrative.
- **Reason:** a run uses only the formula in force. Lines 511 to 535 help only a person who checks an
  old record.
- **Action:** move lines 511 to 535, with no change, into a new file `templates/older-formulas.md`
  (the installer copies that folder). Put this text above them:

```
# Records under an older formula

Read this only to check a record of an earlier date. The formula in force is in
`SKILL.md` step 2.
```

In `SKILL.md`, put this text in their place:

```
To check a record of an earlier date, read `templates/older-formulas.md`;
`node scripts/dispatch.mjs --formula <date>` reproduces its figures.
```

### V3D-13. Six of the seven listed examples use an older formula

- **Pattern:** examples that can be copied as a rule.
- **Reason:** a model copies the shape and the figures of an example. Only the example of 2026-12-24
  has the rules in force. The gate recomputes the older ones, so they are correct for their own formula.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -74,18 +74,4 @@
   formula of 2026-12-22 beside it.
-- `examples/2026-12-22-sessiondispatch-stage-t1.md`: a filled record
-  under the formula of 2026-12-22, with the verdict `pieces`, the panel
-  table, and the measured figures of the first piece.
-- `examples/2026-12-12-sessiondispatch-stage-n2f.md`: a filled record
-  under the formula of 2026-12-12, where both sides compact, with the
-  figures of the formula of 2026-11-11 beside it.
-- `examples/2026-11-10-sessiondispatch-stage-o6.md`: a filled record
-  under the formula of 2026-11-11, at the 1-hour cache lifetime, with
-  the 5-minute figures beside it.
-- `examples/2026-11-02-tsunami-rebalancing-dashboard.md`: a filled
-  record under the formula of 2026-11-10, with a coordinator, four
-  pieces and the measured costs beside the formula's.
-- `examples/2026-10-29-sessiondispatch-stage-0b.md`: a filled record
-  under the formula of 2026-10-29, with a class change and the split.
-- `examples/2026-10-27-fork-graft-stage-26.md`: a filled record under
-  the formula of 2026-10-27.
+- `examples/`, the other files: older formulas. Each names its formula. Do
+  not copy their figures or their shape.
 - `scripts/dispatch.mjs`, where the copy you run has `scripts/`: the
```

### V3D-14. The handoff template has an old model id

- **Pattern:** a model id fixed in the text.
- **Reason:** guardrail 4 says that an id comes from the table and never from memory. The template
  gives `claude-sonnet-5-5`; the first Sonnet row is `claude-sonnet-5-6`.

```diff
--- a/templates/handoff.md
+++ b/templates/handoff.md
@@ -2,3 +2,3 @@
 stage: "<short stage name>"
-model: claude-sonnet-5-5        # exact model id the stage should run on
+model: <model id>               # exact id from the price table in force, never from memory
 effort: medium                  # low | medium | high | xhigh | max
```

### V3D-15. The same reason can raise the effort twice

- **Pattern:** ambiguous.
- **Reason:** row 2 of the matrix already gives `high` for auth and payments. The raise rule adds one
  step for "security, credentials or money". A literal reader goes to `xhigh`.

```diff
--- a/SKILL.md
+++ b/SKILL.md
@@ -572,3 +572,4 @@
 
-Raise effort one step when any of these holds: the stage contains an
+Raise effort one step, once, when any of these holds and the matrix cell
+has not raised it already for the same reason: the stage contains an
 irreversible or outward-facing step; the change touches security,
```

### V3D-16. The template and step 1.2 disagree about M

- **Pattern:** two files that differ.
- **Reason:** step 1.2 (line 174) gives a default of 0 and moves expected pauses to step 5. The
  template gives "Review pauses longer than ttl expected" as the source of the input.

```diff
--- a/templates/decision-record.md
+++ b/templates/decision-record.md
@@ -25,3 +25,3 @@
 | Kept after a compaction S | 30,000 unless measured | The harness's compaction record (its size after compacting, less B); else the step 1.2 default, said so |
-| Cache misses M | 0 unless measured | Review pauses longer than ttl expected; a model switch is one miss of the whole context |
+| Cache misses M | 0 unless measured | Default 0. A model switch is one miss of the whole context. A review pause longer than ttl that you expect is not counted here: step 5 tests it |
 | Rediscovery turns L | 0 when the unrecorded list is empty | |
```

## 4. Flags: no diff, because a decision or a measurement comes first

1. **The expected O of the scenarios.** Where the brief states no O and both sides run on Sonnet, 752
   from the note follows the text, but the scorer counts a miss. Add 752 to `accept_inputs` there, or
   state O in the brief. This is a fault of the scenario, not of the model.
2. **No model note for Opus 5.6 and Sonnet 5.6.** `models/` has notes for `claude-opus-5-5`,
   `claude-sonnet-5-5` and `claude-fable-5-2`. The figures of a 5.5 note must not be copied to 5.6
   without a measurement.
3. **Effort `high` for the Opus rows.** The vendor starts Opus 5.6 at `medium` and advises a test. No
   run here compared the two levels on the Opus rows.
4. **The default B of 25,000** (line 250). The desktop app measured 86,450 and 88,435. Scenario 20
   uses the default, so a change needs a formula stage.
5. **Guardrail 3 has two halves that are hard to tell apart** ("written into the brief" and "naming
   the approval step"). It is an approval gate, so I propose no words.
6. **`eval/subject-prompt.md` tells the model that it is "the subject in an evaluation".** That can
   change its behaviour. A change makes old and new results not comparable.

## 5. Looked at and found good

- The brief shapes by class agree with the vendor's advice: the method is open for the higher classes.
- The arithmetic is in the calculator, and the text asks for shown inputs.
- The cap is in step 0, step 5 and guardrail 7, and all three agree. This repetition is useful.
- The exact git commands in `templates/dispatch-run.md` are for operations that break easily. Keep them.
- The conflict between order 2 and step 3.2 rule 5 was closed by decision D35.
- The Fable note agrees with the vendor's advice on effort.

## 6. Not checked

- No evaluation run was made with the new text.
- I did not audit `README.md`, `AGENTS.md`, `docs/operator-protocol.md`, the messages of the scripts
  or the personas. In `adapters/` I looked for model ids (none) and read part of `claude-code.md`.
- I did not read a live vendor page. The model facts are those of the skill's guide (cached 2026-12-10).
- I did not check that the tools `CronCreate` and `CronDelete` in `templates/dispatch-run.md` exist.
- .env files, credential files, private keys, and a coding agent's settings and MCP files are outside
  this audit, so a prompt or model ID kept in one may not have been checked.
- **Test after the change:** scenarios 07, 10, 12, 14 and 22 on Sonnet 5.6 at `medium` cover V3D-1,
  V3D-2 and V3D-4; one scenario whose table has no effort data covers V3D-3.
