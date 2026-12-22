# Running a dispatched plan

Read this when a plan has a delegated piece (`SKILL.md` step 3.3). The
session that ran the skill, or the one that step 3.2 rule 7 names, is the
dispatcher. It alone writes the plan
file, starts pieces, merges and talks to the operator.

## 1. Before the first start

1. Copy `templates/dispatch-plan.json` to
   `docs/dispatch/YYYY-MM-DD-<slug>.plan.json` (or the project's own place)
   and fill it. Take the requirements from the operator's words, one id for
   each thing asked, before you write the pieces.
2. Run `node scripts/plan-check.mjs <plan>` (`scripts/` of this skill's
   folder). Correct each fault. Start nothing until it exits 0. Without
   Node, check by hand: each requirement has a piece, no cycle in `needs`,
   no file in two pieces that can run together, an oracle and a save point
   in each piece.
3. Commit the plan and everything the pieces must see. A new worktree can
   start from the remote default branch and not from your last commit (the
   Claude Code default): create the piece's branch from the integration
   branch yourself, or tell the piece which commit it must find first.
4. Tell the operator: the pieces, what runs together, the longest chain,
   the cost and the time.

## 2. The brief

The shape by class is in `SKILL.md` step 3.2 rule 4. Each brief also has
these lines.

```
Dispatch: <path of the plan> piece <id>
Branch: <branch>, from <commit>. You are its only writer.
Write only: <the paths of `writes`>. If you need another file, stop and say so.
Oracle: <command>. Done means that it passes and the work is committed.
Save points: <list>. Commit at each one, never a broken tree, and end the message with:
  Dispatch-Piece: <id>
  Dispatch-State: running | done | blocked
  Dispatch-Next: <the next action, one line>
Do not merge or push. Take no step that leaves the machine, except <the
step that the plan's `approval` for this piece names, or "none">.
Do not wait for another piece. If you are blocked, commit, then give five
lines: task, tried, evidence, hypothesis, the decision you need.
Final message: result, oracle output with counts, commits, what is not done.
```

A piece without a Git repository writes only in its own output folder and
keeps `<id>.status.json` there: write a temporary file, then rename it.

Keep long waits out of a piece. A sub-agent's cache entry can live for 5
minutes only (`SKILL.md` step 7); after a longer wait the next call writes
its whole context again. Measured in one piece: 3 such misses, about 5.1 of
10.43 USD. So the piece runs the tests of its own files, in short commands,
and the dispatcher runs the long suite after the merge. For the same reason
a question to an agent that ended long ago can cost more than a new agent
with a short brief.

## 3. Start

Start every piece that `--ready` lists, in one turn, with its model and
effort set. Mark each `running` in the plan before the start. When a piece
is done and merged, mark it `done`, run `--ready` again and start what it
lists.

## 4. Watch

- The harness tells you when a piece ends. Between those notes do not read
  a piece's transcript and do not poll: each look is a paid turn.
- Where the harness has a timer, set one for the report interval of the
  plan (15 minutes unless the operator says another). Where it has none, a
  stall is found only when you next run; tell the operator so in the first
  report.
- `node scripts/plan-check.mjs <plan> --progress` gives the state of all
  pieces in one call.

## 5. Stop, restart, stall

- To stop a piece, tell it to commit at the next save point; if it does not
  answer, stop it. Mark it `stopped`. The commits stay.
- To restart it, continue the same agent when the harness can. If not,
  start a new one with the same brief and the line "Continue: read the last
  commit of <branch>, its trailers and its diff against <commit> first."
  Never give the branch to a second agent while the first can still write.
- `STALLED?` in the progress output: ask the piece for one line. No answer,
  or no commit by the next report: stop it and restart it.
- Add 1 to `restarts` each time. A failure on reasoning uses the ladder of
  step 3.1. After the second failed restart, stop and ask the operator.

## 6. Merge

One branch at a time, by the dispatcher only:

1. Read the diff's file list. A file outside `writes` is a fault: send it
   back or judge it yourself, never merge it unread.
2. Merge, then run the piece's oracle on the integration branch. When it
   fails, undo the merge, and send the piece the output.
3. After the last merge, run the whole project's check, then go through
   `requirements` one by one and name the evidence for each. A requirement
   without evidence is missed work: it gets a piece.
4. Remove a worktree or a branch only after its commits are in the
   integration branch.

## 7. Report

Report when the plan is ready, when a piece is done, fails, stalls or is
restarted, at each interval, and at the end. Five lines are enough:

```
Done:      <pieces, with the oracle's result>
Running:   <pieces, and the last save point of each>
Next:      <what starts next, and what it waits for>
Problem:   <or none>
Estimate:  <time left on the longest chain; cost so far against the plan>
```

Say what you measured and what you only read in a piece's report.

## 8. Ask

Ask only for a decision that you cannot make: it changes the scope, spends
more than the plan, cannot be undone, leaves the machine, or is a matter of
the operator's preference. Put questions that are open at the same time in
one message. Continue each piece that does not depend on the answer.

```
Decision:       <what must be decided, in one line, and by when>
Blast radius:   <what each option can break, and who sees it>
Options:        <A, B, C, one line each>
Pros and cons:  <for each option>
Recommendation: <the option, and why>
```
