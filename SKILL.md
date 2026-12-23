---
name: session-dispatch
description: Decide, with arithmetic, whether to continue the current session or hand off to a fresh one, and which model class, effort level and concurrency shape the coming work should run on. Use before starting a stage of more than ten turns, at any model or effort change, after a compaction, when context passes 60 percent of the window, or when asked to plan delegation to sub-agents or sessions. Records the decision, an adversarial check and the token cost of deciding in the handoff.
---

# Session dispatch

This skill is a procedure. Follow the steps in order, write the numbers
down as you go, and do not skip a step because the answer looks obvious.
It is written so that a model one or two classes below the frontier can
run it and reach the same verdict a frontier model would, because the
verdict comes from arithmetic on stated inputs, not from judgement.
A Haiku-class or Sonnet-class model does each step as written and
escalates when a step does not fit; an Opus-class or Fable-class model
does the same arithmetic and can add a priced term (step 5, part 5).

## Standing orders

The operator's orders for each run. They hold from the call of this skill
until the last piece is merged. After a compaction, read this block again,
and `templates/dispatch-run.md` when a plan is running.

**Order 0: analyse as a panel of the best experts in the task's own
fields.** Name 3 to 5 fields that the task needs. For each, write the
largest risk, the best place to cut the work, and the test that proves the
result. Where two fields disagree on a cut, say which wins and why. Then
look for a cut that none of them proposed and that removes work or shortens
the longest chain. The pieces come from this, not from the headings of the
request.

**Order 1: the best result for the lowest cost.** Each piece runs on the
class and effort of step 3.1, on a model from the table, with the smallest
reading set that lets it work. Count the whole cost: first read, cache
writes and reads, output at that effort, and the dispatcher's turns.

**Order 2: the fastest finish, with nothing lost.** Start all pieces that
can run together in the same turn. Before the first start, write the plan
file (step 3.3) and run `node scripts/plan-check.mjs <plan>` until it exits
0. It refuses a requirement without a piece, two concurrent writers of one
file, a circular dependency, and a piece without an oracle or a save point.
A piece never waits for another piece; the dispatcher starts it when its
inputs are merged. Each piece can stop at a save point and start again from
it.

**Order 3: keep the operator informed, and ask well.** This session is the
dispatcher and the operator's one contact. Report when the plan is ready,
when a piece is done, fails or stalls, at the plan's interval, and at the
end. When a decision is the operator's, give five parts: the decision, the
blast radius, the options, the pros and cons of each, and your
recommendation with the reason. Continue all work that does not depend on
the answer.

In a session or sub-agent that runs one piece of a plan, orders 2 and 3
belong to the dispatcher: do the piece, commit at each save point, and
report to the dispatcher.

When the orders conflict: quality first (each piece passes its oracle), then
time (a faster plan may cost up to 2 times the cheapest one, step 3.2
rule 5), then cost. The guardrails of step 4 stay in force. One piece is a
correct answer when the work is one chain or is short: then nothing is
delegated, there is no plan file, and the record holds the panel's lines.

Files this skill uses, relative to its own folder:

- `pricing/<date>.json`: the price table. The newest file by name is the
  one in force. Rules in step 1.4.
- `templates/decision-record.md`: the section you fill in and paste
  into the handoff.
- `templates/handoff.md`: the handoff shape, if the project has none.
- `templates/dispatch-plan.json` and `templates/dispatch-run.md`: the plan
  file, and how to run it, for a plan with a delegated piece.
- `scripts/plan-check.mjs`: refuses a plan with a fault (step 3.3).
- `examples/2026-12-24-sessiondispatch-stage-t1-again.md`: a filled record
  under the formula of 2026-12-24, where the room of a piece and the
  coordinator's misses (Mo) change the plan, with the figures of the
  formula of 2026-12-22 beside it.
- `examples/2026-12-22-sessiondispatch-stage-t1.md`: a filled record
  under the formula of 2026-12-22, with the verdict `pieces`, the panel
  table, and the measured figures of the first piece.
- `examples/2026-12-12-sessiondispatch-stage-n2f.md`: a filled record
  under the formula of 2026-12-12, where both sides compact, with the
  figures of the formula of 2026-11-11 beside it.
- `examples/2026-11-10-sessiondispatch-stage-o6.md`: a filled record
  under the formula of 2026-11-11, at the 1-hour cache lifetime, with
  the 5-minute figures beside it.
- `examples/2026-11-02-tsunami-rebalancing-dashboard.md`: a filled
  record under the formula of 2026-11-10, with a coordinator, four
  pieces and the measured costs beside the formula's.
- `examples/2026-10-29-sessiondispatch-stage-0b.md`: a filled record
  under the formula of 2026-10-29, with a class change and the split.
- `examples/2026-10-27-fork-graft-stage-26.md`: a filled record under
  the formula of 2026-10-27.
- `scripts/dispatch.mjs`, where the copy you run has `scripts/`: the
  calculator for steps 2 and 3.3. It multiplies; you still gather the
  inputs, apply the guardrails and argue the adversarial pass.
- `models/<model id>.md`: a model note, where one exists. Step 1.4.6 says
  when to read it.

Prose rules for everything you write under this skill: Australian
English, no em-dashes, no AI-telltale vocabulary (the engineering
persona's section 14.1 lists it), numbers with their units and sources.

**Class floor (as measured on 2026-12-13).** This procedure is written for the Sonnet class and above; the history of the runs and the cause of each miss are in `eval/README.md` of the SessionDispatch repository. Each figure is the count of runs that gave the expected verdict, model and effort in `eval/results-2026-12-13.md`: formula 2026-12-12, price table `pricing/2026-12-06.json`, calculator arm, one run for each scenario. The bar is 29 of 31 on all scenarios and 9 of 10 on the ten core scenarios. Sonnet class: 30 of 31 at `medium` and 10 of 10 on the core set at `low`. Opus class: 10 of 10 on the core set at `high`. Fable class: 10 of 10 on the core set at `high`, and on the scenarios of the newest rules 4 of 4 at `xhigh` and 2 of 2 at `max` (the bars). A count of 10 of 10 bounds the rate at 72 percent or more (Wilson, 95 percent), so a core count is a screen and not a claim. Haiku class: 26 of 31 at `medium`, below the bar (27 of 31 when read by hand), with an arithmetic error in 11 of the 31 records, so where one runs this procedure keep the calculator on and have a parser check the handoff's front matter and the record's figures before anything acts on them. In a second vendor family, through the Codex harness: the Sonnet-class model at `medium` gave 7 of 10, below the bar (9 of 10 when read by hand: two records wrote "levels unknown" where the scenario's table has no effort data, and one moved a split to fresh in step 5), and the Fable-class model at `high` gave 10 of 10. Not run: the Haiku class at `low` (the class is below the bar at `medium`), and a third family through Antigravity (its harness gave no login status). The verdict `pieces` (step 2, rules 4 and 5, formula 2026-12-22) and the standing orders are newer than these runs: on 2026-12-22 `claude-sonnet-5-6` at `medium` gave 3 of 3 on the scenarios with that verdict, 4 of 4 on those of the standing orders and 10 of 10 on the core set (`eval/results-2026-12-22.md`); no other class has run them. The two corrections of formula 2026-12-24 (the room of a piece, and Mo) are newer than every run.

## 0. Should this skill run at all

Run it when any of these holds:

1. The coming stage is expected to take more than 10 turns.
2. The model class or the effort level is about to change.
3. The session has just been compacted, or the context is past 60
   percent of the window.
4. Work is about to be delegated to a sub-agent, a sub-session or
   another harness.
5. The operator asked for it, with `/session-dispatch` or in words. Then it
   always runs, for work of each size. One exception: when the whole text
   after the command is `off`, the operator ends the orders for this
   session. Say so in one line and do nothing else of this skill. After
   that, items 1 to 4 do not call the skill again in this session; only
   the operator starts it again.

Do not run it when the remaining work is under 10 turns and no other
trigger holds. Write one line in the handoff instead: "Session dispatch
not run: under 10 turns remain (estimate N), no other trigger." That
line is the whole record.

Budget for the decision: the record you write stays under 4,000 tokens
(about 16,000 characters), and the decision takes at most 10 minutes of
wall clock from the first line of step 1. When the session that
decides runs at an effort above `high`, multiply the 10 minutes by the
T factor that its model note gives for that level; where the note has
no such row, or there is no note, multiply by 2 and say so in the
record (n = 2, ledger rows F7 and F8: 2.45 and 1.72 times T at
`xhigh`). The 4,000 tokens do not scale. Reading is not capped: the
skill, the table and the templates cost what they cost, and step 6
records that cost so the operator can judge the skill's size from it.
If you pass the cap, steps 4 and 6 still run, step 5 keeps its parts 1
and 3 (the opposite verdict, and one calculator run with the input that
moves the result most), and its parts 2, 4 and 5 are cut. Part 3's
result is recorded and does not change the verdict. The verdict is then step 2's draft where you have written it, else the
default (continue the current session, keep the current model and
effort), and you record the overrun. The reason: the default exists to
be the reversible choice, and a draft that says "fresh by class"
overridden to `continue` is not reversible in the sense that matters,
because the work then runs below its class.

## 1. Gather the inputs

Write each input with its source. "Measured" means the harness
reported it; "estimated" means you applied a rule of thumb below and
say so. Never present an estimate as a measurement.

### 1.1 The session

| Input | Symbol | How to get it |
|---|---|---|
| Context window size (tokens) | W | The harness's usage report or its documentation. Claude Code desktop: the session usage tool reports `contextWindow`. |
| Compaction point (tokens) | K | The harness's usage report (`autoCompactsAtPercent` times W in Claude Code desktop). If unknown, assume 0.9 W and say so. |
| Current context (tokens) | C0 | The usage line, status line or usage tool. If the harness shows none, estimate: 1 token per 4 characters of prose, 1 per 3.5 characters of code, summed over the system prompt, tools and every message and tool result still in context. |
| Compacted already | yes or no | Whether this session has been summarised at least once. After a compaction, the "why" behind earlier decisions is partly gone. |
| Cache lifetime | ttl | `1h` or `5m`: how long the harness keeps the cache entries it writes, which sets the write price (step 1.4.3). Measured first: where the usage report or the transcript splits cache writes by lifetime (a Claude Code transcript's `cache_creation` gives `ephemeral_1h_input_tokens` and `ephemeral_5m_input_tokens`), take the lifetime that holds most write tokens. Else the harness's known default in step 7 (the Claude Code desktop app writes `1h`, measured, and `5m` in usage overage). Else `5m`, and say so. |
| Unrecorded context | list | Facts, decisions and file knowledge this session holds that are in no file on disk. List them. Each one is either written into the handoff (costing output tokens now) or lost. |

### 1.2 The work ahead

| Input | Symbol | How to get it |
|---|---|---|
| Expected turns | T | From the plan or the handoff. One turn is one model call. A stage with 20 tool calls and a final message is about 21 turns. If unsure, give a range and compute with both ends. |
| Fresh input per turn (tokens) | F | New material entering context each turn: tool results, file reads, user messages. Default 3,000 if unmeasured (n = 1, fork_graft 2026-10-11). Read-heavy stages (assessment, audit): 5,000 to 8,000 (n = 0, an estimate). |
| Output per turn (tokens) | O | Model output including reasoning. Default 1,500 (n = 1, fork_graft 2026-10-11). Writing-heavy stages: 3,000 (n = 0 for a piece, an estimate; the coordinator's 2,825 is n = 1, Tsunami 2026-11-02), where writing-heavy means matrix row 3's writing (a specification, a brief, a design note) or a new module written from a blank file; row 2 work with a stated test, a refactor and a chore take the default. The defaults were measured at high effort; at xhigh or max, reasoning is longer and billed as output, so mark O as an estimate and test a larger value in step 5. |
| Re-read set (tokens) | R | What a fresh session must read before it can work: the handoff, the files it names, the project's instruction files. Sum their sizes in tokens (characters divided by 4). |
| Handoff size (tokens) | H | What you would write to hand off. Default 2,500 for a handoff under 120 lines (n = 0, an estimate; no handoff has been priced); add the size of any unrecorded context you must write down. |
| Kept after a compaction (tokens) | S | What a compaction leaves above the baseline B: its summary and the messages it keeps. Measured first: the harness's compaction record, its context size just after compacting less B (a Claude Code transcript's compaction boundary gives `postTokens`). Default 30,000 if unmeasured: the mean of seven compactions in the Claude Code desktop app, 21,080 to 40,783 (n = 7, SessionDispatch 2026-10-29 to 2026-12-12, all on the Fable class); in another harness it is an estimate, say so. |
| Cache misses over the stage | M | Turns whose prompt is no longer in cache and is written again in full. Pauses longer than the cache lifetime ttl cause them (operator review, a long tool run): under `5m` a short pause misses, under `1h` few do. So does any change early in the prompt, and so does a model switch, which writes the whole context to the new model's cache once (measured: 160,458 tokens, 2.06 USD in six calls, Stage S6 2026-11-10). Unmeasured so far for pauses: default 0 (n = 0), say so, and in step 5 count one miss per review pause longer than ttl that you expect. |
| Rediscovery turns | L | Turns a fresh session would spend finding again the unrecorded context you choose not to write down. 0 when that list is empty. |
| Acceptance turns and re-read | Ta, Ra | For the split of step 2.1 only: the turns an acceptance session takes and what it reads (the brief, the diff, the files named). |
| Coordinating turns per piece | To | Turns the coordinating session spends after the briefs are written: starting each session, receiving its note, running the oracle on its result, merging, re-exporting, recording the outcome and talking to the operator. Count per piece: start 1, note 1, verification 3 to 10, merge 2 to 5, record 1 to 3; the floor by count is 8. Add the reports at an interval: the chain's minutes divided by the interval. Default 30 per piece, range 20 to 40 (n = 1, Tsunami 2026-11-02, an upper bound that included other work); test 40 in step 5. 0 when nobody coordinates: the operator starts the next session from a card, or this session starts it itself and ends (that one turn is already in T); say which. The fresh plan has 1 piece, the split 2 (run and acceptance), a step 3.3 plan as many as it lists. |
| Coordinator's cache misses per piece | Mo | The coordinating turns that come more than ttl after the coordinator's turn before: while a piece runs, the coordinator waits and its cache entry can expire. Count them for each piece. Under `5m`: 1, the note of the piece, plus 1 for each report at an interval. Under `1h`: 1 for each wait or operator review of more than an hour, and 0 where the waits are shorter or a report falls inside each hour. Pieces that run together share a wait, so a fraction is correct (two pieces, one wait: 0.5). Default 1 under `5m` and 0 under `1h` (measured in the Claude Code desktop app at `1h`: 0 misses in 83 waits of 5 to 60 minutes, 9 in 9 longer ones; 13 of 16 sub-agents with 10 or more calls ran longer than 5 minutes). Never more than To. |
| Coordinator and its turn sizes | Fo, Oo | The session that coordinates: this session unless the plan names another session (step 3.2, rule 7), on any model, the current one included. Its turns are writing-heavy: Fo 3,000 and Oo 3,000 unless measured (n = 1, the same stage: 6,446 tokens written and 2,825 output per call). |
| Task type | one of the rows in step 3.1 | Decides the model class. If the stage mixes types, split it into pieces and dispatch each piece. |
| Design-heavy | yes or no | Yes when the stage involves choosing between designs, cross-module changes, evaluation design, or an assessment. Guardrail 2 depends on this. |
| Irreversible or outward-facing steps | list | Pushes, deletions, releases, messages, purchases, anything that leaves the machine. Guardrail 3 depends on this. |

Measured figures for these defaults accumulate in the ledger of the SessionDispatch repository, `docs/dispatch/calibration.md`, priced from transcripts with `node scripts/session-cost.mjs`. The ledger is not part of an installed copy: in another project, put the measured row in the handoff and leave the ledger to that repository. A default moves only on that ledger and in a formula stage with its own example, never in a record.

### 1.3 Context growth

Context grows by G = F + O per turn: the fresh input and the turn's
own output both stay in context. It stays at or below K: before a turn
that would end above K, the session compacts, and its context goes back to
C_re = B + S + R (its baseline, what the compaction keeps, and the
working set read again) and grows from there. Over T turns:

```
G         = F + O                            (growth per turn)
C_end     = C0 + T * G                       (where it would end with no compaction)
crosses   = C_end > K                        (true means the continue side compacts mid-stage)
C_re      = B + S + R                        (the context after a compaction)
```

Each side starts at its own C_s: C0 to continue, B + R in a fresh
session. **The usual case: the side does not reach K.** When C_s + T * G
is not above K, it never compacts (n = 0) and its average context is

```
C_cont    = C0 + (T * G) / 2                 (when crosses is false)
C_fresh   = B + R + (T * G) / 2              (when B + R + T * G is not above K)
```

**A side that passes K** compacts n times. Run the calculator, which
prices it turn by turn and prints n and the average for each side
(`n_cont`, `C_cont`, `n_fresh`, `C_fresh`). By hand, this gives the
same figures:

```
a         = floor((K - C_s) / G), at least 0       (turns before the first compaction)
b         = floor((K - C_re) / G), at least 1      (turns between two compactions)
n         = ceil((T - a) / b)                      (compactions)
l         = T - a - (n - 1) * b                    (turns after the last one)
C_avg     = (a * (C_s + a * G / 2) + (n - 1) * b * (C_re + b * G / 2)
             + l * (C_re + l * G / 2)) / T          (C_cont or C_fresh)
```

When C_re + G is above K, b is 1: the session compacts before every
turn once it reaches K, each of those turns ends above K (at C_re + G,
which must still fit in W), and the stage does not fit the window. Split
it into pieces with a smaller R (step 3.3); the calculator prints a
warning. K is never above W, and the calculator refuses inputs where
C_re + G passes W on a side that compacts.

**A piece keeps room below K.** A session of exactly `a` turns ends at K
with nothing left, and T does not count the turn that writes its handoff.
So a stage that is cut into pieces (step 2, rule 4) keeps E free in each:

```
E         = the larger of G and H                  (one more turn, or the handoff)
a_p       = floor((K - B - R - E) / G), at least 0 (the most turns one piece holds)
```

Where H is not above G, a_p is one less than a fresh session's `a`. E is
room and not work: it has no price.

Some harnesses drop earlier reasoning from the context; there growth is
nearer F plus the visible output. Without a measurement, keep G = F + O
and say so.

B is the fresh session's baseline: system prompt, tool definitions,
project instruction files and skills, before any work. Measure it
once per harness and project and record it; in Claude Code desktop it
is the usage tool's total minus its "Messages" category. If
unmeasured, use 25,000 and say so.

### 1.4 The price table

1. Open the newest `pricing/<date>.json` by filename.
2. Check the age of each family you need: today minus that family's
   `fetched`, the day its figures were read. A family more than
   `max_age_days` (14) days past its `fetched` is stale; `table_date`
   only names the file. If a model you need is in a stale family, stop.
   Do not compute from it. Tell the operator the figures are stale,
   name the refresh steps (first `node scripts/pricing-pull.mjs`, which
   copies the newest table from the public repository, where exit 3
   means that no newer table exists; then `node
   scripts/pricing-new.mjs`), and take the default (continue, same
   model, same effort) with the staleness
   recorded. The reason: a verdict from a stale price is a guess
   dressed as arithmetic. The calculator also refuses a table that
   breaks a rule of the table (exit 1, each fault named), such as a
   `max_age_days` above 14: correct the field, never the rule.
3. Find the rows for the model you are on and the models you are
   considering. Each row carries `input`, `output`, `cache_read`,
   `cache_write` (the 5-minute write) and, where the vendor sells one,
   `cache_write_1h` (the 1-hour write), in USD per million tokens, and a
   `class` (haiku, sonnet, opus, fable, or null). The write price is
   `cache_write_1h` when ttl is `1h` and `cache_write` when it is `5m`.
4. If any price you need is `null`, or ttl is `1h` and the row has no
   `cache_write_1h`, stop and offer the operator two
   choices, in one message: (a) give the figure now, or (b) authorise a
   live assessment: you fetch the vendor's pricing page named in the
   row's `source`, write a new `pricing/<today>.json` with the figure
   and the fetch date, run `node scripts/check-pricing.mjs` to validate the installed price table, and, if the
   operator also says so, commit it on a branch and open a pull request
   against the project's origin. Never fill a null from memory. Until
   the null is filled, compute what you can and mark the verdict as
   "incomplete: price of <model> unknown". Where the table cannot give
   you the target model (no row for the family, or no priced row in the
   class), write the target as null with that reason; guardrail 4
   forbids naming one from memory.
5. Where a table lists a long-context tier (a higher price when the
   whole prompt exceeds a threshold), use the higher price for every
   turn whose context exceeds the threshold, and only for those. An
   average context cannot do this: price turn by turn, with turn t
   reading C_start + (t - 1/2) * G, where C_start is C_re after a
   compaction (step 1.3). The calculator does; by hand, split the
   stage at the turn where the context passes the threshold.
6. Look for `models/<model id>.md` for the model you are on, for each
   piece's model and for the coordinator's model. Where the file exists,
   read it now and apply it, for that model only. It can restate inputs
   of step 1.2. It changes the effort cell or a raise of step 3.1 only
   where its section 1 says so in words; `effort_start` in its front
   matter is the level to start from when no raise applies, and never
   cancels one. Where the note's text differs from this text, the note is
   in force. No file, no change. Name each note you applied in the record.

Never pick a model by name from memory. Pick a class from step 3, then
the model the table lists for that class in the family the harness
runs.

## 2. Step A: continue or hand off

Do step 3.1 first: it names the class the work needs (the target).
Then price each side at the model that would run it:

- `continue` at the model this session runs on. A session never
  changes its own class (guardrail 8), so continuing means the current
  model does the work.
- `fresh` at the target class's model from the table. The handoff H is
  written by this session, so it is priced at the current model's
  output rate, and the coordinator's turns (`cost_coord`, To for one
  piece) at the coordinator's model.

If the target class is above the current one, continuing would run the
work below its class: the verdict is fresh, by class. Compute both
sides anyway; the record shows the money. Under 10 turns, fresh by
class means a sub-agent of the target class with the brief in the
message, not a fresh session (guardrail 1).

**Run the calculator where you have it.** With the inputs of step 1 in
a JSON file (keys as the symbols; `--help` lists them) or as flags:

```
node scripts/dispatch.mjs --json inputs.json
node scripts/dispatch.mjs --current <model id> --target <class> --W .. --K .. --C0 .. --T .. --F .. --O .. --B .. --R .. --H .. --To .. --Mo .. --coordinator this --ttl 1h --compacted no
```

`--coordinator this` (the default) is this session; `--coordinator <id
or class>` is another session on that model, the current model included.

It reads the table in force, refuses a stale table or a null price as
step 1.4 says (exit 2 and 3), and prints the block below filled in,
with T*, the split, `cost_coord` per plan and the cost per piece. Paste
its block into the record. Without it, compute by hand:

```
G             = F + O
cost_continue = T * C_cont * p_cache_read          (cache reads)
              + T * G      * p_cache_write         (new context written to cache)
              + T * O      * p_output              (output, reasoning included)
              + M * C_cont * (p_cache_write - p_cache_read)   (cache misses)
              + n_cont * penalty_compaction
              all at the current model's prices

cost_fresh    = H * p_output[current]              (writing the handoff, in this session)
              + (B + R) * p_cache_write            (the fresh session's first read)
              + T * C_fresh * p_cache_read
              + T * G       * p_cache_write
              + T * O       * p_output
              + M * C_fresh * (p_cache_write - p_cache_read)
              + n_fresh * penalty_compaction
              + penalty_loss
              + cost_coord for 1 piece
              at the target model's prices, except H and cost_coord

cost_coord    = To * pieces turns at the coordinator's model, Go = Fo + Oo:
                this session:    from C0 + H, the continue side's terms
                                 (reads, Go * p_cache_write, Oo * p_output),
                                 Mo * pieces misses, each its average context
                                 * (p_cache_write - p_cache_read),
                                 penalty_compaction for each compaction (step 1.3 with C_s = C0 + H
                                 and growth Go)
                another session: (B + H) * p_cache_write, then the same
                                 terms from B + H, on its model (the
                                 current model or another)
```

Prices are per token here (the table's figure divided by one million).
`p_cache_write` is the write price at the cache lifetime ttl (step 1.1):
the row's `cache_write_1h` under `1h`, its `cache_write` under `5m`. It
prices every write term: the first read, the growth, the misses, the
compaction penalty and `cost_coord`. Where the 1-hour write is the
dearer figure, `1h` weighs the fresh side's first read more and moves
T* out, and it makes misses from pauses rarer (M in step 1.2).

`cost_coord` prices the session that stays alive after the briefs are
written to start the sessions, receive their notes, verify, merge and
record. It belongs to every plan that has a coordinator (fresh 1 piece,
the split 2, step 3.3 every piece) and never to the continue side,
where T already counts every turn. It is 0 when To is 0. With no miss,
its largest part is output at the coordinator's rate, so the coordinator's
class moves it more than its context does. One miss writes the whole
context again and can cost more than all its turns: a report inside each
ttl (step 1.2, Mo) is the cheaper choice at `1h`. The calculator prints the same
turns on the sonnet-class model as a fresh session beside it, which is
what step 3.2's rule 7 would save.

Every token that grows the context is written to cache once, the turn
after it appears, so the write term is T * G: the output is written as
well as the fresh input.

Cache misses: a miss writes the whole context again at the cache-write
rate instead of reading it at the cache-read rate. It costs more on the
larger context, so a stage with review pauses favours fresh more than
the other terms show. M is the number of misses over the stage, the
same on both sides, default 0 until measured.

`penalty_compaction`: the cost of one compaction. After it the session
writes again what it keeps and the working set it reads again,
`(S + R) * p_cache_write`, and spends the output needed to
re-establish state, `H * p_output`, at that side's model's prices and
at base rates (no long-context tier). A side pays it once for each
compaction: n_cont times to continue, n_fresh times in a fresh session,
and a coordinator, an acceptance session or a piece on its own working
set (C_re = B + S + its R, Ra for an acceptance; a piece's own B). If
the stage is design-heavy and `crosses` is true, guardrail 2 applies
and the arithmetic is moot: the verdict is "fresh", or "pieces" where
n_fresh is 1 or more (rule 4 below).

`penalty_loss`: the unrecorded context you choose not to write into the
handoff. Price it as L turns at the fresh session's average:
`L * (C_fresh * p_cache_read + G * p_cache_write + O * p_output)`. If you
cannot name the items, L is 0 and you say that the list is empty.

The fresh side omits two small terms: the handoff turn's own context read at the current model, and the turns the fresh session spends reading R in. Measured on three records (acceptance of Stage O1, finding F1-1) they are 2 to 11 percent of the smaller side. A `fresh` verdict by cost whose margin is inside that range is fragile: write it so in step 5 and keep it.

**Short path: the break-even.** When the model does not change, there is
no long-context tier in play, neither side reaches K (`crosses` is
false and B + R + T * G is not above K), the session has not
compacted and L is 0, the growth terms cancel (C_cont - C_fresh = C0 -
B - R) and fresh pays off on cost only after

```
T* = (H * p_output + (B + R) * p_cache_write + cost_coord) / ((C0 - B - R) * p_cache_read)
```

turns (`cost_coord` for the fresh plan's one piece; it does not grow
with T). With misses, replace p_cache_read in the divisor by p_cache_read
+ (M / T) * (p_cache_write - p_cache_read). If C0 is not above B + R,
fresh never pays off on cost. If T is under T*, write "Draft verdict:
continue, by break-even, T <n> under T* <n>" and go to step 3; Step A
is settled in one line. Otherwise compute both sides in full.

`cost_pieces`: only where n_fresh is 1 or more. It prices the stage as
n_p fresh sessions that each end at or below K - E (rule 4 below), so no
session pays penalty_compaction. The calculator prints it. By hand, with
a_p of step 1.3, the turns that fit in one piece at the stage's R:

```
n_p         = ceil(T / a_p)                        (pieces, as equal as whole turns allow)
C_piece     = B + R + (T / n_p) * G / 2
cost_pieces = H * p_output[current] + (n_p - 1) * H * p_output   (one handoff for each piece)
            + n_p * (B + R) * p_cache_write                      (one first read for each piece)
            + the T, M and L terms of cost_fresh, with C_piece for C_fresh
            + cost_coord for n_p pieces
```

Verdict rule:

1. If the target class is above the current one, fresh wins, by class.
2. If one cost is lower by more than 10 percent of the smaller, that
   side wins on cost. `cost_fresh` includes its `cost_coord`.
3. If the costs are within 10 percent, the quality terms decide: this
   session loses if it has compacted once or `crosses` is true (the
   continue side reaches K); otherwise
   continue, because a handoff is work and a fresh session starts
   colder.
4. Where rules 1 to 3 or guardrail 2 give fresh and n_fresh is 1 or
   more, the verdict is `pieces`, by the same reason: split the stage
   into pieces that each end at or below K. One fresh session would reach
   K too, and this skill at its start would say fresh again, with no end.
   A verdict of continue stays, whatever n_fresh is.
   - A piece of T_i turns that reads R_i has its room when
     B + R_i + T_i * G + E is not above K. At the stage's R a piece holds
     at most a_p turns, so there are n_p pieces. A piece with a smaller R_i
     can hold more turns; where a_p is 0, only a smaller R_i can help.
   - n_fresh of 1 or more starts this rule, not the room: one fresh
     session that ends between K - E and K stays one session. The
     calculator names it. Record that verdict as fragile, because one more
     turn than T compacts it.
   - By cost, the pieces must win themselves: where cost_pieces is not
     below cost_continue by more than 10 percent of the smaller, the
     quality terms of rule 3 decide between pieces and continue.
   - The session of a piece takes its decision from the plan and does not
     run this skill at its start. If its context later passes 60 percent of
     the window, it runs the skill on that piece, not on the stage. The
     piece does not reach K, so the verdict there is continue.
5. Where no split helps, the stage runs whole, in one session. There are
   three cases:
   - No turn fits: B + R_i + G + E is above K at the smallest R_i that a
     piece can have. C_re + G above K is not this case, because a piece
     never compacts.
   - The pieces have fewer than 10 turns each at the smallest R_i, and
     guardrail 2 does not apply: guardrail 1 refuses such handoffs.
   - The stage is one piece: no point inside it leaves a consistent tree,
     an oracle that can run, and a rest that a handoff can carry.

   A fresh session then reaches K too, so `crosses` counts against
   neither side. Read rules 1 to 3 again with it as false: within 10
   percent, fresh only when this session has compacted, else continue.
   Write "one piece, <n> compactions accepted, because <case>" in the
   record and in the handoff; the session that runs the stage does not
   hand it off again because of K. Two stages must not run
   whole on this rule: a design-heavy one that would compact (guardrail 2)
   and one where C_re + G is above K (it compacts before every turn). For
   these, stop and give the operator the five-line escalation (the
   persona's section 3.4) with three options: a smaller stage or R, a
   model or harness with a larger window, or a yes to the compactions.
6. Write the verdict as: "Draft verdict: <continue | fresh | pieces>, by
   <class | cost | quality | break-even>, margin <amount and percent of
   the smaller>." The margin is always cost_continue against cost_fresh.

Records that name the formula of 2026-12-22 (those dated 2026-12-22 and
2026-12-23, before Stage T2) used no room and no Mo: a piece held `a`
turns and could end at K, and cost_coord had no misses. `node
scripts/dispatch.mjs --formula 2026-12-22` reproduces them.
Records that name the formula of 2026-12-12 (those dated 2026-12-12 to
2026-12-22, before Stage T1) used the same costs without rules 4 and 5: a
fresh side that also compacts got "fresh". `node scripts/dispatch.mjs
--formula 2026-12-12` reproduces them.
Records that name the formula of 2026-11-11 (those dated 2026-11-11 to
2026-12-12, before Stage N2f) used those costs without
compactions: the context grows as C0 + T * G with no limit, C_cont and
C_fresh are always the usual case's figures of step 1.3, and only the
continue side and a coordinator that cross K pay penalty_compaction,
once, as `R * p_cache_write + H * p_output`. `node scripts/dispatch.mjs
--formula 2026-11-11` reproduces them.
Records dated 2026-11-10 used the formula of 2026-11-10: every write at
`cache_write`, the 5-minute figure, whatever lifetime the harness wrote,
and a coordinator named by the current model's id was this session.
`node scripts/dispatch.mjs --formula 2026-11-10` reproduces them.
Records dated before 2026-11-10 used the formula of 2026-10-29:
everything above without `cost_coord` (To counts as 0). `node
scripts/dispatch.mjs --formula 2026-10-29` reproduces them. Records
dated before 2026-10-29 used the formula of 2026-10-27: growth F, no
miss term, and every fresh-side price, H included, at the target model.
`node scripts/dispatch.mjs --formula 2026-10-27` reproduces them.

### 2.1 The split comparison

When the target class is Opus or Fable, price a third plan beside
`fresh`: this session writes a brief, a fresh Sonnet-class session runs
the stage, and a fresh Opus-class session accepts it (one class above
the author, matrix row 4).

```
cost_split = H * p_output[current]                     (the brief)
           + the fresh side's terms at the sonnet model, without H
           + (B + Ra) * p_cache_write + Ta turns from B + Ra at the opus model
           + cost_coord for 2 pieces                   (step 2, at the coordinator)
```

The acceptance session is priced without cache misses: M applies to the
run, not to the Ta turns. The split has two sessions to start, receive
and verify, so it pays the coordinator twice what fresh does: a split
that saves less than the extra To turns cost is not cheaper. If the run includes an irreversible or
outward-facing step, the brief carries guardrail 3's approval line.

The split is an option only when the brief can carry a contract, the
oracle and an observable definition of done, so that the run becomes
matrix row 1 or 2 work (the persona's section 3.5). If it cannot, the
split is a figure in the record that shows what a sharper brief would
save, not a plan. When it is an option and is cheaper than fresh by
more than 10 percent, it is the plan for step 3, with three pieces.
Where the verdict is `pieces`, price this split for one piece (its T and
R), not for the stage: its run would reach K as the fresh side does.

Time: a handoff costs about 10 minutes to write and commit and about 5
minutes for the new session to read. Add this to the fresh side's
time projection. If the operator has to click to start the new session,
say so.

## 3. Step B: model, effort and concurrency

### 3.1 The matrix

Classes map by capability tier across providers, not by name. The price
table's `class` field says which tier each model is. If a family has no
model in the needed class, use the next class up, never down.

| Task type | Class | Effort | Why |
|---|---|---|---|
| Mechanical, fully specified text or script chores: apply a reviewed diff, rename, format, fixture cleanup, doc drift, run a checklist with the harness as oracle | Haiku | medium | The spec is the intelligence; the model executes. Where the table gives the haiku model a long-context tier and B is near its threshold (Claude Code desktop, with its tools loaded), nearly every turn pays the tier: price the stage at the tier, which narrows Haiku's advantage over Sonnet, and say so. |
| Scoped module work with a stated test: one feature inside one module, a test suite, a refactor within a module, first-pass review | Sonnet | medium; high when the module touches auth, payments, storage formats or a public interface | The workhorse tier; the test is the oracle. |
| Cross-module merges, evaluation design, specification of ambiguous work, diagnosis of intermittent failures, writing briefs a lower class executes | Opus | high | Long-horizon coherence and self-critique are the job. |
| Adversarial acceptance of another agent's work | one class above the author; Fable when the author is Opus; the top class when the author is the top class | high; xhigh when the author is the top class (the acceptor shares the class, so effort is the only lever left) or when the accepted change is a release or a merge | A reviewer at the author's class shares the author's blind spots. This row is the one effort rule for acceptance; guardrail 6 points here. |
| Whole-project assessments, roadmaps, cost models, the tiering decision itself | Fable (the top class available) | high | Mistakes here are copied into every later stage. |
| Coordinating a dispatched chain whose briefs name their oracles: start, receive, verify, merge, record | Sonnet | medium; high when it merges into the main branch or releases (the raise rule below). Merging a piece's branch into the stage branch after its oracle passes is this row's own work and raises nothing | The oracle is the intelligence; a session that only reads an exit code and merges a branch pays for class it does not use. Below Opus, a coordinator that pushes or releases carries guardrail 3's approval step in its brief. Escalate on a failed verification the oracle cannot explain. |

The Effort column and the rules below give a step of this skill (low,
medium, high, xhigh, max). The level the model runs at is the one its
row's `effort.map` in the price table gives for that step: write that
level in the brief, the handoff's front matter and the plan table (the
calculator prints it in its Step B table). Where the row's `effort` is
null, write "levels unknown for <model id>"; the harness default
applies. When a raise gives the same level as before, the effort lever
is used up (the calculator prints "lever used up"), and the ladder below
gives the next lever. When the harness cannot set the level (its adapter
says so) and its default for the model is below the step, the piece
goes to the next class up or to a harness that can set the level.

Raise effort one step when any of these holds: the stage contains an
irreversible or outward-facing step; the change touches security,
credentials or money; the stage is a merge or a release.

When the oracle or the acceptance says that a stage failed on
reasoning rather than on a typo, use the levers in this order for the
next attempt, and record each one:

1. Price two levers with the calculator: (a) the same model one step
   up, at the level that its row's `effort.map` gives for that step,
   with O and T from its model note's row for that level, or O times
   1.6 where the note has no such row (n = 1, ledger row F10); (b) the
   next class up at the same step. Take the cheaper lever first; the
   other is the second lever. Lever (a) stops at `xhigh`, and it is not
   a lever where the map gives the same level as before.
2. At the top class: `max`, after a failure at `xhigh` or at the
   highest level below `max` that the map gives.
3. The operator, with the five-line escalation (the persona's section
   3.4).

Each run above `high` is a measured arm: the record gives the cost and
the oracle's result at both levels, and the measured row goes into the
handoff (in the SessionDispatch repository, into the ledger too, step
1.2).

Lower effort one step when all of these hold: the work is repeatable;
a test or a check script covers it; a failure is cheap to detect and
to redo. Never lower below medium for anything that writes to a
repository.

Never raise the class because the budget allows it. Raise it on a
measured failure or an escalation trigger (the persona's section 3.3).

### 3.2 Concurrency

Fill the panel table of the record first (order 0): the pieces come from
it. Under it, write where two fields disagree, which one wins and why, and
the cut that none of them proposed, or "none found" with what you tried.
Like the plan file, the panel does not count against the 10 minutes or
the 4,000 tokens.

1. Steps that share none of a gate, a file set or a branch run at the
   same time, as parallel sub-agents in this session or as separate
   sessions: start all of them in one turn. The same pieces cost the
   same in parallel as in series, because each has its own first read
   either way.
2. Steps that share any of those run in series, in the order the
   dependency dictates. Two writers never touch the same files, and never
   share one checkout: in a repository each piece that writes has its own
   worktree.
3. Every delegated piece names its oracle: the test command, the check
   script, or the observable artefact that proves it done. No oracle,
   no delegation; write the oracle first.
4. A delegated brief is self-contained: the goal, the decisions already
   made, the files that matter with spans, the oracle, the definition
   of done, the prose rules, and what to do when blocked (the five-line
   escalation of the persona's section 3.4). The receiving model reads
   nothing else, so if the brief would mostly retell this session, the
   work is not ready to delegate. Give the brief the shape for the class
   that receives it:
   - Haiku class: numbered steps, one action in each step, the exact
     commands, and the output format with an example. No choice stays
     open.
   - Sonnet class: the scope, the checklist, and the test that is the
     oracle.
   - Opus class and above: the goal, the constraints, the oracle and
     the definition of done. The method stays open. No token budget
     and no turn budget as an instruction.
   - Each brief says: "The projection is for the operator. It is not a
     limit for you." When the turns pass 2 times T, the receiving
     session writes one line with the cause and continues, unless an
     escalation trigger is true. A brief for a piece below `high` also
     says: finish the whole task, work through usual errors, and stop
     only for a deliberate blocker.
5. Time to results is the longest serial chain, not the sum. State the
   chain in turns, and cut that chain first. Each cut costs a first read
   and To more turns, so price two plans, each with its `cost_coord`: the
   cheapest one, and the one with the shortest chain. Take the shortest
   chain when it costs up to 2 times the cheapest plan (the operator's
   limit, 2026-12-22). Above that, take the fastest plan inside the limit,
   and offer the faster one to the operator with both figures. A cut that
   does not shorten the chain is made only when it lowers the cost. This
   chooses the plan of step 3; it does not change the verdict of step 2.
6. Sub-agents in the same session are started by this session with
   their model and effort set. A fresh session gets them from whoever
   starts it: where the harness lets a session start one with both set
   (step 7), at or below this session's own; otherwise, or above that,
   the operator picks. Either way the handoff states the model id and
   the effort on its first lines.
7. The session that ran this skill is the dispatcher (order 3): it starts
   the pieces, stays until the last one is merged, and reports. Its turns
   are priced at its own model, so it keeps them few: it does no piece's
   work, reads results and not transcripts, and lets the oracle and
   `plan-check.mjs --progress` do the checking. When the operator says who
   coordinates, or that this session ends after the briefs, that is the
   plan. When its class is above the coordinator row of step 3.1 and the
   operator offers a coordinating session of that row's class, price both
   (step 2) and take the offer when it saves more than 10 percent of the
   plan; that session is then the dispatcher and these orders are its
   orders. In the Claude Code desktop app a session started by another
   session cannot start sessions (verified 2026-10-29), and a session
   starts only models at or below its own class. The plan names the
   dispatcher, its class and To.

### 3.3 Write the plan

For each piece: name, class and model id from the table, effort,
oracle, serial or parallel, and its cost as a fresh session by the step
2 formula (first read of B + R, then T turns, with a compaction
penalty for each time it reaches K) with that piece's T, F, O and R. A sub-agent's B is its own baseline, usually smaller than a
session's; state it. A sub-agent's cache lifetime can differ from its
session's (step 7); the calculator prices every piece at the record's
ttl, so where a piece's own lifetime differs, give its figure at that
lifetime beside it and say which the plan total uses. The calculator prices pieces given as `pieces` in
its JSON input. Name the coordinator (step 3.2, rule 7). The stage cost
is the sum of the pieces plus `cost_coord` for To times the number of
pieces at the coordinator's model; with To 0, the pieces alone. Add the
time projection: the serial chain's wall clock plus the operator's
review time, stated separately.

When a piece is delegated, write the plan file from
`templates/dispatch-plan.json`, run `node scripts/plan-check.mjs <plan>`,
and correct it until it exits 0. Then read `templates/dispatch-run.md` and
run the plan by it. The plan file is work product: it does not count
against the record's 4,000 tokens or the 10 minutes of step 0. A plan of
one delegated piece needs the file also, a sub-agent of guardrail 1
included, because the piece needs its oracle, its branch and its save
points. Only an agent that only reads needs none. A verdict of `pieces` (step 2, rule 4) is run the same way: cut
where order 0 says, each piece at or below K - E (step 1.3), in parallel
where the cuts are independent. The calculator names each piece of its
`pieces` input that has less room.

## 4. Guardrails

These are hard stops. A verdict that breaks one is wrong whatever the
arithmetic says.

1. Never hand off to a fresh session for work under 10 turns at the
   same class. Writing and reading the handoff costs more than the
   work. Work under 10 turns that needs a higher class (step 2, rule 1)
   goes to a sub-agent of that class with the brief in the message, not
   to a fresh session: running work below its class is the error the
   matrix exists to prevent, and the sub-agent avoids it at no cost.
2. Never continue a design-heavy stage across a compaction. If the
   stage is design-heavy and `crosses` is true, or the session has
   compacted already, the verdict is "fresh", or "pieces" where n_fresh
   is 1 or more (step 2, rule 4): a fresh session that also compacts
   breaks this rule too. Where no split helps, the operator decides
   (step 2, rule 5).
3. Never give an irreversible or outward-facing step (push, delete,
   release, purchase, message, anything that leaves the machine) to a
   class below Opus without a human approval step written into the
   brief, and never to any class without naming the approval step.
4. Never pick a model by name from memory. The class comes from step
   3.1 and the model from the price table in force.
5. Never compute from figures more than `max_age_days` past their
   family's `fetched` date, and never fill a null price from memory
   (step 1.4).
6. Acceptance runs at the class and effort of matrix row 4 (step 3.1),
   in a fresh session.
7. The record is capped at 4,000 tokens and the decision at 10 minutes,
   scaled for an effort above `high` (step 0); reading is measured in
   step 6, never capped. Past the cap, steps 4 and 6 still run, step 5
   keeps parts 1 and 3 and cuts the rest, and the verdict is step 2's
   draft where it was written, else the default. Record the overrun.
8. A model never changes its own class or effort mid-session and never
   assesses its own class. The harness states it; a session that finds
   its model or effort differs from the handoff's front matter stops
   and names the value to pick.

Order, when two guardrails give different answers: guardrails 5 and 8
(nothing to compute from, the wrong class) come first, then 2, 3 and 6
(quality, approval, acceptance), then 1 and 7 (the cost of handing off
and of deciding). A cost rule never overrides a quality rule. So a
design-heavy stage under 10 turns in a compacted session goes fresh
(guardrail 2 over 1): the loss after a compaction is the "why", which no
number of turns recovers.

## 5. Step D: the adversarial pass

After the draft verdict and the draft plan, argue the other side in
writing, in the record, under the heading "Adversarial pass". The pass
has five parts and takes no more than a third of the decision budget.
Past the cap (step 0), parts 1 and 3 still run and parts 2, 4 and 5
are cut.

1. **The opposite verdict, argued.** Two to five sentences making the
   best case for the choice you did not make.
2. **Each input, the way it could be wrong.** One line per input from
   step 1: context estimate (measured or guessed; what if it is 30
   percent off), turn count (what if it doubles), task type (is the
   stage really mechanical, or does it hide a design choice), prices
   (table age, long-context tier applied or not), the re-read set
   (what did you leave out), cache misses (how many review pauses the
   stage will have, and how many waits longer than ttl the coordinator
   will have), the loss list (what else is unrecorded).
3. **Recompute with the adverse values.** Flip the input that moves the
   result most and recompute step 2. State whether the verdict holds.
4. **Change the verdict only on arithmetic from a value someone claims
   is true.** The adverse recompute changes the verdict only when the
   adverse value is inside the range the input was stated with (step
   1.2 asks for T as a range when unsure) or is a measurement the draft
   ignored, and the recomputation crosses the 10 percent line or a
   guardrail; then change it and say which input did it. A doubled T or
   a C0 30 percent off is a stress test: a verdict that flips under it
   (in practice a band verdict) is recorded as "fragile: flips at T of
   n or more" (or the input and value that flip it) and kept.
   The range that step 1.2 or a model note prints beside a figure (To 20
   to 40, for example) is the spread of other stages and not a stated
   range: a value from it is a stress test too. It becomes a stated range
   only when your Inputs table gives it, before the draft, with the reason
   that this stage can reach it.
   Preference, confidence or tidiness never change the verdict, and
   neither does an input nobody claims is true. Both passes stay in the
   record.
5. **A term the formula does not have.** If you see a cost or a risk
   that no input of step 1 carries, write it in the record under
   "Outside the formula": the term, its value with the source, and the
   two sides computed again with it. The term changes the verdict only
   under part 4's rule: its value is a measurement or the operator
   states it, and the recomputation crosses the 10 percent line or a
   guardrail. If not, the verdict stays and the line stays. In the
   SessionDispatch repository the line also goes to the ledger, as a
   candidate for a formula stage. A Haiku-class or Sonnet-class model
   that cannot price the term writes the five-line escalation (the
   persona's section 3.4) and keeps the draft.

## 6. Step E: record the decision and its cost

Fill `templates/decision-record.md` and paste it into the handoff
under the heading "Session dispatch decision". Where the project has
no handoff convention, write the record on its own to
`docs/dispatch/YYYY-MM-DD-<slug>.md`.

The cost of deciding is a six-row table in the record. Where the
harness reports the decision's usage (a usage tool, a sub-agent's token
total, a CLI's cost line), each row carries the measured figure and
names its source; a figure you estimated yourself is marked
"self-estimate".

| Row | How to fill it |
|---|---|
| Context at start | The usage figure when you began step 1. Source: usage tool, status line, or self-estimate. |
| Context at end | The usage figure after step 5. |
| Input tokens read | Everything you read for the decision: table, templates, files sized for R. Usually the difference of the two rows above, less your output. |
| Output tokens | What you wrote: the record, the adversarial pass, the handoff lines. From the harness's usage reporting where it has one; else characters divided by 4, marked as a self-estimate. The record's own size (characters divided by 4) is the figure guardrail 7 caps. |
| Wall clock | Minutes from the first line of step 1 to the end of the record, from timestamps where the harness gives them. |
| Priced | Input at the write price for the lifetime ttl (step 1.4.3) plus output at the output rate for the model that decided, from the table in force, with the table date. |

The operator reads this row over time to judge whether the procedure
pays for itself. A decision that costs more than the stage it dispatches
is a signal to skip the skill for stages of that size; say so when you
see it.

## 7. Where the numbers come from, per harness

Verified entries are marked; the rest name the documented place and
are to be checked on first use in that harness and corrected here.

| Harness | Context and usage | Compaction point | Cache lifetime ttl | Delegation |
|---|---|---|---|---|
| Claude Code (desktop app) | Session usage tool: `tokensUsed`, `contextWindow`, `autoCompactsAtPercent`, categories (verified 2026-10-27) | From the same tool | `1h`: 1,526,208 of 1,526,208 write tokens in five transcripts, 2026-10-29 to 2026-11-10 (measured); `5m` in usage overage. Sub-agents of the `Agent` tool write `5m`: 0 of 402,343 write tokens in four sub-agents, 2026-11-10 (measured) | `Agent` tool with `model` and `effort`; a fresh session by the app's session tools (`start_session`) with its model and effort set, at or below this session's own; a higher class or effort is the operator's pick in the model menu (verified 2026-10-29). A session that another session started cannot start sessions |
| Claude Code (CLI) | `/context` and the status line | Auto-compact announced in the transcript | Unknown: read the transcript's `cache_creation` split; else `5m` and say so | `Agent` tool; new terminal session |
| Codex | `/status` shows context used | Documented auto-compaction near the window limit; check `/status` | Unknown: `5m` and say so | Sub-agents where the build offers them; otherwise a new thread with the handoff |
| OpenCode | Token count in the session header | Documented compaction on overflow; check the session header | Unknown: `5m` and say so | Sub-agents by `@` mention or a new session |
| Cline | The context window bar in the task header | Cline truncates by its own rule; treat the bar at 80 percent as K | Unknown: `5m` and say so | New task with the handoff |
| Gemini CLI and Antigravity | `/stats` | Documented compression near the limit | Unknown: `5m` and say so | New session with the handoff |
| Z-Code, Kimi Code, DeepSeek harness | Their status line, else estimate from characters | Unknown: assume 0.9 W and say so | Unknown: `5m` and say so | New session with the handoff |

When a harness reports nothing, estimate C0 from characters (step 1.1)
and mark every figure that depends on it as an estimate.
