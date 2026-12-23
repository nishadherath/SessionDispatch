## Session dispatch decision

Date: YYYY-MM-DD. Decided by: <model id>, effort <level>, in <harness>.
Price table: `pricing/<date>.json` (age N days).

### Inputs

| Input | Value | Source (measured or estimated, and how) |
|---|---|---|
| Formula | 2026-12-24 | `SKILL.md` step 2 as of that date |
| Current model | | The harness's report of this session's model |
| Target model | | Matrix row of step 3.1, then the table's model for that class; null with the reason when the table cannot give one (step 1.4.4) |
| Window W | | |
| Compaction point K | | |
| Current context C0 | | |
| Compacted already | yes or no | |
| Cache lifetime ttl | 1h or 5m | The usage report's or transcript's split of cache writes by lifetime; else the harness default of step 7; else 5m, said so |
| Unrecorded context | list or "none" | |
| Expected turns T | | |
| Fresh input per turn F | | |
| Output per turn O | | Effort the figure assumes |
| Fresh baseline B | | |
| Re-read set R | list with sizes, total | |
| Handoff size H | | |
| Kept after a compaction S | 30,000 unless measured | The harness's compaction record (its size after compacting, less B); else the step 1.2 default, said so |
| Cache misses M | 0 unless measured | Default 0. A model switch is one miss of the whole context. A review pause longer than ttl that you expect is not counted here: step 5 tests it |
| Rediscovery turns L | 0 when the unrecorded list is empty | |
| Acceptance turns Ta | split only | |
| Acceptance re-read Ra | split only | |
| Coordinating turns To | per piece; 0 when nobody coordinates: the operator starts the next session, or this session starts it and ends | Who starts, receives, verifies, merges and records (step 3.2 rule 7); the count or the step 1.2 default |
| Coordinator misses per piece Mo | the count, or the default: 1 at 5m, 0 at 1h | The coordinator's waits longer than ttl (step 1.2); a fraction where pieces share a wait |
| Coordinator | "this session", or the model id or class of another session (the current model included) | Matrix row "Coordinating a dispatched chain"; a session started by another cannot start sessions |
| Task type | row of the matrix | |
| Model note | `models/<model id>.md` applied, or "none" | Step 1.4.6 |
| Design-heavy | yes or no | |
| Irreversible or outward-facing steps | list or "none" | |

### Step A: continue or hand off

Paste the block `node scripts/dispatch.mjs` prints, or fill this by hand:

```
G       = F + O                 =
C_end   = C0 + T * G            =
crosses = C_end > K             =
C_re    = B + S + R             =
n_cont  = compactions, continue =  (0 when C_end is not above K)
C_cont  = average read, continue =  (C0 + T * G / 2 when n_cont is 0)
n_fresh = compactions, fresh    =  (0 when B + R + T * G is not above K)
C_fresh = average read, fresh   =  (B + R + T * G / 2 when n_fresh is 0)

cost_continue = T*C_cont*p_cr + T*G*p_cw + T*O*p_out + M*C_cont*(p_cw - p_cr)
                + n_cont x penalty_compaction
              =      USD
cost_fresh    = H*p_out[current] + (B+R)*p_cw + T*C_fresh*p_cr + T*G*p_cw + T*O*p_out
                + M*C_fresh*(p_cw - p_cr) + n_fresh x penalty_compaction + penalty_loss
                + cost_coord (To x 1 piece)
              =      USD
T* = (H*p_out + (B+R)*p_cw + cost_coord) / ((C0 - B - R) * p_cr) = <n> turns, or n/a: the model changes
     (settles step A only when n_cont and n_fresh are both 0)
cost_split    = H*p_out[current] + run at sonnet + acceptance at opus (Ta, Ra) + cost_coord (To x 2 pieces)
              =      USD, or not computed: the target is below opus
cost_pieces   = n_p handoffs + n_p x (B+R)*p_cw + the T, M and L terms at C_piece + cost_coord (To x n_p pieces)
              =      USD for n_p = ceil(T / a_p) pieces, a_p = floor((K - B - R - E) / G), E = the larger of G and H,
                     or not computed: n_fresh is 0

cost_coord: To <n> per piece on <coordinator>, from C0 + H (this session) or B + H (a fresh session), Mo <n> misses per piece
  fresh, 1 piece, <To> turns      =      USD
  split, 2 pieces, <2 To> turns   =      USD
  Step B, <n> pieces, <n To> turns =     USD
  on <sonnet model id>, a fresh session from B + H = <n>: fresh <>, split <>, Step B <> USD
```

Prices used (per million): input, output, cache_read, and the write
figure ttl names (cache_write for 5m, cache_write_1h for 1h) for
<current model id> and <target model id>.

Draft verdict: <continue | fresh | pieces>, by <class | cost | quality |
break-even>, margin <amount and percent of the smaller>. For pieces:
split the stage into <n_p> pieces that each end at or below K - E, or "one
piece, <n> compactions accepted, because <case of step 2, rule 5>".

### Step B: model, effort and concurrency

Panel (order 0; 3 to 5 fields):

| Field | Largest risk | Best cut | Proof |
|---|---|---|---|
| | | | |

Disagreement: <the fields, which one wins, and why; or none>.
The cut that no field proposed: <the cut, and what it saves; or none found, and what you tried>.

Cheapest plan: <cost, longest chain in turns>. Shortest chain: <cost, chain>. Taken: <which; the limit is 2 times the cheapest>.
Plan file, when a piece is delegated: <path>, `plan-check.mjs` exit <0>.
Without one: <one piece, and why>.

| Piece | Class | Model id (from table) | Effort | Oracle | Serial or parallel | Cost |
|---|---|---|---|---|---|---|
| | | | | | | |

Coordination: <the operator, or the session and its class>, To <n> per piece, cost_coord <> USD; the plan's total, pieces plus cost_coord: <> USD.

Serial chain and its wall clock: <>. Operator review time: <>.

Effort raised or lowered because: <rule from step 3.1, a model note's rule (name the note), or "no change">.

Split (step 2.1): <an option or not, and why>.

### Guardrails checked

1. Under 10 turns: <no, T = >
2. Design-heavy across a compaction: <>
3. Irreversible steps and their approval step: <>
4. Model chosen from the table, not memory: <>
5. Each needed family's age from its fetched date, and nulls: <>
6. Acceptance at matrix row 4's class and effort: <>
7. Decision budget: <record size in tokens against 4,000; minutes against 10, or 10 times the factor of step 0 above `high`>
8. Class and effort match the harness: <>

### Adversarial pass

The opposite verdict, argued: <two to five sentences>.

Each input, the way it could be wrong:

- C0:
- T:
- F and O (and the effort O assumes):
- B and R:
- M (review pauses) and Mo (the coordinator's waits):
- Task type:
- Prices:
- Unrecorded context:

Recomputed with the adverse value that moves the result most (<which>):

```
cost_continue =
cost_fresh    =
```

Verdict holds: <yes | yes, fragile: flips at <input> of <n> | no, changed
because <input>, a value inside its stated range or a measurement the
draft ignored>.

### Outside the formula

Optional (step 5, part 5): leave this heading out when you see no such
term. For each term: <the term>, <its value and the source (measured,
or stated by the operator)>, cost_continue <> USD and cost_fresh <> USD
with it, verdict <changed, by part 4's rule | holds, because the value
is not a measurement or not stated by the operator, or it crosses no
line>.

### Final verdict

<continue | fresh | pieces | split>, model <id>, effort <level>, pieces <n>
(<serial | parallel> as above). Exact next action: <>.

### Cost of deciding

| Row | Value | Source (measured, naming the harness report, or self-estimate) |
|---|---|---|
| Context at start | | |
| Context at end | | |
| Input tokens read | | |
| Output tokens | | |
| Wall clock | | |
| Priced | | table `pricing/<date>.json`; measured or self-estimate as the rows above |
