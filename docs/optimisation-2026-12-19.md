# Skills and features that optimise this project, and the plan (2026-12-19)

This file is in ASD-STE100. The operator asked on 2026-12-19: which skills help this project get the best result from the latest Claude Code and the latest Claude models, what each skill does, and a plan. This file answers all three. It does not change `SKILL.md`, the scripts or the price table. It supersedes no assessment. The order of the older stages stays in `docs/assessment-2026-12-12.md`; the stages here come after it (section 6).

Written by the session on `claude-sonnet-5-5`. The protocol gives assessments of this project to the Fable class (`docs/operator-protocol.md`, section 2). This file is not an assessment, but the plan has costs and orders. A Fable read of it costs about 4 USD (30 turns at 0.134 USD per turn, section 3). The operator can ask for it.

## 0. Answer first

- Section 4 explains nine groups of skills (4.1 to 4.9) and six Claude Code features (4.10 to 4.15) that help this project. Section 4.16 lists the tools that do not help, and why.
- The two skills with most value for the least cost are `fewer-permission-prompts` (an allowlist, so unattended sessions do not stop at a prompt) and `claude-api` with its `prompt-audit` subcommand (it finds text that is wrong for the latest models).
- The biggest saving in tokens is a cleaner session baseline. This session starts with 88,435 tokens before the first message, measured today. 50,092 of them are connectors, their instructions and skills that this project does not use. Pruning 30,000 of them saves 5 to 9 percent of a 60-turn stage, by class (section 3).
- No setting here gives more than about 10 percent for each stage. The large costs are the class and effort that each stage runs on, and the number of evaluation runs (200.32 USD in Stage N3). The skill `session-dispatch` already decides class and effort. So the plan puts the small, cheap changes first and asks for operator approval before any large spend.
- The plan has ten stages, Q1 to Q10. The first five cost 5.57 USD in total (projection, section 5). Three decisions wait for the operator: D31, D32 and D33 (section 7).
- Stage T1 (decision D30) is still open and is no longer blocked. The plan puts it first for the stages that touch `SKILL.md` (section 6).

## 1. State of the project on 2026-12-19

AGENTS.md makes the session the maintainer. These are the checks it ran before the work.

| Check | Result |
|---|---|
| `node scripts/check.mjs` | Exit 0. 185 files read, 0 findings. It took 8.2 seconds. |
| `node scripts/install.mjs --harness all --check` | 4 installed copies, 0 files behind. |
| Price table in force | `pricing/2026-12-13.json`. The Anthropic family has `fetched` 2026-12-06, so its figures are good until 2026-12-20 and the calculator refuses them from 2026-12-21. No table of 2026-12-19 exists yet. The weekly refresh task is due today. This session did not check whether it ran. |
| Stage T1 | Open. `main` has the brief (`74280f9`) and no T1 work. The handoff says "start after the weekly reset of 2026-12-13". The reset has passed. The Fable weekly figure is far below the limit. |
| `docs/status.md` | 35,846 bytes. Stage M2 cut it to about 12,500 characters on 2026-12-12. By 2026-12-13 it was almost three times that size. |
| `docs/status.md`, line D2 | Says ASD-STE100 is "no". `docs/operator-preferences.json` says `true` since 2026-12-12. The line is stale. |

## 2. Facts from the latest Claude Code, and how sure they are

The "Checked" column says who read the source. "This session" means this session read the live page on 2026-12-19. "Sub-agent" means a sub-agent read it and this session did not open the page. Treat a sub-agent fact as probable, not proven.

| Fact | Source | Checked |
|---|---|---|
| After compaction, Claude Code re-attaches the newest invocation of each skill and keeps only its first 5,000 tokens. All re-attached skills share 25,000 tokens. | code.claude.com/docs/en/skills | This session |
| The skill text should stay under 500 lines. Reference material goes to separate files. | code.claude.com/docs/en/skills | This session |
| The skill listing cuts `description` plus `when_to_use` at 1,536 characters. | code.claude.com/docs/en/skills | This session |
| Skill front matter has `allowed-tools`, `model`, `effort`, `context`, `paths` and `disable-model-invocation`. Outside Claude Code (for example in uploads to claude.ai) only a smaller set is accepted. | skills page; the second part from the sub-agent | This session; sub-agent |
| `SessionStart` has a `compact` matcher. `PreCompact` can block compaction, and its plain output becomes instructions for the summary. `PostModelSwitch` adds context for the next request. `PreModelSwitch` can block a switch. | code.claude.com/docs/en/hooks | This session |
| A `PreToolUse` command hook denies a call with JSON `permissionDecision: "deny"` or exit code 2. The `if` field filters by command with rules such as `Bash(git *)`. | hooks page | This session |
| A `Bash(git commit *)` rule matches `git commit`. | inference from the rule syntax | Not proven. Q2 must test it. |
| `disableClaudeAiConnectors: true` is honoured from any settings file. `enabledPlugins` is a settings key. `.claude/settings.local.json` stays out of git and ranks above `.claude/settings.json`. | code.claude.com/docs/en/settings | This session |
| A sub-agent file takes `model`, `effort`, `tools`, `maxTurns`, `isolation`, `memory` and `omitClaudeMd`. | code.claude.com/docs/en/sub-agents | Sub-agent |
| The main conversation caches for 1 hour on a subscription and for 5 minutes with an API key. Sub-agents have their own setting (`subagentPromptCacheTtl`). | code.claude.com/docs/en/prompt-caching | Sub-agent |
| `claude -p --bare` needs `ANTHROPIC_API_KEY`. | code.claude.com/docs/en/headless | Sub-agent |
| Claude reads `AGENTS.md` only when no `CLAUDE.md` exists in the folder or above. | code.claude.com/docs/en/memory | Sub-agent |
| Cache reads cost 0.05 times the input price on Opus 5.5 and Sonnet 5.5, and 0.025 times on Fable 5.2. | platform.claude.com pricing | Sub-agent. The price table of this project agrees: 0.20, 0.10 and 0.20 USD per million tokens. |

Measured in this session on 2026-12-19, with the session usage tool (the desktop app):

| Category | Tokens | Share of the 400,000 window |
|---|---|---|
| Messages | 173,755 | 43 percent |
| MCP tools | 34,840 | 9 percent |
| System tools | 22,428 | 6 percent |
| System prompt | 10,744 | 3 percent |
| Skills | 9,965 | 2 percent |
| MCP server instructions | 5,287 | 1 percent |
| Total | 262,190 | 66 percent. Compaction starts at 92 percent. |

The baseline is the total less Messages: 88,435 tokens. The protocol recorded 86,450 on 2026-10-29. This session loads many connectors that the project does not use.

## 3. Where the money goes (arithmetic)

Assumptions: context per turn 130,000 tokens (baseline 88,435 plus about 40,000 of messages), fresh input 3,000 tokens per turn at the 1-hour write price, output per turn from the model notes (Sonnet at `medium` 752, Opus at `high` 1,427; Haiku 1,000 and Fable 1,500 are defaults, not measured). Prices from `pricing/2026-12-13.json`. Haiku uses its long-context row, because the baseline passes 100,000 tokens within a few turns (protocol section 2).

| Model and effort | Cost per turn (USD) | 60-turn stage (USD) |
|---|---|---|
| Haiku 5.5, `medium` | 0.0120 | 0.72 |
| Sonnet 5.5, `medium` | 0.0325 | 1.95 |
| Sonnet 5.5, `high` | 0.0355 | 2.13 |
| Opus 5.5, `high` | 0.0785 | 4.71 |
| Fable 5.2, `high` | 0.1340 | 8.04 |

Three results follow.

1. **The baseline costs 0.0088 USD per turn on Sonnet and 0.0177 on Opus or Fable** (88,435 tokens at the cache-read price). Over 60 turns that is 0.53 and 1.06 USD. Pruning 30,000 tokens saves 0.18 USD (Sonnet) or 0.36 USD (Opus, Fable) per 60-turn stage. That is 9.2 percent of a Sonnet stage, 7.6 percent of an Opus stage and 4.5 percent of a Fable stage (stage costs from the table above). The 30,000 is an assumption. Stage Q1 measures the real figure.
2. **The always-loaded project kit is about 35,000 tokens.** Its parts: `AGENTS.md` 8,696 bytes, the Sonnet persona 50,520, `docs/operator-protocol.md` 35,173, `docs/status.md` 35,846, the active handoff 8,218. The total is 139.8 KB. At 4 bytes per token (an estimate; Markdown tables give fewer bytes per token, so the true count can be 10 to 20 percent higher) that is 35,000 tokens. It costs 0.35 USD on Sonnet and 0.70 USD on Opus per 60-turn stage (reads plus one 1-hour write). `docs/status.md` alone is 9,000 tokens, and it is the one file that grows without a limit.
3. **Output tokens are about half of the stage cost.** On Opus at `high`, output is 0.0285 of 0.0785 USD per turn. So the choice of effort and the number of turns matter more than any file trim. The ledger shows that turns are the input that moves most: calls over projected turns were 1.2 to 1.8 in several stages (`docs/dispatch/calibration.md`).

Conclusion: every setting in this plan is worth about 5 to 10 percent of a stage. Do them because they are cheap (0.65 to 1.63 USD each) and they pay back in two to eight stages. Do not expect more.

## 4. The tools, one by one

### 4.1 `claude-api`, subcommand `prompt-audit`

**What it does.** The skill `claude-api` is a guide to the Claude API and the latest models. Its `prompt-audit` subcommand reads prompts, skills and agent files (`CLAUDE.md`, rules, sub-agent files). It finds text that was written for older models, and instructions that the repository has outgrown or that contradict each other. It writes a report with `file:line`, the pattern, the reason and a confidence level. It writes a proposed diff. It changes no file unless the request says so. It does not stop to ask questions: it states its assumptions in the report.

**Why it helps here.** The skill text, the persona files and the protocol are prompts that every session reads. The skill itself says that prompts written for earlier models are often too prescriptive for Fable 5.2 and reduce its output quality. The operator's instruction of 2026-12-12 says the skill must not limit the model for any class (protocol section 1.5). Stage N2 changed the text for that goal. No one has run a line-by-line audit against the latest models.

**How to use it.** Run it after Stage T1, because T1 edits `SKILL.md`. Give it the target models (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5) and the files: `SKILL.md`, `AGENTS.md`, `adapters/*.md`, `models/*.md`, `eval/subject-prompt.md`, `templates/*.md`. Ask for the report and the diff only. Read the "keep list" in its report: it names text that must not be deleted. For each proposed change, check it against the class floor of `SKILL.md` (Stage Q8, section 5 of this file).

**Limits.** The skill's model table says "cached 2026-11-03". Check any figure against `pricing/` before you use it. Do not use the other subcommands of this skill here: they write or tune API code (`cost-optimize`, `build-eval`, `hillclimb`, `migrate`), and this project has none. The protocol forbids direct transport and API keys (section 1.5).

### 4.2 `skill-creator` (the description optimiser)

**What it does.** The skill makes and improves skills. Its description optimiser takes a list of test prompts, each marked "should trigger" or "should not trigger". It runs each prompt three times with `claude -p`, splits the list 60 to 40 into train and test, proposes a new description, and repeats up to a set number of times. It reports the best description by test score. It uses the operator's Claude Code login. It needs Python (3.14.7 is installed here).

**Why it helps here.** The existing evaluation (`eval/`) measures the verdict after the skill runs. Nothing measures whether the skill runs at all. The skill fires only when the model reads the description and decides it fits. In this repository `AGENTS.md` and the hook force it. In other projects only the description and one pointer line do. A skill that never fires has value zero. The description is 477 characters, and its trigger conditions ("Use before starting a stage of more than ten turns...") start after character 250. A shortened listing can cut them.

**How to use it.** (1) Move the trigger words into the first 120 characters of the description. This costs nothing and needs no run. (2) Write 20 realistic test prompts: 10 that must trigger and 10 near misses. (3) Run the loop with `--max-iterations 2`. (4) Read the held-out score, not the train score. (5) Apply the new description only if the test score rises.

**Limits.** The loop spends real tokens: at most 120 headless runs with two iterations. This file estimates 6 to 24 USD (low confidence; no run has been priced). It needs the operator's yes (D32). Do not use its packaging or its viewer for this project. Do not add Claude-only front matter fields to `SKILL.md` (section 4.13).

### 4.3 `fewer-permission-prompts`

**What it does.** The skill scans past transcripts for common read-only shell and MCP calls. It then adds a ranked allowlist to the project `.claude/settings.json`.

**Why it helps here.** The operator chose autonomy (`docs/operator-preferences.json`). A session that stops at a permission prompt cannot work alone. The status file records one case: the weekly price refresh task "saved no permission mode, so a run can stop and ask". This project runs the same few commands again and again: `node scripts/check.mjs`, `node scripts/dispatch.mjs`, `node scripts/install.mjs --check`, `git status`, `git log`.

**How to use it.** Run it once. Write the result to `.claude/settings.local.json` (decision D31, option A), not to the shared file. Keep each rule narrow: `Bash(node scripts/check.mjs)`, `Bash(node scripts/dispatch.mjs *)`. Do not allow `node *`, `git push *` or `git commit *`. Read every rule before you accept it. A file in `.claude/settings.json` is public in this repository.

**Limits.** An allow rule is a risk that you accept for each command. A broad rule accepts the risk for every command that it matches, so keep each rule narrow.

### 4.4 `update-config`

**What it does.** The skill edits Claude Code settings: permissions, environment variables and hooks. It explains that a hook is the only way to make something happen automatically, because the harness runs hooks and the model does not.

**Why it helps here.** Stage Q1 to Q3 change settings files. A wrong key in strict JSON gives a Settings Error. The skill knows the file scopes and the merge rules.

**How to use it.** Use it for every edit of `.claude/settings.json` and `.claude/settings.local.json`. After the edit, run `/status` to see which sources loaded, and `claude doctor` to see rejected entries.

**Limits.** It changes configuration. Each use needs the operator's yes for the file and the key.

### 4.5 `simplify`, `code-review` and `security-review`

**What they do.** `simplify` reviews changed code for reuse, simplification, efficiency and altitude, then applies the fixes. It does not look for bugs. `code-review` reviews the current diff, or a named pull request, for correctness bugs at a stated effort level (`low` to `max`, and `ultra` in the cloud). `security-review` checks the pending changes of the branch for security faults.

**Why they help here.** The acceptance of Stage N2 found 53 findings in the work of sessions that had passed their own gate. A cheaper first review before the acceptance session can remove the easy findings. The scripts read files, follow redirects (`pricing-pull.mjs`) and write the table that steers every decision, so a security read of those diffs is worth its cost.

**How to use them.** Run `code-review` at `high` on the diff of each build stage, before the merge. Never use `max` or `ultra` unless the operator asks: they are the most costly levels. Run `simplify` after the stage and run the gate again, because it edits code. Run `security-review` when a diff touches `scripts/pricing-pull.mjs`, `scripts/install.mjs`, `eval/run.mjs` or a workflow file.

**Limits.** No data shows how many findings each review gives for each dollar. The policy in section 5, note 3, records it for the next three stages. Keep one logical change for each commit (AGENTS.md rule 7).

### 4.6 `claude-code-setup:claude-automation-recommender`

**What it does.** The skill reads a codebase and recommends hooks, sub-agents, skills, plugins and MCP servers, one or two of each type. It is read-only. It uses web search for tools that fit the codebase.

**Why it helps here.** It is a second read that this plan did not anchor. Its reference lists are written for application code (React, databases). This project is Markdown and Node scripts, so expect a short result.

**How to use it.** Run it once, at `medium`, after Stage Q5. Compare its list with section 4. Add only the items that this plan lacks. Expect about 1 USD of cost on Sonnet (estimate).

**Limits.** It may recommend an MCP server that adds tokens to every turn. Reject any server that Stage Q1 would then prune.

### 4.7 `explain-usage`, `get_usage` and `scripts/session-cost.mjs`

**What they do.** `explain-usage` groups the tokens of a session (instructions, connectors, web research, files, sub-agents) and draws one chart. The session usage tool (`get_usage self`, or `/context` in the CLI) gives the live category sizes (section 2). `scripts/session-cost.mjs` prices a transcript and its sub-agent transcripts at the table in force.

**Why they help here.** Every plan item needs a before and after number. The persona rule 6.2 says: write the predicted number before the measurement.

**How to use them.** Use `get_usage self` at the start and the end of Stage Q1. Use `session-cost.mjs` for the measured cost of each stage and write it in `docs/dispatch/calibration.md`. Use `explain-usage` only when a person wants a picture.

**Limits.** The text of `explain-usage` reads transcripts at a path that is written for another environment (`$HOME/mnt/.claude/projects`). On this Windows machine the transcripts are under `~/.claude/projects`. Check the path before the first run. It weights costs by fixed ratios, not by the table in force. Prefer `session-cost.mjs` for any figure that goes into a record.

### 4.8 `session-dispatch` and `harness-dispatch`

**What they do.** `session-dispatch` (this project's product) decides, with arithmetic, to continue or to hand off, and which class and effort to use. `harness-dispatch` sends one self-contained task to a different agent command line (Claude Code, Codex, Antigravity) and returns one JSON result.

**Why they help here.** Use `session-dispatch` before every stage of more than ten turns, including each stage in section 5. Its value report (34 decisions on record) shows 7.10 USD spent to decide (27 records give a cost) and 176.23 USD of projected margins (26 records). A margin is a projection, not a measured saving. `harness-dispatch` suits a second opinion from another vendor on an audit (Stage Q7) at a price below the Fable class.

**How to use them.** Give each Q-stage its record in the handoff. Do not replace `eval/run.mjs` with `harness-dispatch`: the runner has tests and the other has none here.

**Limits.** The class floor of `SKILL.md` says Haiku at `medium` is below the bar (26 of 31 scenarios). Run the calculator on, and have a parser check the record, when a Haiku session runs the skill.

### 4.9 `loop` and `schedule`

**What they do.** `loop` repeats a prompt on an interval in one session. `schedule` makes tasks that start a cloud agent on a cron schedule. The desktop app also has local scheduled tasks.

**Why they help here.** The weekly price refresh (decision D21) already uses a local scheduled task. Nothing more is needed. A stale table stops the product, and a second alarm already exists (`.github/workflows/price-table.yml`).

**How to use them.** Do not add a `loop` to watch CI: the app does this itself for a bound pull request. After Stage Q3, run the weekly task by hand once and make sure it ends without a prompt.

**Limits.** A recurring task in a session expires after 30 days (sub-agent report, not checked).

### 4.10 Hooks (Claude Code feature, not a skill)

**What they do.** A hook is a command that the harness runs on an event. The project has one: `SessionStart` runs `.claude/helpers/operator-protocol.cjs`. Claude Code has many more events (section 2).

**Why they help here.** Today `SKILL.md` says "run me after a compaction" and "at any model change". The model must remember. A hook does not forget. The persona rule 6.5 says to prefer a cheap deterministic check to a judgement by the model. Four hooks fit:

1. `SessionStart` with matcher `compact`: print one line that says the context was compacted and the skill must run before the next stage.
2. `PostModelSwitch`: add context that says the model changed from X to Y, that the first request pays one cache miss, and that the skill must run before a stage of more than ten turns.
3. `PreCompact`: print instructions for the summary: keep the active handoff path, the stage name, the open decisions and the last gate result. Protocol section 3 says compaction loses the "why". The skill prices the loss as `L`, the turns of rediscovery.
4. `PreToolUse` with `if: Bash(git commit *)`: run `node scripts/check.mjs` (8.2 seconds today). Deny the commit on exit 1. Allow it on exit 0 and exit 2. Deny it when the command has no `TZ=UTC` (AGENTS.md non-negotiable 9, decision D20).

**How to use them.** Write one helper in `.claude/helpers/`, name each event in `.claude/settings.json` (the file that already holds the first hook), and test each path with `node:test` against a fixture. The helper must exit in under 5 seconds, except hook 4, which needs the gate time. Seeding (`install.mjs --seed`) copies the session-start helper, so decide whether the new helper joins the kit.

**Limits.** The `compact` matcher and the model-switch events were read on the live page. The page shows no `PostCompact` output that adds context. The match of `Bash(git commit *)` is an inference. Q2 must prove each one on the live CLI. A hook that blocks a commit can trap an unattended session, so it must allow exit 2.

### 4.11 Settings that cut the baseline and the prompts

**What they do.** `disableClaudeAiConnectors: true` removes the connectors that come from the account (video, drive, documents, literature search). `enabledPlugins` turns a plugin, and its skills, on or off. `permissions.allow` lists commands that need no prompt. `promptCacheTtl` and `subagentPromptCacheTtl` set the cache lifetime. `autoCompactWindow` sets where compaction starts.

**Why they help here.** Measured today: connectors, their instructions and skills are 50,092 tokens of the 88,435-token baseline. This project is Markdown and Node. It needs none of the video, drive, cloud, design or browser tools. Section 3 gives the saving.

**How to use them.** Put them in `.claude/settings.local.json` (D31 option A). Measure with `get_usage self` before and after. Keep the app's own session tools: the plan needs `start_session`. Do not set `autoCompactWindow` yet. The calculator prices K, so compute the effect with `node scripts/dispatch.mjs` first, then change it.

**Limits.** `disableClaudeAiConnectors` is honoured from any scope, including a shared file. A shared file in a public repository would switch off the connectors of every clone. That is why D31 recommends the local file. Local MCP servers (`graft`, the browser servers) use another key. Q1 reads the live page for it. This file did not confirm it.

### 4.12 Sub-agent files in `.claude/agents/`

**What they do.** A Markdown file with front matter defines a sub-agent: `model`, `effort`, `tools`, `maxTurns`, and more (section 2, sub-agent source). The Agent tool then names the type.

**Why they help here.** Four gains:
1. The model and the effort live in a committed file, not in each brief. The Agent tool takes an `effort` only when a standing instruction asks for it. A file is that standing instruction.
2. Least privilege. The price reader fetches vendor pages. A page can carry text that tries to steer the reader. A reader with only `WebFetch` and `Read` cannot run a command or write a file.
3. `maxTurns` caps a runaway stage. The ledger has stages at 1.2 to 1.8 times their projected turns, and one acceptance at 49 calls for 20 projected. The highest builder run is 120 calls (O6). A cap of 150 stops the rare loop and never stops a normal stage.
4. `omitClaudeMd` lets a reader skip the project files that it does not need.

**How to use them.** Make four files: `price-reader` (Haiku 5.5, `low`, tools `WebFetch` and `Read`, `maxTurns` 12), `stage-builder` (Sonnet 5.5, `medium`, `maxTurns` 150), `stage-acceptor` (Opus 5.5, `high`) and a read-only `explorer` (Haiku 5.5). Run each one once on a small task. Record the cost.

**Limits.** The field names come from a sub-agent report. Q5 starts by reading the page. A plugin sub-agent ignores some fields (`permissionMode`, `hooks`).

### 4.13 The size and front matter of `SKILL.md`

**What it is.** `SKILL.md` has 680 lines and 46,777 bytes (about 11,700 tokens, an estimate). The vendor guidance is under 500 lines. After a compaction only the first 5,000 tokens of an invoked skill are kept (section 2). That is about 43 percent of the text.

**Why it matters.** The skill is meant to run at the start of a stage, so a compaction in the middle of a run is rare. The risk is small. The cost is also small: 11,700 tokens at the cache-read price is 0.14 USD for 60 turns on Opus. The larger effect is on weaker models: a shorter text is easier to follow. The class floor shows Haiku below the bar (26 of 31).

**What to do.** Do not split the text now. Decision D10 and `docs/assessment-2026-12-12.md` (section 4) say each change to the text needs a measurement, and one Sonnet cell costs 40.00 USD (Stage N3, cell A1, list price). First run the audit (4.1). Split only if the audit finds that steps 5 and 6 can move to a reference file with no loss, and prove it with one Sonnet cell and one Haiku cell (14.17 USD). Do not add `model` or `effort` to the front matter: the skill must choose them, not force them. Do not add other Claude-only fields: eight harnesses read this file, and the installer checks that the copies are byte-identical. Use `settings.local.json` rules in place of `allowed-tools`.

### 4.14 The latest models, and the effort of each

Source for the figures: `pricing/2026-12-13.json` (Anthropic family read on 2026-12-06) and the class floor in `SKILL.md` (Stage N3, 2026-12-13). The vendor default effort is from the model notes in `models/`.

| Model | Class | Input / output per million tokens (USD) | Cache read (USD) | Vendor default effort | Measured in this project |
|---|---|---|---|---|---|
| Haiku 5.5 | haiku | 0.10 / 0.50 up to 100,000 tokens; 0.50 / 2.50 above | 0.01; 0.05 above | `medium` | `medium`: 26 of 31 scenarios, below the bar of 29 |
| Sonnet 5.5 | sonnet | 2 / 10 | 0.10 | `high` on the API, `medium` in Claude Code | `medium`: 30 of 31; `low`: 10 of 10 on the core set |
| Opus 5.5 | opus | 4 / 20 | 0.20 | `medium` | `high`: 10 of 10 on the core set. No row at `medium`. |
| Fable 5.2 | fable | 8 / 40 | 0.20 | `high` (the guide says `xhigh` only where a gain is measured) | `high`: 10 of 10; `xhigh`: 4 of 4; `max`: 2 of 2 |

Two uses of this table.

1. **The Opus effort probe (policy E1).** The protocol says "lower effort first; raise on measured failure". The Opus note starts at `high`, and the vendor default is `medium`. No row exists at `medium`. On Sonnet, `medium` gave 752 output tokens per turn against 1,052 at `high` (a 29 percent cut). If Opus behaves the same way (an assumption), output falls from 1,427 to about 1,020 per turn. The cost per turn falls from 0.0785 to 0.0704 USD, which is 10 percent, or 0.49 USD per 60-turn stage. Run the next Opus stage that is not a design stage at `medium`. Let the acceptance session judge the quality. Write the row in the ledger. This costs nothing extra.
2. **Haiku in this app.** The baseline passes 100,000 tokens within a few turns, so Haiku pays its higher rows at once. Pruning the baseline (Q1) keeps a Haiku stage under the threshold for about 25,000 more tokens of messages. Use Haiku only for stages with a check script as the oracle (protocol section 2).

### 4.15 A Claude Code plugin for the skill

**What it is.** A plugin can carry a skill, hooks and sub-agent files in one package, with an install step and updates. Today `install.mjs` copies the skill and prints a pointer block that the operator pastes by hand.

**Why it could help.** The four hooks of 4.10 would install with the skill. A user would not paste anything.

**What to do.** Make it a design stage only (Q10). Nobody on this project has read the plugin page. The skill must stay portable to seven other harnesses, so the plugin would be a second package, not the canonical form. Do not build it before Q2 and Q5 work.

### 4.16 Tools that do not help here

| Tool | Why not |
|---|---|
| Agent SDK, the Messages API, Batch (50 percent cheaper), `claude -p --bare` | They need an API key. Protocol section 1.5 forbids a key and direct transport. Batch would cut the 200.32 USD evaluation by half, but only the operator can lift the rule. |
| `claude-api` subcommands `cost-optimize`, `latency-optimize`, `build-eval`, `hillclimb`, `migrate`, `harness-audit` | They tune API code and API evaluations. This project has no API code and has its own runner. |
| The `Workflow` tool | It starts many agents and needs the operator's own request. The runner `eval/run.mjs` already runs the cells with tests. |
| `/init` | It writes `CLAUDE.md`. If the sub-agent report is right, Claude then stops reading `AGENTS.md`. Do not run it. |
| Fast mode (`/fast`) | It costs twice the price on Opus 5.5 (claude-api skill, cached 2026-11-03) and buys speed, not savings. |
| `trail` and `graft` | Both are installed. This repository is mostly Markdown. This session did not use either, so this file makes no claim about their saving. Measure one stage with `graft` before you rely on it. |
| `impeccable`, `animate`, the vidIQ skills, the Cloudflare skills | They are for interfaces, video and cloud. They only add listing tokens here. Q1 removes them from this project. |

## 5. The plan

Order by value for cost, highest first. "Cost" is the projection of one stage: turns T times the cost per turn of section 3. T is an estimate. Time is wall clock from protocol section 7, and review time is extra.

| Rank | Stage | Class, effort | T | Cost (USD) | Time | Waits for |
|---|---|---|---|---|---|---|
| 1 | Q1: measure and prune the baseline | sonnet, `medium` | 25 | 0.81 | 20 to 45 min | D31 |
| 2 | Q3: allowlist for unattended sessions | sonnet, `medium` | 20 | 0.65 | 20 to 45 min | Q1 (same file) |
| 3 | Q2: four hooks, the description front-load, tests | sonnet, `medium` | 50 | 1.63 | 30 to 60 min | Nothing |
| 4 | Q4: trim `docs/status.md` and add a size rule to the gate | sonnet, `medium` | 30 | 0.98 | 20 to 45 min | T1 (same file) |
| 5 | Q5: four sub-agent files and one trial run each | sonnet, `medium` | 30 | 0.98 + 0.5 trials | 20 to 45 min | Nothing |
| 6 | Q7: audit of the text against the latest models (read only) | opus, `high` | 40 | 3.14 | 30 to 75 min | T1 |
| 7 | Q6: trigger measurement, 20 prompts, 2 iterations | sonnet, `high` | 40 | 1.42 + 6 to 24 of runs | 45 to 90 min | D32, Q2 |
| 8 | Q8: apply the accepted audit changes and prove them | opus, `high` | 40 | 3.14 + 14 to 40 of cells | 60 to 120 min | Q7, the operator's yes |
| 9 | Q10: design of a plugin package | opus, `high` | 30 | 2.36 | 30 to 75 min | Q2, Q5 |
| 10 | Q9: scoped security scan of the fetch and install scripts | not projected | n/a | quote first | n/a | The operator's own request |

The first five stages cost 5.57 USD (0.81 + 0.65 + 1.63 + 0.98 + 1.50). With Q7 the total is 8.71 USD. The runs in Q6 and Q8 are the only large spends. The cells in Q8 are priced from Stage N3: Sonnet at `medium` 40.00 USD, Haiku at `medium` 14.17 USD at list price. The Q6 figure is a guess: no headless trigger run has been priced.

Why this order.

1. **Q1 pays back first.** It saves 0.18 to 0.36 USD per 60-turn stage and costs 0.81 USD. It pays back in 2.3 stages on Opus or Fable and 4.5 stages on Sonnet. It also gives the real numbers for every later stage.
2. **Q3 is next, because the weekly refresh task can stop at a prompt.** It saves time, not tokens.
3. **Q2 makes the skill fire by itself.** Its value is large if it works and cannot be priced today. The value report shows what a fired decision found: 176.23 USD of projected margin for 7.10 USD.
4. **Q4 stops the file that grows without a limit.** Trimming 36,000 bytes to 12,000 saves about 6,000 tokens, which is 0.12 USD on Opus or 0.06 USD on Sonnet per session. The gate rule keeps it small.
5. **Q5 is hard to price.** It gives a cap on turns, least privilege for the reader of web pages, and fixed class and effort.
6. **Q7 is the one that answers the question of the latest models.** It is ranked below the cheap stages because its cost is higher and its result is unknown until it runs.
7. **Q6 and Q8 cost the most.** They need the operator's yes.

Notes on the stages.

1. **Q1.** Kick-off facts: the target is the sum of MCP tools, MCP server instructions and Skills, now 50,092 tokens. The prediction is 20,000 or fewer. The done test is `get_usage self` in a fresh session of this project. Write the before and after in `docs/dispatch/baseline-2026-12-19.md`. Write the settings only in `.claude/settings.local.json`.
2. **Q2.** The done test is four `node:test` cases that run the helper with fixtures, one for each hook path, and a green gate. The description of `SKILL.md` changes: the trigger words move into the first 120 characters, and the whole description stays under 600 characters. The checks of `scripts/check.mjs` on the front matter must still pass. Add a line to `CHANGELOG.md`.
3. **Measure the reviews.** For the next three build stages, record the findings of `code-review` at `high` before the acceptance and the findings of the acceptance session. Compute findings for each dollar. This is a policy, not a stage.
4. **Q7.** The report is `docs/assessment-<date>-prompt-audit.md`, in ASD-STE100. Each finding has a file and line, the pattern, the reason, the confidence and a proposed diff. No file of the skill changes in this stage.
5. **Q8.** Each change from Q7 that alters the meaning of `SKILL.md` needs a cell run (D10). A change of wording only needs the gate and the tests.

### 5.1 Kick-off prompt for Q1

Set the model to `claude-sonnet-5-5` and the effort to `medium`. Then give this prompt.

```
Run Stage Q1 of docs/optimisation-2026-12-19.md: measure and prune the session baseline for this project. First read docs/operator-protocol.md and AGENTS.md as usual, then run node scripts/check.mjs and report the counts. Record get_usage self for a fresh session (categories). Find the live Claude Code settings keys for disabling local MCP servers and for enabledPlugins at project scope. Propose a .claude/settings.local.json that removes the connectors, plugins and skills this project does not use (decision D31, option A: local file only, never the shared file). Predict the new MCP tools, MCP server instructions and Skills total (target 20,000 tokens or fewer) before you test. Test in a fresh session, record before and after in docs/dispatch/baseline-2026-12-19.md, update docs/status.md and CHANGELOG.md, run the gate, commit with TZ=UTC. Stop at any step that needs a decision of the operator and use the five-part format.
```

## 6. Calendar order and conflicts

| When | Stage | Why |
|---|---|---|
| Now | T1 (already in `docs/handoffs/2026-12-13-stage-t1-both-sides-compact.md`), opus, `high` | It edits `SKILL.md`, `eval/`, `examples/`, `CHANGELOG.md` and `docs/status.md`. It is open and unblocked. |
| Now, in parallel with T1 | Q1 then Q3 (one session each, in series, same settings file), Q2, Q5 | They touch `.claude/`, `scripts/` and `CHANGELOG.md`. Q2 also edits the front matter of `SKILL.md`: do it after T1 merges, or give T1's session the description change. |
| After T1 merges | Q4, Q7 | Both read or edit files that T1 changes. |
| After the operator's yes | Q6, then Q8 | They spend the most. |
| Later | Q10, and Q9 if the operator asks | Design only. |

No new handoff file is written today. The newest handoff by name is the active one, and the session-start hook announces it. A new file would hide T1. The operator picks the first Q-stage, and that session writes its handoff. If the operator wants Q1 to start at once, the prompt in section 5.1 is its brief.

## 7. Decisions for the operator

**D31. Where the pruning of connectors and plugins is stored.**

```
Decision:      Which settings file holds the connector and plugin changes of Q1 and Q3.
Options:       A: .claude/settings.local.json (this computer only, not in git).
               B: .claude/settings.json (shared, in the public repository).
               C: no pruning.
Pros and cons: A: no effect on other people; each other machine repeats the step.
               B: one change for all; the key disableClaudeAiConnectors then applies to every clone that trusts the folder.
               C: no work; the 50,092 tokens stay, and 30,000 of them cost 5 to 9 percent of each stage.
Blast radius:  A: this computer. B: every person who clones the public repository. C: none.
Recommended:   A, because the connectors are the operator's choice for this machine, and a public repository must not switch off other people's tools.
```

**D32. Spend for the trigger measurement (Q6).**

```
Decision:      Whether to spend on 120 headless runs to measure if the skill fires.
Options:       A: run with 2 iterations, cap 25 USD at list price.
               B: only move the trigger words (free) and run nothing.
               C: 5 iterations, 300 runs, cap 60 USD.
Pros and cons: A: a held-out score; the cost is a guess (6 to 24 USD).
               B: no spend; no proof that the skill fires.
               C: the best description; the cost rises 2.5 times and the gain is unknown.
Blast radius:  A and C: the cost, and one edit to the description of SKILL.md. B: none.
Recommended:   A, because a skill that does not fire has value zero in other projects, and the cap is 12 percent of the 200.32 USD that Stage N3 spent.
```

**D33. The always-loaded kit.**

```
Decision:      Whether sessions load the full persona (50,520 bytes) and protocol (35,173 bytes) at start.
Options:       A: keep both; trim only docs/status.md (Q4).
               B: AGENTS.md carries a one-page extract; the persona and the protocol load on demand.
               C: B plus a measured test of quality on three stages.
Pros and cons: A: no change in behaviour; the kit stays about 35,000 tokens.
               B: saves about 0.21 USD (Sonnet) to 0.43 USD (Opus) per 60-turn stage, 9 to 11 percent; the protocol says it is "loaded on every session and binding", so a weaker class may skip a rule.
               C: the evidence for B; costs three stages of attention and no number exists yet.
Blast radius:  A: none. B: every session of every class. C: three stages.
Recommended:   A, because no measurement shows that a smaller kit keeps quality, and the operator wrote the instruction that every session loads it.
```

## 8. Limits of this file

- The sizes in tokens are bytes divided by 4. They are estimates.
- The costs in section 5 use 130,000 tokens of average context and 3,000 tokens of fresh input per turn. These are assumptions. The turns T are estimates, and the ledger shows that T is the input that is most often wrong.
- The Haiku and Fable output per turn (1,000 and 1,500) are defaults, not measured.
- The saving of Q1 assumes 30,000 pruned tokens. It is not measured.
- The Q6 cost range is a guess. No headless trigger run has been priced.
- Facts marked "Sub-agent" in section 2 were not read by this session. Facts marked "Not proven" need a test.
- This session read about the first 100,000 characters of the skills page and of the hooks page. The rest was not read.
- The description of a skill that this file explains (`fewer-permission-prompts`, `simplify`, `code-review`, `security-review`, `update-config`, `harness-dispatch`, `schedule`, `loop`) comes from its one-line description in the session skill list. This session did not open their full text. `claude-api`, `skill-creator`, `claude-automation-recommender` and `explain-usage` were read in part or in full.
- The effect of a lower effort on Opus (policy E1) is an analogy from Sonnet.
- The weekly price refresh task was not checked.

## 9. Sources

- Skills: https://code.claude.com/docs/en/skills
- Hooks: https://code.claude.com/docs/en/hooks
- Settings: https://code.claude.com/docs/en/settings
- Sub-agents: https://code.claude.com/docs/en/sub-agents
- Prompt caching: https://code.claude.com/docs/en/prompt-caching
- Model configuration: https://code.claude.com/docs/en/model-config
- Memory and `AGENTS.md`: https://code.claude.com/docs/en/memory
- Price table in force: `pricing/2026-12-13.json`
- Class floor and evaluation: `SKILL.md`, `eval/results-2026-12-13.md`
- Ledger and value report: `docs/dispatch/calibration.md`, `docs/dispatch/value-report-2026-12-12.md`
- Operator rules: `docs/operator-protocol.md`, `AGENTS.md`, `docs/operator-preferences.json`
