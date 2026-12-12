---
stage: "Stage N2f: the formula stops at the window (design change C10)"
model: claude-opus-5-5
effort: high
status: in-progress
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage N2f: the formula

## Goal
The step 2 formula prices each side turn by turn, so the context is never above the window: when it passes K it goes back to a stated size, grows again, and that side pays the compaction penalty one time for each compaction. The fresh side pays it too when it crosses K. The change has a new formula date, a new worked example, and two new scenarios (30 and 31).

Done when: the gate exits 0 and checks the new example; `npm test` has 0 failures; `node scripts/dispatch.mjs --formula 2026-11-11` gives the figures of the example of 2026-11-10 as before, and the three older formula dates give their examples as before; and your final message has the table of the changed terms (the term, the old rule, the new rule, the test that pins it).

## Constraints (decisions already made)
- The design is the specification: `docs/design-2026-12-12-capability.md`, change C10, with section 1 (the test for a limit), section 7 (finding 5, the probe that shows the fault) and section 8 (what is ruled out). Do not reopen a decision of the design. Guardrail 2 does not change.
- One owner for each rule: `SKILL.md` steps 1.3 and 2 hold the formula, `scripts/dispatch-core.mjs` computes it, `scripts/dispatch.mjs` prints it. The calculator and the text give the same figures for the new example, and the gate checks that.
- A formula change needs a new worked example (`AGENTS.md`, non-negotiable 8). The example uses inputs where the old formula was wrong (a context that would pass the window) and shows the old and the new figures.
- The size of the context after a compaction is an input with a symbol, a source and a default that is marked as an estimate. It is not a vendor fact in the text or in the code. If a ledger row or a transcript gives a measured value, use it and name the row.
- The older records stay reproducible: each formula date that the calculator takes today still gives its figures. `SKILL.md` gets one sentence that says which records used the formula of 2026-11-11.
- Each sentence of `SKILL.md` that says "the formula in force" stays true after the change. The class floor paragraph gives results that were measured under the formula of 2026-11-11: it must say so, and it must say that no class has a score under the new formula (Stage N3 measures that).
- The scenarios: each expected result under the formula in force comes from the calculator. Where the new formula moves the figures of scenarios 01 to 29, compute them again. Where the verdict, the model or the effort of an existing scenario changes, do not hide it: list the scenario in your final message with the two results and the cause.
- The short path (the break-even T*) is valid only where it is exact. Say in the text when it is not.
- Two more parts of the design are yours, because the brief of Stage N2d left them out (an error of the coordinating session): (1) the rule of change C1 in `SKILL.md` step 3.1, about six lines, as the design gives it under "The rule in step 3.1"; (2) the correction of `SKILL.md` step 7 that change C9 names (in the desktop app a session starts a fresh session with the model and the effort set, at or below its own; protocol section 5). Scenario 27 (Stage N2e) expects the level of the model from the row's `effort.map`, and the text has no sentence that tells a session to write that level: the rule of C1 closes that gap. These two parts need no new formula date and no new example. Give each its own commit.
- The record cap of 4,000 tokens and the 10 minutes do not change. The procedure stays one text for each class: a Haiku-class or Sonnet-class model with the calculator must still be able to follow step 2. By hand, the text may give a simpler rule for the usual case (no crossing) and send the other case to the calculator; say which.
- Prices stay in `pricing/<date>.json`. Standard library only, Node 20 or later. Windows is the primary platform.
- No direct transport (protocol section 1.5): use no API key, and start no model. This stage runs no evaluation subject.
- You work in your own worktree and branch. Commit there by path with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md`, `docs/dispatch/calibration.md`, `scripts/price-table.mjs`, `scripts/pricing-pull.mjs`, `docs/tasks/` or `eval/run.mjs` (the guard in its `score` function waits for a decision of the operator). Write your changelog line in your final message.

## Files and links that matter
- `docs/design-2026-12-12-capability.md`: C10 (line 346), section 7 finding 5, section 10 ("All" is 30 scenarios with this stage; the design numbers your scenarios 30 and 31).
- `SKILL.md`: steps 1.3, 2, 2.1, 3.3 and the paragraph on the older formula dates.
- `scripts/dispatch-core.mjs`, `scripts/dispatch.mjs`, their tests, and each script or gate check that names a formula date (`scripts/check.mjs`, `scripts/value-report.mjs`, the templates).
- `examples/` (four files; the new one is the fifth) and `eval/` (the scenarios, the rubric, the scorer, `eval/README.md`).

## Verified facts
- Stage N2e is merged into `main` on 2026-12-12: scenarios 26 to 29, the new result of scenario 21, the scorer by cell. On that merge the gate exits 0 (175 files, 0 findings) and the scorer tests pass (42 of 42); the full test run on it was not complete when this stage started. The kickoff message gives the base commit.
- Stage M3b runs at the same time as this stage, in its own worktree, on `scripts/price-table.mjs`, `scripts/pricing-pull.mjs` and `docs/tasks/`.
- The probe of the design: `node scripts/dispatch.mjs` with W 400,000, C0 157,349, T 80, F 6,500, O 4,000 gives `C_end` 997,349 and `C_cont` 577,349. A run of 2026-12-12 with C0 212,233, T 70 and G 6,000 gives `C_end` 632,233.
- The long-context tier is already priced turn by turn (step 1.4.5), so the calculator has a turn loop for one case.
- The full test run takes 10 to 50 minutes when other test runs are in progress. The tests that run the gate copy the live tree; a seeded fault goes into a temporary copy, never into your tree.

## Work completed
- None for this stage.

## Unresolved questions
- None for the operator.

## Exact next action
Read change C10 and finding 5 of the design, then the turn loop of `scripts/dispatch-core.mjs`, and write the failing test "the context is never above W" in `scripts/dispatch-core.test.mjs`.

Final message: the commit ids; the gate's counts; the test counts; your changelog line; the table of the goal; each existing scenario whose result changed; the default that you chose for the size after a compaction, with its source; and each place where the design permitted two readings and which one you took.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
`node scripts/dispatch.mjs`, table `pricing/2026-12-06.json`, formula 2026-11-11. Inputs: T 70, F 3,000, O 3,000 (writing-heavy), R 85,000 and B 30,000 (estimates), M 3 (one pause longer than the cache lifetime for each full test run). As a sub-agent at the 5-minute lifetime: 16.11 USD, of which 4.68 USD is the three misses. As a session at the 1-hour lifetime with no miss: 13.03 USD. The design projected 14.21 USD.

The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N2f | 16.11 | 70 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
90 to 180 minutes of wall clock, with one or two full test runs. Operator review: about 30 minutes (the new example and the changed step 2).

## Session dispatch decision
Date: 2026-12-12. Decided by `claude-fable-5-2` at `high`; table `pricing/2026-12-06.json` (6 days of 14); formula 2026-11-11.

Inputs (measured unless marked): W 400,000; K 368,000; C0 212,233 (usage tool); compacted yes; ttl `1h` for this session and `5m` for a sub-agent. T 70 (estimate, range 50 to 140), F 3,000, O 3,000, R 85,000 (estimate from the file sizes), B 30,000 for a sub-agent (estimate), H 4,000, M 3, L 0, To 10.

| Plan | USD |
|---|---|
| Continue: this session does the stage (it crosses K; `1h`) | 42.57 |
| An Opus sub-agent (16.11, `5m`, M 3) and this session as the coordinator (2.65, `1h`) | 18.76 |
| An Opus session that the operator starts (13.03, `1h`, M 0) and this session as the coordinator (2.65) | 15.68 |

**Verdict: delegate, by cost and by guardrail 2.** The stage is design-heavy (a change to the formula), and this session is compacted, so it does not continue here. Matrix row 3 (a specification that lower classes execute): Opus, `high`. Margin against continuing: 23.81 USD (127 percent of the smaller).

The vehicle is a sub-agent, 3.08 USD dearer than a session: the operator asked for work without a wait, and the app refuses the start of a session in a turn that an event started. If the operator prefers the session, the same brief starts it.

Guardrails: 1 holds (70 turns). 2 decides for delegation. 3: no outward step in the piece. 4, 5: the model is from the table, 6 days old. 6: the acceptance is in Stage N3, on `claude-fable-5-2`, one class above. 8: the sub-agent gets its model and effort at the start.

Adversarial pass. The opposite: a formula change is the work that most needs the session that knows the full history, and that is this session. The answer is guardrail 2: after two compactions the "why" here is a summary, and the design file holds the reasons in full. The input that moves the result most is T: at 140 turns the sub-agent costs about 30 USD (an estimate by proportion) and continuing costs more than 80 USD, so the verdict holds. Fragile input: M; at 6 misses the sub-agent costs 4.68 USD more.

Cost of deciding: one calculator run at each lifetime, about 2,000 tokens of output (self-estimate), about 8 minutes. Priced at about 0.12 USD (self-estimate).
