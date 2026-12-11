---
stage: "Stage N1: the capability design (the skill must not limit the model)"
model: claude-fable-5-2
effort: high
status: done
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage N1: the capability design

The operator started this work on 2026-12-12: "Go do what you do best!" (protocol section 1.5).

## Goal
One design file, `docs/design-2026-12-12-capability.md`, in ASD-STE100. It says, for each model class (Haiku, Sonnet, Opus, Fable), for each vendor family in the price table and for each reasoning level that a model offers, where the skill limits the model, and what change removes the limit. Each change has an owner file, a test or an evaluation cell that proves it, and a cost. The file ends with the pieces of Stage N2 (build) and Stage N3 (proof), each with class, model, effort, oracle and order. Done when the file exists, `node scripts/check.mjs` exits 0, the work is committed and pushed, and one handoff for each piece of N2 that can start is in `docs/handoffs/`.

## Decisions already made
- No direct transport (operator, 2026-12-12). A stage gets a model only through a harness: a sub-agent, a session, or a harness command line with the operator's own login. No stage reads or uses an API key from the environment, the project or the skill. Subjects of other vendors run through their own harness (the `harness-dispatch` skill on this computer names them).
- This stage designs. It does not change `SKILL.md`, the scripts, the notes in `models/` or the evaluation. Stage N2 does that, from your briefs.
- A change to the skill text for a class needs a measurement (D10). A change to the step 2 formula needs a new worked example (`AGENTS.md`, non-negotiable 8). Vendor facts stay out of `SKILL.md` and the scripts: they go in data files with a source and a read date (non-negotiable 3).
- Cost discipline is not a limit by itself. A rule is a limit when it stops a model from the reasoning that the work needs and gives no rule that permits more. Say which rules are of this type.
- Another session (Stage M2, Sonnet) works in this folder at the same time. It owns `docs/status.md`, `docs/operator-protocol.md` and `README.md`. Do not change those files, and do not change `docs/dispatch/calibration.md`. The coordinating session records your stage in them. Write each new file complete in one step, so that the gate of the other session does not read a part of a file. Commit only your own files, by path. Switch no branch.

## Files and links that matter
- `SKILL.md`: the procedure. Step 0 (the caps), step 1.2 (the defaults were measured at `high`), step 3.1 (the matrix and the effort rules), section 4 (the guardrails), section 7 (the harness table).
- `models/claude-fable-5-2.md`: the only model note. Sections 1 and 3.
- `pricing/2026-12-06.json`: the `class` of each model; three families are null.
- `eval/run.mjs` (line 36: the subject classes), `eval/README.md`, `eval/rubric.md`, `eval/subject-prompt.md`, `eval/results-2026-11-10.md`.
- `docs/assessment-2026-12-12.md`: the order of the stages and seven first findings. `docs/assessment-2026-12-06.md`: the analysis in force.
- `ENGINEERING_PERSONA.<class>.md`: the persona has one file for each class. It is an example of text for each class.

## Verified facts
- Gate on 2026-12-12: `node scripts/check.mjs` exits 0, 142 files read, 0 findings. Copies: `node scripts/install.mjs --harness all --check` gives 4 copies, 0 files behind.
- This computer, Claude Code desktop app, 2026-12-12 (the usage tool): context window 400,000 tokens, compaction at 92 percent (K 368,000), baseline B 88,413 tokens. `docs/operator-protocol.md` gives 1,000,000 and 97 percent; those lines are false, and M2 corrects them.
- The key variables for Anthropic, OpenAI, Gemini, Google and DeepSeek were not set in the shell on 2026-12-12. No script in the repository reads a key (a search for key names found nothing).
- The assessment session of 2026-12-06 wrote 10,463 tokens to the cache for each call (47 calls, `node scripts/session-cost.mjs 6e4112c4-62de-4f4d-b165-e249b7f8a8fa`). A fresh session that reads as much reaches K after about 26 calls.
- The seven findings in `docs/assessment-2026-12-12.md` section 1 are from one reading. They are not verified. Confirm or reject each one.

## Work completed
- `docs/assessment-2026-12-12.md` (the order by value for cost) and protocol section 1.5 (the instruction, verbatim). In the commit that holds this file.

## Unresolved questions
- Which harness commands on this computer give an Opus-class, a Fable-class and a second-vendor subject without a key? You, by a check of the installed command lines. Do not log in, and do not accept terms; name what the operator must do.
- D21 to D25 (`docs/assessment-2026-12-06.md` section 6). Operator. This stage does not wait for them.

## Exact next action
Read `SKILL.md` and `models/claude-fable-5-2.md`, and list each rule that sets, caps or lowers the class, the effort, the output or the time of a model. Then decide which of them are limits.

The design is design-heavy work, so it must not cross a compaction (guardrail 2). Wide reading (vendor documents for the effort levels of each model, the evaluation results) can go to sub-agents with a model and an effort set; their summaries come back to you. If the context passes 80 percent of the window before the design is complete, write the decided part into the design file, commit it, and write a handoff for the remainder.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) at the top of the design file, commit, and end the turn. The coordinating session reads your note.

## Cost projection
`claude-fable-5-2`, `high`. From `node scripts/dispatch.mjs --json <inputs> --today 2026-12-12`, table `pricing/2026-12-06.json`: T 22 (estimate; range 20 to 45), F 5,000, O 4,000 (the Fable note, row "assessment or plan"), B 88,413 (measured), R 64,000 (the sum of the files above, characters divided by 4). First read 2.44 USD, cache reads 1.11, writes 3.17, output 3.52: 10.23 USD. Sub-agents are not in this figure. These figures are for the operator. They are not a limit for you.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N1 | 10.23 | 22 | 17 (at the pricing; the last calls for the commit and the report are not counted), and 27 calls in three Sonnet sub-agents | 10.15 (session 8.86, sub-agents 1.30) | `node scripts/session-cost.mjs 7aaca267-0d8f-4b45-9871-30e65ea23156`, table 2026-12-06. Gate at the close: 153 files read, 0 findings |
| M2 | 2.83 | 40 | pending | pending | `node scripts/session-cost.mjs <transcript>` |
| Coordinator (this session), To 12 for each piece | 6.30 | 24 | pending | pending | `node scripts/session-cost.mjs 6e4112c4-62de-4f4d-b165-e249b7f8a8fa` |

## Time projection
N1: 60 to 90 minutes of wall clock (the assessment of 2026-12-06 took about 60). M2: 20 to 45 minutes; it runs at the same time. The chain is the longer piece: 60 to 90 minutes. Operator review of the design: about 20 minutes.

## Session dispatch decision

Date: 2026-12-12. Decided by: `claude-fable-5-2`, effort `high`, in Claude Code (desktop app). Price table: `pricing/2026-12-06.json` (Anthropic read 2026-12-06, 6 days of 14). Formula 2026-11-11. Model note applied: `models/claude-fable-5-2.md`.

### Inputs
| Input | Value | Source |
|---|---|---|
| W, K | 400,000; 368,000 | measured, the usage tool (92 percent) |
| C0 | 157,349 | measured, the usage tool |
| Compacted already | yes | the session was summarised on 2026-12-06 |
| ttl | `1h` | measured: 491,772 of 491,772 write tokens in this transcript are 1-hour writes |
| T | 22 (range 20 to 45) | estimate |
| F, O | 5,000; 4,000 | estimate; the Fable note for O |
| B | 88,413 | measured: 157,349 less 68,936 of messages |
| R, H | 64,000; 3,500 | file sizes, characters divided by 4; estimate for H |
| M, L | 0; 0 | no review pause is planned; the unrecorded context is in this handoff |
| To, Fo, Oo | 12 for each piece; 3,000; 3,000 | counted: start 1, note 1, verification 6, record 4; no merge, because the pieces share the folder |
| Task type | row 5 (the tiering decision itself); design-heavy: yes | step 3.1 |
| Outward steps | a push of `main` to `origin` | standing approval `approvals.push_origin` |

### Step A
```
G       = F + O                   = 9,000
C_end   = C0 + T * G              = 355,349   (crosses = false)
cost_continue on claude-fable-5-2 = 7.82 USD  (reads 1.128, writes 3.168, output 3.520)
cost_fresh on claude-fable-5-2    = 13.44 USD (handoff 0.140, first read 2.439, reads 1.106,
                                               writes 3.168, output 3.520, cost_coord 3.064)
Draft verdict: continue, by cost, margin 5.62 USD (71.9 percent of the smaller; band 10).
```
Guardrail 2: the stage is design-heavy and the session has compacted. **Verdict: fresh, by guardrail 2.** The guardrail costs 5.62 USD more than the draft.

### Step B
| Piece | Class, model | Effort | Oracle | Order | Cost USD |
|---|---|---|---|---|---|
| N1 capability design | fable, `claude-fable-5-2` | `high` (the note: start at `high`; `xhigh` not measured). At `medium`, one level below: not priced, because the note has no row for it | The design file exists with the parts in "Goal"; the gate exits 0 | Parallel | 10.23 |
| M2 session documents | sonnet, `claude-sonnet-5-5` | `medium` | Gate exit 0; `npm test` 0 failures; copies 0 behind | Parallel | 2.83 |

Coordinator: this session, `claude-fable-5-2`, because the chain has a Fable piece and a child session cannot start sessions (the note, section 4). `cost_coord` 6.30 USD for 2 pieces. The other plan, where the operator starts each piece from a card (To 0), costs 0 for coordination and needs the operator at each step. Plan total: 13.06 + 6.30 + 0.14 = 19.50 USD.

### Guardrails
1 holds (22 turns). 2 decides the verdict. 3: the push has the standing approval and each brief names it. 4 and 5: models from the table, 6 days old. 6: the acceptance of N2 is a later piece, one class above its author. 7: the decision took about 30 minutes, so the cap of 10 minutes is exceeded; the record is under 4,000 tokens. 8: no change of model or effort in this session.

### Adversarial pass
The decision passed the time cap, so this pass is short (guardrail 7).
1. The opposite verdict: continue here. The analysis is on disk, so the compaction lost little, and continuing saves 5.62 USD. The answer: the guardrail is a hard stop, and a stage with T 45 crosses K here (C_end 562,349).
2. T 45 (inside the stated range): continue 18.08, fresh 22.52 USD; the draft stays "continue" and `crosses` becomes true, so guardrail 2 gives "fresh" for a second reason. A fresh session with T 45 reaches 557,413 tokens and crosses K itself: the brief tells it to hand off at 80 percent.
3. To 30: `cost_coord` 18.21 USD for 2 pieces; the plan is 31.41 USD. A pause of more than 1 hour before a coordinating turn adds one cache miss of about 2.57 USD (160,849 tokens at 16 USD for each million).
4. The verdict does not change: no adverse value removes guardrail 2.

### Cost of deciding
| Row | Value | Source |
|---|---|---|
| Context at start | 138,899 | the usage tool |
| Context at end | 196,000 | self-estimate from the last pricer run (179,145) and the text after it |
| Input tokens read | 43,000 | the difference, less the output |
| Output tokens | 14,000 | self-estimate; it includes the roadmap file. This record is about 1,500 tokens |
| Wall clock | 30 minutes | the shell clock: about 20:00 to 20:30 UTC; the start is an estimate |
| Priced | 43,000 at 16 USD and 14,000 at 40 USD for each million: 1.25 USD, plus cache reads of about 1 USD | table 2026-12-06; self-estimate |
