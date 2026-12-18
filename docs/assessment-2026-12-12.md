# The improvements in order of value for cost (2026-12-12)

This file is in ASD-STE100. It answers question 5 of the analysis brief again, because the
operator gave a new instruction on 2026-12-12 (protocol section 1.5). It supersedes section 5 of
`docs/assessment-2026-12-06.md`. Sections 1 to 4 and 6 to 8 of that file stay in force.

Written by the session on `claude-fable-5-2`, effort `high`. Price table:
`pricing/2026-12-06.json` (6 days old; the limit is 14).

## 0. Answer first

- Stage M1 is done. Nine stages remain. Three are new (N1, N2, N3). They come from the new
  instruction: the skill must not limit the model that runs it, for each class, each vendor
  family and each reasoning level.
- The order below is value for each dollar, highest first. It is not the calendar order. Section
  3 gives the calendar order.
- Two stages start today: N1 (the design) and M2 (the session documents). The other stages wait
  for N1 or for a decision of the operator.

## 1. The new instruction and what it changes

The instruction has two parts.

1. **No direct transport.** A stage gets a model only through a harness: a sub-agent, a session,
   or the command line of a harness with the operator's own login. No stage uses an API key from
   the environment, the project or the skill. On 2026-12-12 the usual key variables were not set
   in the shell of this session, and no script in the repository reads a key.
2. **The skill must not limit the model.** Today the project cannot show this. These are the
   first findings. They come from one reading on 2026-12-12. Stage N1 must confirm each one.

| Finding | Evidence | Effect |
|---|---|---|
| The evaluation measures two classes, one vendor family and one effort level | `eval/run.mjs` line 36 permits the subjects `haiku` and `sonnet` only | No measurement exists for the Opus class, the Fable class, a second vendor or a second effort level |
| One model has a note | `models/` holds `claude-fable-5-2.md` only | No other model has its effort levels related to the levels in step 3.1 |
| The Fable note has two absolute limits | The raise rule stops at `high`; `max` is not permitted in a dispatched stage | A stage that needs more reasoning has no rule that permits it |
| Three vendor families have no prices | `deepseek`, `kimi` and `glm` are null in the table | In three harnesses the skill gives "incomplete" and the default |
| The formula lets the context grow past the window | With T 80 and G 10,500 the calculator gives an average context of 577,349 tokens in a window of 400,000 | Long stages get a wrong price on the two sides |
| The compaction penalty is on one side only | A fresh session that crosses K gets no penalty | The fresh side is too cheap for long stages |
| Guardrail 2 has no test for recorded context | On 2026-12-12 it moved the verdict to fresh at 5.62 USD more, with the analysis on disk | The guardrail can cost money where no context is lost |

## 2. The order by value for cost

Costs with "calculator" come from `node scripts/dispatch.mjs` on 2026-12-12. The other costs are
estimates from ledger rows of the same class.

| Rank | Stage | Cost | What you get | Depends on |
|---|---|---|---|---|
| 1 | M7: remove the old history from this computer | Less than 0.50 USD (estimate) | One permanent risk is gone | D24 |
| 2 | N1: the capability design | 10.23 USD (calculator) | The plan and the tests for all later capability work | Nothing |
| 3 | M2: session documents small and true | 2.83 USD (calculator) | Correct inputs for each later decision | Nothing |
| 4 | M3: a refresh that needs no person | 5 to 10 USD (estimate) | The product does not stop on 2026-12-21 | D21 |
| 5 | N2: build the design of N1 | 8 to 15 USD (estimate; N1 gives the figure) | The new instruction is satisfied in the text and the data | N1 |
| 6 | M4: the value report | 3 to 5 USD (estimate) | A measured answer: does a decision pay? | Nothing |
| 7 | M5: the public repository | 2 to 4 USD (estimate) | Tests on three operating systems for each change | D22, D23 |
| 8 | M6: the open defects | 2 to 3 USD (estimate) | Six small faults are closed | M5 |
| 9 | N3: the proof by evaluation | 25 to 60 USD (estimate; N1 gives the figure) | Measured results for each class, vendor and effort level | N2 |

**Why this order.**

1. **M7 is first.** It costs almost nothing. One wrong push publishes text that the operator
   removed from the public history. No other stage removes a loss that is permanent.
2. **N1 is second.** It is one session. It decides how 35 to 75 USD of later work (N2 and N3) is
   used. A design fault there is copied into each later stage and into each project that uses
   the skill. Its cost is small in relation to the cost of that fault.
3. **M2 is third.** The protocol gives a context window of 1,000,000 tokens and compaction at 97
   percent. The measured values are 400,000 tokens and 92 percent. A session that uses the false
   values makes a wrong decision about compaction. M2 corrects these lines. It also makes
   `docs/status.md` smaller: about 14,000 tokens less for each session that reads it (an
   estimate), which is about 0.29 USD for each Fable session. The correct inputs are the larger
   value.
4. **M3 is fourth.** Without a refresh the calculator refuses each model from 2026-12-21. A
   manual refresh costs 0.93 USD (Stage M1, measured), but it needs a person and it does not
   update the copies in other projects. M3 removes the two causes. It has a date limit, so it is
   early in the calendar order.
5. **N2 is fifth.** It gives the result that the operator asked for. It has no value before N1
   and it has full value after N1, so it follows N1 directly.
6. **M4 is sixth.** Today a decision cost about 2 USD (an estimate) and its guardrail added 5.62 USD. M4
   counts such costs for all 23 records. If decisions cost more than they save, the trigger of
   step 0 moves up. That saves money in each later stage of each project.
7. **M5 is seventh.** Continuous integration costs no model tokens for each run. It finds faults
   on Linux and macOS, where no test runs today. Few outside readers exist, so the value now is
   moderate.
8. **M6 is eighth.** The six defects are low. None of them changes a verdict.
9. **N3 is last.** It is the most expensive stage. It is also the only proof of the new
   instruction. N1 must make it small: it runs only the cells where the design expects a
   difference. Subjects of other vendors run through their own harness with the login of the
   operator, not through a key.

## 3. The calendar order

| When | Stage | Class, effort | Reason |
|---|---|---|---|
| Today, in parallel | N1 | Fable, `high`, fresh session | The design is necessary before N2 and N3 |
| Today, in parallel | M2 | Sonnet, `medium`, fresh session | No dependency; different files from N1 |
| When D24 has an answer | M7 | This session | Five minutes |
| When D21 has an answer, before 2026-12-20 | M3 | Sonnet, `high`; acceptance by Opus, `high` | The table expires on 2026-12-21 |
| After N1 | N2, then N3 | N1 gives the classes | N1 writes the briefs |
| After N2 | M4, M5, M6 | Sonnet, `medium` | They do not block the main goal |

If D21 has no answer on 2026-12-19, a session does one manual refresh (the steps of Stage M1,
about 1 USD). The standing approval for a push permits this.

## 4. What stays the same

- The decisions D21 to D25 are open (`docs/assessment-2026-12-06.md`, section 6). The
  recommendations do not change.
- A shorter skill text is not a stage of its own. N1 decides the text for each class, and it
  must give a measurement for each change (D10).
- Prices stay in `pricing/<date>.json`. A change to the formula gets a new worked example
  (`AGENTS.md`, non-negotiable 8).
- Added on 2026-12-19: stages Q1 to Q10 (skills, settings and sub-agent files for the latest
  Claude Code and models) are in `docs/optimisation-2026-12-19.md`. They come after the stages
  above. The order of this file does not change.

## 5. Limits of this file

- The findings in section 1 come from one reading. I did not run the evaluation. I did not read
  vendor pages.
- The costs of N2, N3, M3 to M7 are estimates. The costs of N1 and M2 are projections from the
  calculator with estimated turns (T 22 and T 40).
- The saving of M2 for each session is an estimate. It assumes that a session reads the full
  status file.
