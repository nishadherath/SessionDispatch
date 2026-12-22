# Worked example: SessionDispatch, Stage T1, a stage that compacts on each side

On 2026-12-13 the coordinating session of this repository, on Claude
Fable 5.2 at high in the Claude Code desktop app, dispatched Stage T1:
the rule for a stage where a fresh session would also reach the
compaction point. Stage T1 is itself such a stage. The formula in force
that day (2026-12-12) gave "fresh", and the operator's decision D30 made
the plan two pieces by hand. Its record is in
`docs/handoffs/2026-12-13-stage-t1-both-sides-compact.md`.

This record runs that decision again under the formula of 2026-12-22,
which Stage T1 wrote. No input is changed, and the price table is the
one of the day of the decision. The calculator now gives the two pieces
itself. The first piece has run, and the section "What the run
measured" at the end sets its figures beside the projection. The panel table was
written for this example on 2026-12-22: the record of 2026-12-13 is
older than the panel. The gate recomputes Step A, the context lines, the
cost_coord block, the comparison table, the Step B costs, the plan total
and the draft margin from the Inputs table; the calculator input is
`docs/dispatch/2026-12-22-example-t1.json`.

## Session dispatch decision

Date: 2026-12-13, run again on 2026-12-22 in Stage T1b. Decided by:
claude-fable-5-2, effort high, in Claude Code (desktop app).
Price table: `pricing/2026-12-13.json` (age 7 days on 2026-12-13; the
anthropic family fetched 2026-12-06).

### Inputs

| Input | Value | Source |
|---|---|---|
| Formula | 2026-12-22 | `SKILL.md` step 2 as revised in Stage T1a |
| Current model | claude-fable-5-2 | Reported by the harness |
| Target model | claude-opus-5-5 | Matrix row 3: a change to the verdict rule and its specification |
| Window W | 400,000 | From the record; the usage tool reports it in this harness |
| Compaction point K | 368,000 | From the record: 92 percent of W |
| Current context C0 | 290,000 | Measured: 287,744 at the last read, rounded up |
| Compacted already | yes | From the record |
| Cache lifetime ttl | 1h | Measured: this harness writes 1-hour entries (`SKILL.md` step 7) |
| Unrecorded context | none | The record names none; the brief carries the decisions |
| Expected turns T | 60 | Estimate, no range stated; Stage N2f, a larger formula stage, took 145 calls |
| Fresh input per turn F | 3,000 | Default |
| Output per turn O | 3,000 | Writing-heavy default, at high |
| Fresh baseline B | 91,037 | Measured for a session of the desktop app |
| Re-read set R | 60,000 | Estimate: the skill 11,700, the acceptance record 7,500, the example, the scenario, the two scripts |
| Handoff size H | 2,500 | Default |
| Kept after a compaction S | 30,000 | Default of step 1.2 |
| Cache misses M | 1 | Estimate |
| Rediscovery turns L | 0 | The unrecorded list is empty |
| Coordinating turns To | 8 per piece | The floor by count of step 1.2 |
| Coordinator | this session (claude-fable-5-2) | It starts, verifies and merges the pieces |
| Task type | row 3 | Rule, specification and its example |
| Model note | `models/claude-fable-5-2.md` and `models/claude-opus-5-5.md` | No input moved: the figures are those of the record |
| Design-heavy | yes | A change to the verdict rule |
| Irreversible or outward-facing steps | none in the pieces | The tag and its push are for the operator |

### Step A: continue or hand off

The block below is the output of `node scripts/dispatch.mjs --json
docs/dispatch/2026-12-22-example-t1.json --table pricing/2026-12-13.json
--today 2026-12-13`, less its header lines, the split line (no Ta and Ra
stated) and its Step B table (which is under Step B).

```
G       = F + O                   = 6,000
C_end   = C0 + T * G              = 650,000
crosses = C_end > K               = true   (K 368,000)
C_re    = B + S + R               = 181,037   (the context after a compaction; S 30,000)
n_cont  = compactions, continue   = 2   (C0 + T * G = 650,000 > K)
C_cont  = average read, continue  = 273,946   (peak 368,000)
n_fresh = compactions, fresh      = 1   (B + R + T * G = 511,037 > K)
C_fresh = average read, fresh     = 256,637   (peak 367,037)

cost_continue on claude-fable-5-2
  T*C_cont*p_cr                   = 3.287   (cache reads)
  T*G*p_cw                        = 5.760   (new context written to cache)
  T*O*p_out                       = 7.200   (output)
  M*C_cont*(p_cw - p_cr)          = 4.328   (cache misses, M 1)
  penalty_compaction              = 3.080   (2 x ((S+R)*p_cw + H*p_out))
  = 23.66 USD
cost_fresh on claude-opus-5-5
  H*p_out                         = 0.100   (the handoff, at claude-fable-5-2)
  (B+R)*p_cw                      = 1.208   (the fresh session's first read)
  T*C_fresh*p_cr                  = 3.080   (cache reads)
  T*G*p_cw                        = 2.880   (new context written to cache)
  T*O*p_out                       = 3.600   (output)
  M*C_fresh*(p_cw - p_cr)         = 2.002   (cache misses, M 1)
  penalty_compaction              = 0.770   (1 x ((S+R)*p_cw + H*p_out))
  penalty_loss                    = 0.000   (L 0 rediscovery turns)
  cost_coord                      = 2.234   (To 8 x 1 piece on claude-fable-5-2)
  = 15.87 USD
Prices per million: claude-fable-5-2 cache_read 0.20, cache_write_1h 16.00, output 40.00; claude-opus-5-5 cache_read 0.20, cache_write_1h 8.00, output 20.00

T* = n/a: the model changes; compare the totals

cost_pieces on claude-opus-5-5: 2 pieces of 30 turns (at most 36 fit at R 60,000: floor((K - B - R) / G); a smaller R in a piece fits more)
  H*p_out                         = 0.150   (2 handoffs, the first at claude-fable-5-2)
  n*(B+R)*p_cw                    = 2.417   (each piece's first read)
  T turns, no compaction          = 11.253   (reads, writes, output, misses and loss)
  cost_coord                      = 5.939   (To 8 x 2 pieces)
  = 19.76 USD

cost_coord: To 8 per piece on claude-fable-5-2, this session, from C0 + H = 292,500; Fo 3,000, Oo 3,000
  fresh, 1 piece, 8 turns         = 2.23 USD
  Step B, 2 pieces, 16 turns      = 5.94 USD   (crosses K 1 time: penalty_compaction 1.540)
  on claude-sonnet-5-5, a fresh session from B + H = 93,537: fresh 0.90, Step B 1.46 USD
```

Draft verdict: pieces, by cost, margin 7.78 USD (49.0 percent of the
smaller). Split the stage into 2 pieces that each end at or below K.

By hand, by step 2:

- Rule 2: 15.87 is below 23.66 by more than 10 percent, so rules 1 to 3
  give fresh, by cost.
- Rule 4: n_fresh is 1, so fresh becomes pieces. a = floor((368,000 -
  91,037 - 60,000) / 6,000) = 36 turns, n_p = ceil(60 / 36) = 2, and a
  piece of 30 turns ends at 151,037 + 180,000 = 331,037, not above K.
- The pieces must win themselves: 19.76 against 23.66 to continue is
  3.90 USD lower, 19.7 percent of the smaller. They do.
- cost_pieces is 3.89 USD above cost_fresh. That is the price of no
  compaction inside a piece: one more first read and one more handoff
  (1.26), 8 more coordinating turns (3.71, with a compaction of the
  coordinator), less the penalty and the longer reads and misses of the
  one session (1.08).

The two formulas side by side, same inputs:

| Figure | Formula 2026-12-12 | Formula 2026-12-22 | What moved |
|---|---|---|---|
| cost_continue | 23.66 | 23.66 | Nothing: the rule changes the verdict, not a cost |
| cost_fresh | 15.87 | 15.87 | Nothing |
| cost_pieces | not computed | 19.76 | New: the stage as sessions that do not compact |

Under 2026-12-12 the draft is "fresh, by cost", with the same margin. The
fresh session, which runs this skill at its start, would find that it
reaches K itself and would hand off again (finding A1 of
`docs/acceptance-2026-12-13-stage-n2.md`).

### Step B: model, effort and concurrency

Panel (order 0; written on 2026-12-22 for this example):

| Field | Largest risk | Best cut | Proof |
|---|---|---|---|
| Decision rules | The new verdict loops, or changes a record that is already written | The rule with its calculator, scenarios and gate, because the gate compares them | Scenario 30 gives pieces; `--formula 2026-12-12` gives the older drafts |
| Cost modelling | The pieces cost more than the compaction that they avoid | Two pieces and not three: each cut adds a first read and To turns | cost_pieces beside cost_fresh in the printed block |
| Technical writing | The example and the text repeat a rule that is not final | The example after the rule is merged | The gate recomputes each figure of the example |

The fields agree on one cut, after the rule. A cut that none of them
proposed, the three text items as a third piece beside T1a, removes no
turn from the longer chain and adds a first read: not taken.

Plan file, when a piece is delegated: none here. The stage started before
`scripts/plan-check.mjs` was merged. A run of this verdict today writes
one (step 3.3).

| Piece | Class | Model id | Effort | Oracle | Serial or parallel | Cost |
|---|---|---|---|---|---|---|
| T1a rule, calculator, scenarios | opus | claude-opus-5-5 | high | `node scripts/check.mjs` exits 0 and `npm test` has 0 failures | first | 5.89 USD (T 30, F 3,000, O 3,000, R 60,000, B 91,037) |
| T1b example and text | opus | claude-opus-5-5 | high | `node scripts/check.mjs` exits 0 and the tests of the files it touches pass | after T1a is merged | 5.89 USD (T 30, F 3,000, O 3,000, R 60,000, B 91,037) |
| Coordination | fable | claude-fable-5-2 | high | The gate and the counts, run again on the merged branch | between the pieces and after them | To 8 x 2 pieces: 5.94 USD |

Pieces 11.79 USD, cost_coord 5.94 USD, plan 17.73 USD, without cache
misses. The record of 2026-12-13 counted one miss and the handoff in
each piece: 7.87 USD each and 20.21 USD with the coordinator, which it
priced at 2.23 USD for each piece with no compaction of its own.

Serial chain and its wall clock: T1a, then T1b, 2 to 4 hours. Operator
review time: about 10 minutes.

Effort raised or lowered because: no change; matrix row 3 at high.

Split (step 2.1): not computed (no Ta and Ra stated); a change to the
verdict rule is row 3 work, and its brief cannot make it row 1 or 2.

### Guardrails checked

1. Under 10 turns: no; T 60, and each piece has 30.
2. Design-heavy across a compaction: binding. The session has compacted
   and crosses is true; n_fresh is 1, so the guardrail gives pieces.
3. Irreversible steps and their approval step: none in the pieces; the
   tag and its push are for the operator.
4. Model chosen from the table, not memory: the opus and fable rows of
   the table of 2026-12-13.
5. Each needed family's age from its fetched date, and nulls: anthropic
   fetched 2026-12-06, 7 days of 14; the rows used are complete.
6. Acceptance at matrix row 4's class and effort: a later stage, on the
   fable class, in a fresh session.
7. Decision budget: about 1,900 tokens and 8 minutes for the record of
   2026-12-13.
8. Class and effort match the harness: each piece gets its model and its
   effort at its start.

### Adversarial pass

The opposite verdict, argued: one fresh session costs 3.89 USD less than
the two pieces and keeps the rule, the text and the example in one head.
It would compact once, near turn 36, when the rule is written and only
the example is left. The answer is guardrail 2: a compaction in a stage
that changes the verdict rule loses the reasons, and the second piece
reads the merged result of the first, which a brief can carry.

Each input, the way it could be wrong:

- C0: measured, rounded up by 2,256.
- T: 60 is an estimate with no range; the larger Stage N2f took 145.
- F and O (and the effort O assumes): defaults, O the writing-heavy one.
- B and R: B measured for a session; R by file sizes.
- S: the default from seven compactions, 21,080 to 40,783.
- M (review pauses): 1; a full test run in each piece can add one.
- To: 8 is the floor by count; the default of step 1.2 is 30.
- Task type: row 3.
- Prices: the anthropic family, read 7 days before.
- Unrecorded context: the record names none.

Recomputed with the adverse values, from the calculator:

```
T 36:             cost_continue = 15.72 USD   cost_fresh = 11.32 USD   (fresh by cost; n_fresh 0, one session is sufficient)
T 90:             cost_continue = 33.32 USD   cost_fresh = 21.56 USD   (pieces by cost; 3 pieces, 27.80 USD)
T 145:            cost_continue = 51.35 USD   cost_fresh = 32.05 USD   (pieces by cost; 5 pieces, 43.21 USD)
M 3:              cost_continue = 32.31 USD   cost_fresh = 19.88 USD   (pieces by cost; 23.52 USD)
To 30:            cost_continue = 23.66 USD   cost_fresh = 23.29 USD   (pieces by quality; 33.14 USD)
To 40:            cost_continue = 23.66 USD   cost_fresh = 26.09 USD   (continue by cost, 10.3 percent)
```

To moves the draft most. To 40 is the top of the range that step 1.2
gives beside its default. This record counted 8 and claims no range, so
To 40 is a stress test (step 5, part 4), and guardrail 2 gives pieces
there also.

Verdict holds: yes, fragile: the draft flips at To of 40 or more
(continue, by cost) and at T of 36 or less (one fresh session). Guardrail
2 keeps pieces in the first case.

### Final verdict

pieces, model claude-opus-5-5, effort high, pieces 2 (serial as above);
this session coordinates. Exact next action: start T1a with the brief,
merge it when its oracle passes, then start T1b.

### Cost of deciding

| Row | Value | Source |
|---|---|---|
| Context at start | 287,744 | measured, the last read before the decision |
| Context at end | not recorded | the record of 2026-12-13 does not give it |
| Input tokens read | not recorded | two calculator runs |
| Output tokens | about 1,900 | self-estimate, from the record |
| Wall clock | about 8 minutes | self-estimate, from the record |
| Priced | 1,900 x 40e-6 = 0.08 USD, output only | table `pricing/2026-12-13.json`, fable row; self-estimate |

These rows are the deciding session's. Running the decision again for
this example is not counted here.

## What the run measured

This section is not part of the record: the first piece was measured on
2026-12-22, after the decision. T1a ran as one sub-agent on
claude-opus-5-6 at high, a model that the table of 2026-12-13 does not
have, so its cost is from `pricing/2026-12-22.json`, where that row has
the prices of claude-opus-5-5. T1b was not finished when this was
written.

| Figure for T1a | Projected | Measured | Source of the measured figure |
|---|---|---|---|
| Turns (model calls) | 30 | 36, with 63 tool calls | transcript, `node scripts/session-cost.mjs`; tool calls from the harness's note |
| Context at the end | 331,037 | 360,653 | the harness's note; the transcript gives 360,584 at the last call plus 69 of output |
| Compactions | 0 | 0 | transcript |
| Output per call | 3,000 | 2,143 | transcript |
| Context at the first call | 151,037 (B + R) | 54,609 (a sub-agent's B and the brief) | transcript; R was read in the calls after it |
| Growth per call | 6,000 | 8,742, with the reading of R in it | (360,584 - 54,609) / 35 |
| Cache misses | 1 | 3 | transcript: calls 31, 32 and 36 wrote the whole context again |
| Cost | 6.06 USD (T 30, M 1, at the 5-minute write of a sub-agent) | 10.43 USD | calculator and `session-cost.mjs`, table 2026-12-22 |

What the figures say (n = 1):

- The piece ended at 98 percent of K with no compaction. It had 7,347
  tokens left, less than one more call at its own growth. One session for
  the whole stage would have compacted early in T1b's work. K is
  that of a desktop session; the sub-agent's own K was not measured.
- One turn is one model call and not one tool call: 63 tool calls were 36
  turns. The calculator had said that at most 36 fit, and at T 36 the
  formula gives an end of 367,037, 1.8 percent above the measured one.
- The cost passed the projection by 72 percent. With T 36 and M 3 the
  same calculator gives 9.59 USD, so the turns and the misses carry most
  of the gap. Calls 31 and 32 came after waits of more than 5 minutes for
  tests, call 36 came 5 minutes after the report, and a sub-agent's
  cache entries live 5 minutes.
