# Worked example: SessionDispatch, 2026-12-12, dispatching Stage N2f

On 2026-12-12 the coordinating session of this repository, on Claude
Fable 5.2 at high in the Claude Code desktop app, compacted twice,
dispatched Stage N2f to an Opus sub-agent. Its record (the Stage N2f
handoff, `docs/handoffs/2026-12-12-stage-n2f-formula.md`) used the
formula of 2026-11-11. Under that formula the continue side's average
context was C_cont 422,233 tokens in a window of 400,000, and the fresh
side's 383,413 was above K with no compaction priced: the shape of
findings 5 and 6 of `docs/design-2026-12-12-capability.md`.

This record re-runs that decision under the formula of 2026-12-12 and
sets the figures of 2026-11-11 beside it. It is the first record under
that formula. Two inputs differ from the handoff's: B is the measured
baseline of a fresh session in this harness (88,413), where the handoff
used a sub-agent's estimated 30,000 for both, and S, new in this
formula, is the step 1.2 default. The gate recomputes Step A, the
context lines, the cost_coord block, the comparison table, the Step B
costs, the plan total and the draft margin from the Inputs table below;
the calculator input is `docs/dispatch/2026-12-12-example-n2f.json`.

## Session dispatch decision

Date: 2026-12-12, re-run the same day in Stage N2f. Decided by:
claude-fable-5-2, effort high, in Claude Code (desktop app).
Price table: `pricing/2026-12-06.json` (age 6 days; the anthropic
family fetched 2026-12-06).

### Inputs

| Input | Value | Source |
|---|---|---|
| Formula | 2026-12-12 | `SKILL.md` step 2 as revised in Stage N2f |
| Current model | claude-fable-5-2 | Reported by the harness |
| Target model | claude-opus-5-5 | Matrix row 3: a change to the formula, written as a specification |
| Window W | 400,000 | Measured: usage tool |
| Compaction point K | 368,000 | Measured: 92 percent of W |
| Current context C0 | 212,233 | Measured: usage tool |
| Compacted already | yes | Measured: twice |
| Cache lifetime ttl | 1h | Measured: this harness writes 1-hour entries (`SKILL.md` step 7) |
| Unrecorded context | none | The design file and the brief carry it |
| Expected turns T | 70 | Estimate, range 50 to 140 |
| Fresh input per turn F | 3,000 | Default |
| Output per turn O | 3,000 | Writing-heavy default |
| Fresh baseline B | 88,413 | Measured: a fresh session's usage tool total less Messages (design section 9) |
| Re-read set R | 85,000 | Estimate from the file sizes |
| Handoff size H | 4,000 | The brief, characters divided by 4 |
| Kept after a compaction S | 30,000 | Default of step 1.2: mean of seven measured compactions in this harness, 21,080 to 40,783 |
| Cache misses M | 3 | Estimate: one pause longer than ttl for each full test run |
| Rediscovery turns L | 0 | The unrecorded list is empty |
| Coordinating turns To | 10 per piece | Estimate: start, note, verify the gate and the tests, merge, record |
| Coordinator | this session (claude-fable-5-2) | It started the sub-agent (step 3.2 rule 7) |
| Task type | row 3 | One piece |
| Design-heavy | yes | A change to the formula |
| Irreversible or outward-facing steps | none in the piece | The merge and the push are the coordinator's, under the standing yes |

### Step A: continue or hand off

The block below is the output of
`node scripts/dispatch.mjs --json docs/dispatch/2026-12-12-example-n2f.json --today 2026-12-12`,
less its header lines, the split line and its Step B table (which is under Step B).

```
G       = F + O                   = 6,000
C_end   = C0 + T * G              = 632,233
crosses = C_end > K               = true   (K 368,000)
C_re    = B + S + R               = 203,413   (the context after a compaction; S 30,000)
n_cont  = compactions, continue   = 2   (C0 + T * G = 632,233 > K)
C_cont  = average read, continue  = 278,477   (peak 365,413)
n_fresh = compactions, fresh      = 2   (B + R + T * G = 593,413 > K)
C_fresh = average read, fresh     = 270,013   (peak 365,413)

cost_continue on claude-fable-5-2
  T*C_cont*p_cr                   = 3.899   (cache reads)
  T*G*p_cw                        = 6.720   (new context written to cache)
  T*O*p_out                       = 8.400   (output)
  M*C_cont*(p_cw - p_cr)          = 13.200   (cache misses, M 3)
  penalty_compaction              = 4.000   (2 x ((S+R)*p_cw + H*p_out))
  = 36.22 USD
cost_fresh on claude-opus-5-5
  H*p_out                         = 0.160   (the handoff, at claude-fable-5-2)
  (B+R)*p_cw                      = 1.387   (the fresh session's first read)
  T*C_fresh*p_cr                  = 3.780   (cache reads)
  T*G*p_cw                        = 3.360   (new context written to cache)
  T*O*p_out                       = 4.200   (output)
  M*C_fresh*(p_cw - p_cr)         = 6.318   (cache misses, M 3)
  penalty_compaction              = 2.000   (2 x ((S+R)*p_cw + H*p_out))
  penalty_loss                    = 0.000   (L 0 rediscovery turns)
  cost_coord                      = 2.652   (To 10 x 1 piece on claude-fable-5-2)
  = 23.86 USD
Prices per million: claude-fable-5-2 cache_read 0.20, cache_write_1h 16.00, output 40.00; claude-opus-5-5 cache_read 0.20, cache_write_1h 8.00, output 20.00

T* = n/a: the model changes; compare the totals

cost_coord: To 10 per piece on claude-fable-5-2, this session, from C0 + H = 216,233; Fo 3,000, Oo 3,000
  fresh, 1 piece, 10 turns        = 2.65 USD
  Step B, 1 piece, 10 turns       = 2.65 USD
  on claude-sonnet-5-5, a fresh session from B + H = 92,413: fresh 1.03, Step B 1.03 USD
```

By hand, by step 1.3, with C_re = 88,413 + 30,000 + 85,000 = 203,413
and b = floor((368,000 - 203,413) / 6,000) = 27 for both sides:

- Continue, C_s 212,233: a = floor(155,767 / 6,000) = 25, n = ceil(45 /
  27) = 2, l = 70 - 25 - 27 = 18. C_cont = (25 x 287,233 + 27 x 284,413
  + 18 x 257,413) / 70 = 19,493,410 / 70 = 278,477.
- Fresh, C_s 173,413: a = floor(194,587 / 6,000) = 32, n = ceil(38 / 27)
  = 2, l = 11. C_fresh = (32 x 269,413 + 27 x 284,413 + 11 x 236,413) /
  70 = 18,900,910 / 70 = 270,013.
- One compaction: 115,000 x 16e-6 + 4,000 x 40e-6 = 2.000 USD on Fable,
  115,000 x 8e-6 + 4,000 x 20e-6 = 1.000 on Opus; each side pays two.

Draft verdict: fresh, by cost, margin 12.36 USD (51.8 percent of the
smaller).

The two formulas side by side, same inputs:

| Figure | Formula 2026-11-11 | Formula 2026-12-12 | What moved |
|---|---|---|---|
| cost_continue | 42.57 | 36.22 | C_cont 422,233 (above W) becomes 278,477, which cuts the reads and the misses by 8.83; two penalties of 2.000 replace one of 1.520 |
| cost_fresh | 26.10 | 23.86 | C_fresh 383,413 becomes 270,013, which cuts the reads and the misses by 4.24; the fresh side now pays two penalties, 2.000 |

The verdict does not move: fresh by 63.1 percent becomes fresh by 51.8.
Both sides read less, and the continue side gains most, because it
was priced furthest past the window. The handoff's figures stand as
the record of that day; this one is the formula's correction of them.

### Step B: model, effort and concurrency

| Piece | Class | Model id | Effort | Oracle | Serial or parallel | Cost |
|---|---|---|---|---|---|---|
| N2f formula, text, tests | opus | claude-opus-5-5 | high | `node scripts/check.mjs` exits 0 and `npm test` has 0 failures | one sub-agent, own worktree | 12.79 USD (T 70, F 3,000, O 3,000, R 85,000, B 30,000) |
| Coordination | fable | claude-fable-5-2 | high | The gate and the counts the sub-agent quotes, run again on its branch | after the piece | To 10 x 1 piece: 2.65 USD |

Pieces 12.79 USD, cost_coord 2.65 USD, plan 15.44 USD. The piece
compacts once on its own working set (B 30,000 + S + R = 145,000 after
it); the formula of 2026-11-11 gave it 13.03 USD and the plan 15.68.
Serial chain: the piece, 90 to 180 minutes; review about 30 minutes.

Effort: no change; matrix row 3 at high. Split (step 2.1): not computed
(no Ta and Ra stated); a formula change is row 3 work, and its brief
cannot make it row 1 or 2.

### Guardrails checked

1. Under 10 turns: no, T 70.
2. Design-heavy across a compaction: binding. The stage is design-heavy,
   the session has compacted and crosses is true: fresh.
3. Irreversible steps and their approval step: none in the piece; the
   push is the coordinator's, under the standing yes.
4. Model chosen from the table, not memory: the opus and fable rows of
   the table of 2026-12-06.
5. Each needed family's age from its fetched date, and nulls: anthropic
   fetched 2026-12-06, 6 days of 14; the rows used are complete.
6. Acceptance at matrix row 4's class and effort: Stage N3, on
   claude-fable-5-2, in a fresh session.
7. Decision budget: the record is under 4,000 tokens; about 8 minutes.
8. Class and effort match the harness: the sub-agent gets its model and
   effort at its start.

### Adversarial pass

The opposite verdict, argued: the session holds the history of every
formula, and a formula change needs it. Under the new formula the
continue side reads much less than the old one said, so its cost falls
by 6.35 USD; perhaps a different input brings it level.

Each input, the way it could be wrong:

- C0: measured.
- T: 70 is an estimate; 50 to 140.
- F and O: defaults, O the writing-heavy one.
- B and R: B measured for a session; R by file sizes.
- S: the default from seven compactions, 21,080 to 40,783.
- M (review pauses): 3, one per full test run; 6 if each run pauses twice.
- Task type: row 3.
- Prices: the anthropic family read 6 days ago.
- Unrecorded context: none.

Recomputed with the adverse values, from the calculator:

```
T 50:             cost_continue = 29.03 USD   cost_fresh = 19.45 USD   (fresh by 49.2 percent; 1 compaction each)
T 140:            cost_continue = 61.50 USD   cost_fresh = 37.76 USD   (fresh by 62.9 percent; 5 and 4)
S 41,000:         cost_continue = 36.93 USD   cost_fresh = 24.17 USD   (fresh by 52.8 percent)
S 21,000:         cost_continue = 35.63 USD   cost_fresh = 23.59 USD   (fresh by 51.1 percent)
ttl 5m:           cost_continue = 27.31 USD   cost_fresh = 18.60 USD   (fresh by 46.8 percent)
```

S moves each side by less than 1 USD inside its measured range: the
compactions count, not the size kept. Guardrail 2 decides in any case.

Verdict holds: yes. No stated range or measurement brings the two sides
within 10 percent, and guardrail 2 binds.

### Final verdict

Fresh, model claude-opus-5-5, effort high, one sub-agent in its own
worktree; this session coordinates. Exact next action: start the
sub-agent with the N2f brief.

### Cost of deciding

| Row | Value | Source |
|---|---|---|
| Context at start | 212,233 | measured, usage tool |
| Context at end | about 220,000 | self-estimate |
| Input tokens read | about 3,000 | self-estimate: two calculator runs |
| Output tokens | about 2,000 | self-estimate, from the handoff |
| Wall clock | about 8 minutes | self-estimate, from the handoff |
| Priced | 3,000 x 16e-6 + 2,000 x 40e-6 = 0.13 USD | table `pricing/2026-12-06.json`, fable row, at the 1-hour write price; the handoff said about 0.12; self-estimate |

These rows are the deciding session's, from the N2f handoff. Re-running
the decision for this example cost the Stage N2f sub-agent eight
calculator runs and is not counted here.
