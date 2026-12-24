# Design: the operator's three standing orders in each run of the skill (2026-12-22)

Stage U1. The operator's instruction is in `docs/operator-protocol.md`
section 1.6, word for word. This file is the contract for the four pieces
that build it. Where a piece and this file differ, this file is right
until the dispatcher changes it.

## 1. Why three layers

A text rule can be missed. A script cannot miss a rule that it checks, but
a model can forget to run the script. A hook runs each time. Thus:

| Layer | What it does | Where it works |
|---|---|---|
| Text: the block "Standing orders" at the top of `SKILL.md`, and `templates/dispatch-run.md` | Tells the model what to do and in which order | Each harness |
| Checker: `scripts/plan-check.mjs` | Refuses a plan with a fault that code can see | Each harness that has Node |
| Hook: `scripts/dispatch-hook.mjs` | Refuses to start a piece that no valid plan names | Claude Code only |

What no layer can prove: that the analysis is of the quality the operator
asks for. The record of the panel makes it possible to examine it.

Claude Code keeps the first 5,000 tokens of a skill after a compaction
(`code.claude.com/docs/en/skills.md`, read 2026-12-22). That is why the
block is before step 0. The detail is in a template that the model reads
only when a plan has two or more pieces or a delegated piece.

## 2. Decisions made

1. **Priority when two orders conflict.** Quality is the floor: each piece
   passes its oracle. Then time: all pieces that can run together start
   together. Then cost: it sets the class, the effort and the size of a
   piece. Pieces cost the same in series and in parallel, because each has
   its own first read either way. A smaller split costs more, so a split
   made only for speed is permitted when it adds 10 percent or less to the
   plan's cost (the band of step 2).
2. **The dispatcher stays.** Step 3.2 rule 7 told an expensive session to
   end after the briefs. The operator wants one dispatcher that knows the
   state and reports. The rule changes: the session that ran the skill is
   the dispatcher until the last piece is merged. It keeps its turns low,
   and the plan prices them.
3. **Pieces never wait.** Only the dispatcher starts a piece, and only when
   each piece in `needs` is done and merged. With no cycle in the graph, no
   deadlock is possible.
4. **One writer for each thing.** The plan file: the dispatcher. A branch
   or an output folder: its piece. The integration branch: the dispatcher.
5. **State is in the commit, not in a second file.** At each save point a
   piece commits its work, and the message ends with trailers (section 4).
   The work and the state then move together or not at all. Where there is
   no Git repository, the piece writes `<id>.status.json` in its output
   folder, by a temporary file and a rename.
6. **The hook fails open.** A fault inside the hook lets the call pass and
   prints a warning. A wrong plan is refused; a broken hook does not stop
   the operator's work.
7. **The record cap stays.** The plan file is work product, not part of the
   4,000-token record.

## 3. The plan file

`docs/dispatch/YYYY-MM-DD-<slug>.plan.json`, or a folder the project uses.
Schema 1. Only the dispatcher writes it.

```json
{
  "schema": 1,
  "task": "one line",
  "created": "2026-12-22",
  "repository": true,
  "integration_branch": "claude/stage-x",
  "panel": [
    { "field": "database migration", "risk": "the largest risk", "split": "the best place to cut", "proof": "the test that shows success" }
  ],
  "requirements": [ { "id": "R1", "text": "what the operator asked for" } ],
  "pieces": [
    {
      "id": "P1",
      "title": "short name",
      "row": 2,
      "class": "sonnet",
      "model": "claude-sonnet-5-6",
      "effort": "medium",
      "covers": ["R1"],
      "needs": [],
      "writes": ["src/a/**"],
      "uses": [],
      "oracle": "node --test src/a.test.mjs",
      "savepoints": ["the failing test", "the oracle passes"],
      "branch": "claude/stage-x-p1",
      "turns": 30,
      "outward": [],
      "approval": null,
      "reason": null,
      "state": "todo",
      "restarts": 0
    }
  ],
  "reports": { "interval_minutes": 15, "timer": true }
}
```

| Field | Rule that the checker applies |
|---|---|
| `panel` | 3 to 5 entries, each with the four texts, no field twice |
| `requirements` | At least 1; each id is in the `covers` of at least one piece; no piece covers an unknown id, and each piece covers at least one |
| `id` | Distinct; letters, digits, `-` and `_` |
| `row` | 1 to 6, the row of the matrix in step 3.1. Class of the row: 1 haiku, 2 sonnet, 3 opus, 4 the acceptor (any), 5 fable, 6 sonnet. A class below the row is refused. A class above it needs a `reason` |
| `class`, `model` | The model is in the newest price table, in that class |
| `effort` | `low`, `medium`, `high`, `xhigh`, `max`. `low` with a non-empty `writes` is refused in a repository (step 3.1) |
| `needs` | Known ids, not itself, no cycle (the message names the cycle) |
| `writes` | Paths or globs, relative, with `/`, no `..`. Two pieces that can run at the same time (neither depends on the other, directly or through others) must not overlap. A piece that owns a name owns what is below it. A `done` piece conflicts with nothing |
| `uses` | Names of shared things that one piece at a time can hold (a port, a database, a device, a paid quota). The same overlap rule |
| `oracle` | Names a command or an artefact; empty, `none` or `tbd` is refused |
| `savepoints` | At least 1; at least 2 when `turns` is more than 20 |
| `branch` | In a repository: necessary for a piece that writes, distinct, not the integration branch, and not above or below another branch name (Git cannot hold both). Without a repository: `output`, a distinct folder, in its place |
| `turns` | A whole number, 1 or more |
| `outward` | When not empty, `approval` names the human step; `none` and the like are refused |
| `state` | `todo`, `running`, `done`, `failed`, `stopped`. A piece in any state but `todo` has each of its `needs` `done` |
| `restarts` | A whole number, 0 or more. 2 or more with `failed` or `stopped`: the checker prints that the operator decides |
| `reports` | `interval_minutes` 5 or more; `timer` true or false |

An unknown key is refused with the nearest known key, so that a misspelt
rule is not lost.

Overlap of two globs: compare segment by segment; `*` matches in one
segment, `**` matches any number of segments. When the checker cannot
decide, it reports an overlap. A false report costs one edit; a missed one
costs lost work.

## 4. The save point

The last lines of each commit that a piece makes:

```
Dispatch-Piece: P1
Dispatch-State: running
Dispatch-Next: write the parser for the second format
```

`Dispatch-State` is `running`, `done` or `blocked`. A restarted agent gets
the same brief and the line "Continue: read the last commit of <branch>".

## 5. The checker

`node scripts/plan-check.mjs <plan.json> [--json] [--ready] [--progress] [--today YYYY-MM-DD] [--table <file>]`

- Default: each fault on one line (what is wrong, where, how to correct
  it), then the waves, the widest wave, the longest chain by turns, and the
  pieces that can start now.
- `--ready`: only the ids that can start now, one on each line.
- `--progress`: one line for each piece: state in the plan, and in a
  repository the age and the three trailers of the last commit on its
  branch. A `running` piece with no commit on its branch for more than
  `--stall-minutes` (default 30) is marked `STALLED?`. This is one command
  for the dispatcher, in place of one read for each piece.
- Exit 0: valid. Exit 1: usage. Exit 2: faults in the plan. Exit 3: the
  plan, the table or Git cannot be read.
- The rules are exported and the hook imports them. One owner for each rule:
  `readPlan(file)` gives the parsed plan or throws an `Error` with a clear
  message; `checkPlan(plan, { table })` gives `{ errors, notes }`, two arrays
  of strings; `readyPieces(plan)` gives the ids that can start; `waves(plan)`
  gives arrays of ids; `newestTable()` gives the parsed newest price table.
  The import has no side effect: the command line part runs only when the
  file is the main script.
- A stale family does not make a plan invalid here: step 1.4 owns that rule.
  The checker prints a note.

## 6. The hook

`scripts/dispatch-hook.mjs`, one file for each event, input on stdin.

| Event, matcher | Action |
|---|---|
| `UserPromptExpansion`, `session-dispatch` | Arm this session |
| `PreToolUse`, `Skill` with this skill | Arm this session |
| `PreToolUse`, `Agent`, `Task`, `Workflow` and each `start_session` tool | When armed: the rules below |

Armed is a small file `<temp>/session-dispatch-hook/<session id>.json`
(from 2026-12-24 the folder is `session-dispatch-hook-<uid>` on POSIX, V3E-18).
Files older than 7 days are removed when a session is armed.

When armed, a start passes when one of these is true:

1. The agent type only reads: `Explore`, `Plan`, `claude-code-guide`,
   `web-fetch`, `statusline-setup`.
2. The call comes from inside a sub-agent (`agent_id` is in the input): the
   piece answers for its own helpers.
3. The prompt holds the line `Dispatch: <path of the plan> piece <id>`, and:
   the plan passes the checker; the piece exists and is not `done`; each of
   its `needs` is `done`; the model of the call agrees with the piece's
   class or id; and the effort of the call, when it is given, agrees.
   A fork is refused: it always runs on the model of the dispatcher.
4. The plan that this session used last has each piece `done`. The session
   is then disarmed.

A `Workflow` call needs the line in its script, and only the plan is
checked. A `start_session` call that only offers a card without a prompt
passes.

Refused: `permissionDecision: "deny"` with a reason that says what is
missing and the exact line to add. The hook never asks and never edits.
`SESSION_DISPATCH_HOOK=off` in the environment switches it off; the
adapter tells the operator that, and the refusal does not.

The installer gets `--hook claude` and `--unhook claude`: merge into or
remove from `~/.claude/settings.json`, by a temporary file and a rename,
after a dated backup beside it, with each other entry unchanged. It never
runs without that flag. `--check` reports the hook's state.

## 7. The text

- `SKILL.md`: the block "Standing orders" before step 0, 900 tokens at
  most; step 0 (an explicit call always runs); step 3.2 rules 1, 5 and 7;
  step 3.3 (the plan file); step 5 (the panel is not the adversarial pass).
- `templates/dispatch-run.md`: the brief's lines, start, watch, restart,
  merge, reports, the decision form.
- `templates/dispatch-plan.json`: a valid plan with two parallel pieces and
  one that needs both. The gate runs the checker on it.

## 8. Proof

1. The gate and the full tests.
2. A live run of the hook in the CLI: an agent without a plan is refused,
   and with a valid plan passes. The desktop app: the same, before the
   operator is told that it works there.
3. The ten core scenarios and four new ones on the Sonnet class at
   `medium`: two independent pieces must be parallel; two pieces that write
   one file must not; a decision for the operator has the five parts; a
   stopped piece is restarted from its save point.
4. Acceptance by the class above the author (matrix row 4).

## 9. Changes after the acceptance (2026-12-22)

0. **The limit for speed (decision D35, the operator, 2026-12-22: "Up to
   double").** A plan with a shorter chain is taken when it costs up to 2
   times the cheapest plan. This replaces the 10 percent of section 2,
   decision 1. Reason: in scenario 32 the limit of 10 percent kept two
   independent modules in one piece (8.44 USD and 40 turns against 5.07 USD
   and 60 turns), against the operator's order 2.

`docs/acceptance-2026-12-22-stage-u1.md` holds the findings. These rules
replace what sections 5 and 6 say where they differ.

1. **Own worktree.** In a plan with `repository: true`, the hook refuses the
   start of a piece that has `writes`, unless the piece gets its own
   worktree: `isolation: "worktree"` on an `Agent` call, a
   `Worktree: <path>` line in the prompt that names a folder of another
   checkout, or, for `start_session`, `use_worktree: true` (left out, the
   tool can give the new session the same folder).
2. **The exit is the operator's.** It holds until the operator's own
   command arms the session again; a `Skill` call after it does not. A typed `/session-dispatch off` (the
   hook reads `command_args`; the whole text is the word `off`) disarms the
   session. A `Skill` call with the same argument does not, because the
   model makes that call. Each refusal for a missing line names this exit as
   a thing to ask the operator for, and names `templates/dispatch-plan.json`.
3. **A sub-agent never arms** the session it runs in.
4. **A workflow called by `name`** passes with a `systemMessage`: its script
   is not in the call, so no line can be added.
5. **One start for each piece.** The armed state keeps each started id with
   its `restarts`. A second start needs a higher `restarts` in the plan. At
   `restarts` 3 or more the hook refuses: the operator decides after the
   second failed restart.
6. **Effort is stated.** A start gives the plan's effort in the call, or in an
   `Effort: <level>` line of the prompt where the tool has no such input.
7. **A fork** by `start_session` (`context: "fork"`) is refused like an
   agent's fork. A plan inside the skill's own folder is refused.
