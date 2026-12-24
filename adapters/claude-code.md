# Adapter: Claude Code (CLI and desktop app)

## Where it goes

- User level, every project: `~/.claude/skills/session-dispatch/SKILL.md`
  (on Windows `C:\Users\<you>\.claude\skills\session-dispatch\SKILL.md`),
  with `pricing/`, `templates/`, `examples/`, `models/` and `scripts/` beside it. Verified on
  2026-10-27: skills in that folder appear in every session's skill
  list on the operator's machine.
- Project level: `<repo>/.claude/skills/session-dispatch/SKILL.md`, same
  layout. Use it to pin a version in a repository others clone.

`node scripts/install.mjs --user` or `--project <repo>` does the copy.

Verified on 2026-10-30: the user copy was refreshed and a Claude Code CLI session
given scenario 03 by hand wrote a record in the skill shape. The
2026-10-27 line above stands.

## How it loads

Claude Code reads the front matter of every skill at session start and
loads the body when the skill is invoked (`/session-dispatch`) or when
the model judges the description matches. The pointer block below makes
the trigger explicit for projects under the operator protocol.

## Pointer block

Paste into the project's `AGENTS.md` or `CLAUDE.md`:

```
Session dispatch: before a stage of more than ten turns, at any model or
effort change, after a compaction, or before delegating more
than a short read-only task, run the
`session-dispatch` skill and paste its record into the handoff.
```

## The hook (optional, Claude Code only)

A rule in a text can be missed. This hook makes one rule strict: after the skill is called or typed
in a session, a sub-agent or a session starts only when its prompt names a piece of a plan that
`scripts/plan-check.mjs` accepts (`Dispatch: <path of the plan> piece <id>`). The start must give
the piece's model and effort, give a piece that writes in a repository its own worktree, and be the
only start of that piece at its `restarts`.

- Install: `node scripts/install.mjs --hook claude`. It merges its entries into
  `~/.claude/settings.json`, after a dated backup beside it (one for each day). Remove: `--unhook claude`. State:
  `--check`.
- It acts only in a session that called the skill. Agents that only read (`Explore`, `Plan` and the
  like) and a piece's own helpers always pass. A workflow called by name passes with a message.
- A fault in the hook itself lets the call pass, with a warning.
- To end it for the session, the operator types `/session-dispatch off`, with no other word. The
  model cannot do this, and a later call of the skill by the model does not switch it on again; the
  operator's next `/session-dispatch` does.
- A start is recorded before the tool runs. When the harness then refuses that start, add 1 to
  `restarts` in the plan to start the piece again.
  To switch it off for each session, set `SESSION_DISPATCH_HOOK=off` in the environment of Claude
  Code.
- Verified live on 2026-12-22 in the command line (2.1.354), with the hook written by the installer:
  the typed command arms the session; a start without a plan line, a writing piece without a
  worktree, a piece with open needs and a second start of one piece are refused; a valid piece
  passes; after `/session-dispatch off` a free start passes. A resumed session stays armed.
- Verified live on 2026-12-22 in the desktop app: a call of the skill by the model arms the session
  (`PreToolUse`), and a sub-agent start without a plan line is refused. Not verified there: the typed
  command (`UserPromptExpansion`), which only the operator can type.

## Model and effort

Read on 2026-12-12 (help text of `claude` 2.1.316 on this machine, and the vendor page
`code.claude.com/docs/en/model-config`):

- Command line: `--model <alias|name>` and `--effort <level>`. The help text names no values; the
  vendor page lists `low`, `medium`, `high`, `xhigh`, `max`. In a running session: `/model` and
  `/effort`.
- A sub-agent: the `Agent` tool takes a `model`. The vendor page says a sub-agent's level is set in
  its definition (`effort` in its front matter). That sentence is from a summary of the page and not
  verified word for word.
- Desktop app: a fresh session started with `start_session` takes a `model` and an `effort`, at or
  below its parent's (protocol section 5).

## Numbers

Desktop app: the session usage tool reports `tokensUsed`,
`contextWindow` and `autoCompactsAtPercent`. CLI: `/context`.
