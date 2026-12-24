# Acceptance of Stage V3, 2026-12-24

This file is in ASD-STE100. It is piece J of `docs/dispatch/2026-12-24-v3-outstanding.plan.json`.
The acceptor is a fresh sub-agent on `claude-fable-5-2` at `high`. It wrote none of the work.
The work is `git diff 03a80bf..e077e07` (65 files, 5,303 lines added, 541 removed).
Computer: Windows 11, Node 26.7.0, Claude Code 2.1.354.

## 1. Verdict

**Accepted with findings.** No finding blocks the release. Four findings must be corrected
before the tag (V3J-1, V3J-2, V3J-3, V3J-8). None of the four is a change of code: two are
documents, one is the order of the release steps, and one is a check of the runs of piece I.
Eleven findings are for later.

The acceptance covers the text at `e077e07`. It does not cover the runs of piece I (R5 and
the proof of Q8): they are in progress in another place, and the tag also waits for them.

- Gate at `e077e07`: `node scripts/check.mjs` exit 0, 221 files read, 0 findings.
- Full tests at `e077e07`, one run: 515 tests, 514 pass, 0 fail, 1 skipped (a POSIX test), 555 s.
- Gate with this record: exit 0, 222 files read, 0 findings.

## 2. Findings

Severity: **blocks** (blocks the release), **before** (correct before the release), **later**.

| Id | Severity | Where | Finding | Reproduction | Smallest correction |
|---|---|---|---|---|---|
| V3J-1 | before | `CHANGELOG.md` line 5 | The file has no line for Stage V3. The newest entry is Stage V2. AGENTS.md non-negotiable 8 asks for one dated line for each change that a user sees. The stage has such changes: the skill text (15 audit findings), `--seed --force` copies, the refusal of a link, no copied approval, exit 7 and `--accept-host` of the pull, unknown keys of a table refused, the limits of the plan checker, the network path refusal of the start script | `git diff --stat 03a80bf..e077e07 -- CHANGELOG.md` prints nothing | Add the dated lines before the tag |
| V3J-2 | before | `docs/status.md` lines 10 to 13, 45, 57 to 63 | The file is small (7,297 bytes) and its history is complete, but it does not name Stage V3. Line 45 says "No stage is in progress". Rows 3, 4, 7, 8 and 9 are still "To do". Line 13 says that the installed copies are behind by V1 and V2 only. AGENTS.md rule 11 asks for an update at each stage boundary | Read the file at `e077e07` | Update it when the stage is merged: done rows, the open findings of this record, the installed copies |
| V3J-3 | before | `.claude/helpers/project-events.cjs` lines 181 to 186 with `scripts/check.mjs` `checkVersion` | After the release tag, the gate gives exit 1 in each tree of this repository whose `package.json` still has the old version. The commit check then refuses each commit there. Piece I is not merged, and ten more worktrees of this repository are open now (eight of the pieces and two app sessions) | In a temp clone at `e077e07`: `git tag v1.5.0`, then the gate gives exit 1 ("version 1.4.0 is behind the newest tag v1.5.0"), and the helper answers `deny` to `TZ=UTC git commit -m x` | An order, not code: merge piece I first, set the version in the release commit, tag last. Tell each open session to merge `main` before its next commit |
| V3J-4 | later | `.claude/helpers/project-events.cjs` line 36 | A heredoc whose end word is not letters, digits and `_` (for example `'END-OF-FILE'`) is not seen as a heredoc. Its body is read as commands. A body line `git commit -m x` gives a refusal for TZ, also when the command makes no commit | Helper input, tool `Bash`: `cat > notes.txt <<'END-OF-FILE'`, `git commit -m x`, `END-OF-FILE` on three lines. Result: `deny`. The same text with `EOF` passes | In the pattern, accept each end word: replace `([A-Za-z_]\w*)` with `([^\s'"<>\|&;()]+)` |
| V3J-5 | later | `.claude/helpers/project-events.cjs` lines 88 to 89 and 203 to 204 | Where the folder of a commit cannot be named from the text, a commit with no TZ is refused, and the reason says "This repository's commits". The folder can be another repository: `cd "$CLONE"`, `cd $(mktemp -d)`, `Set-Location $env:TEMP\x`, and each Git Bash path such as `/tmp/x` (it is resolved on the current drive, where it does not exist). The script of another repository never runs | Helper input: `cd /tmp/some-clone && git commit -m x`. Result: `deny` with the TZ text. With `TZ=UTC` the result is a note and no gate | Change the reason to say that the tree could not be named, and that TZ=UTC is necessary only for this repository. A second step: resolve `/tmp` to the temp folder of Git Bash |
| V3J-6 | later | `scripts/dispatch-hook.mjs` line 137 | A path with the prefix `\\?\` is refused as "a network path", also when it names a local drive. Before Stage V3 such a start passed. A session whose own folder has this prefix gets a refusal for each valid start, and only the operator's `off` ends that | Process test: armed session, `cwd` `\\?\C:\...\proj`, line `Dispatch: docs/dispatch/x.plan.json piece P2`. Result: `deny`, "is on a network path". The same call with `cwd` `C:\...\proj` passes | Before the test, remove `\\?\` in front of a drive letter and read `\\?\UNC\` as `\\`. Keep the refusal for `\\.\` |
| V3J-7 | later | `scripts/project-events.test.mjs`, `scripts/install.test.mjs` | Two seeded faults are not caught (section 8): a `TZ=UTC;` that is set and not exported counts as exported (pe15), and a file where a folder must be is not refused (in10). The code is correct in both places; no test holds it | Seed each fault in a copy: 21 of 21 and 37 of 37 tests pass | One case for each in the two test files |
| V3J-8 | before, as a check of the runs; the code later | `eval/run.mjs` lines 669 to 673 | Finding P2-2 is corrected only for the second attempt of a harness-limited run. A run that ended with no `usage.json` (a crash) is started again by the next `run` in the sandbox as the first attempt left it, with its part record. `collect` can then take the text of the first attempt, with no mark. The base has the same fault | The sub-agent's probe: run 1 wrote a part record and ended with exit 3; run 2 saw that record, wrote none and ended ok; `collect` took the text of run 1. I read the code: `runWithRetry` cleans the copy, and the first attempt runs in the sandbox as it is | For the cells of piece I: name each run that was started two times, and read its record by hand, or make it again with `prepare --force` and run it again. Code: remove the record and put the sandbox back before the first attempt |
| V3J-9 | later | `eval/results-2026-11-01.md`, `-12-22.md`, `-12-24.md` | The new scorer gives other counts than three published cells, and no file says so. 2026-11-01, haiku calculator: n 20 becomes 21 (P3-2; the notes of that file already give 13 of 21). 2026-12-22, sonnet medium: arithmetic 49 of 51 becomes 51 of 51. 2026-12-24, sonnet medium: 17 of 18 becomes 18 of 18 (the split for one piece). No final agreement numerator changes. All 52 Haiku runs and 20 codex runs now have `usd_priced` null with two bounds | I scored 2026-12-24 in two temp copies: old scorer 17/18 and 1 run with an error, new scorer 18/18 and 0. The sub-agent scored all eight sets and `d35` | One sentence in `eval/README.md` or in each of the three files: the counts are those of the scorer of their date, and what the scorer of Stage V3 gives. A cost bar must read `usd_high` where `usd_priced` is null |
| V3J-10 | later | `eval/run.mjs` line 310 | The new shell grants refuse forms that the old grants allowed and that subjects used: `cd <skill>/scripts` and then `node dispatch.mjs`, `cd` to the sandbox root, `scripts\dispatch.mjs`. Of 348 command parts from old results that the old rules allowed, the new rules allow 342. **Not proved** in the real program: the comparison used the sub-agent's own matcher | The sub-agent's comparison; not repeated by me | Add `cd <skill>/scripts` and `node dispatch.mjs *` to the grants. Read `permission_denials` of the first cell of piece I, as `eval/README.md` says |
| V3J-11 | later | `eval/run.mjs` lines 177 and 214 | `prepare` examines the manifest after it has made the sandboxes again. A refused `prepare` with a changed `SKILL.md` leaves the changed text in the sandbox under the old SHA. The base has the same fault | The sub-agent's probe; not repeated by me | Move the check before the sandboxes are made |
| V3J-12 | later | `eval/run.mjs` line 765 | A run that was prepared and never started now counts as a miss in n (the effect of P3-2 on a run with neither `usage.json` nor a record) | The sub-agent's probe: two prepared, one run: 1 of 1 before, 1 of 2 now | Name such runs in the report, or refuse to score them |
| V3J-13 | later | `eval/run.mjs` lines 119, 180, 322, 531, 628; `eval/score.mjs` line 268 | Small items. For a record over 1 MB the message says that `--force` keeps it, and it is dropped. `cli-stderr.txt` is still written whole. Five seeded faults are not caught: a wildcard after `cd <skill>`, `tool_input` kept in `permission_denials`, the one-piece split accepted for each verdict, `realpathSync` removed, the `/c/...` spelling dropped | The sub-agent's faults in its copies: 25 of 30 caught | Correct the message; add the five tests, `tool_input` first |
| V3J-14 | later | `scripts/price-table.mjs` (`unknownKeys`), `pricing/README.md` | A key that no rule knows is now a fault of the table. So a later version that adds a key to the table makes each older installed copy refuse that table (pull exit 5), and its own table becomes stale. `pricing/README.md` does not state the rule | Seeded faults pt01 and pt05: the tests fail when the check is removed, so the check is in force. The effect on an older copy follows from the code; I did not run it | One sentence in `pricing/README.md`: a new key needs a release of the rules first, and installed copies must be updated before a table uses it |
| V3J-15 | later | `scripts/plan-check.test.mjs` line 541 | The test "200 pieces are checked in under 2 seconds" depends on the speed of the computer. The stage did not change it. It is a possible cause of the Ubuntu failure of R9, which stays without a named test | Under full load here it failed in 3 of 5 full runs of the file (section 8). In the one full run of all tests it passed | Measure the work and not the clock (for example a count of pattern comparisons), or give the limit a large margin |

Notes that are not findings:

- The commit check accepts only the text `UTC`. `TZ=UTC0` and `TZ=Etc/UTC` are refused. AGENTS.md
  non-negotiable 9 names `TZ=UTC`, and the refusal says what to write.
- `git merge` and `git tag` are not examined. The header of the helper says so.
- The project agents `explorer` and `price-reader` only read, but they are not in the list of
  read-only agents of the start script. In an armed session they need a `Dispatch:` line.

## 3. Evidence, part 1: the event scripts

### 3.1 `.claude/helpers/project-events.cjs` with `.claude/settings.json`

The check is live in this session. Proof: in this worktree, `git commit --no-such-option-probe-j`
was refused by the `PreToolUse` event with the TZ text, and the same command with `TZ=UTC`
reached Git. The two commits of this record passed it, with the gate run in this worktree. So
the `args` form and `${CLAUDE_PROJECT_DIR}` work in Claude Code 2.1.354, and the check also runs
for a sub-agent in a worktree. The name `PostModelSwitch` is in the program file of that version
(4 times); I did not see the event start.

I ran 76 cases of my own against temp repositories (a project, a worktree of it, a second
repository). Each case is one JSON input to the helper as a process.

| Question of the brief | Answer | Evidence |
|---|---|---|
| Does it refuse a correct commit? | No, for the usual forms | 37 of 38 commits with `TZ=UTC` pass with the gate run in the correct tree (the one refusal is V3J-4): inline, `export`, `env`, `bash -c`, a subshell, `git -C`, `git -c`, a Git Bash path, a Windows path, a worktree, a subfolder, messages of many lines with `'`, `#`, `;`, backticks and braces, heredoc messages, PowerShell with `$env:TZ` in four spellings, here-strings with LF and CRLF, the call operator. The other exception is V3J-5 |
| Does it trap a session? | No | Each failure path gives exit 0 and a visible note: stdin that is not JSON, empty stdin, a gate that does not end (seen with the limit set to 3 s in a copy: 3.8 s, note `ETIMEDOUT`, the commit goes ahead), gate exit 3, a tree that cannot be named with `TZ=UTC`, a project folder that is no repository. The gate takes 3.4 s here; the limit is 100 s, below the 120 s of the settings. It never answers `allow`. V3J-3 is the one case where many sessions are refused at one time |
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

No finding in the code. One test is absent (V3J-7).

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
- **The description** in the front matter is new (Stage Q2): the five triggers come first, and
  the five are the same as before. `docs/dispatch/trigger-2026-12-24.md` gives 8 of 8 held-out
  prompts for the old and the new text; I did not run it again.
- The gate holds the word list of `SKILL.md` equal to its own list.

## 6. Evidence, part 4: `eval/run.mjs` and `eval/score.mjs`

A sub-agent of this piece (`stage-acceptor`, `claude-opus-5-6`, `high`) did this part in its
own temp copies. Its report is a claim. I checked three items myself: the code of V3J-8, the
score of 2026-12-24 with both scorers (V3J-9), and the scorer lines of the one-piece split and
of the run with no record against `eval/rubric.md`. The other lines are the sub-agent's.

- The four evaluation test files in a clean copy: 109 tests, 109 pass.
- Seeded faults: 30 put in, 25 caught, 5 not caught (V3J-13).

| Finding | Result | Where in `e077e07` |
|---|---|---|
| P2-2 | In part: the second attempt is clean and the mark holds `retry_error`; V3J-8 is left | `eval/run.mjs` 667 to 690 |
| P2-3 | Corrected: `prepare` refuses, or keeps the record first with `--force` | 112, 180, 185 |
| P2-4, V3E-12 | Corrected: a list of permitted names. `node`, `git`, `bash`, `powershell` and `cmd` start with that environment here. Proxy and certificate names are withheld, and the README says so | 268 |
| P2-5 | Corrected: the tests exist for the doubled limits, the kept files, the codex flags, the clamp and `turn.failed`. Not all twelve old faults were seeded again | `scripts/eval-run.test.mjs` |
| P2-6 | Corrected. One run by hand (2026-11-01, scenario 01, Haiku, table 2026-12-22): 0.0544 USD at the standard rates and 0.2718 at the tier; the code gives the same two bounds | 405 |
| P3-2 | Corrected: a run with no record is a miss in n (side effect: V3J-12) | 764 to 769; `eval/score.mjs` 614 |
| P3-12, the split for one piece | Corrected, as `eval/rubric.md` states it | `eval/score.mjs` 238, 268 |
| V3E-1 | Corrected in the arguments. **Not proved** in the real program. The arguments after a script's name stay free; the README says so | 301 to 324 |
| V3E-3 | Corrected; the test fails when the line is removed | 40 |
| V3E-13 | Corrected: `lstat`, a normal file, under 1 MB | 738 |
| V3E-14 | Corrected for `cli-result.json`. The old raw files stay in the history: the operator's decision | 524 |

**Published counts.** Three cells change with the new scorer (V3J-9). Scored with the scenarios
of today, most older cells also differ from the published counts (example: 2026-11-10 final 24
of 24 becomes 20 of 24), with the old scorer and the new one alike. The cause is the later
changes of the scenario files, not Stage V3.

## 7. Evidence, part 5: the other scripts, and part 6: the documents

| Item | Result |
|---|---|
| No real table refused | I judged each version of each price table in the history (18 table versions from 112 JSON files of `pricing/`, `eval/tables/`, the fixtures and the scenarios) with the rules of `03a80bf` and of `e077e07`: 0 are refused by the new rules only |
| `scripts/pricing-pull.mjs` | In a temp copy without the newest table, a pull from a folder: the dry run and the write give exit 0 and 11 lines of differences (figures and rows printed, free text named and not printed); a second pull gives exit 3; `check-pricing.mjs` then gives exit 0 |
| `scripts/plan-check.mjs` | The three real plans (`docs/dispatch/2026-12-22-u1-fixes`, `2026-12-24-v3-outstanding`, `templates/dispatch-plan.json`) give exit 0. `--progress` finds Git by its full path in a temp clone and gives exit 0 |
| `scripts/dispatch.mjs` | The gate runs it on each scenario and example (exit 0). The changed lines clean error text and refuse a piece name with a control character or a vertical bar |
| `scripts/price-alarm.mjs`, `scripts/check.mjs` | Read; their tests pass in the full run. See section 8 for the seeded faults |
| `docs/status.md` | 7,297 bytes; the gate's limit is 16,000. Each of the 219 lines of the file at `03a80bf` is in the new file or in `docs/status-archive.md` (0 absent, 172 in the archive). Not current: V3J-2 |
| `README.md` | Not changed by the stage. I looked for sentences that the stage made false (seed, check, tests, exit codes, parts table) and found none. It does not name the `.bak` copies; `docs/installing.md` does |
| `pricing/README.md` | Exit 7 and `--accept-host` are true (the code and the pull above agree). It does not state the unknown-key rule: V3J-14 |

## 8. Seeded faults

Each fault went into a temp copy of the tree, never into the worktree. After each, the test
files of that script ran. The copies ran at the same time, so one run took 1 to 14 minutes.

| Fault put into | Ids | Faults | Caught | Not caught |
|---|---|---|---|---|
| `.claude/helpers/project-events.cjs` | pe01 to pe15 | 15 | 14 | pe15: a `TZ=UTC` that is not exported counts |
| `.claude/settings.json`, `.claude/helpers/operator-protocol.cjs` | pe16 to pe19 | 4 | 4 | |
| `scripts/dispatch-hook.mjs` | dh01 to dh09 | 9 | 9 | |
| `scripts/install.mjs` | in01 to in13 | 13 | 12 | in10: a file where a folder must be |
| `scripts/price-table.mjs` | pt01 to pt09 | 9 | 9 | |
| `scripts/pricing-pull.mjs` | pp01 to pp05 | 5 | 5 | |
| `scripts/plan-check.mjs` | pc01 to pc06 | 6 | 6 | |
| `scripts/dispatch.mjs` | di01, di02 | 2 | 2 | |
| `scripts/price-alarm.mjs` | pa01 to pa03 | 3 | 3 | |
| `scripts/check.mjs` | ck01 to ck03 | 3 | 3 | |
| **Mine, total** | | **69** | **67** | **2** (V3J-7) |
| `eval/run.mjs`, `eval/score.mjs` (the sub-agent) | | 30 | 25 | 5 (V3J-13) |

What the faults were:

- **pe:** gate exit 2 refused; the TZ rule removed; another repository judged; `deny` made
  `allow`; a helper fault that blocks; here-strings and heredoc bodies read as commands; a gate
  limit of 1 ms; `resume` as a model switch; project text not cut; a Git Bash drive path not
  resolved; the gate in the wrong tree; `--dry-run` judged; an unknown tree with no TZ passed;
  a limit of 5,000 s in the settings; no `PowerShell` in the matcher; the start helper prints
  each key, and does not clean a question.
- **dh:** each part of the network path rule removed (plan, workflow script, `Worktree:` line,
  the session's own share); the approval "no" accepted; the ids of a faulty plan repeated; a
  state folder that is a link used.
- **in:** approvals copied; links not examined (`--project`, `--seed`, a link to nowhere); no
  kept copy; a kept copy overwritten; the temp file not made new, and with the default mode; the
  byte order mark dropped; the merge during the writes; a wrong `SessionStart` merged.
- **pt, pp:** an unknown key accepted at each of five levels; each name pattern removed;
  invisible characters not cleaned; a new host written with no question; `--accept-host`
  accepts each host; differences not printed; free text printed; `effort_source` not a page.
- **pc, di, pa, ck:** the length limits and the cut removed; "no" as an approval; Git by its
  bare name; a piece name with a line break; error text not cleaned; an issue of another author
  used; the token given to the gate; the author filter removed from the query; no size limit for
  the status file; an empty "Model and effort" section; the word list not compared.

Two facts about these runs:

- The computer was at 100 percent load (other sessions ran at the same time). The test file of
  the gate did not end in 900 s in two runs, so ck01 to ck03, di01, di02, pc02 and pc06 ran
  with `--test-name-pattern` (only the tests of that rule).
- Under that load the test "200 pieces are checked in under 2 seconds" failed in 3 of 5 full
  runs of `scripts/plan-check.test.mjs`, also where the fault had no relation to it: V3J-15.

## 9. The requirements of the plan

| Id | Requirement | Evidence | Result |
|---|---|---|---|
| R3 | P2-2 to P2-6, P3-2, the split for one piece, S from the record | Section 6 | Met, with P2-2 in part (V3J-8). No Antigravity adapter, as the plan says |
| R4 | P1-1, R6, P1-3, P1-4 | The gate has the check of the "Model and effort" section (`scripts/check.mjs` line 496) with its test. Scenario 02 names `pricing/2026-12-06.json` and scenario 09 `eval/tables/2026-12-06.json`; the gate recomputes both. The two notes changed | Met for P1-1 and R6. The figures of the two notes against the ledger rows: not checked by me |
| R5 | Haiku at `low`, the Codex Sonnet-class cell | Nothing in `e077e07`: piece I is running | Not judged |
| R7 | Q2, Q4, Q5 | Q2: section 3.1, and the description with its five triggers first (its test passes). Q4: section 7. Q5: this session lists the four agents, and `stage-acceptor` ran here (its file names `claude-opus-5-6`) | Met |
| R8 | Q6, Q7, Q8, Q9, Q10 | Q6: `docs/dispatch/trigger-2026-12-24.md` (4.29 USD, cap 25; the present description stays); not run again. Q7: the audit, and section 5. Q8, the proof by runs: piece I. Q9: `docs/security-review-2026-12-24.md` and the corrections below. Q10: `docs/design-2026-12-24-plugin.md` exists; I did not review the design | Met for Q6, Q7, Q9, Q10. Q8 not judged |
| R9 | The Ubuntu failure | Commit `b530da1` gives the time-limit test its own timer, so it does not depend on the speed of the computer. No file of the stage names the test that failed on Ubuntu, and I did not look for a CI run of `e077e07` | In part: one possible cause is removed, a second is open (V3J-15), and none is proved |
| RA | Acceptance before the tag | This record | Met when V3J-1, V3J-2, V3J-3 and V3J-8 are closed |
| RS | The findings of the security review | The table below | Met |

| Finding | Corrected in | Evidence |
|---|---|---|
| V3E-1, 3 (runner), 12, 13, 14 | `eval/run.mjs` | Section 6 |
| V3E-2 | `scripts/install.mjs` line 497, `docs/operator-protocol.md` | A seeded project has `approvals: {}` (section 4); fault in01 caught |
| V3E-3 (plan checker) | `scripts/plan-check.mjs` `gitProgram` | `--progress` works in a temp clone; fault pc04 caught |
| V3E-4 | `scripts/install.mjs` `refuseOutside` | Section 4; faults in02, in03, in04 caught |
| V3E-5 | `scripts/dispatch-hook.mjs` `foreignShare` | Section 3.2; faults dh01, dh02, dh03, dh07, dh08, dh09 caught. Too wide for `\\?\`: V3J-6 |
| V3E-6, V3E-17 | `.claude/helpers/operator-protocol.cjs`, `.claude/settings.json` | The tests named V3E-6 and V3E-17 pass; faults pe16, pe18, pe19 caught |
| V3E-7 | `scripts/dispatch-hook.mjs` `noLine`, `scripts/plan-check.mjs`, `scripts/price-table.mjs` `clean` | Faults dh05, pt04, pc01, pc02, pc05, pc06, di02 caught |
| V3E-8, V3E-9 | `scripts/price-table.mjs`, `scripts/pricing-pull.mjs`, `scripts/dispatch.mjs` | Section 7; faults pt01 to pt09 (not pt04), pp01 to pp05, di01 caught |
| V3E-10, V3E-11 | `scripts/price-alarm.mjs` | Faults pa01, pa02, pa03 caught |
| V3E-15 | `scripts/plan-check.mjs` `namesApproval`, used by the start script | Faults dh04, pc03 caught |
| V3E-16 | `scripts/install.mjs` `runSeed`, `keepCopy` | Section 4; faults in07, in08, in09 caught |
| V3E-18 | `scripts/install.mjs` `writeAtomic`, `scripts/dispatch-hook.mjs` `isOwnFolder` | Section 3.2 (a state folder that is a junction); faults in06, in13, dh06 caught. The POSIX part is not run |

## 10. What I did not check

- Any run with a model. The runs of piece I, R5 and the proof of Q8 are not judged here.
- The real `claude` and `codex` programs with the new grants and the new child environment.
- The real home folder: the four installed copies and the user settings were not read or
  written by the installer. The stage report must give `install.mjs --harness all --check`.
- POSIX: the state folder mode, the file modes of the installer, the Ubuntu failure. All runs
  were on Windows.
- CI for `e077e07`: I took no step that leaves the computer, so I did not look for a run.
- The `PostModelSwitch`, `PreCompact` and `SessionStart` events in a live session. Only
  `PreToolUse` was seen live.
- The figures of `models/claude-sonnet-5-5.md` and `models/claude-opus-5-5.md` against the ledger.
- The content of `docs/design-2026-12-24-plugin.md`, `docs/dispatch/baseline-2026-12-24.md` and
  the trigger measurement, beyond their presence and their result lines.
- `README.md` line by line, and the adapters.
- The sub-agent's lines of section 6 that I did not repeat (named there).
