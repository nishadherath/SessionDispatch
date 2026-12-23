# Worked example: SessionDispatch, Stage T1 again, with the room of a piece and the dispatcher's misses

Stage T1 is the stage of `examples/2026-12-22-sessiondispatch-stage-t1.md`:
the coordinating session of this repository, on Claude Fable 5.2 at high in
the Claude Code desktop app, dispatched a change of the verdict rule on
2026-12-13. The first piece then ran, and it showed two faults of the
formula of 2026-12-22:

- F19: the piece used 36 turns, exactly `a`, and ended at 98 percent of
  the compaction point with less than one turn left.
- F20: the plan had no price for the dispatcher's cache misses while it
  waits for a piece.

This record is that decision again, as a plan made after the first piece:
it is an example and no session acted on it. Two inputs change. T is 72,
and the misses per piece Mo are 1. Every other input is that of the older
example, and the price table is the one of the day of the decision. The
gate recomputes Step A, the context lines, the cost_coord block, the
comparison table, the Step B costs, the plan total and the draft margin
from the Inputs table; the calculator input is
`docs/dispatch/2026-12-24-example-t1-again.json`.

## Session dispatch decision

Date: 2026-12-13, run again on 2026-12-24 in Stage T2. Decided by:
claude-fable-5-2, effort high, in Claude Code (desktop app).
Price table: `pricing/2026-12-13.json` (age 7 days on 2026-12-13; the
anthropic family fetched 2026-12-06).

### Inputs

| Input | Value | Source |
|---|---|---|
| Formula | 2026-12-24 | `SKILL.md` steps 1.3 and 2 as revised in Stage T2 |
| Current model | claude-fable-5-2 | Reported by the harness |
| Target model | claude-opus-5-5 | Matrix row 3: a change to the verdict rule and its specification |
| Window W | 400,000 | From the record; the usage tool reports it in this harness |
| Compaction point K | 368,000 | From the record: 92 percent of W |
| Current context C0 | 290,000 | Measured: 287,744 at the last read, rounded up |
| Compacted already | yes | From the record |
| Cache lifetime ttl | 1h | Measured: this harness writes 1-hour entries (`SKILL.md` step 7) |
| Unrecorded context | none | The record names none; the brief carries the decisions |
| Expected turns T | 72 | Estimate: the 60 of the record times 36/30, the overrun that the first piece measured (n = 1) |
| Fresh input per turn F | 3,000 | Default |
| Output per turn O | 3,000 | Writing-heavy default, at high |
| Fresh baseline B | 91,037 | Measured for a session of the desktop app |
| Re-read set R | 60,000 | Estimate, from the older example |
| Handoff size H | 2,500 | Default |
| Kept after a compaction S | 30,000 | Default of step 1.2 |
| Cache misses M | 1 | Estimate, from the older example |
| Rediscovery turns L | 0 | The unrecorded list is empty |
| Coordinating turns To | 8 per piece | The floor by count of step 1.2 |
| Coordinator misses per piece Mo | 1 | Count: the record projected 2 to 4 hours for two pieces, so one wait of 1 to 2 hours for each, longer than the 1-hour lifetime, and it planned no report between |
| Coordinator | this session (claude-fable-5-2) | It starts, verifies and merges the pieces |
| Task type | row 3 | Rule, specification and its example |
| Model note | `models/claude-fable-5-2.md` and `models/claude-opus-5-5.md` | No input moved: the figures are those of the record |
| Design-heavy | yes | A change to the verdict rule |
| Irreversible or outward-facing steps | none in the pieces | The tag and its push are for the operator |

### Step A: continue or hand off

The block below is the output of `node scripts/dispatch.mjs --json
docs/dispatch/2026-12-24-example-t1-again.json --table
pricing/2026-12-13.json --today 2026-12-13`, less its header lines, the
verdict lines (below the block), the split line (no Ta and Ra stated) and
its Step B table (which is under Step B).

```
G       = F + O                   = 6,000
C_end   = C0 + T * G              = 722,000
crosses = C_end > K               = true   (K 368,000)
C_re    = B + S + R               = 181,037   (the context after a compaction; S 30,000)
n_cont  = compactions, continue   = 2   (C0 + T * G = 722,000 > K)
C_cont  = average read, continue  = 280,461   (peak 368,000)
n_fresh = compactions, fresh      = 2   (B + R + T * G = 583,037 > K)
C_fresh = average read, fresh     = 261,120   (peak 367,037)

cost_continue on claude-fable-5-2
  T*C_cont*p_cr                   = 4.039   (cache reads)
  T*G*p_cw                        = 6.912   (new context written to cache)
  T*O*p_out                       = 8.640   (output)
  M*C_cont*(p_cw - p_cr)          = 4.431   (cache misses, M 1)
  penalty_compaction              = 3.080   (2 x ((S+R)*p_cw + H*p_out))
  = 27.10 USD
cost_fresh on claude-opus-5-5
  H*p_out                         = 0.100   (the handoff, at claude-fable-5-2)
  (B+R)*p_cw                      = 1.208   (the fresh session's first read)
  T*C_fresh*p_cr                  = 3.760   (cache reads)
  T*G*p_cw                        = 3.456   (new context written to cache)
  T*O*p_out                       = 4.320   (output)
  M*C_fresh*(p_cw - p_cr)         = 2.037   (cache misses, M 1)
  penalty_compaction              = 1.540   (2 x ((S+R)*p_cw + H*p_out))
  penalty_loss                    = 0.000   (L 0 rediscovery turns)
  cost_coord                      = 7.235   (To 8 x 1 piece on claude-fable-5-2)
  = 23.66 USD
Prices per million: claude-fable-5-2 cache_read 0.20, cache_write_1h 16.00, output 40.00; claude-opus-5-5 cache_read 0.20, cache_write_1h 8.00, output 20.00

T* = n/a: the model changes; compare the totals
cost_pieces on claude-opus-5-5: 3 pieces of 24 turns (at most 35 fit at R 60,000: floor((K - B - R - E) / G), E 6,000 of room; a smaller R in a piece fits more)
  H*p_out                         = 0.200   (3 handoffs, the first at claude-fable-5-2)
  n*(B+R)*p_cw                    = 3.625   (each piece's first read)
  T turns, no compaction          = 12.727   (reads, writes, output, misses and loss)
  cost_coord                      = 20.963   (To 8 x 3 pieces)
  = 37.51 USD

cost_coord: To 8 per piece on claude-fable-5-2, this session, from C0 + H = 292,500; Fo 3,000, Oo 3,000; Mo 1
  fresh, 1 piece, 8 turns         = 7.24 USD   (1 cache miss: 5.001)
  Step B, 3 pieces, 24 turns      = 20.96 USD   (3 cache misses: 12.929; crosses K 1 time: penalty_compaction 1.540)
  on claude-sonnet-5-5, a fresh session from B + H = 93,537: fresh 1.36, Step B 4.00 USD
```

Draft verdict: pieces, by quality, margin 3.45 USD (14.6 percent of the
smaller). Split the stage into 3 pieces that each end at or below K - E.

By hand, by steps 1.3 and 2:

- The room: G is 6,000 and H is 2,500, so E is 6,000. a_p =
  floor((368,000 - 91,037 - 60,000 - 6,000) / 6,000) = floor(210,963 /
  6,000) = 35 turns. Without E it is floor(216,963 / 6,000) = 36.
- The pieces: n_p = ceil(72 / 35) = 3 pieces of 24 turns. Each ends at
  151,037 + 24 x 6,000 = 295,037 and has 72,963 tokens left. Two pieces
  of 36 turns would each end at 367,037 with 963 left: no room for one
  turn, and none for the handoff of 2,500.
- One miss for one piece: the coordinator goes from 292,500 by 8 turns of
  6,000, so its average context is 316,500, and 316,500 x (16.00 - 0.20)
  per million = 5.001 USD. The 8 turns without the miss cost 2.234 USD.
- Rule 2: fresh is cheaper than continue by 14.6 percent, so rules 1 to 3
  give fresh, by cost. Rule 4: n_fresh is 2, so fresh becomes pieces. The
  pieces cost 37.51 against 27.10 to continue, so they do not win by cost,
  and the quality terms decide: this session has compacted, so pieces.

The two formulas side by side, same inputs:

| Figure | Formula 2026-12-22 | Formula 2026-12-24 | What moved |
|---|---|---|---|
| cost_continue | 27.10 | 27.10 | Nothing: no piece and no coordinator |
| cost_fresh | 18.66 | 23.66 | One miss of the coordinator, 5.00 |
| cost_pieces | 22.03 | 37.51 | A third piece with no miss, 2.56; three misses of the coordinator, 12.93 |

Under 2026-12-22 the draft is "pieces, by cost", margin 8.45 USD: 2 pieces
of 36 turns, the plan that ends with 963 tokens. `--formula 2026-12-22`
gives it.

### Step B: model, effort and concurrency

Panel (order 0; written for this example):

| Field | Largest risk | Best cut | Proof |
|---|---|---|---|
| Decision rules | The new verdict loops, or changes a record that is already written | The rule with its calculator, alone | `--formula 2026-12-12` gives the older drafts |
| Evaluation design | A scenario keeps the figure of the old rule | The scenarios and the gate after the rule | The gate runs the calculator on each scenario |
| Technical writing | The text repeats a rule that is not final | The example and the text last | The gate recomputes each figure of the example |

The fields agree on three cuts in series. The cut that no field proposed:
none found; the scenarios and the text both need the merged rule, and the
gate is one shared file, so no two of them run together.

Plan file, when a piece is delegated: none here, because no session acts on
this example. A real run writes one (step 3.3).

| Piece | Class | Model id | Effort | Oracle | Serial or parallel | Cost |
|---|---|---|---|---|---|---|
| Rule and calculator | opus | claude-opus-5-5 | high | the tests of the core and the calculator pass | first | 4.87 USD (T 24, F 3,000, O 3,000, R 60,000, B 91,037) |
| Scenarios and gate | opus | claude-opus-5-5 | high | `node scripts/check.mjs` exits 0 | second | 4.87 USD (T 24, F 3,000, O 3,000, R 60,000, B 91,037) |
| Example and text | opus | claude-opus-5-5 | high | `node scripts/check.mjs` exits 0 | third | 4.87 USD (T 24, F 3,000, O 3,000, R 60,000, B 91,037) |
| Coordination | fable | claude-fable-5-2 | high | The gate and the counts, run again on the merged branch | between the pieces and after them | To 8 x 3 pieces: 20.96 USD |

Pieces 14.61 USD, cost_coord 20.96 USD, plan 35.58 USD, without the
pieces' own cache misses.

The coordinator costs more than the three pieces, and 12.93 USD of it is
the misses. Two changes of the plan remove most of that:

- A report inside each hour. Six more turns (To 10, Mo 0) keep the cache
  entry alive: cost_pieces is 26.21 USD, 11.30 less.
- A coordinating session of the sonnet class (step 3.2, rule 7):
  cost_pieces is 20.56 USD, 16.95 less, with the misses in it.

Serial chain and its wall clock: 72 turns, 2.4 to 4.8 hours at the record's
rate. Operator review time: about 10 minutes.

Effort raised or lowered because: no change; matrix row 3 at high.

Split (step 2.1): not computed (no Ta and Ra stated); a change to the
verdict rule is row 3 work, and its brief cannot make it row 1 or 2.

### Guardrails checked

1. Under 10 turns: no; T 72, and each piece has 24.
2. Design-heavy across a compaction: binding. The session has compacted
   and crosses is true; n_fresh is 2, so the guardrail gives pieces.
3. Irreversible steps and their approval step: none in the pieces.
4. Model chosen from the table, not memory: the opus and fable rows of
   the table of 2026-12-13.
5. Each needed family's age from its fetched date, and nulls: anthropic
   fetched 2026-12-06, 7 days of 14; the rows used are complete.
6. Acceptance at matrix row 4's class and effort: a later stage, on the
   fable class, in a fresh session.
7. Decision budget: an example, not timed.
8. Class and effort match the harness: each piece gets its model and its
   effort at its start.

### Adversarial pass

The opposite verdict, argued: to continue costs 10.41 USD less than the
three pieces and needs no brief. But this session has compacted, the stage
changes the verdict rule, and it would compact two times more. Guardrail 2
stops it whatever the money says, and the plan with a report inside each
hour is 0.89 USD under the cost to continue.

Each input, the way it could be wrong:

- C0: measured, rounded up by 2,256.
- T: 72 scales one measured piece. The second piece then took 17 turns, so
  the whole stage took 53: T was too high here, as 60 was.
- F and O (and the effort O assumes): defaults, O the writing-heavy one.
- B and R: B measured for a session; R by file sizes.
- M (review pauses) and Mo (the coordinator's waits): M 1 is an estimate.
  Mo follows the projected hours; at 24 turns a piece takes 48 to 96
  minutes at the record's rate, so some waits are inside the hour.
- Task type: row 3.
- Prices: the anthropic family, read 7 days before.
- Unrecorded context: the record names none.

Recomputed with the adverse values, from the calculator:

```
Mo 0:             cost_continue = 27.10 USD   cost_fresh = 18.66 USD   (pieces by cost; 24.59 USD)
Mo 0.5:           cost_continue = 27.10 USD   cost_fresh = 21.16 USD   (pieces by quality; 31.05 USD)
Mo 2:             cost_continue = 27.10 USD   cost_fresh = 28.66 USD   (pieces by quality; 50.44 USD)
T 36:             cost_continue = 15.72 USD   cost_fresh = 16.32 USD   (fresh by quality; one session with 963 tokens left, so fragile)
T 60:             cost_continue = 23.66 USD   cost_fresh = 20.87 USD   (pieces by quality; 2 pieces, 29.07 USD)
T 90:             cost_continue = 33.32 USD   cost_fresh = 26.56 USD   (pieces by quality; 3 pieces, 40.73 USD)
To 30:            cost_continue = 27.10 USD   cost_fresh = 30.38 USD   (continue by cost, 12.1 percent)
To 10, Mo 0:      cost_continue = 27.10 USD   cost_fresh = 19.23 USD   (pieces by quality; 26.21 USD)
```

To moves the draft most, as in the older example. This record counts 8 and
claims no range, so To 30 is a stress test (step 5, part 4), and guardrail
2 gives pieces there also.

Verdict holds: yes, fragile: the draft flips at To of 30 (continue, by
cost) and at T of 36 (one fresh session with no room). Guardrail 2 keeps
pieces in the first case.

### Final verdict

pieces, model claude-opus-5-5, effort high, pieces 3 (serial as above);
this session coordinates and reports inside each hour. Exact next action:
write the plan file and start the first piece.

### Cost of deciding

| Row | Value | Source |
|---|---|---|
| Context at start | 287,744 | measured on 2026-12-13, before the decision |
| Context at end | not recorded | an example: no session decided on it |
| Input tokens read | not recorded | as above |
| Output tokens | not recorded | as above |
| Wall clock | not recorded | as above |
| Priced | not priced | table `pricing/2026-12-13.json` |

## What the run measured

This section is not part of the record. The figures are those of Stage T1
and Stage U1 of 2026-12-22 (`docs/dispatch/calibration.md`).

| Figure | Formula 2026-12-22 | Formula 2026-12-24 | Measured |
|---|---|---|---|
| Room left by a piece of the longest length | 963 (36 turns) | 6,963 (35 turns) | 7,347 after 36 turns, less than one turn at the piece's own growth of 8,742 |
| Misses of the dispatcher, for each piece | not priced | 1 under this record's hours | 0 in Stage U1: 11 starts, the longest wait 21 minutes, 1-hour entries |

What the figures say:

- The room is right in kind and small in size: one turn. A piece that runs
  20 percent over its T, as the first one did, needs more than E when it is
  planned near a_p. The save points of the plan carry that case.
- The measured dispatcher ran on another model than this record, and its
  waits were short because the pieces took 5 to 48 minutes. So Mo 0 was
  right there, and the cost of a miss in this example is computed and not
  measured. Longer waits did lose the entry: 9 of 9 above 60 minutes in
  this repository's dispatchers, and 0 of 83 from 5 to 60 minutes.
