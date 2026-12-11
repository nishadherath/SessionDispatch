---
stage: "Stage N2b: the evaluation runner takes four classes, an effort and a second harness (change C8)"
model: claude-sonnet-5-5
effort: high
status: done
created: 2026-12-12
from: "Stage N1 (claude-fable-5-2, high)"
---

# Stage N2b: the evaluation runner

Start condition: Stage M6 is merged into `main`. M6 changes `eval/run.mjs`. Two writers do not
change the same files.

## Goal
`node eval/run.mjs` can prepare and run a subject of each class (`haiku`, `sonnet`, `opus`,
`fable`), at a stated effort, through the `claude` command line or the `codex` command line, with
the login of the operator and no API key. The contract is section 6, change C8, of
`docs/design-2026-12-12-capability.md`. Done when: `node scripts/check.mjs` exits 0; `npm test`
has 0 failures; a dry run prints one complete command for each harness and starts no model; the
work is committed by path.

## Decisions already made
- No direct transport (operator, 2026-12-12). The runner starts a harness command line. It reads
  no key, and it passes no key variable to the child process. A test pins this.
- The subject classes are the four classes. `--family` replaces the fixed `"anthropic"`.
- `--efforts` is a list of the five steps of the skill. Each run has its `effort` in its entry,
  its id, its `usage.json` and the header of the results. When the row of the model has
  `effort.map` (piece N2a), the runner passes the mapped level. Without the field, it passes the
  step as written.
- One adapter for each harness: the command, the isolation flags, the tool grant for the
  calculator arm, the parser of the result. Two adapters in this piece: `claude` and `codex`. The
  `agy` adapter waits for decision D28.
- A run that stops at the turn limit or the time limit, or that has a compaction, gets the mark
  "harness-limited". The runner runs it one more time with the limits doubled. The scorer and the
  rubric are piece N2e: here, write the mark into the run entry only.
- The time limit of a run is multiplied by 2 when the effort is above `high` (the design, C3).
- This piece starts no subject. Stage N3 runs the cells. Do not log in and do not accept terms.
- Do not change `eval/score.mjs`, `eval/rubric.md`, the scenarios, `README.md`, `CHANGELOG.md`,
  `docs/status.md` or the ledger. Give your changelog line in your report. Do not push.

## Files and links that matter
- `eval/run.mjs`: `SUBJECT_CLASSES` (line 36), the check in `prepare` (near line 87), `id` (near
  105), `CLI_ISOLATION` and `CLI_TOOLS` (near 179), `subjectModelIds` (near 184), `cliArgs` (near
  194), `usageFromCli` (near 211), `runOneCli` (near 250), `runCli` (near 268), `main` (near 331).
  The line numbers are from commit `95c62d2`; M6 can move them.
- `scripts/eval-run.test.mjs` (lines 21, 48, 55 and 65 pin the old arguments and ids).
- `eval/README.md`: the section on the command-line path.
- `C:\Users\Bob\.claude\skills\harness-dispatch\scripts\hd.mjs`: an example of the command for
  each harness. Read it; do not call it from the runner.
- `docs/design-2026-12-12-capability.md`: sections 6 (C8, C9) and 10.

## Verified facts
- `claude` 2.1.316 is logged in (`claude auth status`, 2026-12-12). Its help gives `-p`,
  `--model <alias or id>`, `--effort <low|medium|high|xhigh|max>`, `--output-format json`,
  `--max-budget-usd`, `--allowedTools`, `--tools`, `--no-session-persistence`. The help lines
  that the sub-agent read did not show `--max-turns`, but the runner used it on this version on
  2026-11-10: check it.
- `codex` 0.154.0 is logged in with ChatGPT (`codex login status`, 2026-12-12). `codex exec`
  has `-m`, `-c key=value`, `-s`, `--json`, `-o`, `--ephemeral`, `-C`. The effort is
  `-c model_reasoning_effort="<level>"`; the help does not list the values. Which model ids the
  login permits is not verified: no model call was made.
- No code path in `eval/run.mjs` or `eval/score.mjs` reads a key (a search on 2026-12-12).
- The Haiku runs of 2026-11-01 had two harness faults: the shell refused the calculator in 20 of
  20 runs, and three runs had a compaction. Memory: the scoped calculator grant runs; a broad
  shell grant is refused; the compound commands of a subject are denied.

## Work completed
- The design, in the commit that holds this file.
- Stage N2b built, on branch `claude/stage-n2b-eval-runner-9997a9` (not merged, not pushed): `eval/run.mjs` takes the four classes, `--harness claude|codex`, `--family`, `--efforts` (the five steps), `--command` and `--dry-run`; one adapter for each harness (arguments, isolation, grant, parser); the level is the row's `effort.map` for the step, else the step; the time limit doubles above `high`; a run cut short by the harness gets `harness_limited` in its manifest entry and one rerun with the limits doubled; the child environment drops every key variable. `eval/README.md` and `scripts/eval-run.test.mjs` follow; two stand-ins in `scripts/fixtures/` (`fake-claude.mjs` gained the fault modes, `fake-codex.mjs` is new). No existing result file changed.
- `score` refuses a day with more than one harness, family or effort (the scorer groups by class and arm): Stage N2e removes that guard when it groups by cell.

## Unresolved questions
- Which sandbox setting of `codex exec` lets a subject run `node scripts/dispatch.mjs` and write
  its record in the sandbox copy? The help gives `-s workspace-write` with `-C <sandbox>`; the runner passes both. Whether the Windows
  sandbox lets `node` run needs a model call: Stage N3's first codex run is the probe (`eval/README.md` lists the five open checks).
- D28 (operator): the Antigravity login.

## Exact next action
Run `npm test` and confirm 0 failures. Then write the failing test for a `fable` subject with
`--efforts high` in `scripts/eval-run.test.mjs`.

When blocked: write the five lines (task, tried, evidence, hypothesis, decision) in your report
and stop.

## Cost projection
`claude-sonnet-5-5`, `high`, a fresh session (B 88,413, `1h`): T 60, F 3,300, O 1,000 (ledger rows
S7 and O6b), R 50,000. `node scripts/dispatch.mjs --json <inputs> --today 2026-12-12`, table
`pricing/2026-12-06.json`: 3.79 USD. These figures are for the operator. They are not a limit for
you.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N2b | 3.79 | 60 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
20 to 45 minutes of wall clock. Operator review: about 5 minutes (the dry-run output).

## Session dispatch decision
The record for the chain is in `docs/handoffs/2026-12-12-stage-n2a-effort-data.md`. This piece:
sonnet, `claude-sonnet-5-5`, `high` (the run files are a format that the scorer reads); oracle:
the gate, `npm test` and the dry run; order: after M6, parallel with N2a and N2c; 3.79 USD.
