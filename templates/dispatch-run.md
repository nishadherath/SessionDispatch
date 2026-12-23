# Running a dispatched plan

Read this when a plan has a delegated piece (`SKILL.md` step 3.3). The
session that ran the skill, or the one that step 3.2 rule 7 names, is the
dispatcher. It alone writes the plan file, starts pieces, merges and talks
to the operator.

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
   Claude Code default). So push the integration branch where you have the
   approval, or make sure the commit is in the local store, and give the
   piece the exact command: `git switch -c <branch> <commit>`.
4. Tell the operator: the pieces, what runs together, the longest chain,
   the cost and the time.

## 2. The brief

The shape by class is in `SKILL.md` step 3.2 rule 4. Each brief also has
these lines.

```
Dispatch: <path of the plan> piece <id>
Effort: <the plan's level>
Worktree: <absolute path of the worktree you made; leave this line out when the harness makes one>
Work only in your own worktree: `git rev-parse --show-toplevel` must not give <the dispatcher's checkout>.
Branch: first run `git switch -c <branch> <commit>`. You are its only writer.
The dispatch decision for this piece is made. Do not run the session-dispatch
skill unless your context passes 60 percent of the window.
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

In a repository, each piece that writes runs in its own worktree. Two
agents in one checkout share one HEAD, and the commit of one can go to the
branch of the other with half-written files. Claude Code: `isolation:
"worktree"` on the `Agent` call; `use_worktree: true` for a session.
Elsewhere: `git worktree add --detach <path> <commit>`, and the path in the
brief. The dispatcher's checkout stays on the integration branch.

Mark every piece that `--ready` lists as `running` in the plan, and commit
the plan. Then start all of them in one turn, each with its model and
effort set. When a piece is done and merged, mark it `done`, run `--ready`
again and start what it lists.

## 4. Watch

- The harness tells you when a piece ends. Between those notes do not read
  a piece's transcript and do not poll: each look is a paid turn.
- Set a timer for the report interval of the plan (15 minutes unless the
  operator says another), and remove it when the plan ends. Claude Code:
  `CronCreate`, recurring, with a prompt that names the plan and says "run
  `--progress`, act on a stall, report in five lines"; `CronDelete` at the
  end. It runs only while the session is idle. A harness with no timer
  finds a stall only when you next run; tell the operator so in the first
  report. A report also keeps the dispatcher's own cache entry alive when
  the interval is shorter than the entry's lifetime (`SKILL.md` step 1.2,
  Mo). Where entries live 5 minutes, each report after a longer wait writes
  the whole context again: count it in Mo, or report less often.
- `node scripts/plan-check.mjs <plan> --progress` gives the state of all
  pieces in one call.

## 5. Stop, restart, stall

- To stop a piece, tell it to commit at the next save point; if it does not
  answer, stop it. Mark it `stopped`. The commits stay.
- To restart it, add 1 to `restarts`, set the state to `running`, and
  commit the plan. Then continue the same agent when the harness can. If
  not, the first agent must be stopped: two agents never write one branch.
  In this order:
  1. `git worktree remove --force <the first agent's worktree>`. The
     commits stay on the branch. What was not committed is lost, so look at
     its `git status` first, and commit there what is worth keeping.
  2. Start a new agent with the same brief, but with the line "Branch:
     first run `git switch <branch>`" (it exists; never `-c` or `-C`), and
     the line "Continue: read the last commit of <branch>, its trailers and
     its diff against <commit> first."
- `STALLED?` in the progress output: ask the piece for one line. No answer,
  or no commit by the next report: stop it and restart it.
- A failure on reasoning uses the ladder of step 3.1. After the second failed restart, stop and ask the operator.

## 6. Merge

One branch at a time, by the dispatcher only:

1. Read the diff's file list. A file outside `writes` is a fault: send it
   back or judge it yourself, never merge it unread.
2. Commit the plan file. `git status --porcelain` must print nothing; commit
   what it lists first. Note `git rev-parse HEAD`. Merge with
   `git merge --no-ff <branch>`, then run the piece's oracle on the
   integration branch. When it fails, go back with
   `git reset --merge <the noted commit>`, and send the piece the output.
   After a push of the merge, do not reset: `git revert -m 1 <the merge>`.
   Then, before the corrected branch is merged again, first
   `git revert <that revert commit>`; without it the second merge brings
   only the new commits.
3. After the last merge, run the whole project's check, then go through
   `requirements` one by one and name the evidence for each. A requirement
   without evidence is missed work: it gets a piece.
4. Remove a worktree or a branch only after its commits are in the
   integration branch.

Without a repository there is no branch and no worktree. Each piece writes
only in its `output` folder, and `writes` counts from the project folder, so
it names paths inside that folder. `<id>.status.json` holds
`{"piece", "state", "next", "files"}`. "Merged" means that the dispatcher ran
the oracle and copied the result to its place. A restart gives the new agent
the same folder and the line "Continue: read <id>.status.json first."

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
Options:
  A: <one line>
  B: <one line>
Pros and cons:
  A: <pro>; <con>
  B: <pro>; <con>
Recommendation: <the option, and why>
```
