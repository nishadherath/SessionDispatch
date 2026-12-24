# Security review, 2026-12-24

This is stage Q9 of `docs/optimisation-2026-12-19.md`. The owner of the repository asked for it. It is a defensive review of the scripts that read the network, write user files, run in a hook, or start a child process.

Text under review: commit `6f66cdb`. Line numbers refer to that commit. Computer: Windows 11, Node 26.7.0, Git 2.56.1.

All reproductions ran on a copy of the scripts in a temporary folder, with a temporary home folder. The only network use was a server on 127.0.0.1. No real settings file or credential file was read or changed.

## 1. Result

There is no high finding. There are 4 medium findings and 14 low findings. No finding lets a remote person run code on this computer without a step by the operator or a session.

| Id | Severity | Finding | Proved |
|---|---|---|---|
| V3E-1 | Medium | An evaluation subject has file and shell grants that reach outside its sandbox | In part |
| V3E-2 | Medium | `--seed` copies the standing push approval into a new project | Yes |
| V3E-3 | Medium | On Windows, a program in the current folder can run in place of `git`, `claude` or `codex` | Yes |
| V3E-4 | Medium | `--project` and `--seed` write through a link in the target project | Yes |
| V3E-5 | Low | The dispatch hook opens a network path that a prompt names | In part |
| V3E-6 | Low | The session-start script prints project text with no limit and no cleaning | Yes |
| V3E-7 | Low | Plan text can reach the model with no check and no length limit | Yes |
| V3E-8 | Low | Text from a table or an input file reaches the terminal and the record as it is | Yes |
| V3E-9 | Low | A pulled price table takes effect with no view of what changed | Yes |
| V3E-10 | Low | The weekly alarm trusts the title of an issue | Yes |
| V3E-11 | Low | The gate gets the token of the weekly workflow | Yes |
| V3E-12 | Low | Some secret names pass the filter of the child environment | Yes |
| V3E-13 | Low | `collect` follows a link that a subject made | Yes |
| V3E-14 | Low | Raw harness results are in the public repository | Yes |
| V3E-15 | Low | The hook accepts the text "no" as the operator's approval | Yes |
| V3E-16 | Low | `--seed --force` can stop when half of the files are replaced | Yes |
| V3E-17 | Low | The session-start hook has a time limit of 5000 seconds | No |
| V3E-18 | Low | On a shared POSIX computer, two temporary files are open to other users | No |

Severity: **medium** means that one plausible mistake or one hostile project gives an effect outside the intended folder or authority. **Low** means that more conditions are necessary, or that the effect is small.

Recommended order: V3E-2 first (one line), then V3E-3 and V3E-4. Correct V3E-1 before the next paid evaluation run.

## 2. Medium findings

### V3E-1. An evaluation subject has grants that reach outside its sandbox

**Where:** `eval/run.mjs` lines 242 to 244 and 273.

**Scenario.** The operator evaluates a skill text from another person (`--skill <dir>`), or a scenario from a pull request. That text goes to a model that runs with `--permission-mode dontAsk`. The grants are `Read` and `Write` with no path, and shell patterns such as `node *dispatch.mjs*`. The first `*` matches options and other scripts. Thus the subject can run any Node code if the command also contains the name of the calculator. The sandbox is only the working folder; it is not a barrier.

**Reason for the severity.** The effect is code and file access as the operator. A hostile or defective text under test is necessary.

**Reproduction.** I read the grants from `CLI_TOOLS` and compared commands with them, with `*` as "any text". A Node command with inline code and the calculator's name as its last argument matched. A command that runs a different script with that name as an argument matched too. **Not proved:** I did not start the `claude` program, so its own matching and its own protected paths are not tested.

**Correction.** Limit the file grants to the sandbox folder. Replace the patterns with the exact start of the command: `node scripts/dispatch.mjs` and `node scripts/plan-check.mjs`, and the same two with the absolute path of the sandbox. Examine the rule syntax in the program's documentation first. Until then, evaluate only text that the operator has read.

### V3E-2. `--seed` copies the standing push approval into a new project

**Where:** `scripts/install.mjs` lines 450 to 454.

**Scenario.** `preferencesSkeleton` sets each answer in `questions` to null. It does not change `approvals`. The new project gets `approvals.push_origin` with `answer: true`. Protocol section 1.3 tells a session to act on a recorded approval and not to ask. The scope text names this repository, but the key says only `push_origin`. A session in the new project can push to its remote and cite an approval that the operator did not give there.

**Reason for the severity.** It gives authority that the user did not give, and a push to a public remote cannot be fully undone. It occurs on each `--seed`, with no attacker.

**Reproduction.** I ran `--seed` on an empty folder. In the new `docs/operator-preferences.json` the two answers were null and `approvals.push_origin.answer` was `true`.

**Correction.** Add `prefs.approvals = {};` before the return, and a test that a seeded project has no approval. The copied `docs/operator-protocol.md` also says that `push_origin` is on record (end of section 1.3): move that sentence out of the text that is copied. Look at each project that was seeded before.

### V3E-3. On Windows, a program in the current folder can run in place of `git`, `claude` or `codex`

**Where:** `scripts/plan-check.mjs` line 560; `eval/run.mjs` lines 165 and 466.

**Scenario.** Node starts a program by its bare name. On Windows the search looks in the working folder before `PATH`. A cloned project has a file `git.exe` in its top folder and a plan with `repository: true`. A person runs `plan-check.mjs <plan> --progress` there. The project's file runs, not Git. `eval/run.mjs` has the same condition for its harness in the sandbox folder.

**Reason for the severity.** The effect is code execution. Three conditions apply: a hostile clone, the `--progress` option, and a shell where the variable `NoDefaultCurrentDirectoryInExePath` is not set. The Claude Code shell of this session sets it, and there the fault does not occur. A usual terminal does not set it.

**Reproduction.** I put a harmless copy of `node.exe` with the name `git.exe` in a temporary repository. With the variable set, Git ran and the exit was 0. With the variable removed, the copy ran and the exit was 3. A program started by its bare name with a `cwd` option gave the same two results.

**Correction.** Set `process.env.NoDefaultCurrentDirectoryInExePath = "1"` in the process before the first start of a program, in both files. I tested this: the program in the folder is then not found.

### V3E-4. `--project` and `--seed` write through a link in the target project

**Where:** `scripts/install.mjs` lines 163 to 181, 503 to 525 and 560 to 561.

**Scenario.** Git can store a link. A cloned project has a link at `.claude` or at `.claude/skills/session-dispatch`. The operator installs the skill into that project, or seeds it. The files go to the folder that the link names.

**Reason for the severity.** The write leaves the project and can change the user's settings with no backup. The content is ours, not the attacker's. But the new entry in the user's settings runs `.claude/helpers/operator-protocol.cjs` of each project that is opened later.

**Reproduction.** Two cases, each with a junction in a temporary project:

1. `--project` replaced a file `SKILL.md` in a folder outside the project and added the payload there.
2. `--seed --force` with `.claude` linked to the temporary home's `.claude` merged a `SessionStart` entry into that home's `settings.json`. It made no backup.

**Correction.** Before the first write, resolve the nearest existing parent of each destination with `fs.realpathSync`. Stop if it is not inside the resolved project folder, and name the link. Apply this to `--project` and `--seed` only: a link in the user's own home folder is the user's choice.

## 3. Low findings

### V3E-5. The dispatch hook opens a network path that a prompt names

**Where:** `scripts/dispatch-hook.mjs` lines 148, 168, 215 to 219; line 130 for a workflow script.

**Scenario.** A session is armed. A project file tells the model to put a `Dispatch:` line in a prompt, and the path in it is a Windows network path. The hook reads the path before the harness judges the call. Windows can then contact that computer and offer the user's sign-in. The `Worktree:` line has the same condition.

**Reason for the severity.** An armed session and a model that copies the hostile line are both necessary.

**Reproduction.** I replaced the file functions with recorders, so no contact occurred. The hook called `realpathSync` and `readFileSync` with the network path. **Not proved:** the contact and the sign-in offer.

**Correction.** Refuse a path that starts with two slashes, after `path.resolve`, before the first file call. Do this for the plan, the worktree and the script path.

### V3E-6. The session-start script prints project text with no limit and no cleaning

**Where:** `.claude/helpers/operator-protocol.cjs` lines 24, 46, 57 to 59, 72 and 80.

**Scenario.** The script prints the name and four fields of the newest handoff, and each question with no answer. This output goes into the model's context before the operator types. A pull request or a hostile clone can put sentences there. A line break in a question starts a new line, which can carry the script's own `[operator-protocol]` label.

**Reason for the severity.** A person who can change these files can usually change `AGENTS.md` too, and the harness loads that file. This path is less visible in a review.

**Reproduction.** A temporary project had a question with a line break, a colour code and 50,000 characters. The output had 53,712 characters, and a second line with the label came from the file.

**Correction.** Remove control and invisible characters from each value, and cut it at 200 characters. Accept a handoff name only if it matches `^\d{4}-\d{2}-\d{2}-[A-Za-z0-9._-]+\.md$`. Print a question only for the two known keys.

### V3E-7. Plan text can reach the model with no check and no length limit

**Where:** `scripts/dispatch-hook.mjs` lines 250 to 256; `scripts/plan-check.mjs` lines 44, 149 to 157, 243 and 369.

**Scenario.** There are three parts:

1. A call has no `Dispatch:` line. The hook reads the plan of the last start again and prints its ready ids. It does not run `checkPlan`. If a branch change or a sub-agent changed the file, any text in an id goes into the refusal that the model reads.
2. `UNPRINTABLE` does not include the Unicode tag characters (U+E0000 to U+E007F), U+2060 to U+2064 or U+00AD. A person cannot see these characters, but a model can read them.
3. A `writes` entry has no maximum length, and the time to judge one grows with the square of its length or faster. After 30 seconds the harness stops the hook, and the call goes ahead with no check.

**Reason for the severity.** The plan is a project file that a session writes. A person who controls it already controls the briefs.

**Reproduction.** (1) An id of about 20,000 characters with a line break and a colour code came back in the refusal (20,614 characters). (2) Tag characters in a key came back in the fault text. (3) One entry of 128,000 characters took 8.5 seconds, and one of 256,000 took 30.6 seconds.

**Correction.** In `noLine`, print the ids only if `checkPlan` gives no error. Add the characters to `UNPRINTABLE`. Refuse a `writes`, `uses` or id text of more than 300 characters, and cut each fault at a fixed length.

### V3E-8. Text from a table or an input file reaches the terminal and the record as it is

**Where:** `scripts/price-table.mjs` lines 214 and 232; `scripts/pricing-pull.mjs` lines 257, 262 and 287; `scripts/check-pricing.mjs` lines 41 to 43; `scripts/pricing-new.mjs` line 41; `scripts/dispatch.mjs` line 323.

**Scenario.** A family name, a model id or a piece name holds a control code or a line break. The scripts print it with no change. It can change the colours or the text of a terminal. In the calculator's output it can add a line that looks like a verdict.

**Reproduction.** `pricing-pull.mjs` accepted a table with a colour code and a line break in a family name and in a model id, and printed the family name as it was. `dispatch.mjs` printed a piece name with a line break, and a false `Draft verdict:` line stood alone in the output.

**Correction.** In `validateTable`, refuse a family name or model id that does not match `^[A-Za-z0-9][A-Za-z0-9._:/-]*$`. In `dispatch.mjs`, refuse a piece name with a control character or `|`. Move `clean` from `plan-check.mjs` to a shared file and use it for error texts.

### V3E-9. A pulled price table takes effect with no view of what changed

**Where:** `scripts/pricing-pull.mjs` lines 260 to 273; `scripts/price-table.mjs` lines 189 to 268.

**Scenario.** A person gets control of the public repository, or the operator gives a wrong `--repo`. The person adds a new valid table. The pull command writes it into an installed copy, and that copy serves each project. The rules accept a price of 0, a key that no rule knows, and any `https` host as `source`. A session can read the free text, and a refresh opens the `source` page.

**Reason for the severity.** Control of the source repository is necessary. The effect is a wrong verdict or text in a model's context.

**Reproduction.** A table with an unknown key, a row of zero prices and a new host was written with exit 0. The output named the file and did not name the changes.

**Correction.** Print each figure, `source` and row that differs from the table here, and refuse an unknown key. As a second step, stop for a yes when a `source` host is new.

### V3E-10. The weekly alarm trusts the title of an issue

**Where:** `scripts/price-alarm.mjs` lines 80 and 81.

**Scenario.** A stranger opens an issue in the public repository with the title `Price table is stale`. The alarm adds its comment there and does not open its own issue. The stranger can edit that issue. Also, the alarm reads only the first 100 open issues.

**Reproduction.** A local server gave one such issue from another account. The alarm sent its comment to that issue.

**Correction.** Accept an issue only if its author is `github-actions[bot]`. Add `creator=github-actions[bot]` to the query, which also corrects the limit of 100.

### V3E-11. The gate gets the token of the weekly workflow

**Where:** `scripts/price-alarm.mjs` line 62; `.github/workflows/price-table.yml` line 36.

**Scenario.** The alarm starts the gate with its full environment. The gate and the scripts that it starts do not use `GITHUB_TOKEN`, but they can read it. The token can write issues.

**Reason for the severity.** The gate is the repository's own code from the default branch.

**Reproduction.** A test gate reported that `GITHUB_TOKEN` was in its environment. I used a test value and did not print it.

**Correction.** Give `spawnSync` an `env` without `GITHUB_TOKEN`.

### V3E-12. Some secret names pass the filter of the child environment

**Where:** `eval/run.mjs` line 228.

**Scenario.** `childEnv` removes names that match a list. Other names stay, and the subject of V3E-1 can read its environment.

**Reproduction.** I gave `childEnv` example names with a test value. These stayed: `GITHUB_PAT`, `DATABASE_URL`, `SIGNING_KEY`, `SSH_PRIVATE_KEY`, `KEY_PASSPHRASE`, `SMTP_PASS`, `SENTRY_DSN`, `AZURE_STORAGE_CONNECTION_STRING`, `SSH_AUTH_SOCK` and `NODE_OPTIONS`. I did not read the real environment for this test.

**Correction.** Use a list of names that may pass: the path, home, temporary-folder, system and locale variables, plus `CODEX_HOME` and `CLAUDE_CONFIG_DIR`.

### V3E-13. `collect` follows a link that a subject made

**Where:** `eval/run.mjs` lines 544 and 545.

**Scenario.** A subject makes `record.md` a link to another file of the operator. `collect` copies the content of that file to `record.txt` in the repository, and a later commit publishes it.

**Reproduction.** A link in a temporary sandbox pointed to a test file outside it. `record.txt` then held the text of that file.

**Correction.** Use `fs.lstatSync` and accept only a normal file of less than 1 MB.

### V3E-14. Raw harness results are in the public repository

**Where:** `eval/run.mjs` line 476; 215 files `cli-result.json` below `eval/runs/`.

**Scenario.** The runner writes the full result of the harness, and the files are committed. They hold session ids, refused commands and local paths with the account name of the computer. In 27 of them there is a field `credential_expires_at`. A new version of a harness can add a field, and nobody sees it before the push.

**Reason for the severity.** A search for five usual forms of keys and tokens in the tracked files found none. An expiry time is not a credential.

**Reproduction.** I listed the field names of the tracked files. I did not print the values.

**Correction.** Write only the fields that the scorer and the reports use. The old files are the operator's decision: a removal from the history is a rewrite.

### V3E-15. The hook accepts the text "no" as the operator's approval

**Where:** `scripts/dispatch-hook.mjs` line 238.

**Scenario.** After the second failed restart the operator decides. The hook looks only for a text in `approval` that is not empty. `plan-check.mjs` refuses texts such as "no" and "none", but only when `outward` is not empty.

**Reproduction.** A failed piece had `restarts: 2`. With `approval: null` the hook refused the start. With `approval: "no"` the start passed, and the plan had no fault.

**Correction.** Export `NAMES_NOTHING` from `plan-check.mjs` and use it on this line. This does not make the field a proof: a session writes the plan, so the field is a record of the approval and not a control.

### V3E-16. `--seed --force` can stop when half of the files are replaced

**Where:** `scripts/install.mjs` lines 483 to 490 and 525.

**Scenario.** The target's `.claude/settings.json` starts with a byte order mark, or its `SessionStart` is not a list. The merge runs in the write loop, so the fault occurs after other files are replaced. There is no backup of any file.

**Reproduction.** For both conditions the exit was 1. `AGENTS.md`, `docs/operator-protocol.md` (which had its own text), `docs/handoffs/README.md` and the helper were already written. The settings file did not change.

**Correction.** Compute all merged texts before the first write. Use the checks of `readSettings` for the project file. Make a dated backup of each file that `--force` replaces.

### V3E-17. The session-start hook has a time limit of 5000 seconds (not proved)

**Where:** `.claude/settings.json` line 9.

**Scenario.** The value looks like milliseconds. The harness reads it in seconds, as `install.mjs` line 267 does with its value of 30. If the script stops on a slow network folder, the start of a session can wait 83 minutes. `--seed` copies the value into each new project.

**Not proved:** I took the unit from the installer and from memory. I did not read the harness documentation or time a hook.

**Correction.** Examine the unit, then set `"timeout": 5`.

### V3E-18. On a shared POSIX computer, two temporary files are open to other users (not proved)

**Where:** `scripts/install.mjs` lines 167 and 168; `scripts/dispatch-hook.mjs` lines 344 to 356 and 441.

**Scenario.** There are two parts:

1. `writeAtomic` writes the new settings with the default file mode and then sets the mode of the old file. For a short time another user can read the text, which can hold a token in `env`.
2. The hook keeps its state in a folder with a fixed name in the temporary folder. On Linux all users share that folder. Another user can make it first, and can then switch the rules off or send a write to another place.

**Not proved** on POSIX. On Windows and macOS the temporary folder belongs to one user. On Windows I proved only that the hook uses a state folder that is a link, and obeys a file that another writer put there.

**Correction.** (1) Give the mode to `writeFileSync` and use the flag `wx`. (2) Keep the state below the home folder, or make the folder with mode `0o700` and refuse one that is a link or has another owner.

## 4. What I examined and found sound

These results are from a reading of the code. The six test files for the scripts and workflows below also passed at this commit (172 of 172).

- **Pull, the network part** (`pricing-pull.mjs`). A redirect to another host and a step from `https` to `http` are refused. The size cap counts the bytes that arrive. One time limit covers the full read. A file name must match a date pattern, and the script builds the file URL itself. Thus a listing cannot give a path or a host.
- **Pull, the write part.** It makes one new file and does not replace a file with that name.
- **The user's settings** (`--hook`, `--unhook`). Text that is not valid JSON, and a wrong shape, are refused with no write. The write is a temporary file and a rename. The first backup of a day stays. Entries of other tools stay. If another program changes the file in the short time between the read and the rename, that change is lost; I did not test this.
- **The hook entry in the user's settings.** It has an argument list and no shell, so a character in the path has no special meaning.
- **The hook's decisions.** It can refuse a call or be silent. It has no path that gives "allow", so it cannot approve a call for the user. The usual permission check of the harness stays. A fault or a time limit lets the call continue to that check. The hook is therefore an aid to discipline and not a security barrier: a session that can write files can also change the plan or the state file.
- **A blocked session.** A model can arm the rules through the skill. The operator's `off` ends them, and the model cannot arm them again after that.
- **Session ids and piece ids in file names.** They must match a strict pattern, or they are hashed.
- **Commands from plan text.** No branch name or plan field goes to Git. `plan-check.mjs` gives Git only references that Git itself listed, as an argument list with no shell. It switches the signature program off for `log`.
- **Terminal codes in `plan-check.mjs`.** The usual control codes are removed from plan text, commit trailers and Git errors. V3E-7 names what is missing.
- **The calculator's `--table` and a `table` key in the `--json` file.** Another table can be named, and the output prints its path.
- **Workflows.** The rights are read-only, plus `issues: write` in the weekly workflow only. Each action has a full commit id. No workflow uses `pull_request_target` or a stored secret, and none keeps the checkout credential. No text from a pull request is put into a shell command. The log text in the annotation has `%` and line ends encoded.
- **Token in logs.** `price-alarm.mjs` does not print the token. Its error text has the reply of the server only.
- **Codex subject.** It runs with `workspace-write` and with no approval, not with full access.

## 5. What I did not check

- That each pinned commit id belongs to the release in its comment. This needs a read from GitHub.
- The settings of the GitHub repository: branch protection, the rights of tokens from forks, and secret scanning.
- How `claude` and `codex` apply their permission rules and sandboxes. No model run was made.
- How the harness finds the program `node` of the hook entry. If it looks in the project folder first, V3E-3 also applies there. An absolute path to Node prevents that, but it must change when Node moves.
- Linux and macOS. All reproductions ran on Windows.
- The Git history before `6f66cdb`, for secrets or private data. The search covered the tracked files at that commit.
- `eval/score.mjs`, `scripts/check.mjs`, `scripts/session-cost.mjs` and `scripts/value-report.mjs`. They were not in the scope.
