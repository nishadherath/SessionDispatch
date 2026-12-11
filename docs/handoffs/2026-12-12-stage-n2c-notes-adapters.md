---
stage: "Stage N2c: two model notes from the ledger, and the model and effort lines of each adapter (changes C7 and C9)"
model: claude-sonnet-5-5
effort: medium
status: ready
created: 2026-12-12
from: "Stage N1 (claude-fable-5-2, high)"
---

# Stage N2c: notes and adapters

Start condition: none. The files of this piece are its own.

## Goal
Two new notes, `models/claude-sonnet-5-5.md` and `models/claude-opus-5-5.md`, give the inputs of
step 1.2 by effort from the ledger. Each file in `adapters/` has a section "Model and effort" that
says how the harness sets the model and the level. The contract is section 6, changes C7 and C9,
of `docs/design-2026-12-12-capability.md`. Done when: `node scripts/check.mjs` exits 0; each
figure in a note names its ledger row and its n; each adapter line names the version of the
command line and the date, or says "not verified"; `node scripts/install.mjs --harness all
--check` shows which copies are behind (the coordinating session installs); the work is committed
by path.

## Decisions already made
- A note has the shape of `models/claude-fable-5-2.md`: the same front matter keys, an "Effort"
  section and an "Inputs for step 1.2" table. The gate checks the front matter.
- The two notes do not change the effort cell of step 3.1. No measurement supports a change. In
  the front matter, `effort_start` is the level of the matrix row for the class (`medium` for
  Sonnet, `high` for Opus). The "Effort" section says this in one sentence and gives the levels
  and the default of the vendor with the URL and the read date.
- Each input row comes from `docs/dispatch/calibration.md`, with the row name and n. A level with
  no ledger row gets no figure: write "no row". Do not compute a figure from another model.
- The notes have no rules for a brief. Piece N2d puts those rules in `SKILL.md` step 3.2.
- An adapter line is a fact about the harness, with its source: the help text of the command
  line on this computer, or the vendor page. Where neither gives it, write "not verified". An
  adapter does not repeat the procedure (`AGENTS.md`, non-negotiable 2).
- Do not log in, do not accept terms, and do not start a model in another harness. Read help
  text only. If a command does not answer in 25 seconds, stop it and write "the help did not
  print".
- No direct transport: use no API key. Do not read a credential file.
- Do not change `SKILL.md`, the scripts, `models/claude-fable-5-2.md`, `README.md`,
  `CHANGELOG.md`, `docs/status.md` or the ledger. Give your changelog line in your report. Do not
  push.

## Files and links that matter
- `docs/design-2026-12-12-capability.md`: sections 4 and 6 (C7, C9).
- `docs/dispatch/calibration.md`: the table at the top (the columns Class, Effort, Calls measured,
  Cache write per call, Output per call) and "Notes on the rows". Read only; do not change it.
- `models/claude-fable-5-2.md`: the shape. `scripts/check.mjs` near line 385: the note check.
- `adapters/*.md` (nine files). `adapters/codex.md` section "Numbers" is the nearest example.
- `platform.claude.com/docs/en/build-with-claude/effort` and
  `code.claude.com/docs/en/model-config`: the levels and the defaults of the Anthropic models.

## Verified facts
- Ledger rows on 2026-12-12, output for each call: Sonnet `medium` 623 (S6) and 970 (O6a); Sonnet
  `high` 899 (S7) and 1,138 (O6b); Opus `high` 2,088 (O1), 1,371 (O5) and 1,203 (O6). Check each
  one against the ledger before you write it, and look for the row of Stage M1.
- The vendor pages, read on 2026-12-12 by a sub-agent: each Anthropic model has `low`, `medium`,
  `high`, `xhigh`, `max`. Defaults: Sonnet 5.5 `high`, Opus 5.5 `medium`; Claude Code uses `medium`
  for the two. Read the pages again before you write these values.
- Help text on this computer, 2026-12-12: `claude` 2.1.316: `--model`, `--effort
  <low|medium|high|xhigh|max>`. `codex` 0.154.0: `-m`, `-c model_reasoning_effort="<level>"` (the
  help does not list the values). `gemini` 0.69.0: `-m`, no flag for the level. `agy` 1.5.29: the
  help did not print in 25 seconds. `cline`: `-m`, `--thinking <none|low|medium|high|xhigh>`. Not
  installed: `opencode`, `kimi`, `zcode`, `deepseek`.
- In the desktop app, a sub-agent gets `model` and `effort` from the `Agent` tool, and a fresh
  session gets them from `start_session`, at or below those of its parent (protocol section 5).

## Work completed
- The design, in the commit that holds this file.

## Unresolved questions
- How does Antigravity set a level for a run without a person? Not found on 2026-12-12. You:
  the vendor page; "not verified" if it does not say.

## Exact next action
Read `models/claude-fable-5-2.md` and the note check in `scripts/check.mjs`. Then write
`models/claude-sonnet-5-5.md` complete in one step.

When blocked: write the five lines (task, tried, evidence, hypothesis, decision) in your report
and stop.

## Cost projection
`claude-sonnet-5-5`, `medium`, a fresh session (B 88,413, `1h`): T 45, F 2,300, O 800 (ledger rows
S6 and O6a), R 50,000. `node scripts/dispatch.mjs --json <inputs> --today 2026-12-12`, table
`pricing/2026-12-06.json`: 2.41 USD. These figures are for the operator. They are not a limit for
you.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N2c | 2.41 | 45 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
20 to 40 minutes of wall clock. Operator review: about 5 minutes.

## Session dispatch decision
The record for the chain is in `docs/handoffs/2026-12-12-stage-n2a-effort-data.md`. This piece:
sonnet, `claude-sonnet-5-5`, `medium`; oracle: the gate, and each figure names its source; order:
now, parallel with N2a and N2b; 2.41 USD.
