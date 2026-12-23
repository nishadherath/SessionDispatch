# Design: a Claude Code plugin for the skill (2026-12-24)

Stage Q10 of `docs/optimisation-2026-12-19.md` (section 4.15), piece F of Stage V3. Design only: no code changed. Text examined: commit `dd88b74`. Prices: `pricing/2026-12-22.json`.

Marks: **[page]** a vendor page says it. **[test]** I ran it on this computer (section 1.2). **[estimate]** a calculated or judged figure. **[not verified]** no page and no test shows it.

## 0. Answer first

**Do not build the plugin now.** It is possible, it is small, and it is not worth its cost today.

- The operator already has the skill and the hook on this computer. For the operator, a plugin replaces one command (`node scripts/install.mjs`) with a different one.
- A plugin does not save tokens. The text costs the same in each form (section 11).
- A plugin helps other people and other computers: one install command, updates, and no change to `settings.json` by our code. This repository has no record of a second user.
- The build costs about 4.6 USD, with a range of 3 to 8 USD [estimate] (section 13).

Build it when one of these occurs: a second person asks to install the skill; the operator wants the skill on a second computer or in cloud sessions; or the operator wants to publish it.

Then use **form R**: this repository is the plugin and also its marketplace. Three small files are added. `SKILL.md` stays where it is, and no copy of it exists.

One result is important before any build: **two installed copies of the hook refuse every valid start** [test] (section 7).

## 1. Facts and tests

### 1.1 Facts from the vendor pages (read on 2026-12-24)

All pages are below `code.claude.com/docs/en/`.

| Fact | Page |
|---|---|
| A plugin with `SKILL.md` at its root, no `skills/` folder and no `skills` key loads as one skill | `plugins-reference` (Standard layout) |
| A folder in `~/.claude/skills/` with a `.claude-plugin/plugin.json` loads as `<name>@skills-dir`, in place, with no install step. Its root skill keeps its short command | `plugins/create` |
| An installed marketplace plugin is copied to `~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/`. The path changes at each version | `plugins/loading` |
| A plugin in a marketplace added from a local path loads in place. Edits apply at the next session, with no version change | `plugins/loading` |
| `${CLAUDE_PLUGIN_DATA}` stays after an update. Do not write state to `${CLAUDE_PLUGIN_ROOT}` | `plugins/components` |
| The shell that Claude uses does not get these variables. In the body of a skill, Claude Code replaces them with the path | `plugins-reference` (Environment variables) |
| The version comes from `plugin.json`, then the marketplace entry, then the commit. The same version means no update | `plugins/loading` |
| Automatic update is off for most marketplaces that are not from Anthropic | `plugins/install` |
| Hooks in `hooks/hooks.json` start with the session and do not wait for the skill | `plugins/components` |
| The same handler in two settings files runs once. The copy of a plugin stays separate, so it runs also | `hooks` |
| A matcher with only letters, digits, `_`, `-`, spaces, commas and bars is an exact name. Any other character makes it a regular expression | `hooks` |
| When hooks give different answers, `deny` wins | `hooks` (PreToolUse) |
| A plugin skill and a personal skill with the same name both load | `skills` |
| Of two plugins with one name, the installed one wins over the one in the skills folder | `plugins/loading` (Name conflicts) |
| Plugin sub-agents have the lowest priority. `hooks`, `mcpServers` and `permissionMode` in their files are ignored | `sub-agents` |
| `CLAUDE.md` at the root of a plugin is not loaded | `plugins/components` |
| Hooks run with the full rights of the user and outside the sandbox | `plugins/security` |

### 1.2 Tests on this computer

Claude Code 2.1.354, Windows 11. Each test used a temporary settings folder and copies of this repository. The program had a dummy key and the address of a closed local port, so no model request left the computer. I did not change the operator's settings.

| Test | Result |
|---|---|
| The payload with a manifest and `hooks.json`, in a skills folder | Loads. The command is `/session-dispatch`. The hook arms and `off` works |
| The same package from a local marketplace | Loads. The command is `/session-dispatch:session-dispatch`. The hook arms. `/session-dispatch off` also works |
| The full repository as plugin and marketplace (`"source": "./"`) | Loads. One skill, two hooks, no sub-agents |
| The matcher of today (`session-dispatch`) in a marketplace plugin | **The hook does not arm.** The matcher must be `^(session-dispatch:)?session-dispatch$` |
| One valid start, with the hook run from two copies | The first copy passes it. **The second copy refuses it** as "already started" |
| `claude plugin disable session-dispatch@skills-dir` | The hook stops, but **the skill disappears too** |
| `"defaultEnabled": false` in a skills folder | The skill stays. The hook is off |
| Both forms installed | One hook copy runs. The skill is in the list twice |

## 2. Three forms, and the recommendation

| | S: the skills folder | R: the repository root | B: a built package |
|---|---|---|---|
| What it is | `install.mjs` also writes a manifest and `hooks.json` into the copy of today | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and `hooks/hooks.json` in this repository | A script writes the payload (37 files) and the two plugin files to a branch, and a marketplace names that branch |
| Who it helps | A person with a checkout | All other people | All other people |
| Install | `node scripts/install.mjs --hook claude` | `/plugin install session-dispatch --marketplace nishadherath/SessionDispatch` | The same |
| Command | `/session-dispatch` | Long name; the short one passed one test | As R |
| Size on disk | 0.6 MB | 13.5 MB for each version (about 20 MB in blocks) | 0.6 MB |
| New machinery | None | None | A build, and a workflow that can push |
| Main weakness | No update without the checkout | Other people get `docs/` and `eval/` too | A generated copy that can be behind |

**Recommendation: R, when a trigger of section 0 occurs.** R has no build step and no second copy. B is better only if the size or the raw results (section 10) become a problem. S is useful only if the operator wants the hook out of `settings.json`; it can use the files of R.

A local marketplace that points at the operator's checkout looks attractive, because no copy can be behind. Do not use it: each branch change and each half-finished edit of `SKILL.md` or the hook would apply to all new sessions.

## 3. What goes in the package

| Item | In or out | Reason |
|---|---|---|
| `SKILL.md`, `pricing/`, `templates/`, `examples/`, `models/`, the shipped scripts | In | The payload of `install.mjs` |
| The dispatch hook (`UserPromptExpansion`, `PreToolUse`) | In | It belongs to the skill and works in each project |
| `.claude/helpers/operator-protocol.cjs` and `project-events.cjs` | Out | They read `docs/handoffs/` and run `scripts/check.mjs` of this project. In another project they are wrong |
| `.claude/agents/` (four files) | Out | Their texts name `AGENTS.md`, the gate and `pricing/`. Also, they add about 165 tokens to each session [test] |
| The pointer block | Out | A plugin cannot add text to `AGENTS.md` or `CLAUDE.md` |

In form R, project files are on the disk of the user but they are not active: Claude Code reads plugin parts only from the plugin folders. The test with the full repository showed no sub-agents and only the two hooks. Rule: **do not make a folder `agents/`, `commands/`, `skills/`, `workflows/`, `monitors/` or `bin/` at the root of this repository.** The gate must check this.

Section 4.15 of the optimisation file says that a user "would not paste anything". That is only true if the description alone makes the skill start. Piece G measures it. If it does not, a `SessionStart` hook can print the pointer (about 50 tokens for each session [estimate]). Decide that after the measurement.

User-level sub-agents (a general builder and acceptor) are a different product. Do not add them until a second project asks for them.

## 4. One canonical text

`AGENTS.md` non-negotiable 2 stays true in form R with no new rule:

1. The plugin reads `SKILL.md` at the root. No file is copied, generated or linked.
2. `hooks/hooks.json` becomes the one owner of the events and matchers. `hookGroups()` in `install.mjs` reads that file and replaces `${CLAUDE_PLUGIN_ROOT}` with the installed path. Today the list is in the code.
3. The gate checks three things: the version in `plugin.json` is the same as in `package.json`; no forbidden folder is at the root; `SKILL.md` has no `${CLAUDE_` text, because other harnesses would read it literally.

Links are not a solution. `AGENTS.md` non-negotiable 6 forbids them, and `plugins/host-marketplace` says that some links are not copied.

## 5. Prices

The rule is that figures older than 14 days are refused. A plugin copy is replaced at an update, and `pricing-pull.mjs` writes into the copy it runs from.

| Option | For | Against |
|---|---|---|
| P-a: no change. A release brings new tables, and `pricing-pull.mjs` fills the time between | No code. A lost table comes back with one command, because it came from this repository | A table that the user made by hand in the copy is lost at the next version |
| P-b: also read `${CLAUDE_PLUGIN_DATA}/pricing/` | Nothing is lost | The scripts do not get that path in the shell. `SKILL.md` would need Claude-only text |
| P-c: a hook pulls the table at session start | No action by the user | Network use in each session without a request, and finding V3E-9: nobody sees what changed |

**Recommendation: P-a.** Two rules come with it. A price refresh in this repository raises the patch version, because without that no plugin user gets it. The plugin README says: do not edit a table in the plugin copy.

## 6. The dispatch hook

- **Start.** If you install the plugin, the hook is on. Today it needs `--hook claude`. The hook acts only in a session that called the skill, so other sessions see no change. It still starts Node at each call of `Skill`, `Agent`, `Workflow` and `start_session` (216 ms in one test).
- **State.** The armed state is in the temporary folder, by session id. It does not depend on the plugin path, so an update or a change of form keeps it.
- **Off for one session.** `/session-dispatch off`, as today [test].
- **Off for each session.** `SESSION_DISPATCH_HOOK=off`, as today. Do not disable the plugin for this: the skill goes too. In form S, `--hook` writes the two plugin files into the copy and `--unhook` deletes them.
- **Update in a session.** The hook keeps the old path until `/reload-plugins` or a new session [page: `plugins/loading`].
- **Matcher.** Use the regular expression of section 1.2. It also works for the installer's entry.
- **Read-only sub-agents.** The hook knows them by name. A plugin sub-agent has a prefix, so it would need its own entry. This is one more reason to leave sub-agents out.

## 7. The installer beside the plugin, and the double install

The installer stays. It serves six harness names, project copies and `--seed`. The plugin serves Claude Code only.

**The danger.** The settings entry and the plugin entry are different handlers, so both run. The first one records the start. The second one finds the record and refuses the start, and `deny` wins. The user sees "already started" for each correct start. Two protections are necessary:

1. **In the hook (the main one).** The marker of a start also holds the `tool_use_id` of the call. A second copy that finds the same id lets the call pass. The marker must be complete when it becomes visible, because the copies run at the same time. That both copies get the same id is [not verified]; stage P1 must prove it first.
2. **In the installer.** `--hook claude` stops if the plugin is enabled, and names it. `--check` prints one of four states: none, settings, plugin, **both**.

An old settings hook does not have protection 1. Thus the migration always removes the settings entry first (section 12).

If the user copy and the plugin are both there, the skill is in the list twice. This costs about 110 tokens and does no other harm.

## 8. Versions and updates

- `version` in `plugin.json` equals `package.json` (now 1.4.0). Do not write it in the marketplace entry.
- Do not leave the version out. Then each commit on `main` would be an update for each user. This repository makes many commits that change only `docs/`.
- A release is: raise the version, one changelog line, gate green, tag. Users get it with `claude plugin update session-dispatch@<marketplace>`, or automatically if they turned that on.
- A careful user pins a tag: `/plugin marketplace add nishadherath/SessionDispatch#v1.5.0`.
- The marketplace name must be unique and permanent. Proposal: `nishadherath`. A change breaks each install.

## 9. Other harnesses

No change. The seven other harnesses do not read the plugin files. Two points:

- Cline and Gemini read the Claude copy in `~/.claude/skills/session-dispatch/`. A plugin path changes with each version, so it cannot replace that copy. **On a computer with Cline or Gemini, keep the user copy.**
- If another harness has its own plugin format, that is a separate adapter with its own check. I did not look.

## 10. Security

The review is `docs/security-review-2026-12-24.md`. Piece K corrects the script findings; that work was not on this branch.

| Point | Effect of a plugin | Rule |
|---|---|---|
| Our hook runs on other people's computers with their full rights | New. Before, only a person who ran `--hook` had it | Build after V3E-5, V3E-7 and V3E-15 are corrected |
| An update changes code without a review by the user | New | Leave automatic update off, and document the pin to a tag |
| A person with write access to `main` reaches each user | New | Protect `main` before the first release. The present state is [not verified] |
| V3E-14: raw evaluation results are in the repository | Form R copies them to each user | Correct V3E-14 first, or use form B |
| V3E-2: `--seed` copies the push approval | `install.mjs` is in the copy, but nothing runs it | Correct V3E-2 first |
| V3E-9: a pulled table applies with no view of the change | The same as today | P-c of section 5 is refused for this reason |
| Our code that changes `settings.json` | Not necessary for plugin users | A gain: Claude Code writes its own key |
| `node` is started by name | The same as today. Whether a `node.exe` in the project folder can run is [not verified] | Test it in P3 (compare V3E-3) |

## 11. Tokens for each session

Source: `claude plugin details` in the tests. The program says that its figures are estimates.

| Case | Added to each session | When the skill runs |
|---|---|---|
| The user copy of today | about 110 [estimate, the same name and description] | about 14,800 |
| Form S | 0 more than today | the same |
| Form R in place of the user copy | about 114, thus about 0 more than today | the same |
| Form R beside the user copy | about 110 more | the same |
| Form R with the four sub-agents | about 165 more | the same |

110 tokens in a 60-turn stage on Opus 5.6: 110 x 60 x 0.20 / 1,000,000 = 0.0013 USD to read, and 110 x 8 / 1,000,000 = 0.0009 USD to write once. This is no reason for or against a plugin. Hooks add no tokens unless they answer.

## 12. Migration and the way back

**To the plugin**, on one computer, in this order:

1. `node scripts/install.mjs --unhook claude` (removes the settings entry).
2. Remove `~/.claude/skills/session-dispatch/`, but only if Cline and Gemini do not use it.
3. Add the marketplace and install the plugin. Start a new session.
4. `node scripts/install.mjs --check` must say `plugin`, not `both`.

**Back:** `claude plugin uninstall session-dispatch@nishadherath`, then `node scripts/install.mjs` and `--hook claude`. The plugin keeps no data of its own, so nothing is lost except hand-made price tables in its copy.

**To stop the plugin for all users:** remove the entry and map its name to `null` in `renames` [page: `plugins/host-marketplace`]. Copies stay on the computers of users who do not update.

## 13. Stages and cost

Method: `docs/operator-protocol.md` section 6. Context grows from 30,000 tokens by 2,000 a turn, so C = 30,000 + 1,000 x T. F = 3,000, O = 1,500. Cost = T x C x read + T x F x write + T x O x output, at the 5-minute write price (a sub-agent).

| Stage | Content | Class, effort | Turns | Cost (USD) |
|---|---|---|---|---|
| P1 | The hook guard with the `tool_use_id` proof, the matcher, `hooks/hooks.json` as the owner, `plugin.json`, the gate checks | sonnet, high | 45 | 0.34 + 0.34 + 0.68 = 1.35 |
| P2 | `marketplace.json`, the four states of `--check`, the stop in `--hook`, the README, `docs/installing.md`, the adapter, the release steps | sonnet, high | 50 | 0.40 + 0.38 + 0.75 = 1.53 |
| P3 | Acceptance: install from the public repository, one update, the way back, command line and desktop app, the `node.exe` test | opus, high | 30 | 0.36 + 0.45 + 0.90 = 1.71 |
| | **Total** | | 125 | **4.59** |

The turns are [estimate]. Past stages measured about 0.5 to 1.8 times their projection, so the range is about 3 to 8 USD. Time by protocol section 7: 70 to 165 minutes, plus the operator's review. P1 and P2 both write `install.mjs`, so they run in series. P3 needs the operator's yes for the publication and, in the desktop app, the operator's hand for the typed command.

Form S alone: P1 and a 15-turn acceptance (0.81), thus about 2.2 USD. The upkeep of form R is one version change at each price refresh, about every two weeks. Without it, plugin users get stale tables.

## 14. Decisions for the operator

The numbers are the next free ones on this branch. The dispatcher can change them.

```
Decision:      D37. Whether and when to build the plugin.
Options:       A: not now; build form R when a trigger of section 0 occurs. B: build form S now. C: build form R now.
Pros and cons: A: no cost; other people continue to need a checkout. B: the hook leaves settings.json, about 2.2 USD; no new user is served. C: one install command for all, about 4.6 USD and an upkeep every two weeks; no known user.
Blast radius:  A: none. B: this computer. C: each person who installs, because our hook runs with their rights.
Recommended:   A, because no second user is on record, and the plugin gives the operator no saving.
```

```
Decision:      D38. The form for other people, when D37 says build.
Options:       A: form R, the repository root. B: form B, a built branch.
Pros and cons: A: three files and no copy; 13.5 MB for each version, with docs and eval. B: 0.6 MB and only the payload; a build and a workflow with push rights.
Blast radius:  A: users store our project files. B: a wrong build reaches users while the repository is correct.
Recommended:   A, because it keeps one canonical text with no machinery. Change to B if V3E-14 stays open.
```

```
Decision:      D39. Whether the hook is on when a person installs the plugin.
Options:       A: on. B: off, with a plugin option to start it. C: not in the plugin.
Pros and cons: A: the rule is strict from the first run; a new user can meet a refusal. B: no surprise; most users never start it. C: the simplest package; the strict rule is lost.
Blast radius:  A: only sessions that call the skill. B and C: sub-agents can start without a plan.
Recommended:   A, because it acts only after the skill is called, and "/session-dispatch off" ends it. The README must say so in its first lines.
```

## 15. Limits of this file

Not verified:

- An install from GitHub, an update between two versions, and automatic update. I tested local marketplaces only.
- The desktop app, cloud sessions, macOS and Linux. All tests used the command line on Windows without a screen. The page `plugins/install` says that a cloud session needs the plugin in the claude.ai account.
- That two hook copies of one call get the same `tool_use_id`. The page `hooks` says that `PreToolUse` input has the field.
- The refusal by the second copy ran from the script directly, not through a live sub-agent start.
- That no second user exists. I found no record of one; I did not look outside this repository.
- I read parts of the pages `hooks`, `skills` and `sub-agents` through a page reader that quotes them, not in full.
