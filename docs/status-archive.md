# Status archive

Older parts of `docs/status.md`, moved on 2026-12-12 (Stage M2). The current update and the work still to do stay in `docs/status.md`. Nothing here is current.

## Update 78

Last updated: 2026-12-24, seventy-eighth update, by the session of Stages T2, V2 and V3 (claude-opus-5-6, high).
Done since the last update: the price table of 2026-12-24 (`gpt-6.3-astra` and `gemini-helium` are new; no earlier figure of OpenAI or Google changed), then the merge of Stage W1 into `main`. The operator said: "Yes, but first, make sure price tables for OpenAI and Google are updated with the latest models as well."
A script compared 134 values of the two families with the pages of the vendors: 0 differ. The session put the two new models in a class (`fable` and `sonnet`) by the tiers of the vendors. The operator can change the class.
The evaluation has no run on the two new models. The scheduled refresh does not add a model: it names a new one in its report.
Session dispatch: continue on the same model. Fewer than 10 turns remained, so guardrail 1 refuses a handoff.

## Update 76

Last updated: 2026-12-24, seventy-sixth update, by the session of Stages T2, V2 and V3 (claude-opus-5-6, high).
Done since the last update: Stage V3, the outstanding work (rows 3, 4, 5, 7 and 8 of "To do", and part of row 9). The operator said: "complete all outstanding work, autonomously. Once all the work is done, commit, merge to main, tag and push." A Fable session accepted the stage with 15 findings; each one is corrected or closed. The release is `v1.5.0`.
Gate exit 0, 0 findings. Full tests: 522 of 523 tests pass, 1 is skipped (POSIX only). Cost: about 60.9 USD at list price for the session and its sub-agents, and about 39 USD for the runs of the evaluation and of the trigger measurement.
`v1.5.0` and `main` were pushed on 2026-12-24, and the four installed copies are current.
The CI run of the tag is red on Ubuntu and macOS: two tests used the old name of the state folder of the dispatch hook, which has the user id in it on POSIX since this stage. The fault is in the tests only. It is corrected on `main` after the tag; the tag was not moved.

## Updates 55 down to 40

The fifty-fifth update, of 2026-12-06, by the Stage M1 session (claude-sonnet-5-5, medium), follows.
Stage M1 is done. The price table `pricing/2026-12-06.json` holds Anthropic, OpenAI and Google figures read live on 2026-12-06, one sub-agent for each page. Anthropic and OpenAI figures are unchanged. Google changed: `gemini-4-carbon` and `gemini-4-argon` are now 4 / 20 / 0.20 (the introductory prices ended 2026-11-30), and `gemini-4-argon` is deprecated. `gemini-2.5-pro` and `gemini-2.5-flash` are removed because the page no longer lists them. The Anthropic figures equal the installed-only table of 2026-11-27.
Four tests now run the gate with `--today 2026-12-06`, so a stale table cannot fail them.
The table is stale for all three families from 2026-12-21. `gemini-3.8-flash` and `gemini-3.6-flash` double on 2027-01-01. The next refresh is due by 2026-12-20.
Gate: `node scripts/check.mjs` exits 0, 0 findings. Tests: `npm test` 128 tests, 128 pass, 0 fail (450 s). The handoff for M2 is `docs/handoffs/2026-12-06-stage-m2-session-documents.md`. M1 cost 0.934 USD on 20 calls and 3 sub-agents (ledger row).
Decisions D21 to D25 still wait for the operator. M2 is next and waits for the operator's word.
The fifty-fourth update, of 2026-12-06, by the assessment session (claude-fable-5-2, high), follows.
The operator asked for a full analysis of the project in ASD-STE100. It is `docs/assessment-2026-12-06.md`. It supersedes the four earlier assessments. `README.md` links to it.
The operator named the session's roles: product manager, chief architect, lead developer and primary maintainer. `AGENTS.md` has a Roles section. Protocol section 1.4 holds the instruction.
The price table is stale. Anthropic was read on 2026-11-10 and went past the limit on 2026-11-25. OpenAI and Google went past it on 2026-12-05. The calculator refuses each model.
Gate: `node scripts/check.mjs` exits 2, 141 files read, 1 finding (the stale table). Tests: `npm test` 128 tests, 124 pass, 4 fail (571 s). The four failures come from the stale table.
Installed copies: 4 copies, 0 files behind. The Claude Code copy has an extra table, `pricing/2026-11-27.json`, that is not in the repository.
No improvement work started. The operator said so. Eight stages are proposed (M1 to M8, in "To do"). The handoff for M1 is `docs/handoffs/2026-12-06-stage-m1-price-refresh.md`.
Five decisions wait for the operator: D21 to D25.
The fifty-third update, of 2026-11-22, by the public repository scrub session (claude-fable-5-2, high), follows.
The operator asked for the clean-up of the Codex copy ("update copies and cleanup Codex copy").
The four copies were current before the clean-up: `--check` reported 0 files behind. The installer did not need to run again.
The session moved the three files that the installer does not own from the Codex copy to the Windows Recycle Bin. The operator can restore them from there.
`node scripts/install.mjs --harness all --check` reports 4 copies, 0 files behind, and no extra file.
Session dispatch ran before the clean-up. Verdict: continue in this session, 1.01 USD against 2.18 USD. The handoff holds the record.
No decision waits for the operator. No work is in progress.
The fifty-second update, of 2026-11-21, by the same session, follows.
The operator said yes to the update of the installed copies.
`node scripts/install.mjs --harness all` ran from `main` at `430e108`. It wrote the four copies (20 files each) and the Cline rule file. It did not edit an instruction file.
`node scripts/install.mjs --harness all --check` reports 4 copies, 0 files behind. The Codex copy still holds three files that the installer does not own.
Session dispatch ran before the update. Verdict: continue in this session, 1.15 USD against 2.16 USD for a Haiku session that this session coordinates. The handoff holds the record.
No decision waits for the operator. No work is in progress.
The fifty-first update, by the same session, follows.
The operator decided D19: A ("Keep the standing approval"). The session recommended B. The operator's decision stands.
The standing yes of 2026-10-30 for pushes to `origin` holds for the public remote. The scope text in `docs/operator-preferences.json` says "public".
A session pushes `main` and the stage branches after a green gate and a clean commit, and names the push in its report. Each push is public at once.
The approval does not cover a force push, a new remote or a pull request. Those need the operator's yes.
The operator said yes to the push of the commit of the fiftieth update. That commit is on the remote.
No decision waits for the operator.
The fiftieth update, by the same session, follows.
The operator renamed the first GitHub repository and made it private. That repository still holds the commits from before the rewrite. The public cannot read it.
The operator asked for a new repository with the same settings and the rewritten history. The session created it through the REST API on the operator's instruction.
`origin` is the new public repository `nishadherath/SessionDispatch`. The URL is the same as before. It holds `main` and the tags `v1.0.0` to `v1.2.1`, and no commit from before the rewrite.
The settings match the first repository: 25 of 26 compared settings are equal, and the ten labels are equal. One differs: secret scanning and push protection are on, which is the GitHub default for a new public repository. The session left them on.
A new clone has 0 matches for the removed text. Gate on the clone: `node scripts/check.mjs` exits 0, 139 files read, 0 findings.
The operator said yes to the push of the commit of the forty-ninth update. That commit is on the remote.
One decision waits for the operator: D19. Until D19 is decided, each push to the public remote needs the operator's yes.
The forty-ninth update, by the same session, follows.
The operator decided D20: A ("Yes, add rule"). `AGENTS.md` non-negotiable 9 says that commit and tag dates are UTC.
The session tested `TZ=UTC` in Git Bash and in PowerShell. Git writes the offset `+0000` in both.
One decision waits for the operator: D19. The commit that holds this update is not pushed. The push waits for D19 or for a yes.
The forty-eighth update, by the same session, follows.
The repository is public. The operator asked for a scan for information that must not be there.
The scan found no credential, key, token or email address in the files or in the history.
The operator decided nine items one at a time. Four are removed: the Windows account name in paths, the connector names, the local projects folder in paths, and the time zone, version and credential store details.
Five are kept: the session identifiers, the verbatim standing instructions, the cost figures, the operator's name, and the persona files.
The operator chose a history rewrite. All 117 commits and the four tags are rebuilt without the removed text. Their dates are the same instants in UTC.
Every commit id is new. The ids that the documents cite are mapped to the new ids.
Gate: `node scripts/check.mjs` exits 0, 138 files read, 0 findings.
`main` and the four tags are force-pushed to `origin` on the operator's answer to the history question. The standing approval does not cover a force push.
The old history is in `.git/pre-rewrite-2026-11-21.bundle` and under `refs/pre-rewrite/`. It is local. Do not push it. Do not push the local branch `claude/kind-curie-d09472`.
The installed copies are 12 files behind (three in each of four copies). `node scripts/install.mjs --harness all` corrects this.
Two decisions wait for the operator: D19 and D20. The handoff is `docs/handoffs/2026-11-21-public-repo-scrub.md`.
The forty-seventh update, by the pricing refresh session (Antigravity Orchestrator Neon), follows.
The operator requested an OpenAI pricing refresh, a commit, a merge to `main`, a tag and a push after the Google pricing refresh.
`pricing/2026-11-20.json` holds 13 Google Gemini models and 7 OpenAI models (including `gpt-6.2-astra` and `gpt-6.2-sol`), both fetched 2026-11-20.
`adapters/gemini-cli-antigravity.md` names the new table and base model ids.
`scripts/dispatch.test.mjs` and `scripts/price-table.test.mjs` pin historical 2026-11-10 assertions and cover `pricing/2026-11-20.json`.
Gate: `node scripts/check.mjs` exits 0 with 0 findings. All four installed copies and the Cline rule file match `main` (0 files behind).
Release `v1.2.1` is tagged on `main` and pushed to `origin`.
No decision waits for the operator. No stage is in progress or left to do.
The forty-sixth update, by the Stage F10 session (claude-fable-5-2, xhigh), follows.
On 2026-11-12, the operator decided D18: A ("Tag v1.2.0", in the F10 session). The tag v1.2.0 is an annotated tag on the commit that holds this update. `main` and the tag are pushed to `origin`.
The installed copies stay current: this commit changes documents only.
No decision waits for the operator. No stage is in progress or left to do.
The forty-fifth update, by the same session, follows.
Stage F10 accepted Stage S7. It checked eleven claims and rejected none. The note is `docs/acceptance-2026-11-12-f10.md`.
The paired check ran on two identical copies that held six seeded faults. The arm at `high` found six of six. The arm at `xhigh` found six of six.
Threshold P1 is met. The cap at `high` in `models/claude-fable-5-2.md` stays. Rule 1.2 of the note did not change.
The arm at `xhigh` cost 8.77 USD on 48 calls. The arm at `high` cost 5.37 USD on 36 calls. The ratio is 1.63.
The arm at `xhigh` also found four low defects in code that the arm at `high` did not find. One pair is weak evidence: six of six bounds a detection rate at 61 percent or more.
The mini-evaluation met P3 and P4, 2 of 2 each. The results are `eval/results-2026-11-12.md`.
F10 fixed three findings and added two tests. Three low findings are maintenance items: F10-4, F10-5 and F10-7.
Gate: `node scripts/check.mjs` exits 0, 138 files read, 0 findings. Tests: `npm test` 126 tests, 126 pass, 0 fail (627 s).
Measured: F10 14.58 USD on 74 calls, the two arms 14.14, the four subjects 3.13. The total is 31.85 USD against 24.92 projected.
The release steps are done. `main` was fast-forwarded to `e01c4da` and pushed to `origin` (`d4adbc9..e01c4da`) under `approvals.push_origin`.
`node scripts/install.mjs --harness all` ran from `main` at `e01c4da`. It wrote the four copies (19 files each) and the Cline rule file. `--check` reports 4 copies, 0 files behind.
The commit that holds this update follows `e01c4da`. It changes documents only, and it is pushed too.
F10 made no tag. One decision waits for the operator: D18, the tag.
The forty-fourth update, by the Stage S7 session (claude-sonnet-5-5, high), follows.
Stage S7 is complete on the branch `claude/stage-s7-fable-note-45951a`. It holds four feature commits and the handoff commit.
The note `models/claude-fable-5-2.md` is appendix A of the plan, unchanged. `SKILL.md` has the two insertions of appendix B and no other change.
The gate has a `checkModels` check with three seeded-fault tests. The installer ships `models/`. The evaluation sandbox carries `models/`. Scenario 25 is in.
Gate: `node scripts/check.mjs` exits 0, 136 files read, 0 findings. Tests: `npm test` 125 tests, 125 pass, 0 fail (396 s).
S7 pushed nothing, merged nothing, made no tag and installed nothing in a user folder.
Stage F10 waits for the operator to start it from the card. It runs `claude-fable-5-2` at `xhigh`. Its handoff is `docs/handoffs/2026-11-12-then-stage-f10-acceptance.md`.
No decision waits for the operator.
The forty-third update, by the Stage F9 session (claude-fable-5-2, high), follows.
The operator asked for a plan: an update to the skill that applies only on Claude Fable 5.2.
Stage F9 wrote the plan. It is `docs/assessment-2026-11-12.md`. No file of the skill changed.
The plan adds one model note, `models/claude-fable-5-2.md`, and two sentences to `SKILL.md`. The formula does not change.
The plan has two stages: S7 (Sonnet, high) and F10 (Fable, xhigh). The projected cost is 34.55 USD with the paired check and 24.06 USD without it.
The operator decided D17: C. The note caps effort at `high`, and Stage F10 runs the paired check.
The F9 session ran the probe. An effort change from `high` to `low` kept the cache (n = 1; 1.31 USD). The note says `effort_switch: kept`.
The F9 session starts Stage S7 after the commit that holds this update. Its report gives the session.
No decision waits for the operator.
The forty-second update, by the release session (claude-sonnet-5-5), follows.
The operator decided D16: A, no change. The operator also said yes to the tag v1.1.0, the push, the clean-up and the install on every harness.
This session tags v1.1.0 on the commit that holds this update, pushes `main` and the tag, deletes the merged worktrees and branches, and runs `node scripts/install.mjs --harness all`. The report names each result.
The forty-first update follows.
The work of decisions D14 and D15 is complete.
The coordinator checked `main` at `0f0eef1`. The gate reads 130 files with 0 findings. The install check reports 4 copies, 0 files behind.
The ledger has a row for the coordinator: 30 calls and 7.31 USD. No wake was cold.
The tag v1.1.0 waits for the operator's yes. Decision D16 waits for the operator. No work waits on D16.
The fortieth update, by the Stage F8 session, follows.
Stage F8 accepted Stage O6: 23 claims, none rejected. The note is `docs/acceptance-2026-11-10-f8.md`.
F8 found one defect before the rerun: the evaluation sandbox could not start its calculator. F8 fixed the defect and added a test.
The rerun met all three thresholds. Final agreement: 24 of 24. Scenarios 22, 23 and 24: 3 of 3. Scenarios 01 to 21: no miss on To and `ttl`.
The class floor in `SKILL.md` now states these figures.
The release steps are done. `main` holds the F8 stage commit `f3acd9d` and this status commit. `main` and the branch `claude/adoring-ardinghelli-e0270a` are pushed to `origin`.
`node scripts/install.mjs --harness all` wrote four copies (18 files each) and the Cline rule file from `main` at `f3acd9d`. `node scripts/install.mjs --check` reports 4 copies, 0 files behind.
The installed calculator runs: scenario 24 gives T* 14.2 turns from the copy in `~/.claude/skills/session-dispatch`.
The next step is the tag. It is under 10 turns. Session dispatch not run: under 10 turns remain (estimate 4), no other trigger.
F8 made no tag. The F7 session asks the operator for the tag v1.1.0.
One decision waits for the operator: D16 (below). No work waits on it.
The operator asked for status updates in ASD-STE100. This update and later updates use short active sentences.


## Done rows before 2026-11-20

| Stage | Date | Result |
|---|---|---|
| Stage 0: bootstrap | 2026-10-27 | Skill, nine adapters, first price table, templates, worked example, three scripts, protocol kit. Commits `e8f2222`, `b144ea5`. Gate 47 files, 0 findings. |
| Stage 0b: first assessment and protocol revision | 2026-10-29 | `docs/assessment-2026-10-29.md` with a priced roadmap; the standing instructions of 2026-10-29 recorded; session mechanics re-verified; the two operator questions and this document added; the gate checks them. |
| Stage H0: price table refresh | 2026-10-29 | `pricing/2026-10-29.json`: Anthropic read live, unchanged, `fetched` 2026-10-29; other families null. Gate 129 files, 330 findings, all under `graft\` (gitignored cache, awaiting O1's skip); install held until O1 lands. Handoff `docs/handoffs/2026-10-29-stage-h0-pricing.md`. |
| Stage O1: formula revision, calculator, gate recompute, new example | 2026-10-29 | `SKILL.md` step 2 revised (current and target prices, growth F + O, miss term, break-even, split); `scripts/dispatch.mjs`; the gate recomputes every example and skips gitignored and nested-checkout folders. Commit `a70d733`. Gate 57 files, 0 findings. About 30 minutes. The Stage 0 record's 1.19 recomputes to 1.18 (its terms were rounded before adding); F1 ruled for 1.18 and corrected the record. |
| Stage S1: install portability, seed command, script tests | 2026-10-29 | On branch `claude/modest-swirles-cae434` (`0d3cd60`, `8c18f33`): `scripts/` in the payload, `install --check` and `--seed`, 22 tests green, gate 53 files and 0 findings there. Merged into `main` as `b94a936` with a clock seam (`check.mjs --today`) so the gate tests keep the repository's tables, and one date convention (local day) across the scripts. |
| Stage F1: adversarial acceptance of Stage O1 | 2026-10-29 | `docs/acceptance-2026-10-29-stage-o1.md`: step 2 derived by hand, every figure recomputed without the shared module, guardrails re-read, calculator probed, four gate mutations caught. Fourteen claims accepted, none rejected. Six findings handed on (fresh-side fixed cost understated by 2 to 11 percent of the smaller side; reasoning retention unmeasured; the gate's recompute stops at totals; three effort rules for acceptance; two sentences for step 2.1; one claim's wording). Commit `ee8c4c8`. Gate 59 files, 0 findings. About 25 minutes; about 5 USD counting visible output, about 7.4 with reasoning (estimate). |
| Stage O2: evaluation design | 2026-10-30 | `eval/`: 20 scenarios the calculator scores (every matrix row, every final outcome, guardrails 1 to 3 and 5 to 8 binding, a stale fixture table, a null price, the cap, the band, growth F plus visible output), `rubric.md` (four measures scored from a result block, no model in the loop), `subject-prompt.md`, an index. The gate's `checkEval` reruns the calculator on each scenario; `scripts/eval.test.mjs` seeds three faults. The scorer's recompute path reproduces all 18 computable scenarios. Gate 87 files, 0 findings; 24 tests pass. S2 handoff written. About 40 minutes. |
| Stage S2: evaluation runner and scorer | 2026-10-30 | `eval/score.mjs` (the four measures, Wilson intervals, the report), `eval/run.mjs` (`prepare`, `usage`, `collect`, `score`), `scripts/eval-score.test.mjs` (a perfect block on all 20 scenarios, seven mutations, the Wilson values, sandbox dating). Dry run, scenario 03 on a Haiku and a Sonnet sub-agent, calculator arm: both continue, 3 of 3 figures correct, 14 of 14 inputs matched (`eval/results-2026-10-30.md`). Four open facts settled in the H1 handoff. Gate 89 files, 0 findings; 31 tests pass. About 40 minutes; about 2.4 USD by the calculator at T 45 (estimate), subjects' split unreported. H1 handoff written. |
| Stage H1: evaluation runs | 2026-10-30 | 80 sub-agent runs scored (D7 = B; Haiku failed by hand, so the Sonnet hand arm ran): `eval/results-2026-10-30.md`. Final agreement, n = 20 per cell: Sonnet 20/20 with the calculator and 17/20 by hand; Haiku 11/20 and 10/20. Cap exceeded in 11 to 19 of 20 runs per cell; two runs unscorable (null `target`); sub-agents load `AGENTS.md` and `MEMORY.md` (validity threat). Commits `3a78437` and `82fa26c`. Gate 90 files, 0 findings; 31 tests pass. About 33 minutes wall clock; about 6.3 USD (estimate: orchestration 4.0, subjects 2.3 on the harness token totals). F2 handoff written. |
| Stage F2: reassessment on the evaluation results | 2026-10-30 | `docs/assessment-2026-10-30-f2.md`: the skill is a procedure Sonnet can run (20/20 with the calculator, 17/20 by hand, not separable, p = 0.23); every one of Haiku's 19 misses took guardrail 7's default after a draft correct in 14 of 17, so the 8,000-token cap, not Haiku, is the finding. Verdicts on the three two-answer places and a fourth (step 5.4), the cap (record under 4,000 tokens and 10 minutes, step 5 cut past it, the draft stands), the null target (string or null, two runs rescored by O3 with both figures), repeating cells (on the revised text only, 120 runs with pre-registered thresholds), F1-1 (O4 after H2), F1-3 (S4), F1-4 (one rule in matrix row 4), F1-5 (O3), the `AGENTS.md` load (S4's CLI runner); D5 accepted with four contract findings. Roadmap re-priced from `docs/dispatch/2026-10-30-f2-roadmap.json`. O3 handoff written. Gate and tests at close in the stage report. |
| Stage O3: skill text revision and evaluation contract | 2026-10-30 | F2's verdicts in `SKILL.md` (cap on the record, 4,000 tokens and 10 minutes, the draft standing past it; guardrail 1 at the same class; the guardrail order; one acceptance effort rule in matrix row 4; step 5.4's adverse-value rule; F1-5; the null target; measured cost-of-deciding figures), the template, protocol section 2 and `AGENTS.md` rule 5 (`899ae68`). Evaluation contract (`8dee773`): null `target`, `not-run` model, `over_cap` on the record's measured size, guardrail 7's new consequence, the F2-6 diagnostic; scenario 17's expected final moved to fresh on Opus at high, escalated and ruled option A by the coordinating session. Two runs rescored with both figures (`dd2cd59`): Sonnet by hand 17/20 as scored, 18/20 rescored. Gate 92 files, 0 findings; 34 tests pass. About 50 minutes; about 5 USD (estimate, stage report). F3 handoff written. |
| Stage F3: adversarial acceptance of Stage O3 | 2026-10-30 | `docs/acceptance-2026-10-30-stage-o3.md`: sixteen claims accepted, none rejected; the writing matches F2 section 3.6 and the scenario 17 ruling. One run rescored by hand (every field reproduces), the over-cap column (1, 0, 1, 1 of 20) and the F2-6 diagnostic (10 runs) recomputed from the 80 records without the scorer, Wilson by hand, twenty-one scorer probes. Seven findings handed on, none blocking: rubric row 7 against the guardrail order in a case no scenario holds (F4); a repeat index for `prepare` before H2; the runner choice for H2 (`Agent`, for comparability with H1); the scorer's record size is the whole file; the diagnostic double-counts an unlisted outcome guardrail; a broken sentence in scenario 17's note; the old-rule over-cap column with the two unscorable runs read (19, 18, 16, 12). H2 handoff written (`docs/handoffs/2026-10-30-stage-h2-eval-rerun.md`, Sonnet medium, 120 runs). Gate and tests at close in the stage report. About 22 minutes; about 5.9 USD counting visible output, about 7.8 with reasoning (estimate, stage report). |
| Stage H2: rerun on the revised text, 120 runs | 2026-10-30 | `prepare --repeat <n>` (`cbb2d73`), then 120 `Agent` runs scored (`2f716e4`): `eval/results-2026-10-31.md`, labelled 2026-10-31 because H1 holds 2026-10-30. Final agreement: Sonnet 40/40 in both arms (n = 40), Haiku calculator 17/20 and hand 19/20 (n = 20). Pre-registered thresholds: Sonnet "a procedure" met; arms not different (p = 1.000); Haiku calculator 18 of 20 not met on the scorer's count (two unscorable format failures whose final outcomes are right, so 19/20 by hand; scenario 10 missed in both arms). Over cap 6 runs, all scenario 17. Gate 97 files, 0 findings; 35 tests pass. About 50 minutes; about 5 USD orchestration plus about 4 for subjects (estimates, split unreported). F4 handoff written. |
| Stage F4: reassessment on the H2 results | 2026-10-30 | `docs/assessment-2026-10-30-f4.md`: the Sonnet thresholds met (40 of 40 in both arms, p = 1.000); Haiku's 18-of-20 threshold ruled not met on the pre-registered scorer's count (17 of 20), the two format failures counted as misses and the hand reading (19 of 20) recorded as a second figure; the class floor goes into the text (S5); C1 left unstaged for want of a measurable target (D10 to the operator); O4 declined for one sentence on the omitted terms; the Sonnet `t_star` misses traced to the block's encoding (S4 prompt fix); scenario 10's Haiku misses traced to the undefined "writing-heavy" (S5); scenario 21 for guardrail 7's fallback (S4); H1 to H2 compared cell by cell without scenario 17 (Haiku hand 9 of 19 to 18 of 19, p = 0.003). Roadmap re-priced (`docs/dispatch/2026-10-30-f4-roadmap.json`); S4 and S5 handoffs written. Gate 100 files, 0 findings; 35 tests pass. About 24 minutes; about 9 USD (estimate, assessment section 5). |
| Stage S4: harness hardening and evaluation contract | 2026-10-30 | Four commits on `main`: the block contract fixes and scenario 21 (`f90b356`; `t_star` null on a model change, `usd` string or null, the block on its own lines, F3-1, F3-3, F3-5, F3-6, 21 scenarios and `checkEval` green); the CLI runner `run --runner cli` with measured usage and the F2-8 probe (`0c46148`: the default `claude -p` lists the installed `session-dispatch` skill and runs the user's hooks, so the runner passes `--disable-slash-commands --setting-sources project`); `prepare` merging into the day's manifest (`9be43ff`); the gate's term-line and Step B recompute with seeded-mutation tests (`73e3734`). Dry run: one hand-arm run each of Sonnet (0.63 USD priced, 1.59 million tokens) and Haiku (0.04 USD priced; the CLI's own 4.47 is not credible for `claude-haiku-5-5`). The calculator arm's scoped Bash grant is untested: the auto-mode classifier refused the first attempt. Gate 102 files, 0 findings; 48 tests pass. About 50 minutes of wall clock (17:49 to 18:38 by the session tools and the clock); about 3 USD (estimate: context grew from 91,000 to 276,000 tokens over about 75 turns, priced by the formula; the subjects add the dry run's 0.67 USD priced). H3 handoff written (`docs/handoffs/2026-10-30-stage-h3-clean-harness.md`). |
| Stage S5: skill text, the class floor and two definitions | 2026-10-30 | Three fixed additions in `SKILL.md` (F4 sections 1.4, 2.1, 2.3, matrix row 5): the class floor paragraph before step 0, writing-heavy defined by matrix row in step 1.2's O row, and the fragility sentence on the omitted fresh-side terms in step 2. No other sentence, figure, front matter, matrix row or guardrail changed. Changelog line in `README.md`; claude, codex and opencode copies reinstalled, `--check` 0 files behind. Gate 102 files, 0 findings, `checkEval` unchanged; 48 tests pass. About 15 minutes; about 0.85 USD (estimate, calculator row). H3 next, from its existing handoff. |
| Stage H3: clean-harness regression, 42 runs | 2026-10-30 | 42 runs on the CLI runner and the S5 text (`SKILL.md` SHA-256 `0bad1334...`), commits `2ad55c5` and the closing commit; `eval/results-2026-11-01.md`. Sonnet calculator 21 of 21 (84.5 to 100.0 percent), threshold 20 of 21 met. Haiku calculator 13 of 21 (40.9 to 79.2 percent), threshold 19 of 21 not met: all 13 scorable records right, the 8 misses are format (7 unscorable field types, 1 no record). Measured subject cost 6.61 USD (Sonnet 5.89, Haiku 0.72). Gate 104 files, 0 findings (measured by the coordinating session at `ee9d611`); 48 tests pass. D10's reopening condition holds. |
| Stage F5: closing assessment on H3 | 2026-10-30 | `docs/assessment-2026-10-30-f5.md`: Sonnet threshold met (21 of 21); Haiku not met (13 of 21), ruled the subject's record formatting (4 misses) and the harness (4 misses: the CLI gave `claude-haiku-5-5` a 200,000-token window behind a 150,000-token baseline, so the subject's session was summarised mid-run; its calculator grant refused every Haiku command form), not the procedure (20 of 20 written records right on verdict, model and effort) and not the contract (Sonnet 21 of 21 on it). D10 ruled A (variant C closed, the operator's overrule the only change); D11 raised (a Haiku rerun on the fixed harness, recommended A, decline). The class floor gained two measured sentences on the H3 cells; `eval/README.md` gained the H3 entry; installed copies refreshed, 0 behind. Not done against F4 section 3.7: S3 remains. S3 handoff written (`docs/handoffs/2026-10-30-stage-s3-adapter-verification.md`). Verified by the coordinating session at `c333d34`: gate 106 files, 0 findings; 48 tests pass; `install --check` 0 files behind; the run files confirm the 200,000-token Haiku window and calculator denials in 15 Haiku runs (16 denials). Pushed. About 6 to 8 USD (estimate, assessment section 5). |
| Stage S3: adapter verification, operator present | 2026-10-30 | Installer run for all six harness targets; one session per harness given scenario 03 by hand wrote a record in the skill shape: Claude Code, Codex, Z-Code, OpenCode, Cline, Antigravity and DeepSeek (Antigravity's record matches the reference figures: 0.98 USD, T* 35.5, margin 0.12; two formatting slips, left as found). Kimi Code not installed. Gemini CLI deferred by the operator. DeepSeek: the operator did not state where it loaded the skill from, so its adapter records the pass without a location. Eight adapters carry a dated line; `adapters/generic.md` is not a harness and carries none. `install --check`: 4 copies, 0 behind. New `docs/installing.md` (ASD-STE100 style) and a README quick-start. Operator answers of 2026-10-30: all harnesses installed except Kimi Code; the Stage 0 paste question answered yes, the pointer blocks stay in `~/.codex/AGENTS.md`, `~/.config/opencode/AGENTS.md` and `~/.gemini/GEMINI.md` (their wording matches the installer's in meaning; not rewritten). Gate 107 files, 0 findings; 48 tests pass. About 1.3 USD (estimate). |
| Stage R1: release close-out | 2026-10-30 | The operator answered D10 and D11 on 2026-10-30 ("Yes, A on both"): variant C closed, the Haiku rerun H4 declined; recorded below, in `docs/operator-preferences.json` (the D2 note) and in F5 section 4 (criterion 4 met, so all four done criteria of F4 section 3.7 are met). This commit is the last before the tag. The chores (annotated tag `v1.0.0` on this commit, the tag pushed, the merged S1 worktree `.claude/worktrees/modest-swirles-cae434` and branch `claude/modest-swirles-cae434` removed) run as a Haiku sub-agent at high from `docs/handoffs/2026-10-30-stage-r1-release.md`, dispatched by the record in that file (fresh by cost, 0.41 against 4.44 USD; the decision cost 0.46 USD, about equal to the stage). The four git outputs that prove the chores are quoted in the coordinating session's report, not in a file, because nothing is committed after the tag. |
| Stage O5: the coordinator term | 2026-11-10 | Formula 2026-11-10: `cost_coord` (To per piece at the coordinator's model) on the fresh side, the split and the Step B plan, and in T*; `SKILL.md` steps 1.2, 2, 2.1, 3.1 (Sonnet coordinator row), 3.2 (rule 7), 3.3 and the class floor; calculator `--To`, `--coordinator`, `--Fo`, `--Oo`; the gate recomputes the term in examples and scenarios; template rows. New example `examples/2026-11-02-tsunami-rebalancing-dashboard.md` (a Fable coordinator at To 30: 42.35 USD against about 56 measured); scenarios 22 and 23. Branch `claude/stoic-varahamihira-e520ec`, pushed, with `main` merged in after D13; not merged into `main` (F7 does that). After the merge: gate 116 files, 0 findings; 60 tests pass. Open for F7: `eval/score.mjs` recomputes under 2026-10-29 with no To, so measure 3 marks the coordinator's figures wrong on 22 and 23 (pinned in `scripts/eval-score.test.mjs`). About 8 USD and 75 minutes (estimate; S6's pricer measures it). |
| Stage S6: the transcript pricer, the Measured column, the calibration ledger, sample sizes | 2026-11-10 | `scripts/session-cost.mjs` (a standard-library port of Tsunami's `session_cost.py`: usage once per message id, table in force or `--table`, sub-agents listed apart, `--json`; 6 tests against a synthetic fixture); Measured columns in `templates/handoff.md` and `docs/handoffs/README.md`; `docs/dispatch/calibration.md` seeded with the five Tsunami rows, O1, F1 and O5 (measured 5.34, 9.97 and 10.25 USD; pooled measured over projected 0.86 for six pieces) and its header checked by the gate; `SKILL.md` step 1.2 states a sample size on each default and moves none. Gate 118 files, 0 findings; 67 tests pass (60 before, 6 for the pricer, 1 for the ledger check). Branch `claude/strange-thompson-08340e`. About 1 hour (estimate); the pricer measures S6 itself at F7. O1 and F1 labels are inferred from commit times. |
| Stage F7: acceptance of O5, S6 and `5ceeb74`; release of v1.1.0 | 2026-11-10 | `docs/acceptance-2026-11-10-f7.md`: twenty-one claims accepted, none rejected. `cost_coord` derived by hand for the Tsunami example and for scenarios 22 and 23 before the calculator was read (every figure reproduces); 24 seeded faults, 19 caught, the other 5 checked by hand; the pricer checked against a second count on four transcripts; the Anthropic rows of the table in force matched to the vendor's page by a sub-agent read. Rulings on the three points of D13 (the table's `max_age_days` governs; the Fable 5.1 row stays out as the operator asked; the table rules need one owner) and on the scorer gap (D14, option A). Thirteen findings handed on; the largest is that this harness writes 1-hour cache entries, which the table and the formula price at the 5-minute figure (D15). Ledger: O5 corrected to 101 calls and 10.71 USD, S6 72 calls and 2.09 USD, F7 filled. `main` is fast-forwarded to the commit that carries this update and pushed, and `node scripts/install.mjs --harness all` was run with `--check` at 4 copies, 0 files behind (the stage report quotes the outputs). Gate 119 files, 0 findings; 67 tests pass. The tag v1.1.0 waits for the operator's yes. About 32 minutes of wall clock; 8.78 USD measured just before the commit (49 calls) against 6.33 projected. |
| Stage O6: the write price by cache lifetime, one owner for the table rules, the scorer contract | 2026-11-10 | Formula 2026-11-11 prices every cache write at the lifetime ttl (5m or 1h). A named coordinator is another session. One module, `scripts/price-table.mjs`, owns the table rules. Staleness counts from each family's `fetched` date. The table of 2026-11-10 has `cache_write_1h` and the Fable 5.1 row. The pricer prices 1-hour writes. The scorer recomputes with To, the coordinator and ttl. Scenario 24 and a new worked example. Findings F7-3 to F7-10 and F7-12 closed. Two Sonnet sub-agents did the table rules (O6a) and the scorer contract (O6b) at the same time. Branch `claude/stage-o6-write-price-003ba0`, pushed. Gate 128 files, 0 findings; 117 tests pass. Measured so far: 14.23 USD (this session 11.10 on 99 calls, O6a 1.23, O6b 1.89), against 20.17 projected. About 2 hours. |
| Stage F8: acceptance of O6, the 24-scenario rerun, the release | 2026-11-10 | `docs/acceptance-2026-11-10-f8.md`: 23 claims accepted, none rejected. Formula 2026-11-11 was derived by hand for the new example and for scenario 24 before the calculator was read; every figure reproduces. 72 seeded faults: 65 caught as O6 left the tree, 4 more after four new assertions, 3 handed on. One defect fixed before the rerun (F8-1: a calculator-arm sandbox did not carry `price-table.mjs`). `eval/results-2026-11-10.md`: 24 Sonnet runs, calculator arm, final agreement 24 of 24 (86.2 to 100.0 percent); thresholds T1, T2 and T3 met. The class floor's last sentence states the measured figures. Gate 130 files read, 0 findings; tests 120 tests, 120 pass, 0 fail, 127 s. Measured at the 1-hour write: F8 21.21 USD on 103 calls, the 24 subjects 11.29 USD. |
| Stage F9: the plan for the Fable 5.2 model note | 2026-11-12 | `docs/assessment-2026-11-12.md`. The session read the vendor's pages on effort, on prompting Fable 5.2 and on cost. The plan: one model note that the skill reads only on `claude-fable-5-2`, two sentences in `SKILL.md`, no formula change. The S7 handoff has the dispatch record: fresh by cost, 5.03 against 16.47 USD. Decision D17 waits for the operator. No file of the skill changed. Gate 132 files read, 0 findings. Measured: 23 calls, 11.03 USD, priced just before the commit. |
| Stage S7: the model note, the gate check, the installer, scenario 25 | 2026-11-12 | Branch `claude/stage-s7-fable-note-45951a` (`537e16e`, `35d6d9e`, `51efeea`, `865d2dc`, then the handoff commit). `models/claude-fable-5-2.md` is appendix A. `SKILL.md` gained the two insertions of appendix B. The template and protocol section 2 gained the changes of appendix C. `checkModels` checks eight rules for each note; three tests seed faults in a temporary copy. `install.mjs` ships `models/` (19 files). Scenario 25 is scenario 09 on `claude-fable-5-2`: effort `high`, T* 292.6 turns. Gate: `node scripts/check.mjs` exits 0, 136 files read, 0 findings. Tests: `npm test` 125 tests, 125 pass, 0 fail (396 s). Measured: 48 calls, 2.48 USD at the 1-hour write against 4.91 projected, priced just before the closing commit. Not pushed, not merged. |
| Stage F10: acceptance of S7, the paired check, the mini-evaluation, the release steps | 2026-11-12 | `docs/acceptance-2026-11-12-f10.md`: eleven claims accepted, none rejected. The note equals appendix A byte for byte; `SKILL.md`, the template and the protocol equal the base plus appendices B and C. 23 single-fault cases for `checkModels`, 0 unexpected. Scenario 25 derived by hand. The paired check: two sub-agents on `claude-fable-5-2` at `high` and `xhigh`, six seeded faults that the gate and the tests do not find, each arm 6 of 6; P1 met, the cap stays; cost 5.37 and 8.77 USD (1.63 times). The mini-evaluation: scenario 25 at effort `high` in 2 of 2 runs (P3), scenarios 09 and 02 as expected (P4). Nine findings: three fixed (`973b088`, `e0ab536`, the S7 cost row), three handed on as low, three recorded. The note's table and the ledger hold a row for each arm. Gate 138 files read, 0 findings; 126 tests pass. Measured: 14.58 USD on 74 calls against 12.55, priced before the closing commit; 31.85 USD with the arms and the subjects against 24.92. |

## History of the earlier chains (from To do)

The text below is the history of the earlier chains. From `docs/assessment-2026-10-30-f5.md` sections 2 and 6. Costs at API
list price from `pricing/2026-10-29.json` by one calculator run
(`node scripts/dispatch.mjs --json docs/dispatch/2026-10-30-f5-close.json --today 2026-10-30`);
wall clock is the model's, operator review separate.

The Fable 5.2 note chain, from `docs/assessment-2026-11-12.md` section 8. Costs from
`node scripts/dispatch.mjs --json docs/dispatch/2026-11-12-fable-note.json --today 2026-11-12`.

| Step | Class, effort | Estimate |
|---|---|---|
| The probe: does an effort change start the cache again | the F9 session, fable, high | done on 2026-11-12: the cache was kept; 1.31 USD for the probe session |
| Stage S7 | sonnet, high | done on 2026-11-12; 2.48 USD measured on 48 calls |
| Stage F10: acceptance, the mini-evaluation, the release steps | fable, xhigh; the operator started it from S7's card | done on 2026-11-12; 14.58 USD measured on 74 calls, and 3.13 for the 4 subjects |
| The paired check inside F10 (D17 option C) | two sub-agents, fable, high and xhigh | done on 2026-11-12; 5.37 and 8.77 USD measured |

The Fable 5.2 note chain is complete: the probe, S7 and F10 are done. Measured: 1.31 + 2.48 + 14.58 + 5.37 + 8.77 + 3.13 = 35.64 USD, and 11.03 for the plan (F9). No stage is left to do.

Maintenance items from F10, all low, not staged: F10-4 (the manifest of `eval/run.mjs` does not hash `models/`), F10-5 (five edge cases of `checkModels`), F10-7 (the four adapters do not name `models/`). The note's row for `xhigh` acceptance says 2 times the plan estimate with n = 2; F10 gives a third value, 2.96. A Sonnet stage closes these for about 2 to 3 USD (an estimate, not a calculator run).

H4 (the Haiku calculator cell rerun) was closed by D11 option A on 2026-10-30; the harness fix it would have proven stays a maintenance item in F5 section 4.

The D12 chain is complete: O5, S6 and F7 are in the Done table. Measured by `node scripts/session-cost.mjs` on `pricing/2026-11-10.json`: O5 10.71 USD, S6 2.09 (plus 2.06 for six calls after its model was switched to Fable so that it could set F7), F7 8.78 just before its commit (49 calls against T 20), 23.64 in all, inside the 18.68 to 24.96 projected. Each figure is a lower bound by the 1-hour write difference (finding F7-1). The operator decided D14 and D15 (below).

The D14 and D15 chain is complete: O6 and F8 are in the Done table. Measured by `node scripts/session-cost.mjs` on `pricing/2026-11-10.json`: O6 13.60 USD, its two sub-agents 1.23 and 1.89, F8 21.21, the 24 subjects 11.29. The projection for the four pieces and their coordination was 41.32 USD, and about 6.7 USD for the subjects. The F7 session coordinated: 25 calls and 6.32 USD from the end of its own stage to the start of F8, against 1.55 projected for 8 turns; no call rewrote its context. No stage is left to do. The F7 session asks the operator for the tag.

Not staged: C1 (variant C) and its acceptance F6, closed by D10 option A,
confirmed by the operator on 2026-10-30; O4 declined (F4 section 2.3).

Totals: no stage is left. Done stages about 86 USD (estimates where the stage said so;
H3's subjects 6.61 measured, F5 about 7, S3 about 1.3, R1 about 0.7 counting its dispatch record). The project is
maintained, not developed (F4 section 3.7; F5 section 4 lists the
maintenance items).

## Decision records D8 to D20 (all decided)

```
D18
Decision:      Is the release that holds the Fable 5.2 model note tagged, and with which name?
Options:       A tag v1.2.0 on main as F10 leaves it, and push the tag / B no tag now: tag after a maintenance stage closes F10-4, F10-5 and F10-7 / C no tag for this release
Pros and cons: A names the first tree that ships models/; the installed copies already hold that tree; the tag push needs this yes. B gives one tag for the note and its follow-up fixes; the three findings are low and none is in the rules of SKILL.md or of the note, so the wait buys little; the stage costs about 2 to 3 USD (an estimate). C costs nothing; a later reader has no name for the first release with a model note.
Blast radius:  A and B: one tag on the private remote; a wrong tag is deleted with one command before anything depends on it. C: none. No option changes a file of the skill or an installed copy.
Recommended:   A, because the payload changed for every harness (a new folder and two sentences in SKILL.md), which is what a minor version names, and the handed-on findings do not touch the payload's rules.
Decided:       A, by the operator on 2026-11-12 ("Tag v1.2.0").
```

```
D17
Decision:      On claude-fable-5-2, does the model note stop effort at high until a measurement shows a gain, and is the first measurement made now?
Options:       A cap at high now, no paired check / B no cap: the note gives the prices, the inputs, the switch rule and the brief rules, and matrix row 4 and the raise rule keep xhigh / C cap at high now, and Stage F10 runs one paired check at high and xhigh on six seeded faults, with threshold P1 fixed on 2026-11-12
Pros and cons: A costs 24.06 USD and follows the protocol's rule and the vendor's page; no test shows what an acceptance at high misses, and the note's inputs at high stay at n = 0 until a later stage. B has the lowest quality risk and the smallest saving: the three xhigh pieces in the ledger cost 39.04 USD and the rule that put them there stays. C costs 10.49 USD more than A; it tests the cap once with a known answer and gives the first measured cost ratio of the two levels; one pair is weak evidence and the report must say so.
Blast radius:  A and C: every later acceptance and release stage on this model in every project that has the skill runs at high; a defect that only xhigh finds reaches the installed copies. One sentence in the note reverses it. B: none beyond the note. In all three, other models and past records are unchanged.
Recommended:   C, because the cap changes the effort of the project's own quality gate, and such a change needs one direct test. The 10.49 USD is less than the saving estimated for two or three acceptance stages. S7's work is the same under A and C. Under B, one sentence of the note changes.
Decided:       C, by the operator on 2026-11-12 ("Go with C").
```

```
D16
Decision:      Whether the formula gives each piece its own cache lifetime. Sub-agents write 5-minute entries; their session writes 1-hour entries.
Options:       A no change: one ttl for a record, and step 3.3 asks for a sub-agent piece's figure at its own lifetime beside the table / B a formula stage: a ttl for each piece in the calculator, the gate and the template, with its own worked example (AGENTS.md rule 8) / C a text change only: step 3.3 prices sub-agent pieces at 5m in the plan total, by hand
Pros and cons: A costs nothing and is accepted text; a plan with sub-agent pieces reads high by the write difference on those pieces. B removes the difference in the calculator; it needs an Opus stage and a Fable acceptance, about 30 USD by the measured costs of this chain (an estimate), for a term that moves Step B's piece costs only. C costs one Sonnet stage; the plan total in the text would then differ from the calculator's, and the gate's Step B check would not match.
Blast radius:  A none. B SKILL.md step 3.3, the calculator, the gate, the template, every installed copy; past records are safe by formula date. C the gate's Step B check and every record written after it.
Decided:       A, by the operator on 2026-11-11.
Recommended:   A, because the one plan measured moves by 0.71 USD in 41.32 (1.7 percent), no Step A verdict depends on it (its three plans are sessions), and the text already asks for the figure. Decide again if a plan made mostly of sub-agents comes near a line.
```

```
D8
Decision:      Whether variant C (SKILL.md, adapters and templates rewritten under ASD-STE100's writing rules without its dictionary, D2's deferred option) is staged, and against what.
Options:       A defer to F4: stage C1 only if H2 shows Haiku still below 18 of 20 on the revised text / B stage C1 now, beside O3, scored on Haiku in H2 / C drop variant C
Pros and cons: A costs nothing now; if the cap fix alone lifts Haiku, the rewrite has no target and is never paid for; if not, C1 runs with a clean baseline. B gets the answer one stage earlier at about 6 USD plus 40 Haiku runs, but two text changes land in one rerun and H2 cannot say which one moved Haiku. C saves about 6 to 9 USD and leaves D2's condition untested; Sonnet's cells cannot show a rise at any n the budget allows, so Haiku is the only place variant C could ever be shown to help.
Blast radius:  A none now. B a confounded H2. C D2's condition closed without data.
Recommended:   A, because H2 must attribute any change to one cause, and the cap finding means Haiku's baseline is not yet measured; the threshold (18 of 20) is fixed now so F4 does not choose it after seeing the result.
Decided:       A, by the operator on 2026-10-30 ("A: defer to F4"); the threshold of 18 of 20 on Haiku is fixed from this date.
```

```
D9
Decision:      How many runs Stage H2 makes on the revised text.
Options:       A 120: Sonnet two runs per scenario in both arms (n = 40 each), Haiku one (n = 20 each) / B 80: one run per cell as H1 / C 160: two runs per scenario in every cell
Pros and cons: A can show Sonnet above 91 percent (40 of 40), separate the Sonnet arms if the hand arm is at or below 34 of 40, and see Haiku's recovery (10 to 18 of 20 is p of about 0.01); about 2.4 USD orchestration plus 3 to 18 of runs. B cannot show Sonnet above 84 percent or separate its arms; about 2 plus 2 to 12. C narrows Haiku too (n = 40) for about 1 to 6 USD more; Haiku's question is whether it passes at all, which n = 20 answers.
Blast radius:  A and C one stage's cost. B a second rerun if F4 needs to separate the arms.
Recommended:   A, because the money question is whether Sonnet needs the calculator, and that needs n = 40 on Sonnet and nothing more on Haiku.
Decided:       A, by the operator on 2026-10-30 ("A: 120 runs"); the H2 handoff carries it.
```

```
D10
Decision:      Whether variant C (C1, an ASD-STE100-style rewrite of SKILL.md judged on Haiku) is staged now that D8's gate is open (Haiku 17 of 20 on the scorer's count) and F4 has read the misses as two block-format faults and one open input default.
Options:       A leave C1 unstaged and close variant C with F4's ruling / B stage C1 after S4 and S5 against the measure fixed in F4 section 1.4 (baseline n = 42 on the S5 text, C1 at the same n, Fisher p under 0.05) / C stage C1 now against H2's cell, as D8 first read
Pros and cons: A costs nothing and keeps the budget for the clean measurement; it closes D2's deferred option on a reading of three records rather than a run. B is the only version that can measure a rewrite at all, about 12.31 USD of sessions plus about 84 Haiku runs (1 to 6 USD), and it can show an effect only if the baseline cell falls to about 34 of 42, which F4's reading makes unlikely. C spends the same money on a cell whose misses are known to be contract faults, so its result would measure S4's absence.
Blast radius:  A none; variant C can be reopened by a later run if Haiku's clean-harness cell (H3) falls below 19 of 21. B two more stages on the serial chain after H3. C a confounded result.
Recommended:   A, because a rewrite's target on the revised text is one scenario whose miss is an input default S5 fixes, and no n the budget allows can show a move from 19 of 20; D8 deferred this choice to F4 and F4 takes it, subject to the operator's overrule.
Ruled:         A again, by F5 on 2026-10-30 after H3 reopened it: Haiku's 20 written records are right on verdict, model and effort, and the 8 misses (a lost brief, a renamed key, a refused command) are not reachable by wording. The operator's overrule is the only thing that changes it. F5 section 2 has the restated five parts.
Decided:       A, by the operator on 2026-10-30 ("Yes, A on both"); variant C closed, the D2 note in `docs/operator-preferences.json` updated the same day.
```

```
D11
Decision:      Whether to rerun the Haiku calculator cell on the CLI runner with its two harness faults fixed (Stage H4: --autocompact set to the model's window for the Haiku subject, and a calculator grant that matches the command forms the subject writes), to separate the subject's share of H3's eight misses from the harness's.
Options:       A decline: the Haiku cell stays recorded as measured with its caveats, the fix a maintenance item for the next required rerun / B run H4 now: Sonnet medium, 21 Haiku runs, the same 19 of 21 threshold, the floor's figures updated if they move
Pros and cons: A costs nothing; the expected H4 cell (about 17 of 21, a guess) stays below the threshold, so the floor's operative sentence would not change. B costs about 1.8 USD and 20 to 40 minutes; it replaces a medium-confidence reading with a measurement and proves the harness fix early.
Blast radius:  A the floor's Haiku figure stays a hand figure under compaction, said so in the text. B a new results file, a possible dated edit to the floor's H3 sentence, two runner changes with tests; nothing in the procedure.
Recommended:   A, because the only number B can change is one the skill's claim does not rest on, and the harness fix is made and proven the next time a rerun is required anyway.
Decided:       A, by the operator on 2026-10-30 ("Yes, A on both"); H4 is not run.
```

```
D12
Decision:      Whether, and how, the cost of the session that coordinates a dispatched chain enters the session-dispatch formula.
Options:       A' the report's term, amended: To per plan at the coordinator's class, a matrix row and a plan rule for who coordinates, a calibration loop (transcript pricer, Measured column, ledger, sample sizes on defaults), two scenarios, formula date 2026-11-02, tag v1.1.0; stages O5, S6, F7, sessions operator-started / A the report's term alone, as it stands (To in cost_split and the plan, defaults 40 per piece, 6,500 and 2,800 per turn) / B a paragraph in step 2.1: price the coordinator by hand as the continue side with T = To, and hand coordination to a cheaper class after the briefs / C nothing now
Pros and cons: A' closes the largest projection error on record (56 against 5.3 USD), makes a Fable coordinator's price visible beside a Sonnet one in every record, gives the defaults a path to become measurements, and tells a subject the harness limit that decides who can coordinate; it costs 19 to 25 USD and about 2.5 hours, and its term is unscored on a subject until the next rerun. A costs about the same and leaves the turn count, the main error, as an unmeasured default with no way to improve it, and leaves the one-quarter figure at one tenth. B costs about 1 USD and 20 minutes; the gate cannot check what it adds, and the calculator can already give the number (its continue side with T = To), so B is a text pointer to arithmetic the skill does not own. C repeats the omission on the next dispatch; on this one it was the difference between 38.7 and 82 USD.
Blast radius:  A' and A: this repository (v1.1.0), the installed copies on this machine (every Claude Code project, Tsunami included, plus codex and opencode), the record template; past records safe by formula date; the class floor's figures stay on the 2026-10-29 formula until the next rerun; Tsunami's repository unchanged. B: SKILL.md and the installed copies. C: nothing.
Recommended:   A', with the three sessions started by the operator from cards so that this session does not become the stage's dearest piece; B is the fallback if 2.5 hours is too much now, and A' can follow it.
Decided:       A', by the operator on 2026-11-10 ("A' as recommended"); the O5 handoff carries it.
```

```
D13
Decision:      What happens to the uncommitted work in the main checkout that two other sessions left: a Codex session on 2026-11-04 (OpenAI rows and classes in `pricing/2026-11-04.json`, `scripts/check-pricing.mjs` and its test, one line of `SKILL.md` step 1.4, `scripts/pricing-new.mjs`, two test files, a changelog line) and the price-table session on 2026-11-10 (`pricing/2026-11-10.json`: `claude-fable-5-2` in place of `claude-fable-5-1`, `max_age_days` 8).
Options:       A commit it now on `main`, as found, in one commit that names both sessions and says it is unaccepted, and add it to F7's acceptance / B leave it for the sessions that wrote it; O5 and S6 work in worktrees and nothing is merged into `main` until it is committed / C commit the two tables only and hold the script and the `SKILL.md` line for a stage of their own
Pros and cons: A makes `main` clean, so O5's branch can be merged and every session prices from the same table; the gate is green on it (109 files, 0 findings; 49 tests pass, 2026-11-10); it puts on `main` a change to `SKILL.md` and a second table validator that no session has accepted. B costs nothing now and keeps authorship with its sessions; `main` stays unmergeable, a fresh worktree prices from the table of 2026-10-29 (stale from 2026-11-13) and has no row for `claude-fable-5-2`, and six days have already passed without a commit. C gets the prices onto `main` and defers the unaccepted code; the working tree stays dirty in five files.
Blast radius:  A and C: `main` and `origin` (the standing yes covers the push); the installed copies stay as they are until F7 reinstalls. B: none now; the merge of O5, S6 and the tag wait.
Recommended:   A, because the work is green, the operator asked for it in those sessions, and an uncommitted table in force is the state the protocol's handoff rule exists to prevent. F7 then looks at three things in it: `max_age_days` is 8 in the table while `SKILL.md`, `AGENTS.md` rule 3, `pricing/README.md` and the protocol say 14 in prose; the `claude-fable-5-1` row is gone although the vendor still lists the model, so a session on it gets an input error and the table's note tells it to price from an older table, which step 1.4 does not allow; and `scripts/check-pricing.mjs` repeats the rules of `checkPricing` in `scripts/check.mjs` with small differences (https only, the unit, staleness per family), two owners for one rule.
Decided:       A, by the operator on 2026-11-10 ("Yes, commit it"); committed as `5ceeb74`, unchanged, and pushed. The three points go to F7.
```

```
D19
Decision:      Does the standing yes of 2026-10-30 for pushes to origin still hold now that the remote is public?
Options:       A it holds, and the scope text in docs/operator-preferences.json says "public" / B withdrawn: every push needs a yes in its session / C it holds for documents and price tables only
Pros and cons: A keeps the stages moving, and every pushed commit is published at once. B puts a check before each publication and costs one question per stage. C is a middle rule that a session must interpret.
Blast radius:  A: anything a session commits is public within the same stage. B: none; stages wait for a reply. C: a wrong reading publishes a change the operator wanted to see first.
Recommended:   B, because the approval was given for a private remote, and a public push cannot be recalled.
Decided:       A, by the operator on 2026-11-21 ("Keep the standing approval"); docs/operator-preferences.json, approvals.push_origin.
```

```
D20
Decision:      Do sessions write commit and tag dates in UTC from now on?
Options:       A yes: a rule in AGENTS.md that every commit and tag command runs with TZ=UTC / B no: commits carry the machine's local offset again
Pros and cons: A keeps the time zone out of the history, as item 6 of the scrub asked, and costs one line and a habit. B needs nothing, and the next commit shows the offset that the rewrite removed.
Blast radius:  A: AGENTS.md and the habits of every harness that commits here. B: the offset is public again from the next commit made without TZ=UTC.
Recommended:   A, because B undoes part of a removal the operator approved. The scrub session made its own commit with TZ=UTC.
Decided:       A, by the operator on 2026-11-21 ("Yes, add rule"); AGENTS.md non-negotiable 9.
```

## Updates 74 down to 56 (moved on 2026-12-24, Stage V3)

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

## Done rows before 2026-12-22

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

## Install history of the installed copies (from In progress)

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

## Closed decisions (from Decisions waiting)

Each is set out in the five-part shape in section 7 of the newest
assessment; D8 and D9 are repeated below.
- D36 The proof of formula 2026-12-24 by model runs (T2, 2026-12-24): decided 2026-12-24, A ("Run, then install"): six runs on Sonnet 5.6 at `medium`, 6 of 6, 8.86 USD; then the installer ran for the four copies. Done. `eval/results-2026-12-24.md`.
- D1 Autonomy: yes, recorded 2026-10-29 in `docs/operator-preferences.json`. Finishing sessions start the next stage themselves where the class allows; a higher class is started by the Fable coordinating session or by the operator.
- D2 ASD-STE100 (key `ste100`): no, recorded 2026-10-30 (option A). Variant C is D8 below.
  Correction, 2026-12-24: the answer is yes (true) since 2026-12-12; see `docs/operator-preferences.json`.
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

## Lines of status.md that Stage V3 replaced

- `eval/results-<date>.md`: the evaluation results. The newest file is `eval/results-2026-11-10.md`.

## Update 75, the rows of To do and two Done rows (moved on 2026-12-24, at the end of Stage V3)

Last updated: 2026-12-24, seventy-fifth update, by the session of Stages T2 and V2 (claude-opus-5-6, high).
Done since the last update: Stage V1 is merged into `main` at `ab8f7c9` (434 of 434 tests on `main`), and Stage V2, the price stage (row 2). P4-1 and P1-6: the calculator refuses a table that breaks a rule, and a piece effort that is not one of the five steps. P4-2: two pulls at one time do not replace each other's table. P4-3: `check-pricing.mjs --age` refuses a table that is not valid.
Gate exit 0 (209 files read, 0 findings). Full tests: 439 of 439. Cost: about 3.34 USD at list price, with the reading of the D36 runs and the merge of V1; the estimate was 2 to 4 on Sonnet.
Open: the four installed copies are behind (the scripts of V1 and V2, one sentence of `SKILL.md`). No tag was made, on the operator's instruction.

| Stage T1: the verdict `pieces` (D30) | 2026-12-22 | Formula 2026-12-22, `cost_pieces`, `examples/2026-12-22-sessiondispatch-stage-t1.md`, the text items R7, P1-2 and A3. 12.75 USD measured, 15.74 projected for the two pieces. |
| Stage U1: the standing orders | 2026-12-22 | `SKILL.md`, `templates/dispatch-run.md`, `scripts/plan-check.mjs`, `scripts/dispatch-hook.mjs`, scenarios 32 to 35, the price table of 2026-12-22. Handoff: `docs/handoffs/2026-12-22-stage-u1-standing-orders.md`. |

The section To do, as it was before Stage V3:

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

The decisions, as they were:

Closed decisions (D1 to D30 and D34 to D36) are in `docs/status-archive.md`. D2 (ASD-STE100) is now "yes",
since 2026-12-12 (`docs/operator-preferences.json`).

- D31 Where the connector and plugin pruning is stored (A: `.claude/settings.local.json`, recommended; B: the shared file; C: none), D32 the spend for the trigger measurement (A: 2 iterations, cap 25 USD, recommended; B: none; C: 60 USD), D33 the always-loaded kit (A: keep, trim only this file, recommended; B: lazy load; C: B with a test). Set out in the five-part shape in `docs/optimisation-2026-12-19.md` section 7. All three wait for the operator.

- D31, D32 and D33: decided on 2026-12-24 by the operator's words "complete all outstanding work, autonomously", each with the recommended option A: the pruning is in `.claude/settings.local.json`, the trigger measurement had 2 iterations and a cap of 25 USD (4.29 USD used), and the always-loaded kit stays.
- D40: decided on 2026-12-24 by the operator, A ("Exempt them"): a short sub-agent that only reads and answers does not call the skill. Done the same day in `SKILL.md` trigger 4 and the pointer blocks. No evaluation run measured it.
