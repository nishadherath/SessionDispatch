# Live status

The rolling view of the work: done, in progress, left to do, each with a
time estimate, and the decisions waiting on the operator. The session
doing the work updates it at every stage boundary and whenever an
estimate moves by more than a quarter (AGENTS.md rule 11). Handoffs in
`docs/handoffs/` are the per-stage snapshots; the roadmap and its
arithmetic are in the newest `docs/assessment-YYYY-MM-DD.md`.

Last updated: 2026-12-24, seventy-fifth update, by the session of Stages T2 and V2 (claude-opus-5-6, high).
Done since the last update: Stage V1 is merged into `main` at `ab8f7c9` (434 of 434 tests on `main`), and Stage V2, the price stage (row 2). P4-1 and P1-6: the calculator refuses a table that breaks a rule, and a piece effort that is not one of the five steps. P4-2: two pulls at one time do not replace each other's table. P4-3: `check-pricing.mjs --age` refuses a table that is not valid.
Gate exit 0 (209 files read, 0 findings). Full tests: 439 of 439. Cost: about 3.34 USD at list price, with the reading of the D36 runs and the merge of V1; the estimate was 2 to 4 on Sonnet.
Open: the four installed copies are behind (the scripts of V1 and V2, one sentence of `SKILL.md`). No tag was made, on the operator's instruction.
The seventy-fourth update, of 2026-12-24, by the session of Stage V1 (claude-sonnet-5-6, high), follows.
Done since the last update: Stage V1, the red CI. The `Tests` step is green on Windows, Linux and macOS at `83e2eff`, on the branch `claude/suspicious-solomon-9f80fa`. It is not merged into `main`.
Cause 1: four scripts did nothing when a link was in their path (macOS temp folder). `scripts/main-module.mjs` corrects it. Cause 2: a test expected a path without quotes (Windows short names).
The gate tests now copy 250 files, not 2,369. Full tests: 434 of 434. Gate exit 0 (207 files, 0 findings).
Open: one Ubuntu run failed once, and the next one passed. The test name is not known. CI now names each failing test.
The seventy-third update, of 2026-12-24, by the session of Stage T2, follows.
Done since the last update: decision D36. The six scenarios of Stage T2 gave 6 of 6 verdicts on Sonnet 5.6 at `medium` (8.86 USD at list price; `eval/results-2026-12-24.md`). Scenario 22 passed with a small margin and can differ in later runs. The four installed copies and the Cline rule file have formula 2026-12-24: `--check` reports 0 files behind. Next: row 2 of "To do".
The seventy-second update, of 2026-12-24, by the same session, follows.
Done since the last update: Stage T2, the formula stage. Formula 2026-12-24 corrects F19 and F20. A piece keeps room below K for one more turn or for its handoff. The new input Mo gives a price to the dispatcher's cache misses. The six older formulas stay available with `--formula`. New: one worked example and scenario 36. Two final verdicts moved: scenario 22 (split to fresh) and scenario 23 (fresh to continue).
Also corrected: the stack trace for a table with no 1-hour price (a part of row 2).
Gate exit 0 (206 files read, 0 findings). Full tests: 432 of 432. Cost: 6.700 USD at list price; the estimate was 8 to 12.
No tag was made, on the operator's instruction.
The seventy-first update, of 2026-12-22, by the dispatcher of Stage U1 (claude-opus-5-6, high), follows.
Done since the last update: Stage U1 (the operator's three standing orders in each run of `/session-dispatch`: the block in `SKILL.md`, the run guide, the plan checker, the Claude Code hook) and Stage T1 (decision D30: formula 2026-12-22, the verdict `pieces`). The acceptance refused the stage first (22 findings, two high); a second look found 8 more; all are corrected but F19 and F20, which need a formula stage (`docs/acceptance-2026-12-22-stage-u1.md`). Evaluation: 17 of 17 verdicts on Sonnet 5.6 at `medium`, and 4 of 4 again after decision D35 (`eval/results-2026-12-22.md`).
Cost at list price: about 83 USD (sub-agents 38, this session about 15, evaluation 29, live tests of the hook about 1.5); the rough estimate was 55.
Full tests on the merged tree: 423 of 423. Merged to `main` at `0c4943f`, pushed and installed. The operator chose the version `v1.4.0` on 2026-12-22 (a minor version, because the release adds functions). Open: the typed command is not tested in the desktop app.
The seventieth update, of 2026-12-19, by a session on claude-sonnet-5-5, follows.
Done since the last update: `docs/optimisation-2026-12-19.md`, the guide to the skills and Claude Code features that cut cost, with the plan Q1 to Q10 (first five stages 5.57 USD, projected) and decisions D31 to D33. No change to `SKILL.md`, the scripts or the price table. Gate exit 0 (185 files, 0 findings); 4 installed copies, 0 files behind.
Faults found and not fixed: `docs/status.md` is 35,846 bytes (Stage Q4 trims it); its line D2 says ASD-STE100 is "no" and `docs/operator-preferences.json` says `true`. The Anthropic prices are good until 2026-12-20; no table of 2026-12-19 exists yet (the weekly task was not checked). Stage T1 is open and unblocked; its handoff stays the active one.
The sixty-ninth update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: the release `v1.3.0`. On the merged `main` (`80c7c4b`): 267 of 267 tests, gate exit 0 in local time and in UTC (184 files, 0 findings). The annotated tag `v1.3.0` is on `80c7c4b`; `main` and the tag are on `origin`, confirmed by a read of the remote. The four installed copies are current.
The clean-up that the operator asked for is done: 14 merged worktrees and their 14 local branches are removed, and the merged branch `claude/stage-m5-public-repo-3fb24b` is deleted on `origin`. Each branch had 0 commits outside `main` and each worktree had 0 uncommitted files. Two empty folders stay under `.claude/worktrees` (`stage-n3-proof-7ec895`, `stage-s7-fable-note-45951a`): an idle session of the app holds each one.
Next: Stage T1 (decision D30), `docs/handoffs/2026-12-13-stage-t1-both-sides-compact.md`: two Opus pieces at `high`, in series, 20.21 USD with the coordinator. It starts after the weekly reset of 2026-12-13T12:00 UTC: the weekly Fable figure was 97 percent at 03:35 UTC, with usage credits on and 0.00 USD spent.
The sixty-eighth update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: Stage N3. Its branch is merged into `main`. The acceptance of Stage N2 and Stage M3b: accepted with 53 findings (3 high, all fixed; 21 medium; 29 low), `docs/acceptance-2026-12-13-stage-n2.md`. The cells: nine ran, 118 runs, 200.32 USD at list price of the ceiling of 260 USD. Seven cells pass. Haiku at `medium` (26 of 31) and the Sonnet-class model through Codex at `medium` (7 of 10) are below the bar. Cell C2 (`gpt-6.2-astra`, `high`, Codex) gave 10 of 10. B4 and the two Antigravity cells did not run. The class floor paragraph of `SKILL.md` has the figures. The coordinating session counted each score and each cost again from the run files: all agree. Measured for the N3 session: 190 calls, 44.885 USD against 39.86 USD projected.
Next: the tag `v1.3.0`, the push, the read of the remote, the removal of the merged worktrees and branches; then the text stage of D30.
The sixty-seventh update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
The classes of D29 are on `origin` at `b3a5e9d` and in the four installed copies: 267 of 267 tests, gate exit 0 in UTC.
Stage N3, from its report and from this session's own count of the run files: 108 runs; A1 Sonnet `medium` 30 of 31 (pass), A2 Haiku `medium` 26 of 31 (below the bar of 29), A3 Opus `high` 10 of 10, A4 Fable `high` 10 of 10, B1 Sonnet `low` 10 of 10, B2 Fable `xhigh` 4 of 4, B3 Fable `max` 2 of 2, C1 `gpt-6.1-terra` `medium` on Codex 7 of 10 (below the bar of 9). 194.12 USD at list price of the ceiling of 260 USD (the Haiku cell is 2.87 USD in the usage files and 14.17 USD with the long-context price, N3's correction, not yet recomputed here). B4 did not run (the operator in the N3 session: "Yes, without B4"). C3 and C4 did not run (no Antigravity login status, no adapter in the runner).
The operator on cell C2, 2026-12-13: "Yes, run C2". N3 runs it, then writes the class floor paragraph.
The operator decided D30 (finding A1 of the N3 acceptance) on 2026-12-13: "A, after the tag". A text stage after the tag `v1.3.0` gives the verdict "split the stage into pieces that each end at or below K" where the fresh side also compacts; scenario 30 gets the new result; a new worked example; the version after it is `v1.3.1`.
The weekly Fable figure was at 94 percent at 02:20 UTC (reset at 12:00 UTC); usage credits are on with 0.00 USD spent. N3 and this session stop and wait for the reset at 98 percent.
The sixty-sixth update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
The operator's instruction of 2026-12-13 for the end of the work: "Once all the work is done, commit, merge to main, tag and push. Once the push is confirmed, delete any unused work trees and/or branches." The tag name: "v1.3.0 is fine, go ahead". The coordinating session does these steps after Stage N3 is complete and checked: merge of `refs/heads/claude/stage-n3-proof-7ec895`, gate and full tests on `main`, the annotated tag `v1.3.0`, push of `main` and the tag, a read of the remote, then the removal of the merged worktrees and branches (also the merged branch `claude/stage-m5-public-repo-3fb24b` on `origin`). A branch with commits that are not in `main` is kept.
A test changed with the classes of D29: "C8: a class with no row of its own in the family is refused, not run as the class above" in `scripts/eval-run.test.mjs` used kimi as a family with no class. It now uses a fable subject (no row at or above the class) and a haiku subject (only the sonnet row above it) in kimi. The first full run with the classes had 266 of 267; nothing was pushed from it.
The sixty-fifth update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
The operator decided D29 on 2026-12-13: "Option A", and then changed one part on the same day: "the flash models need to get Sonnet, not Haiku and the flagship models get Opus". The 17 models of deepseek, kimi and glm have a class in `pricing/2026-12-13.json` (6 opus, 11 sonnet, no haiku); the validator reports 0 incomplete entries. The first form (three haiku rows) was never pushed or installed. Effect on the calculator, which takes the first row of the class in the family and the next class up when a class has no row: deepseek haiku and sonnet work goes to `deepseek-flash`; glm haiku and sonnet work goes to `glm-5.3-flash`; kimi haiku and sonnet work goes to `kimi-k2.7-code`; opus work goes to `deepseek-v4-pro`, `kimi-k3.1-pro` and `glm-5.4`. The table was changed in place on the day of its publication, because a table cannot have a later date than today; a copy that pulled the file before the change gets the classes with the next dated table (the weekly refresh of 2026-12-19 at the latest).
Stage N3: cell A1 (Sonnet, `medium`) passed, 30 of 31 against a bar of 29 (N3's report, not yet checked here); 40.00 USD at list price of a ceiling of 260 USD. Cell A2 runs.
Open for the operator: finding A1 of the N3 acceptance, when its record is merged.
The sixty-fourth update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: Stage D26. The table `pricing/2026-12-13.json` has figures and reasoning levels for deepseek (2 models), kimi (6) and glm (9), from a live read with two reads that agree; each class is null. The branch is merged into `main`: 267 of 267 tests, gate exit 0 (182 files, 0 findings). Measured: 60 calls, 1.409 USD against 1.71 USD projected.
Stage N3: the acceptance of Stage N2 and Stage M3b is complete on its branch (`refs/heads/claude/stage-n3-proof-7ec895`, not merged): accepted with 53 findings, 3 high (all fixed), 21 medium, 29 low. The one-cell guard is removed there (`8f7e57a`). Cell A1 runs.
A cost fact from N3: one Sonnet run costs 1.12 USD at list price, and the design used 0.47 USD (it priced writes at the 5-minute figure; the subjects write 1-hour entries). The estimate for tiers A to C is now 200 to 260 USD (from one run, a rough estimate), not 110 USD. The coordinating session told N3 to finish tier A under 110 USD and to hold tiers B and C until the operator answers.
The operator decided D27 again on 2026-12-13: "Yes, all tiers". Tiers A, B and C run with a ceiling of 260 USD at list price, no new cell at 90 percent of the weekly figure, and a full stop when usage credits show a spend. Stage D26 is on `origin` at `527b3ab` and in the four installed copies (gate exit 0 in UTC). Open for the operator: D29 (the classes of the 17 models), and later finding A1 of the N3 acceptance.
The sixty-third update, of 2026-12-13, by the coordinating session (claude-fable-5-2, high), follows.
The operator decided D26, D27 and D28 on 2026-12-13: "Yes, all three" (A, C, A). D26 A: a live read of the three vendor pages, and a class for each model for the operator's yes. D27 C: tiers A, B and C of Stage N3, in that order, with a stop when a cell is below the bar. D28 A: the Codex login and the Antigravity login, after the doctor command shows a login; if not, Codex only.
Two stages start, in parallel, each in its own worktree: Stage N3 (a session on claude-fable-5-2 at `high`) and Stage D26 (a Sonnet sub-agent at `medium`). The coordinating session merges, records and pushes.
The operator permitted the removal of the one-cell guard in `eval/run.mjs` on 2026-12-13 ("Yes, remove it"). Stage N3 makes the change as its first fix, because it has `eval/`. Nothing waits for the operator now except the classes that Stage D26 will propose.
The sixty-second update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
`main` with N2f is on `origin` at `c33d9c6`: 267 of 267 tests pass, the gate exits 0 in local time and in UTC (180 files), and the four copies are current.
The unreachable objects of the old history are removed from the local Git store (D24): `git reflog expire --expire-unreachable=now --all`, then `git gc --prune=now`. Before: 1,282 unreachable objects. After: 0, and `git fsck` reports no fault.
The brief for Stage N3 is written: `docs/handoffs/2026-12-12-stage-n3-proof.md`. Under formula 2026-12-12 the session costs 39.86 USD (the design gave 22.76 USD under the old formula, which priced no compaction on the fresh side). Verdict: a fresh session on `claude-fable-5-2` at `high`, by quality and by guardrails 2 and 6.
Every stage that does not need the operator is done. Waiting for the operator: D27 and D28 (N3 cannot start), the one-cell guard in `eval/run.mjs` (the scoring of N3), and D26.
The sixty-first update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: N2f. Formula 2026-12-12 is in force (design change C10): each side is priced turn by turn, the context stays at or below K, and each compaction costs its penalty on each side. `SKILL.md` step 3.1 has the rule of change C1, and step 7 has its correction. The branch is merged into `main`.
Stage N2 is built: N2a to N2f. Measured: 29.60 USD against 37.00 USD projected by the design (N2f 15.64 USD in 145 calls against 16.11 USD). One part is open: the one-cell guard in `eval/run.mjs` (the sixtieth update gives the cause).
New input S, the context that stays after a compaction: default 30,000 tokens, the mean of seven compactions in the desktop app (21,080 to 40,783), all on the Fable class. It is an estimate for each other class and harness.
Limits that N2f reports, each low: the scorer always uses the default S; the two sides use one W and K, so a target model with a different window is not modelled; the calculator prints a stack trace, not exit 3, for scenario 22 or 23 with `--formula 2026-11-11 --ttl 1h` and a table that has no 1-hour price (the fault is older than N2f).
Next: Stage N3, the proof by evaluation. It waits for D27 and D28, and its scoring waits for the guard. D26 also waits for the operator.
The sixtieth update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: N2e (scenarios 26 to 29, the new result of scenario 21, the scorer by cell) and M3b (findings A7, A9, A10 and A11 of the M3 acceptance). The two branches are merged, and `main` is on `origin` at `42a48db`: 252 of 252 tests pass, the gate exits 0 in local time and in UTC (175 files), and the four copies are current.
Measured: N2e 4.90 USD in 92 calls against 2.27 USD and 45 turns projected (its context reached 366,680 tokens and was compacted one time; the projection was wrong by a factor of 2); M3b 1.79 USD in 58 calls against 1.64 USD.
One part of N2e is not done. The runner (`eval/run.mjs`, function `score`) still refuses a day that holds more than one cell. The brief of N2e told the sub-agent to remove that guard and also told it not to change the file (an error of the coordinating session). The permission check refused the sub-agent's edit, so the coordinating session does not make the edit without the operator's word. It blocks only the scoring of N3.
The brief of N2d left out two parts that the design gave it: the rule of change C1 in `SKILL.md` step 3.1 and the correction of step 7. N2f has them now.
New open defect, low (found by M3b): `scripts/dispatch.mjs` does not use the table rules, so a table that is edited by hand to a `max_age_days` above 14 passes the calculator's own check. The gate, the validator and the pull command refuse it.
In progress: N2f (the formula stops at the window, C10), an Opus sub-agent at `high` in its own worktree.
D26, D27 and D28 still wait for the operator, and so does the guard above.
The fifty-ninth update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: N2c (two model notes; a Model and effort section in each adapter) and N2d (the skill text: changes C2 to C6). The two branches are merged into `main`. `main` with N2c is on `origin` at `a82f799`: 227 of 227 tests pass, and the gate exits 0 in local time and in UTC. The four copies are current.
The weekly refresh task exists in the desktop app (D21): "SessionDispatch: weekly price table refresh", each Saturday at about 09:14 local time, first run 2026-12-19. It follows `docs/tasks/price-refresh.md`. The app saved no permission mode with it, so a run can stop and ask; the operator can set the mode in the task.
The N2d session had 1 failure in 227 tests: the time-limit case of the C8 runner test (Stage N2b) gave its retry 3.6 seconds, which is too short on a loaded machine. Fixed in `d24821d`: 6 and 12 seconds.
Measured cost of the six sessions of wave two and N2d: 15.10 USD against 26.73 USD projected (the ledger has each row).
In progress, as two Sonnet sub-agents in parallel, each in its own worktree: N2e (scenarios, rubric and scorer) and M3b (the open findings A7 code part, A9, A10 and A11 of the M3 acceptance). They are sub-agents because the app refuses the start of a session in a turn that an event started. M3b is a new piece: it shares no file with N2e, so the two run at the same time.
Next, in series: N2f (the formula, opus, high), then N3. D26, D27 and D28 still wait for the operator.
The fifty-eighth update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
Done since the last update: M5 (the changelog is `CHANGELOG.md`; continuous integration is green on Windows, Linux and macOS for the stage branch), the acceptance of M3 (accepted with fixes: 11 findings, 7 fixed, 1 fixed in part, 3 low and open), N2a (the reasoning levels are data in the price table) and N2b (the runner takes four classes, an effort and `codex`). The four branches are merged into `main`.
In progress: N2c (notes and adapters; its tests run) and N2d (the skill text, opus, high).
Next, in series: N2e (scenarios and rubric, sonnet, high; it also takes the open findings of the M3 acceptance: A7 code part, A9, A10, A11), N2f (the formula, opus, high), the weekly refresh task, N3, the removal of unreachable Git objects.
Decision by the coordinating session on finding A7: the table rules refuse a `max_age_days` above 14, because `AGENTS.md` non-negotiable 3 gives 14 as the limit. N2e builds it.
N2a edited `pricing/2026-12-06.json` in place and added no table of 2026-12-12, because four tests use the fixed day 2026-12-06. Accepted: the figures and the `fetched` dates did not change.
The weekly workflow `price-table.yml` runs on GitHub only from the default branch, so its first run follows the push of `main`.
D26, D27 and D28 still wait for the operator.
The fifty-seventh update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
The operator decided D21 to D25: "Yes, all five" (C, A, A, A, A). The operator then said: continue autonomously with session dispatch and the maximum concurrency until all the work is done.
Done today: M7 (the old history is deleted on this computer), M2, N1 (the design, `docs/design-2026-12-12-capability.md`), the M3 build, M4 and M6. The three stage branches are merged into `main`.
Measured cost of the five sessions: 17.17 USD against 26.94 USD projected (the ledger has each row). This session: 18.10 USD at 81 calls.
M4 result: the 34 decisions on record cost 7.10 USD to make (27 records give a figure) and found margins of 176.23 USD (26 records; the margins are projections). The rule was set before the script ran: the trigger of step 0 stays at 10 turns.
In progress now, each in its own worktree: M5, the acceptance of M3, N2a, N2b and N2c. After them, in series: N2d, N2e, N2f, then N3.
Three new decisions wait for the operator: D26, D27 and D28 (`docs/design-2026-12-12-capability.md`, section 11). N3 waits for D27 and D28. The read of the three families without prices waits for D26.
Not done: the weekly refresh task (after the acceptance of M3); the removal of unreachable objects from the local Git store (when no session uses the repository).
The fifty-sixth update, of 2026-12-12, by the coordinating session (claude-fable-5-2, high), follows.
The operator gave a new instruction (protocol section 1.5): no direct transport, no API key, and the skill must not limit the model for each class, each vendor family and each reasoning level. The operator said: "Go do what you do best!"
The order of the stages changed. It is now by value for cost: `docs/assessment-2026-12-12.md`. Three stages are new: N1 (the capability design), N2 (build it) and N3 (the proof by evaluation, the old M8).
Session dispatch ran. Continuing costs 7.82 USD and a fresh session costs 13.44 USD. Guardrail 2 decides: the design is design-heavy and this session was compacted, so the design goes to a fresh session. The record is in `docs/handoffs/2026-12-12-stage-n1-capability-design.md`.
Two stages start today, in parallel, in the same folder with different files: N1 (claude-fable-5-2, high, 10.23 USD projected) and M2 (claude-sonnet-5-5, medium, 2.83 USD projected). This session coordinates them (6.30 USD projected).
Gate: `node scripts/check.mjs` exits 0. Copies: 4 copies, 0 files behind. The price table is good until 2026-12-20.
Decisions D21 to D25 still wait for the operator. M3 waits for D21 and M7 waits for D24.
Stage M2 is done (2026-12-12, claude-sonnet-5-5, medium). Updates 55 and older, the Done rows before 2026-11-20, the history of the earlier chains and the decision records D8 to D20 moved to `docs/status-archive.md`. `docs/status.md` fell from 397 lines (about 70,000 characters) to 109 lines (about 12,500). Protocol section 5 now gives a context window of 400,000 tokens and compaction at 92 percent, the values measured on 2026-12-12. Gate, tests and install check are in the M2 handoff.

## Dashboards

- `docs/status.md` (this file): work done, work in progress, work to do, decisions.
- `docs/dispatch/calibration.md`: the cost ledger. It shows the projected cost and the measured cost of each stage.
- `docs/handoffs/`: one file for each stage. The file of the active stage has the status `ready` or `in-progress`.
- `docs/assessment-2026-12-12.md`: the order of the stages in force, by value for cost: M2 to M7 and N1 to N3.
- `docs/optimisation-2026-12-19.md`: the skills and Claude Code features that cut cost, the measured baseline, and the stages Q1 to Q10.
- `docs/assessment-2026-12-06.md`: the analysis in force for the other questions: deliverables, how it works, assessment, status and decisions D21 to D25.
- `docs/assessment-2026-11-12.md`: the plan for the Fable 5.2 model note, its stages and decision D17.
- `models/claude-fable-5-2.md`: the model note. The skill reads it only when a session, a piece or a coordinator runs on `claude-fable-5-2`.
- `docs/acceptance-2026-11-10-f8.md`: the F8 acceptance of Stage O6, its findings, and the rerun against its thresholds.
- `docs/acceptance-2026-11-10-f7.md`: the F7 acceptance, its findings, and decisions D14 and D15.
- `eval/results-<date>.md`: the evaluation results. The newest file is `eval/results-2026-11-10.md`.

## Done

| Stage | Date | Result |
|---|---|---|
| Pricing refresh: Google + OpenAI (v1.2.1) | 2026-11-20 | `pricing/2026-11-20.json`: added 13 Google Gemini models (`fetched` 2026-11-20) and refreshed OpenAI (`fetched` 2026-11-20; added `gpt-6.2-astra` and `gpt-6.2-sol`, five earlier GPT-6 rows unchanged). Updated `adapters/gemini-cli-antigravity.md`, `scripts/dispatch.test.mjs`, `scripts/price-table.test.mjs`, `README.md` and `docs/status.md`. Installed across all four harnesses (`0` behind). Gate 138 files read, 0 findings. Tagged `v1.2.1` on `main` and pushed to `origin`. |
| Public repository scrub | 2026-11-21 | Scan of 1,394 files and 117 commits: no credential or email address. Nine items decided by the operator; four removed from every commit and tag by a history rewrite, with dates in UTC and cited commit ids mapped. 363 files differ at the tip; `SKILL.md` is unchanged. Gate 138 files, 0 findings. Measured 7.164 USD on 39 calls before the closing commit. |

| Assessment of the full project | 2026-12-06 | `docs/assessment-2026-12-06.md`: five questions answered in ASD-STE100; four older assessments marked superseded; Roles in `AGENTS.md`; protocol section 1.4. Found: the table stale from 2026-11-25, four tests that depend on the date, an installed-only table of 2026-11-27. Gate exit 2, 1 finding (the stale table). Measured 6.754 USD on 16 calls before the closing commit. |
| Stage M1: price refresh | 2026-12-06 | `pricing/2026-12-06.json`: three families read live (one sub-agent each), fetched 2026-12-06; Google Carbon and Argon at 4 / 20 / 0.20, two Gemini 2.5 rows removed; four tests given `--today 2026-12-06`. Gate 0 findings. 0.934 USD. |
| Stage M2: small and true session documents | 2026-12-12 | `docs/status.md` 397 to 109 lines; older material in `docs/status-archive.md`; protocol section 5 window 400,000 tokens and compaction 92 percent. |
| Stage M7: the old history leaves this computer | 2026-12-12 | D24 A. The worktree `kind-curie-d09472`, its branch, five refs in `refs/pre-rewrite` and the bundle file are deleted. Unreachable objects stay until the clean-up. |
| Stage N1: the capability design | 2026-12-12 | `docs/design-2026-12-12-capability.md`: ten changes (C1 to C10), the pieces of N2 and N3, decisions D26 to D28. Commit `bd60d90`. 10.81 USD measured, 10.23 projected. |
| Stage M3 build: price refresh with no manual step | 2026-12-12 | `scripts/pricing-pull.mjs` (exit 0 written, 3 current, 4 unreadable, 5 invalid) and `docs/tasks/price-refresh.md`. 145 of 145 tests on the branch. Merged as `432efdd`. 1.60 USD measured. The acceptance is in progress. |
| Stage M4: the value report | 2026-12-12 | `scripts/value-report.mjs` and `docs/dispatch/value-report-2026-12-12.md`. Merged as `63a7a65`. 1.57 USD measured. |
| Stage M6: the open defects | 2026-12-12 | Seven defects closed, each with a test: F8-5, F10-4, F10-5, F10-7, the two F5 harness faults, the version (1.2.1), the drift of `eval/README.md`. Merged as `805b9ac`. 2.31 USD measured. |
| Stage M5: the public repository | 2026-12-12 | `CHANGELOG.md`, two workflows (`ci.yml`, `price-table.yml`), a new first screen of `README.md`. The CI run for the stage branch is green on three systems. |
| Acceptance of Stage M3 | 2026-12-12 | Accepted with fixes; record `docs/acceptance-2026-12-12-stage-m3.md`. |
| Stage N2a: effort data (C1) | 2026-12-12 | Each model row has `effort` (levels, default, map); 197 of 197 tests on the branch. |
| Stage N2b: the evaluation runner (C8) | 2026-12-12 | Four classes, `--efforts`, `--family`, `--harness claude|codex`, `--dry-run`; 185 of 185 tests on the branch. |
| Stage N2c: notes and adapters (C7, C9) | 2026-12-12 | `models/claude-sonnet-5-5.md` and `models/claude-opus-5-5.md`; a Model and effort section in nine adapters. On `origin` at `a82f799`, 227 of 227 tests. 1.23 USD measured. |
| Stage N2d: the skill text (C2 to C6) | 2026-12-12 | `SKILL.md`, the two templates and the Fable note. Commit `5174ecc`, merged. 3.21 USD measured, 9.82 projected. |
| The weekly refresh task (D21) | 2026-12-12 | A scheduled task in the desktop app, each Saturday; first run 2026-12-19. |
| Stage N2e: scenarios, rubric and scorer | 2026-12-12 | Scenarios 26 to 29, scenario 21, the scorer by cell, the cap scaled by effort. On `origin` at `a5a0508`, 240 of 240 tests. 4.90 USD measured, 2.27 projected. The guard in `eval/run.mjs` stays (see the sixtieth update). |
| Stage M3b: the open price defects | 2026-12-12 | A7, A9, A10 and A11 closed, each with a commit and a test. On `origin` at `42a48db`, 252 of 252 tests. 1.79 USD measured, 1.64 projected. |
| Stage N2f: the formula stops at the window (C10) | 2026-12-12 | Formula 2026-12-12, input S, `examples/2026-12-12-sessiondispatch-stage-n2f.md`, scenarios 30 and 31, the C1 rule in step 3.1, the step 7 correction. 255 of 255 tests on the branch. 15.64 USD measured, 16.11 projected. |
| The removal of unreachable Git objects (D24) | 2026-12-12 | 1,282 unreachable objects removed from the local store; `git fsck` clean. |
| Stage T1: the verdict `pieces` (D30) | 2026-12-22 | Formula 2026-12-22, `cost_pieces`, `examples/2026-12-22-sessiondispatch-stage-t1.md`, the text items R7, P1-2 and A3. 12.75 USD measured, 15.74 projected for the two pieces. |
| Stage U1: the standing orders | 2026-12-22 | `SKILL.md`, `templates/dispatch-run.md`, `scripts/plan-check.mjs`, `scripts/dispatch-hook.mjs`, scenarios 32 to 35, the price table of 2026-12-22. Handoff: `docs/handoffs/2026-12-22-stage-u1-standing-orders.md`. |
| Stage T2: the room of a piece and the dispatcher's misses (F19, F20) | 2026-12-24 | Formula 2026-12-24, input Mo, `examples/2026-12-24-sessiondispatch-stage-t1-again.md`, scenario 36. 432 of 432 tests. 6.700 USD measured, 8 to 12 estimated. Handoff: `docs/handoffs/2026-12-24-stage-t2-room-and-misses.md`. |
| Stage V1: CI green | 2026-12-24 | A shared main-module check, one test corrected, a smaller tree copy, failing tests named in CI. 434 of 434 tests. 2.506 USD measured. Handoff: `docs/handoffs/2026-12-24-stage-v1-ci-green.md`. |
| Stage V2: the price rules (P4-1, P1-6, P4-2, P4-3) | 2026-12-24 | The calculator applies the table rules, the pull never replaces a table, `--age` validates. 439 of 439 tests. About 3.34 USD measured. Handoff: `docs/handoffs/2026-12-24-stage-v2-price-rules.md`. |

## In progress

| Stage | Session | Class, effort | Where | Estimate |
|---|---|---|---|---|
| No stage is in progress | | | | |

The four installed copies (claude, codex, zcode, opencode) and the Cline rule file were written with
`node scripts/install.mjs --harness all` on 2026-11-12 in F10, from `main` at `e01c4da`;
`--check` reports 4 copies, 0 files behind. The Codex copy holds three files the installer does not own
(`pricing/2026-11-04.before-openai-expansion.json.bak`, `scripts/check.mjs`,
`scripts/pricing-new.mjs.before-graft-dispatch-20261104`), left by the Codex session of 2026-11-04; `--check`
lists them as extra and does not count them. Removing them is the operator's decision.
On 2026-11-21, after the scrub, `--check` reports 4 copies, 12 files behind: two examples and `scripts/pricing-new.mjs` in each.
Later on 2026-11-21 the installer ran from `main` at `430e108` on the operator's yes. `--check` reports 4 copies, 0 files behind.
On 2026-11-22 the operator decided the removal. The three files went from the Codex copy to the Recycle Bin. `--check` lists no extra file.
On 2026-12-22 the installer ran from `main` at `0c4943f`, and wrote the hook to the Claude Code user settings (decision D34). `--check` reports 4 copies, 0 files behind, hook installed.

## To do

From `docs/design-2026-12-12-capability.md` section 10 and from the reports of the stages. Stage N2 is built and accepted, and Stage N3 is done. The rows 1 to 5 come from the findings of `docs/acceptance-2026-12-13-stage-n2.md` and from the causes in `eval/README.md`; each finding has its owner there.

| Order | Stage | Class, effort | Estimate | Waits for |
|---|---|---|---|---|
| 1 | Done: Stage T2, 2026-12-24 (F19, F20). The numbers of the other rows stay | | | |
| 2 | Done: Stage V2, 2026-12-24 (P4-1, P1-6, P4-2, P4-3) | | | |
| 3 | Runner stage: `cost_split` is recomputed for the stage where the skill prices one piece (scenarios 01 and 12, 2026-12-22); the retry of a harness-limited run (P2-2), a second `prepare` (P2-3), the withheld-name list (P2-4), the tests of the runner (P2-5), the long-context price in `usd_priced` (P2-6), a run with no record in n (P3-2), the scorer takes S from the record, an Antigravity adapter | sonnet, high | 4 to 8 USD (estimate) | none; the adapter needs an Antigravity login |
| 4 | Gate and scenarios: a gate check of the Model and effort section of each adapter (P1-1); scenarios 02 and 09 get a table with effort data (R6); the two model notes follow the ledger (P1-3, P1-4) | sonnet, medium | 2 to 3 USD (estimate) | none |
| 5 | The cells that did not run: Haiku at `low`; the Codex Sonnet-class cell again after row 4; the Antigravity cells | fable, high, as coordinator | 5 to 20 USD of runs (estimate) | rows 3 and 4; the operator's yes for the runs |
| 6 | A measured check of a class of deepseek, kimi or glm | a stage after a harness for the family is installed | not projected | a harness for the family |
| 7 | Stages Q1 to Q5 of `docs/optimisation-2026-12-19.md`: prune the baseline, the allowlist, four event scripts, the size of this file, four sub-agent files | sonnet, medium | 5.57 USD (projection); 20 to 45 min each | D31 |
| 9 | The one Ubuntu failure of 2026-12-24 (run 51443741909, `Tests`, 204 s): find the test from the job log, or from the annotation of a later failure | sonnet, medium | under 1 USD (estimate) | the operator's copy of the log, or a new failure |
| 8 | Stages Q6 to Q10 of the same file: the trigger measurement, the audit against the latest models, its proof, the security scan, the plugin design | sonnet and opus, high | 10.06 USD (projection) without runs; Q6 runs 6 to 24 USD and Q8 cells 14 to 40 USD (estimate) | D32; the operator's yes |

The history of the earlier chains is in `docs/status-archive.md`.


## Decisions waiting

Each is set out in the five-part shape in section 7 of the newest
assessment; D8 and D9 are repeated below.

- D36 The proof of formula 2026-12-24 by model runs (T2, 2026-12-24): decided 2026-12-24, A ("Run, then install"): six runs on Sonnet 5.6 at `medium`, 6 of 6, 8.86 USD; then the installer ran for the four copies. Done. `eval/results-2026-12-24.md`.
- D31 Where the connector and plugin pruning is stored (A: `.claude/settings.local.json`, recommended; B: the shared file; C: none), D32 the spend for the trigger measurement (A: 2 iterations, cap 25 USD, recommended; B: none; C: 60 USD), D33 the always-loaded kit (A: keep, trim only this file, recommended; B: lazy load; C: B with a test). Set out in the five-part shape in `docs/optimisation-2026-12-19.md` section 7. All three wait for the operator.
- D1 Autonomy: yes, recorded 2026-10-29 in `docs/operator-preferences.json`. Finishing sessions start the next stage themselves where the class allows; a higher class is started by the Fable coordinating session or by the operator.
- D2 ASD-STE100 (key `ste100`): no, recorded 2026-10-30 (option A). Variant C is D8 below.
- D3 How price refreshes are filled: live reads (option b), 2026-10-29, for the Anthropic family first.
- D4 Stage order: settled 2026-10-29.
- D5 Acceptance of O2's design: F2 was the acceptance (option A); accepted on 2026-10-30 with four contract findings carried to O3 (`docs/assessment-2026-10-30-f2.md` section 3.7).
- D6 Pushes to origin: standing yes, 2026-10-30, under `approvals.push_origin`.
- D7 H1's scope: B, decided by the operator on 2026-10-30; done.
- D8 Variant C: A (defer to F4; staged only if Haiku stays below 18 of 20 on the revised text), decided by the operator on 2026-10-30; below. F4 ruled the gate open (17 of 20 on the scorer's count) and left C1 unstaged; D10 below puts that choice to the operator.
- D9 H2's size: A (120 runs), decided by the operator on 2026-10-30; below.
- D10 Variant C staged or closed (F4, 2026-10-30; reopened by H3; ruled by F5 on 2026-10-30): A, variant C closed, confirmed by the operator on 2026-10-30 ("Yes, A on both"); `docs/assessment-2026-10-30-f5.md` section 2; the D2 note in `docs/operator-preferences.json` records the closure. Nothing waits on it.
- D11 Haiku cell rerun on the fixed harness, H4 (F5, 2026-10-30): A (decline), decided by the operator on 2026-10-30 ("Yes, A on both"); H4 is not run, and the floor's Haiku figure stays a hand figure taken partly under compaction, as the text says. Nothing waits on it.
- D12 The coordinator's cost in the formula (2026-11-02, from the Tsunami report): A', decided by the operator on 2026-11-10 ("A' as recommended"). Stages O5, S6 and F7, operator-started. Five parts below and in `docs/assessment-2026-11-02.md` section 6.
- D13 The uncommitted pricing work in the main checkout (found 2026-11-10): A, decided by the operator on 2026-11-10 ("Yes, commit it"); commit `5ceeb74`. Stage F7's acceptance covers it. Five parts below.
- D14 The scorer gap (F7, 2026-11-10): A-now, decided by the operator on 2026-11-10 ("D-14 (do it now with rerun)"). This overrules the F7 ruling (A). Stage O6 changes the scorer contract. Stage F8 accepts it and then runs the evaluation again. Five parts: `docs/acceptance-2026-11-10-f7.md` section 6.
- D15 A follow-up stage for the pricing and text findings of F7 (2026-11-10): A, decided by the operator on 2026-11-10 ("D-15 (A)"). Stage O6 does the work. Stage F8 accepts it. Five parts: the same note, section 8.
- The tag v1.1.0: the operator said "Not yet" on 2026-11-10 and said yes on 2026-11-11 (D16-A message). No tag is on `38637d0`. Stage F8 is done and made no tag. The F7 session asks the operator now. A tag push needs the operator's yes (it is outside `approvals.push_origin`).
- D16 A cache lifetime for each piece (F8, 2026-11-10): A, decided by the operator on 2026-11-11 ("Decision D16-A"). No formula change. Five parts below.
- D17 The effort cap for `claude-fable-5-2` and its first measurement (F9, 2026-11-12): C, decided by the operator on 2026-11-12 ("Go with C"). The note caps effort at `high`. Stage F10 ran the paired check with threshold P1 on 2026-11-12: each arm found six of six, so the cap stays. Five parts below and in `docs/assessment-2026-11-12.md` section 10.
- D18 The tag for the release that holds the Fable 5.2 model note (F10, 2026-11-12): A, decided by the operator on 2026-11-12 ("Tag v1.2.0"). The F10 session made the tag v1.2.0 and pushed it. Five parts below.
- D19 The standing push approval on a public remote (scrub, 2026-11-21): A, decided by the operator on 2026-11-21 ("Keep the standing approval"). The scope text in `docs/operator-preferences.json` says "public"; below.
- D20 Commit dates in UTC from now on (scrub, 2026-11-21): A, decided by the operator on 2026-11-21 ("Yes, add rule"). `AGENTS.md` non-negotiable 9 holds the rule; below.
- D21 How the price table stays fresh (2026-12-06): C, decided by the operator on 2026-12-12 ("Yes, all five"). The M3 build is merged; the weekly task follows the acceptance.
- D22 The changelog moves to `CHANGELOG.md` (2026-12-06): A, decided by the operator on 2026-12-12. Stage M5 does it.
- D23 Continuous integration on GitHub (2026-12-06): A, decided by the operator on 2026-12-12. Stage M5 does it.
- D24 The old history leaves this computer (2026-12-06): A, decided by the operator on 2026-12-12. Done on 2026-12-12 (Stage M7).
- D25 ASD-STE100 for all new documents that the operator reads (2026-12-06): A, decided by the operator on 2026-12-12. `docs/operator-preferences.json` has the answer and its scope.
- D26 The three families without prices (N1, 2026-12-12): decided 2026-12-13, A: a live read of the three vendor pages, and a class for each model for the operator's yes. Stage D26 does the read.
- D27 How much of Stage N3 runs (N1, 2026-12-12): decided 2026-12-13, C: tiers A, B and C in that order, about 110 USD of runs (estimate), with a stop when a cell is below the bar.
- D28 Which logins N3 can use without a person (N1, 2026-12-12): decided 2026-12-13, A: Codex and Antigravity, after the doctor command shows a login; if it shows none, Codex only.
- D27 again (N3, 2026-12-13): decided 2026-12-13, A ("Yes, all tiers"): all three tiers at the new estimate of 200 to 260 USD of plan usage, a ceiling of 260 USD at list price, no new cell at 90 percent of the weekly figure, a full stop when usage credits show a spend.
- D29 The classes of the 17 models of deepseek, kimi and glm (D26, 2026-12-13): decided 2026-12-13, option A with the operator's change of the same day: the vendor's flagship is opus (`deepseek-v4-pro`; `kimi-k3.1-pro`, `kimi-k3.1-pro-highspeed`, `kimi-k3`; `glm-5.4`, `glm-5.3`), the flash models are sonnet (`deepseek-flash`, `glm-5.3-flash`, `glm-5.3-flashx`), the others are sonnet. Each class is a placement from the vendor's words and the prices, not a measurement.
- D35 How much more a plan may cost when it is made only for speed (U1, 2026-12-22): decided 2026-12-22, A ("Up to double"): the plan with the shortest chain is taken at up to 2 times the cheapest plan. It was 10 percent.
- D34 The operator's standing orders for each run of `/session-dispatch` (U1, 2026-12-22): decided 2026-12-22, A ("Yes, with the hook"): text, plan checker and the hook in the user settings of this computer. Done.
- D30 (done in Stage T1, 2026-12-22) A stage that compacts on each side (finding A1 of the N3 acceptance, 2026-12-13): decided 2026-12-13, A, after the tag: where the fresh side also compacts, the verdict is to split the stage into pieces that each end at or below K. An Opus-class text stage after `v1.3.0`, with a new worked example and a new result for scenario 30.
- F3-7 H2's runner (the coordinating session's, not the operator's): A, the `Agent` runner as H1 used it, decided 2026-10-30 so that H1 and H2 share one harness and F4 can attribute any change to the text; S4's CLI runner follows H2.
- Carried from Stage 0: whether to paste the printed pointer blocks into `~/.codex/AGENTS.md`, `~/.config/opencode/AGENTS.md` and `~/.gemini/GEMINI.md`: answered yes by the operator on 2026-10-30 (S3); the blocks were already there and stay.

