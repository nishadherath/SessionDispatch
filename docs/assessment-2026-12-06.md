# Assessment 2026-12-06: SessionDispatch, the full project

This document answers five questions from the operator about the project. The operator asked for
ASD-STE100 writing rules. The spelling is Australian. A session on `claude-fable-5-2` at effort
`high` wrote it in the Claude Code desktop app on 2026-12-06.

This document supersedes the earlier answers to the same questions: `docs/assessment-2026-10-29.md`,
`docs/assessment-2026-10-30-f2.md`, `docs/assessment-2026-10-30-f4.md` and
`docs/assessment-2026-10-30-f5.md`. Those files stay as the record of their dates. The two topic
plans, `docs/assessment-2026-11-02.md` and `docs/assessment-2026-11-12.md`, stay as the record of
decisions D12 and D17.

A figure is measured unless the text says that it is an estimate. No improvement work started.

## 0. The answer first

1. The product works as designed. A Sonnet-class model follows the procedure and gets the expected
   verdict in 24 of 24 runs. The arithmetic has one owner and the gate recomputes it.
2. The product does not operate today. The price table in the repository is stale. The calculator
   refuses to compute, and each decision takes the default. This condition started on 2026-11-25.
3. The cause is structural. The table expires after 14 days, a person must refresh it, and four
   installed copies each hold their own table. No tool moves a refresh between them.
4. The value of the product is not yet measured. The project spent about 220 USD of model cost (an
   estimate, the sum of the stage figures in `docs/status.md`). No report shows what the decisions
   saved.
5. The first improvement is the price refresh. The second is a smaller set of session documents.
   The third is a refresh that needs no person. Section 5 gives eight stages and the reason for
   the order.

## 1. The deliverables

| No. | Deliverable | Where | For whom |
|---|---|---|---|
| 1 | The skill text: a procedure of seven steps | `SKILL.md` | An agent session in any harness |
| 2 | The price tables and their rules | `pricing/`, `scripts/price-table.mjs` | The skill and the calculator |
| 3 | The calculator and the transcript pricer | `scripts/dispatch.mjs`, `scripts/dispatch-core.mjs`, `scripts/session-cost.mjs` | The session that decides, and the session that measures |
| 4 | The record templates and four worked examples | `templates/`, `examples/` | The session that writes a handoff |
| 5 | One model note | `models/claude-fable-5-2.md` | A session on that model |
| 6 | Nine adapters and the installer | `adapters/`, `scripts/install.mjs` | The person who installs the skill |
| 7 | The gate and the tests | `scripts/check.mjs`, `scripts/*.test.mjs` | The maintainer |
| 8 | The evaluation: 25 scenarios, a runner, a scorer, five result files | `eval/` | The maintainer, at each change to the text or the model |
| 9 | The operator protocol kit and its seed command | `AGENTS.md`, `docs/operator-protocol.md`, `.claude/`, the persona files | The operator's other projects |
| 10 | The project record: handoffs, status, the cost ledger, acceptance notes | `docs/` | The operator and later sessions |

Deliverables 1 to 6 are the product. An installed copy holds 20 files of them. Deliverables 7 and
8 prove the product. Deliverables 9 and 10 are the operator's working method. They are not part
of an installed copy.

## 2. How it works

**The problem.** In a long agent session, each turn reads the full context again. The cost of a
session grows with its context. A new session starts small, but a handoff costs time and tokens.
The model class and the effort level also change the price by a factor of up to 80. Most sessions
make these choices by habit.

**The procedure.** The skill makes the choice with arithmetic. A session runs it before a stage of
more than 10 turns, at a model or effort change, after a compaction, or before a delegation.

1. Step 0 decides if the skill runs. It also sets a limit for the decision: a record of less than
   4,000 tokens and 10 minutes.
2. Step 1 collects the inputs: the context size, the expected turns, the input and output for each
   turn, the size of the handoff, and the prices. Each input has a source.
3. Step 2 calculates the cost to continue and the cost of a new session. It adds the cost of the
   session that coordinates. A difference of more than 10 percent decides. A smaller difference
   goes to the quality rules.
4. Step 3 selects the model class and the effort from a table of six task types. It also gives the
   rules for parallel work.
5. Step 4 applies eight guardrails. A guardrail is stronger than the arithmetic.
6. Step 5 argues for the opposite verdict and calculates again with adverse inputs.
7. Step 6 writes the record and the cost of the decision into the handoff.

**The parts behind the procedure.**

- The prices are data, not text. The newest file in `pricing/` is in force. Each vendor family has
  the date on which a person or a session read the vendor page. After 14 days the skill refuses
  the family.
- One module holds the arithmetic (`dispatch-core.mjs`). The calculator, the gate and the scorer
  use the same module. They cannot give different results.
- The gate (`node scripts/check.mjs`) calculates each worked example and each scenario again. It
  also checks the templates, the adapters, the model notes and the prose rules.
- The evaluation gives a fixed situation to a model that has only the skill. A script scores the
  record. No model judges the result.
- The ledger (`docs/dispatch/calibration.md`) holds the projected cost and the measured cost of
  each stage. A default in the skill can change only from the ledger.
- The installer copies the skill to each harness folder. It makes copies, not links. It does not
  change an instruction file.
- The operator protocol controls the work in this repository: one handoff for each stage, a cost
  projection, a decision format of five parts, and a live status file.

## 3. The assessment

### 3.1 Strengths

1. **The central claim has evidence.** The Sonnet class reached the expected verdict in 40 of 40
   runs, 21 of 21 runs and 24 of 24 runs on three dates. One run for each scenario gives a lower
   limit of 86 percent, not 100 percent. The text says so.
2. **The arithmetic has one owner.** The gate found seeded faults in 65 of 72 cases before the
   acceptance stage added more checks.
3. **The project corrects its own errors with measurements.** The coordinator term came from a
   measured error of 56 USD against 5.30 USD. The 1-hour cache price came from transcripts.
4. **The project is honest about its limits.** The text gives sample sizes. It says where a figure
   is an estimate. The Haiku class is not in the claim, and the text says why.
5. **The code is small and has no dependencies.** The scripts are about 4,800 lines. They use the
   Node.js standard library only.

### 3.2 Weaknesses

1. **The product stops after 14 days without a manual refresh.** This is the largest defect. It is
   active now (section 4). The rule is correct. The process around the rule is missing.
2. **The copies drift.** A session in a different project refreshed the Anthropic prices on
   2026-11-27 in the Claude Code copy only. The file `pricing/2026-11-27.json` is not in the
   repository and not in the three other copies. The installer reports it as "extra" and does
   nothing with it.
3. **The tests depend on the calendar.** Four tests run the gate without a fixed date. They fail
   when the table is stale. Today 124 of 128 tests pass. The four failures are test defects, not
   product defects.
4. **The value is not measured.** Step 6 of the skill says that the operator reads the cost of
   each decision "over time". 23 handoffs hold such a table. No script adds them together. The
   ledger compares the projected cost with the measured cost of the selected path. It does not
   show the cost of the path that the session did not take.
5. **The inputs are less accurate than the rule.** The measured cost of one piece is 0.5 to 1.7
   times its projection. The number of turns is the input that moves most. The 10 percent rule is
   much finer than that. The adversarial pass marks such verdicts as fragile, which is the correct
   answer for now.
6. **The session documents are expensive to read.** `docs/status.md` holds 53 updates and is about
   25,000 tokens. A Fable session that reads it pays about 0.40 USD for the first read (an
   estimate from the last valid Fable price). The protocol file has lines that are no longer true:
   it gives a context window of 1,000,000 tokens and compaction at 97 percent. This session
   measured 400,000 tokens and 92 percent.
7. **The repository is public, but the documents speak to the operator.** The README starts with
   the layout and has a changelog of about 290 lines. No continuous integration runs. The scripts
   never ran on Linux or macOS in a recorded test.
8. **The evidence is narrow outside one model.** No Opus-class subject was scored. No Haiku-class
   subject was scored under the formula in force. Each other harness has one manual run from
   2026-10-30. Gemini CLI and Kimi Code have none.
9. **Small defects are open.** Findings F8-5, F10-4, F10-5 and F10-7. Two harness faults from
   Stage F5. `package.json` says version 0.1.0 and the newest tag is v1.2.1. The README layout
   omits three scripts. The table in `eval/README.md` stops at scenario 23.
10. **The old history is still on this computer.** A worktree, a branch, a bundle file and five
    refs hold the text that the operator removed on 2026-11-21. One wrong push publishes it again.

### 3.3 The judgement

The engineering quality is high for the size of the product. The process cost is also high: about
220 USD (an estimate) for a skill of 550 lines. That cost is correct only if the decisions save
more. The evidence for the saving is one case: the Tsunami chain, where the formula now shows
42 USD of coordinator cost that the first projection did not show. The next money must go to
operation and to measurement, not to more formula terms.

I looked at a shorter skill text. The text grew from 29,750 to 39,292 characters between v1.0.0
and v1.2.0. A cut of 6,000 characters saves about 0.02 USD for each decision (an estimate). A
change to the text needs a new evaluation run of about 11 USD. The cut pays after about 500
decisions. I do not recommend it now.

## 4. The status on 2026-12-06

| Item | State | Evidence |
|---|---|---|
| Release | v1.2.1 on `main` at `7b471f6`; `origin` is equal | `git ls-remote origin` |
| Work in progress | None. No stage ran after 2026-11-22 | `docs/status.md` |
| Gate | Exit 2: 139 files read, 1 finding, the stale table | `node scripts/check.mjs` |
| Price table | `pricing/2026-11-20.json`. Anthropic read on 2026-11-10, 26 days. OpenAI and Google read on 2026-11-20, 16 days. The limit is 14 | The gate's line |
| Calculator | Refuses each model in the table (exit 2) | The stale rule, `SKILL.md` step 1.4.2 |
| Tests | 128 tests, 124 pass, 4 fail, 571 seconds. Each failure is an extra finding from the stale table | `npm test` |
| Installed copies | 4 copies, 0 files behind. The Claude Code copy has one extra table, valid for Anthropic until 2026-12-11 | `node scripts/install.mjs --harness all --check` |
| Decisions that wait | None before this document. Section 6 adds five | `docs/status.md` |
| Introductory Google prices | Ended on 2026-11-30. Two Gemini rows are possibly wrong | The changelog line of 2026-11-20; not checked today |

The project is in the maintenance phase, and the maintenance did not occur. The Anthropic prices
were stale for 12 days before a session saw it.

## 5. The improvements, in order

**Superseded on 2026-12-12** by `docs/assessment-2026-12-12.md`. This section stays as the record
of its date.

The table is stale, so the calculator gives no projection. Each cost below is an estimate from
the measured rows of the ledger for the same class. The first stage makes arithmetic possible
again.

| Order | Stage | Class, effort | Cost (estimate) | Depends on |
|---|---|---|---|---|
| 1 | M1: refresh the prices; bring the table of 2026-11-27 into the repository; install to four copies | Sonnet, medium | 1 to 3 USD | The operator's word |
| 2 | M2: make the session documents small and true | Sonnet, medium | 1 to 3 USD | M1 |
| 3 | M3: a refresh that needs no person | Sonnet, high; acceptance by Opus, high | 5 to 10 USD | D21 |
| 4 | M4: the value report | Sonnet, medium; one reading by Fable | 3 to 5 USD | M1 |
| 5 | M5: the public repository | Sonnet, medium | 2 to 4 USD | D22, D23 |
| 6 | M6: the open defects | Sonnet, medium | 2 to 3 USD | M5 |
| 7 | M7: remove the old history from this computer | This session or the operator | Less than 0.50 USD | D24 |
| 8 | M8: a wider evaluation | Sonnet to run it, Fable to read it | 25 to 40 USD | The result of M4 |

**Why this order.**

1. **M1 is first because the product does not operate.** Each day without it, each decision in
   three harnesses takes the default. M1 also fixes the four tests: it gives them a fixed date.
2. **M2 is second because it makes each later session cheaper.** It moves the old updates of
   `docs/status.md` to an archive file and corrects the false lines in the protocol and the
   README. The saving is about 0.35 to 0.55 USD for each Fable session (an estimate). The stage
   pays for itself after three to six sessions.
3. **M3 is third because M1 expires after 14 days.** M3 must be complete before that date.
   Without M3 the defect comes back. The design is decision D21.
4. **M4 is fourth because it decides the later spending.** A script reads the 23 records and the
   ledger. It reports the number of decisions, the verdicts, the total cost of the decisions and
   the total margins. Before the script runs, the stage sets one rule: if the decisions cost more
   than the margins they found, the trigger in step 0 moves up from 10 turns.
5. **M5 is fifth because the outside reader is the second audience.** It adds continuous
   integration on Windows, Linux and macOS. It rewrites the first screen of the README for a
   reader who is not the operator. The risk today is small, because few outside users exist.
6. **M6 is sixth because the defects are low and the new integration checks the fixes.**
7. **M7 has no fixed place.** It needs only the operator's decision. It removes a risk that is
   small each day and permanent if it occurs.
8. **M8 is last because it costs most and M4 can cancel it.** It adds an Opus-class subject and
   one run on a different vendor family. It runs at the next change to `SKILL.md` or to a model
   version, not earlier.

Not recommended now: a shorter skill text (section 3.3), a cache lifetime for each piece (D16
stays), and a rerun of the Haiku class (D11 stays).

## 6. Decisions for the operator

Each decision is open. No stage except M1 and M2 waits for one.

```
D21
Decision:      How does the price table stay fresh without a manual step?
Options:       A a local task each 7 days: read the vendor pages, write the table, run the gate, commit, push, install / B a new command that copies the newest valid table from the public repository into an installed copy / C A and B / D a longer limit than 14 days / E no change
Pros and cons: A keeps the source fresh on this computer; it is a permanent task that can publish. B gives each copy on each computer one command; it adds a network read. C closes the two gaps. D costs nothing and hides price changes for longer. E repeats the fault of 2026-11-25.
Blast radius:  A and C: a push to the public remote without a person, inside approvals.push_origin. B and C: one new script in each installed copy. D: SKILL.md, AGENTS.md rule 3 and each record. E: none.
Recommended:   C, because the fault has two causes: nobody refreshes the source, and nothing moves a refresh to the copies.
```

```
D22
Decision:      Does the changelog move from README.md to CHANGELOG.md?
Options:       A yes, and AGENTS.md non-negotiable 8 names the new file / B no
Pros and cons: A makes the README short for a new reader and for each session; one rule changes. B keeps the rule and a README of 430 lines.
Blast radius:  A: README.md, AGENTS.md, the habit of each session. B: none.
Recommended:   A.
```

```
D23
Decision:      Does the repository get continuous integration on GitHub?
Options:       A yes: the gate (exit 2 is permitted) and the tests on three systems, and a weekly run that opens an issue when the table is stale / B the gate and the tests only / C no
Pros and cons: A finds faults on Linux and macOS and gives an alarm for the table at no model cost. B has no alarm. C keeps the proof on one computer.
Blast radius:  A and B: one workflow file; a red mark is public. C: none.
Recommended:   A.
```

```
D24
Decision:      Does the old history leave this computer?
Options:       A delete the worktree kind-curie-d09472, its branch, the bundle file and refs/pre-rewrite / B keep them
Pros and cons: A removes the risk of a wrong push; the deletion is permanent here, and the private first repository on GitHub keeps the old commits. B keeps a local copy and the risk.
Blast radius:  A: local files only. B: one wrong push publishes the removed text.
Recommended:   A.
```

```
D25
Decision:      Is ASD-STE100 the standard for all new documents that the operator reads?
Options:       A yes for assessments, handoffs and status; SKILL.md and the adapters do not change / B no: the operator asks for each document, as today
Pros and cons: A removes a repeated instruction; the operator asked for it on 2026-11-10, 2026-11-12 and 2026-12-06. B keeps the answer of 2026-10-30.
Blast radius:  A: docs/operator-preferences.json and the style of later documents. B: none.
Recommended:   A.
```

## 7. Limits of this analysis

- I read the skill text, the protocol, the persona, the status file, the ledger, the newest
  handoff, the F5 assessment, and six of the scripts in full. I read the other files in part.
- I did not run the evaluation. I did not read the vendor price pages. The statement about the
  two Gemini rows is from the changelog.
- I did not test the installed copies in the other harnesses.
- The total of 220 USD is a sum of stage figures. Some of them are estimates. One stage ran in a
  harness that did not report its cost.
- The savings in section 5 use the last valid Fable price. That price is 26 days old.

## 8. Cost of this assessment

| Row | Value | Source |
|---|---|---|
| Model and effort | `claude-fable-5-2`, `high` | The session tool |
| Context window | 400,000 tokens; compaction at 92 percent | The usage tool |
| Baseline | 84,258 tokens | The usage tool: 326,476 total less 242,218 messages, after the reading phase |
| Wall clock | About 60 minutes | The session start at 10:29 UTC |
| Priced | See the stage row in `docs/dispatch/calibration.md` | `node scripts/session-cost.mjs`, with a table that is past its limit |
