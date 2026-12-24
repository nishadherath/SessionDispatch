# Acceptance of Stage V3, 2026-12-24

This file is in ASD-STE100. It is piece J of `docs/dispatch/2026-12-24-v3-outstanding.plan.json`.
The acceptor is a fresh sub-agent on `claude-fable-5-2` at `high`. It wrote none of the work.
The work is `git diff 03a80bf..e077e07` (65 files, 5,303 lines added, 541 removed).
Computer: Windows 11, Node 26.7.0, Claude Code 2.1.354.

**First save point.** This version holds parts 1 to 3 of the brief: the event scripts, the
installer and the skill text. The second half follows in the next commit.

## 1. Verdict so far

**Accepted with findings.** No finding of parts 1 to 3 blocks the release. Three findings must
be corrected before the tag (V3J-1, V3J-2, V3J-3). None of the three is a change of code.

- Gate at `e077e07`: `node scripts/check.mjs` exit 0, 221 files read, 0 findings.
- Full tests at `e077e07`, one run: 515 tests, 514 pass, 0 fail, 1 skipped (a POSIX test), 555 s.

## 2. Findings

Severity: **blocks** (blocks the release), **before** (correct before the release), **later**.

| Id | Severity | Where | Finding | Reproduction | Smallest correction |
|---|---|---|---|---|---|
| V3J-1 | before | `CHANGELOG.md` line 5 | The file has no line for Stage V3. The newest entry is Stage V2. AGENTS.md non-negotiable 8 asks for one dated line for each change that a user sees. The stage has such changes: the skill text (15 audit findings), `--seed --force` copies, the refusal of a link, no copied approval, exit 7 and `--accept-host` of the pull, unknown keys of a table refused, the limits of the plan checker, the network path refusal of the start script | `git diff --stat 03a80bf..e077e07 -- CHANGELOG.md` prints nothing | Add the dated lines before the tag |
| V3J-2 | before | `docs/status.md` lines 10 to 13, 45, 57 to 63 | The file is small (7,297 bytes) and its history is complete, but it does not name Stage V3. Line 45 says "No stage is in progress". Rows 3, 4, 7, 8 and 9 are still "To do". Line 13 says that the installed copies are behind by V1 and V2 only. AGENTS.md rule 11 asks for an update at each stage boundary | Read the file at `e077e07` | Update it when the stage is merged: done rows, the open findings of this record, the installed copies |
| V3J-3 | before | `.claude/helpers/project-events.cjs` lines 181 to 186 with `scripts/check.mjs` `checkVersion` | After the release tag, the gate gives exit 1 in each tree of this repository whose `package.json` still has the old version. The commit check then refuses each commit there. Piece I runs now in its own worktree, and two more app worktrees are open | In a temp clone at `e077e07`: `git tag v1.5.0`, then the gate gives exit 1 ("version 1.4.0 is behind the newest tag v1.5.0"), and the helper answers `deny` to `TZ=UTC git commit -m x` | An order, not code: merge piece I first, set the version in the release commit, tag last. Tell each open session to merge `main` before its next commit |
| V3J-4 | later | `.claude/helpers/project-events.cjs` line 36 | A heredoc whose end word is not letters, digits and `_` (for example `'END-OF-FILE'`) is not seen as a heredoc. Its body is read as commands. A body line `git commit -m x` gives a refusal for TZ, also when the command makes no commit | Helper input, tool `Bash`: `cat > notes.txt <<'END-OF-FILE'`, `git commit -m x`, `END-OF-FILE` on three lines. Result: `deny`. The same text with `EOF` passes | In the pattern, accept each end word: replace `([A-Za-z_]\w*)` with `([^\s'"<>\|&;()]+)` |
| V3J-5 | later | `.claude/helpers/project-events.cjs` lines 88 to 89 and 203 to 204 | Where the folder of a commit cannot be named from the text, a commit with no TZ is refused, and the reason says "This repository's commits". The folder can be another repository: `cd "$CLONE"`, `cd $(mktemp -d)`, `Set-Location $env:TEMP\x`, and each Git Bash path such as `/tmp/x` (it is resolved on the current drive, where it does not exist). The script of another repository never runs | Helper input: `cd /tmp/some-clone && git commit -m x`. Result: `deny` with the TZ text. With `TZ=UTC` the result is a note and no gate | Change the reason to say that the tree could not be named, and that TZ=UTC is necessary only for this repository. A second step: resolve `/tmp` to the temp folder of Git Bash |
| V3J-6 | later | `scripts/dispatch-hook.mjs` line 137 | A path with the prefix `\\?\` is refused as "a network path", also when it names a local drive. Before Stage V3 such a start passed. A session whose own folder has this prefix gets a refusal for each valid start, and only the operator's `off` ends that | Process test: armed session, `cwd` `\\?\C:\...\proj`, line `Dispatch: docs/dispatch/x.plan.json piece P2`. Result: `deny`, "is on a network path". The same call with `cwd` `C:\...\proj` passes | Before the test, remove `\\?\` in front of a drive letter and read `\\?\UNC\` as `\\`. Keep the refusal for `\\.\` |
| V3J-7 | later | `scripts/project-events.test.mjs` | Seeded fault pe15 is not caught: a `TZ=UTC;` that is set and not exported counts as exported. The code is correct (`TZ=UTC; git commit` is refused); no test holds it | Seed the fault in a copy; 21 of 21 tests pass | Add one case to the test "a commit without TZ=UTC is denied" |

Notes that are not findings:

- The commit check accepts only the text `UTC`. `TZ=UTC0` and `TZ=Etc/UTC` are refused. AGENTS.md
  non-negotiable 9 names `TZ=UTC`, and the refusal says what to write.
- `git merge` and `git tag` are not examined. The header of the helper says so.

## 3. Evidence, part 1: the event scripts

### 3.1 `.claude/helpers/project-events.cjs` with `.claude/settings.json`

The check is live in this session. Proof: in this worktree, `git commit --no-such-option-probe-j`
was refused by the `PreToolUse` event with the TZ text, and the same command with `TZ=UTC`
reached Git. So the `args` form and `${CLAUDE_PROJECT_DIR}` work in Claude Code 2.1.354, and the
check also runs for a sub-agent in a worktree. The name `PostModelSwitch` is in the program file
of that version (4 times); I did not see the event start.

I ran 76 cases of my own against temp repositories (a project, a worktree of it, a second
repository). Each case is one JSON input to the helper as a process.

| Question of the brief | Answer | Evidence |
|---|---|---|
| Does it refuse a correct commit? | No, for the usual forms | 37 of 38 commits with `TZ=UTC` pass with the gate run in the correct tree (the one refusal is V3J-4): inline, `export`, `env`, `bash -c`, a subshell, `git -C`, `git -c`, a Git Bash path, a Windows path, a worktree, a subfolder, messages of many lines with `'`, `#`, `;`, backticks and braces, heredoc messages, PowerShell with `$env:TZ` in four spellings, here-strings with LF and CRLF, the call operator. The other exception is V3J-5 |
| Does it trap a session? | No | Each failure path gives exit 0 and a visible note: stdin that is not JSON, empty stdin, a gate that does not end (seen with the limit set to 3 s in a copy: 3.8 s, note `ETIMEDOUT`, the commit goes ahead), gate exit 3, a tree that cannot be named with `TZ=UTC`, a project folder that is no repository. The gate takes 3.4 s here; the limit is 100 s below the 120 s of the settings. It never answers `allow`. V3J-3 is the one case where many sessions are refused at one time |
| Does it run in another repository? | No | A commit in the second repository passes with no TZ by `cwd`, by `cd`, by `git -C` and by `Set-Location`, and its `scripts/check.mjs` never ran (its marker file stayed empty in all 76 cases). The rule is the common Git folder, so a worktree of this repository is judged, with the gate of its own tree |
| The other three events | Correct | `SessionStart` after a compaction gives one line and no line for other sources; `PostModelSwitch` names both models and is silent for no change and for `resume`; `PreCompact` prints one line of text |

Not a commit, and passed with no gate: `git log --grep=commit`, `echo "git commit"`,
`git commit --dry-run`, a `node -e` text, a comment line, `git commit-graph`.

### 3.2 `scripts/dispatch-hook.mjs`

22 process cases of my own on Windows, each with a new armed session and the real plan checker.

| Case | Result |
|---|---|
| Plan path relative, absolute with `/`, absolute with `\`, in backticks, with `./` and `..`; `cwd` with a small drive letter and `/` | pass (6 of 6) |
| `cwd` through a junction; plan path through a junction | pass |
| `cwd` on a share (`\\localhost\C$\...`, reachable here), relative plan; the same share in another spelling | pass |
| `cwd` local and the plan on a share; `//198.51.100.7/share/...` | refused, with no file call (the test of V3E-5 proves the "no file call") |
| A `Worktree:` line on a share, with `isolation: "worktree"` in the call | pass: the line is not opened |
| Temp folder reached through a junction; temp folder with a space, `&` and `$` | pass |
| State folder is a junction | the call goes ahead with a warning; nothing is written through the link (0 files) |
| `Worktree:` names another checkout; names the own checkout | pass; refused |
| `cwd` or plan with the prefix `\\?\` | refused: V3J-6 |
| No line; a piece that is done | refused with the correct text |

No changed line refuses a valid start, except V3J-6. On POSIX the state folder has a new name
(`session-dispatch-hook-<uid>`), so a session that was armed before the update is not armed
after it. That fails open. I did not run POSIX.

## 4. Evidence, part 2: `scripts/install.mjs`

All runs had `HOME` and `USERPROFILE` set to a temp folder. A first child process printed
`os.homedir()` and the driver stopped if it was not the temp folder. The size and time of the
real `settings.json` and of the real installed `SKILL.md` were equal before and after.

| Mode | Result |
|---|---|
| `--harness all --dry-run` | exit 0, the home folder stays empty |
| `--harness all` | exit 0; 38 files in each of 4 skill folders, the Cline rule file, 0 links; the payload has `templates/older-formulas.md` and the start script, and no gate, installer or test |
| `--check`, `--harness all --check` | exit 0, 4 copies current; after one changed file and one removed file: exit 1, both named, with the fix command |
| The installed calculator | `--help` runs from the installed copy |
| `--hook claude` | dry run writes nothing; no settings file: two entries written in `args` form; a second run writes nothing; `--check` reports the state |
| `--hook` on settings with CRLF, tabs, other entries, a file link, and a home name with a space, `&` and `$` | the link stays, CRLF and tabs stay, the other keys and groups stay, one dated backup; `--unhook` gives back the first text, byte for byte |
| `--hook` on a read-only settings file | exit 1, one line, no temp file left |
| `--project` | 38 files; `--check --project` current; a relative path and a path through a junction work |
| `--project` where `.claude` is a junction that leads out, with `--harness claude` | exit 1 before the first write: nothing outside, and no user copy |
| `--project` where `.claude` is a junction that stays inside | installed through the link |
| `--seed` | dry run writes nothing; 23 files; `approvals` is `{}` and both answers are null; the seeded start helper runs; a second run writes 0 |
| `--seed` with three changed files | exit 1, nothing written, no copy made |
| `--seed --force` | `AGENTS.md` and the settings merged (own text, `deny` rule, `Stop` entry and byte order mark kept), the protocol replaced, three `.bak-2026-12-24` copies; a second change of one file gives `.bak-2026-12-24.2` |
| `--seed --force` with settings that are not JSON, or `SessionStart` not a list | exit 1 and no file changed |
| `--seed` where `.claude` leads out; where `docs` is a file; where `docs` is a junction that stays inside | refused; refused; seeded through the link |
| `--seed` of this repository, `--seed --check`, `--force` alone | each refused with one line |

No finding.

## 5. Evidence, part 3: `SKILL.md` and `templates/`

I read `SKILL.md` at `e077e07` in full (856 lines) and each line of its diff against `03a80bf`,
with `docs/audit-2026-12-24-prompt-text.md` beside it.

- **Applied:** V3D-1 to V3D-10 and V3D-12 to V3D-16. V3D-11 is not applied (trigger 4 is as
  before), as the decision in the audit says.
- **No rule is lost.** The six paragraphs on older formulas are in `templates/older-formulas.md`,
  and the installer copies that file. Two phrases there are now explicit ("the costs of
  2026-12-12", "the formula of 2026-11-10"); the meaning is the same. `SKILL.md`, the templates and
  the adapters have no pointer to the persona now. The nine escalation triggers and the five
  lines in step 4 agree with sections 3.3 and 3.4 of all four persona editions.
- **Changes of meaning beyond the audit's diffs:** three, all small. (1) V3D-1 is narrower than
  the audit's words: only O has the rule "a note replaces the default, never a stated or measured
  figure". For the other inputs of a note the text is as it was before. (2) Step 1.4.2 names exit
  7 of the pull; `scripts/pricing-pull.mjs` and `pricing/README.md` agree. (3) The class floor
  names the two bars (29 of 31, 9 of 10). I found no contradiction.
- **The calculator and the text agree** on each changed sentence that the calculator can
  show: the first row of a class (`modelForClass` takes the first), "(levels unknown for <id>)"
  after the step (`scripts/dispatch.mjs` line 377), 2 pieces for the split, exit 2 and 3 for a
  stale table and a null price. The raise rule (V3D-15) and the O of a note (V3D-1) are text only;
  the calculator takes the effort and O as inputs.
- **A Sonnet-class reader:** the order is better than before (the time first, step 3.1 before
  step 1.4, the notes of other pieces in step 3.3). I found no place that sends a literal reader
  the wrong way. This is a reading, not a measurement: the runs of piece I are the proof.
- The gate holds the word list of `SKILL.md` equal to its own list.
