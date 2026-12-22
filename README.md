# SessionDispatch

[![CI](https://github.com/nishadherath/SessionDispatch/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nishadherath/SessionDispatch/actions/workflows/ci.yml)

One portable skill, `session-dispatch`, for AI coding agents. Long sessions
cost more with every turn, because the whole conversation is read again each
time. The skill decides, with arithmetic, whether to keep working in the
current session or to hand off to a fresh one.

**What it does.** The agent runs it before a long stage, at a model or effort
change, after a compaction and before it delegates work. It reads the token
counts of the session and a dated price table, applies a stated formula, and
returns four things: continue or hand off, the model class and effort for the
coming work, what can run at the same time, and the cost of deciding. It then
argues the opposite verdict, and records all of it in the handoff. Over time
you can see whether deciding pays for itself.

**Who it is for.** Anyone who runs long agent sessions and pays by the token:
Claude Code, Codex, Cline, OpenCode, Gemini CLI, Antigravity, Z-Code, Kimi
Code and the DeepSeek harness (`adapters/` has one file for each).

**Install.** Node 20 or later. There is nothing to `npm install`.

```bash
git clone https://github.com/nishadherath/SessionDispatch.git
cd SessionDispatch
node scripts/install.mjs
```

The installer copies the skill to `~/.claude/skills/session-dispatch/`. It
prints a pointer block to paste into your instruction file. Other harnesses
and projects: `docs/installing.md`.

**Check.** `node scripts/check.mjs` exits 0 when the repository is sound. Exit 2
means only that the price table is stale. Exit 1 names each fault and its fix.
`npm test` runs the tests.

## Current analysis

The newest analysis is
[`docs/assessment-2026-12-06.md`](docs/assessment-2026-12-06.md): the
deliverables, how the parts work, the assessment and the status. It
supersedes the earlier assessments. The improvements and their order are in
[`docs/assessment-2026-12-12.md`](docs/assessment-2026-12-12.md), by value for
cost. The procedure is written for a model one or two classes below the
frontier. The verdict comes from stated inputs and a formula, not from the
model's confidence.

The skills and Claude Code features that cut the cost of a session and raise
the quality of its work, with a plan of ten stages (Q1 to Q10), are in
[`docs/optimisation-2026-12-19.md`](docs/optimisation-2026-12-19.md).

## Layout

| Path | What it is |
|---|---|
| `SKILL.md` | The canonical skill: triggers, inputs, the continue-or-hand-off formula, the model and effort matrix, concurrency rules, guardrails, the adversarial pass, the record. |
| `CHANGELOG.md` | One dated line for each user-visible change, newest first. |
| `adapters/` | One file per harness: where the skill goes, how it loads, the pointer block to paste. Claude Code, Codex, Cline, OpenCode, Gemini CLI and Antigravity, Z-Code, Kimi Code, DeepSeek, generic. |
| `pricing/` | Dated price tables, `YYYY-MM-DD.json`. The newest is in force; stale or null means refuse, never guess. |
| `templates/` | `decision-record.md` (the section pasted into a handoff), `handoff.md`, `dispatch-plan.json` (the plan file of a dispatched stage) and `dispatch-run.md` (how to run it). |
| `examples/` | Filled records. The first is the fork_graft decision of 2026-10-27 that this skill generalises. |
| `models/` | One model note per model that needs one, `<model id>.md`, read on demand by step 1.4.6. The gate checks its shape. Today: `claude-fable-5-2.md`. |
| `scripts/` | `check.mjs` (the gate), `install.mjs` (installs the skill, checks installed copies, seeds a new project), `pricing-new.mjs` (starts a refresh), `dispatch.mjs` (the step 2 and 3.3 calculator), `plan-check.mjs` (refuses a plan with a fault), `dispatch-hook.mjs` (the optional Claude Code hook) with `dispatch-core.mjs` (its arithmetic, shared with the gate), `*.test.mjs` with `fixtures/` (tests for the three). |
| `eval/` | The skill's evaluation: 25 scenarios the calculator scores, each with the brief a subject sees and the expected verdict and guardrails; the rubric; the subject prompt. See `eval/README.md`. |
| `docs/` | `operator-protocol.md` (the operator's standing instructions), `handoffs/`, `status.md` (the live status), `operator-preferences.json` (the two questions asked once), the dated assessments and `optimisation-2026-12-19.md` (skills and settings that cut cost, and their plan). |
| `.github/workflows/` | `ci.yml` (the gate and the tests on Windows, Linux and macOS for each push and pull request) and `price-table.yml` (the weekly alarm for a stale price table). No secret, no model. |
| `ENGINEERING_PERSONA.*.md`, `ENGINEERING_PERSONA_LANGUAGES/` | The engineering persona, one edition per model class, copied from the operator's Orchestrator repository. |

## Install

Node 20 or later. Nothing to `npm install`. The step-by-step guide, with
a table of what each harness needs, is `docs/installing.md`.

After you clone the repository, from its root folder:

```bash
node scripts/install.mjs --harness all --dry-run
```

```bash
node scripts/install.mjs
```

The first command previews every harness. The second installs for
Claude Code. Then paste the pointer block it prints into your
instruction file, and run `node scripts/install.mjs --check`.

That copies `SKILL.md`, `pricing/`, `templates/`, `examples/`, `models/` and the
scripts an installed copy can run (`pricing-new.mjs` and, when present,
the calculator; not the gate, the installer or the tests) to
`~/.claude/skills/session-dispatch/`, where every Claude Code session on
the machine sees it. `--user` is the same thing spelt out. Other targets:

```bash
node scripts/install.mjs --project D:/path/to/repo
```

```bash
node scripts/install.mjs --harness codex,zcode,opencode,cline,gemini
```

The script never edits an instruction file. For each harness it prints
the pointer block, with the absolute path filled in, for you to paste
into that harness's `AGENTS.md`, `GEMINI.md` or rules file. `--dry-run`
prints without copying. `adapters/<harness>.md` has the detail and says
which locations were verified on the operator's machine.

After a price refresh or any change to the skill, find which installed
copies are behind (size and SHA-256, file by file; exit 1 if any):

```bash
node scripts/install.mjs --check
```

It looks at every known harness folder that exists; `--harness` or
`--project <repo>` narrows it, and then a missing copy counts as behind.
The fix it prints is the install command for that copy.

## Seed a new project

```bash
node scripts/install.mjs --seed D:/path/to/new-repo --dry-run
```

Copies the operator-protocol kit of `docs/operator-protocol.md` section 9
into an existing, empty project folder: the pointer paragraph and the
"Operator protocol" section as `AGENTS.md`, the protocol, the handoff
template, the session-start hook and its `settings.json` entry, the four
persona editions and the language profiles, a blank `docs/status.md` and
`docs/operator-preferences.json` with both answers null. It refuses to
overwrite a file that differs; `--force` replaces it, except that an
existing `AGENTS.md` and `.claude/settings.json` are merged and never
replaced. Run `node .claude/helpers/operator-protocol.cjs` in the new
project to see the reminder lines.

## Use

In Claude Code, `/session-dispatch`, or the model invokes it when a
trigger in the skill's step 0 fires. The output is a filled
`templates/decision-record.md` pasted into the stage's handoff under
"Session dispatch decision", with the six-row cost-of-deciding table at
the end.

### The standing orders

Each run of the skill applies three orders of the operator
(`docs/operator-protocol.md` section 1.6): the best result for the lowest
cost, the fastest finish with nothing lost, and an operator who is kept
informed. A stage with delegated pieces has a plan file, and
`node scripts/plan-check.mjs <plan>` refuses a plan that forgets a
requirement, lets two pieces write one file at the same time, or has a
circular dependency. In Claude Code an optional hook makes the check
strict: `node scripts/install.mjs --hook claude`. The design is
`docs/design-2026-12-22-standing-orders.md`.

## Price tables

```bash
node scripts/pricing-new.mjs
```

Copies the newest table to today's date and lists the nulls. Fill them
from each family's `source` page, set `fetched`, run the check, commit.
`pricing/README.md` has the schema. The first table carries the
Anthropic figures the operator verified on 2026-10-18; OpenAI, Google,
DeepSeek, Kimi and GLM rows are null until filled.

## Check

```bash
node scripts/check.mjs
```

Exit 0 is green. Exit 2 means only that a priced family is more than 14
days past its `fetched` date.
Exit 1 names each finding and its fix. The gate also runs the calculator
on every scenario under `eval/scenarios/` and fails on any figure that
differs from the scenario's stated expectation.

The scripts have tests (`node:test`, Node 21 or later for the glob):

```bash
npm test
```

They run each script as a child process against a temporary copy, never
writing into the working tree.

## Continuous integration

Each push and pull request runs the gate and `npm test` on Windows, Linux and macOS (`.github/workflows/ci.yml`). The gate passes on exit 0 and exit 2. Each Monday at 03:17 UTC `.github/workflows/price-table.yml` runs `scripts/price-alarm.mjs`: when the table is stale, it opens one issue titled "Price table is stale", and it comments on that issue while it stays open. The workflows use no secret and no model; the weekly one holds `issues: write` and nothing else.

## Changelog

Every user-visible change is in [`CHANGELOG.md`](CHANGELOG.md).

## Licence

MIT, see `LICENSE`.
