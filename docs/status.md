# Live status

The rolling view of the work: done, in progress, left to do, each with a
time estimate, and the decisions waiting on the operator. The session
doing the work updates it at every stage boundary and whenever an
estimate moves by more than a quarter (AGENTS.md rule 11). Handoffs in
`docs/handoffs/` are the per-stage snapshots; the roadmap and its
arithmetic are in the newest `docs/assessment-YYYY-MM-DD.md`.

Last updated: 2026-12-12, fifty-sixth update, by the coordinating session (claude-fable-5-2, high).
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

## In progress

| Stage | Session | Class, effort | Where | Estimate |
|---|---|---|---|---|
| N1: the capability design | started by the coordinating session on 2026-12-12 | fable, high | `docs/handoffs/2026-12-12-stage-n1-capability-design.md` | 10.23 USD, 60 to 90 min |

The four installed copies (claude, codex, zcode, opencode) and the Cline rule file were written with
`node scripts/install.mjs --harness all` on 2026-11-12 in F10, from `main` at `e01c4da`;
`--check` reports 4 copies, 0 files behind. The Codex copy holds three files the installer does not own
(`pricing/2026-11-04.before-openai-expansion.json.bak`, `scripts/check.mjs`,
`scripts/pricing-new.mjs.before-graft-dispatch-20261104`), left by the Codex session of 2026-11-04; `--check`
lists them as extra and does not count them. Removing them is the operator's decision.
On 2026-11-21, after the scrub, `--check` reports 4 copies, 12 files behind: two examples and `scripts/pricing-new.mjs` in each.
Later on 2026-11-21 the installer ran from `main` at `430e108` on the operator's yes. `--check` reports 4 copies, 0 files behind.
On 2026-11-22 the operator decided the removal. The three files went from the Codex copy to the Recycle Bin. `--check` lists no extra file.

## To do

From `docs/assessment-2026-12-12.md` section 2. The order is value for cost, highest first. N1 is in progress; M2 is done. Costs are estimates; N1 gives the figures for N2 and N3.

| Order | Stage | Class, effort | Estimate | Waits for |
|---|---|---|---|---|
| 4 | M3: a refresh that needs no person | sonnet, high; acceptance by opus, high | 5 to 10 USD, 1 to 2 h | D21; complete within 14 days of M1 |
| 5 | N2: build the design of N1 | N1 gives the classes | 8 to 15 USD | N1 |
| 6 | M4: the value report | sonnet, medium; one reading by fable | 3 to 5 USD, about 1 h | nothing |
| 7 | M5: the public repository | sonnet, medium | 2 to 4 USD, 30 to 60 min | D22, D23 |
| 8 | M6: the open defects | sonnet, medium | 2 to 3 USD, 30 to 45 min | M5 |
| 1 | M7: the old history leaves this computer | this session or the operator | less than 0.50 USD, 5 min | D24 |
| 9 | N3: the proof by evaluation (the old M8) | N1 gives the classes | 25 to 60 USD | N2 |

The history of the earlier chains is in `docs/status-archive.md`.


## Decisions waiting

Each is set out in the five-part shape in section 7 of the newest
assessment; D8 and D9 are repeated below.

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
- D21 How the price table stays fresh (assessment, 2026-12-06): open. Recommended C: a local task each 7 days and a command that copies the newest table into an installed copy. Five parts: `docs/assessment-2026-12-06.md` section 6.
- D22 The changelog moves to `CHANGELOG.md` (2026-12-06): open. Recommended A, yes. The same section.
- D23 Continuous integration on GitHub (2026-12-06): open. Recommended A: the gate, the tests on three systems, and a weekly alarm for a stale table. The same section.
- D24 The old history leaves this computer (2026-12-06): open. Recommended A, delete. The same section.
- D25 ASD-STE100 for all new documents that the operator reads (2026-12-06): open. Recommended A, yes. The same section.
- F3-7 H2's runner (the coordinating session's, not the operator's): A, the `Agent` runner as H1 used it, decided 2026-10-30 so that H1 and H2 share one harness and F4 can attribute any change to the text; S4's CLI runner follows H2.
- Carried from Stage 0: whether to paste the printed pointer blocks into `~/.codex/AGENTS.md`, `~/.config/opencode/AGENTS.md` and `~/.gemini/GEMINI.md`: answered yes by the operator on 2026-10-30 (S3); the blocks were already there and stay.

