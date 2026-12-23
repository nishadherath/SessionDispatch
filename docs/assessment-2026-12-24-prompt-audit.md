# Audit of the prompt text of the skill against the latest models (2026-12-24)

This file is in ASD-STE100. It is stage Q7 of `docs/optimisation-2026-12-19.md` (sections 4.1, 4.13
and 4.14), piece D of `docs/dispatch/2026-12-24-v3-outstanding.plan.json`. It does not answer the
analysis brief (protocol section 1.1), and it does not supersede `docs/assessment-2026-12-12.md`.
The gate has no rule for the name `docs/assessment-*.md`, so the planned name stays.

## 0. Answer first

- The text is in good condition. It has almost no pressure words, and the calculator does the arithmetic.
- There are 16 findings, in order of value. I recommend 15. V3D-11 is for the operator.
- The two best findings are places where a measured miss points at the words: V3D-1 (which output
  figure to use) and V3D-2 (the word "stop" for a stale table).
- `SKILL.md` becomes about 540 tokens shorter if all 16 are applied (estimate: 2,173 characters
  divided by 4). The cuts are V3D-7, V3D-12 and V3D-13, about 970 tokens. The other findings add about 430.
- I applied all 16 in a scratch clone at `6f66cdb`, in the order of this file. The gate gave exit 0.
  The tests in that clone were still running at this save point.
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
