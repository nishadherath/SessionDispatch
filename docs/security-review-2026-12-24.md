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
