---
stage: "Stage T1: the verdict when the fresh side also compacts (decision D30), in two pieces"
model: claude-opus-5-5
effort: high
status: "done on 2026-12-22 by two sub-agents on claude-opus-5-6 (high) under Stage U1"
created: 2026-12-13
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage T1: a stage that compacts on each side

## Goal
The skill gives a verdict that ends when a fresh session would also compact during the stage. Today the rule says "fresh", the fresh session runs the skill, gets the same result and hands off again (finding A1 of `docs/acceptance-2026-12-13-stage-n2.md`, section 4). Done when: the calculator and `SKILL.md` give "split the stage into pieces that each end at or below K" where `n_fresh` is 1 or more; scenario 30 has the new expected result; a new worked example shows the rule; the gate exits 0 in local time and with `TZ=UTC`; `npm test` has 0 failures.

## Decisions already made
- The operator decided D30 on 2026-12-13: "A, after the tag". Option A of the acceptance record, section 4. The tag `v1.3.0` is made; this stage is the next version, `v1.3.1`.
- The stage runs in two pieces, in series, each in its own session or sub-agent. The reason is the rule itself: the calculator gives one compaction on the fresh side for one piece of 60 turns, and none for a piece of 30 turns.
- **Piece T1a (this brief's first session):** the rule in `scripts/dispatch-core.mjs` and `scripts/dispatch.mjs` with their tests; `SKILL.md` step 2 (verdict rule 3) and guardrail 2; `templates/decision-record.md` where the verdict words are listed; `eval/scenarios/30-continue-past-the-window.json` with the new result; `scripts/check.mjs` and the scorer where they list the verdict words. These go together, because the gate checks the scenarios and the examples against the calculator.
- **Piece T1b (a second session, after T1a is merged):** a new worked example under `examples/` with its JSON under `docs/dispatch/` (`AGENTS.md` non-negotiable 8); the three text items that the acceptance gave to the next text stage: whether the range of a default is a stated range in step 5 part 4 (finding R7 in `eval/README.md`), a model note and the effort cell of step 1.4.6 (P1-2), the two T factors for `xhigh` in `models/claude-fable-5-2.md` (A3).
- A new formula date is necessary only if a figure of a past record changes. The rule changes the verdict, not a cost: decide this first, write the reason in your report, and keep `--formula` reproducing each older record.
- The class floor paragraph of `SKILL.md` describes the text that Stage N3 measured. Add one sentence that the rule for `n_fresh` of 1 or more is newer than those runs. Do not change a count.
- You work in your own worktree and branch. Commit there by path with `TZ=UTC`. Do not push, do not merge, do not make a tag. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md` or `docs/dispatch/calibration.md`: the coordinating session keeps them. Give your changelog lines in your final message.
- No direct transport and no API key (protocol section 1.5). Prices only from `pricing/<date>.json`.

## Files and links that matter
- `docs/acceptance-2026-12-13-stage-n2.md`: finding A1 in section 2, the decision in section 4.
- `SKILL.md`: step 2 (the formula of 2026-12-12 and the verdict rule), step 3.3 (it has the split rule for one case already), guardrail 2.
- `scripts/dispatch-core.mjs` (the verdict), `scripts/dispatch.mjs` (the printed block), `scripts/dispatch.test.mjs`.
- `eval/scenarios/30-continue-past-the-window.json`, `eval/README.md` (the causes R6 and R7), `eval/rubric.md`.
- `examples/2026-12-12-sessiondispatch-stage-n2f.md` and `docs/dispatch/2026-12-12-example-n2f.json`: the shape of a worked example.

## Verified facts
- `main` is on `origin` at the commit that holds this file; the tag `v1.3.0` is on `80c7c4b`. On `80c7c4b`: `npm test` 267 tests, 267 pass; `node scripts/check.mjs` exit 0, 184 files, 0 findings.
- The table in force is `pricing/2026-12-13.json` (anthropic fetched 2026-12-06, stale from 2026-12-21).
- Stage N3: the Sonnet, Opus and Fable classes pass their bars under formula 2026-12-12 (`eval/results-2026-12-13.md`). Scenario 30 expects "fresh" today, with 4 compactions on each side.

## Work completed
- None for this stage.

## Unresolved questions
- The tag `v1.3.1` and its push: for the operator, after T1b is merged.

## Exact next action
Piece T1a: read finding A1 and section 4 of the acceptance record, then write the failing test for the new verdict in `scripts/dispatch.test.mjs`.

Checklist for T1a:
1. The test that fails; then the rule in the calculator.
2. `SKILL.md` step 2 rule 3 and guardrail 2; the template.
3. Scenario 30; the gate; the scorer's verdict words.
4. One full `npm test` in the background (15 to 30 minutes).

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
`node scripts/dispatch.mjs`, table `pricing/2026-12-13.json`, formula 2026-12-12, ttl `1h`. Inputs for one piece: T 30, F 3,000, O 3,000 (writing-heavy), B 91,037 (measured for a session of the desktop app), R 60,000 (estimate: the skill 11,700, the acceptance record 7,500, the example, the scenario, the two scripts), H 2,500, M 1, To 8.

| Plan | USD |
|---|---|
| One Opus session for the stage, T 60: one compaction on the fresh side | 15.87 with the coordinator |
| Two Opus pieces of T 30, no compaction: 7.87 each, and the coordinator 2.23 for each piece | 20.21 |

The two pieces cost 4.34 USD more. The reason for them is quality (the rule of D30 and guardrail 2), not cost. The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| T1a | 7.87 | 30 | pending | pending | `node scripts/session-cost.mjs <transcript>` |
| T1b | 7.87 | 30 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
T1a 1 to 2 hours, T1b 1 to 2 hours, in series; each with one full test run. Operator review: about 10 minutes (the tag).

## Session dispatch decision
Date: 2026-12-13. Decided by `claude-fable-5-2` at `high`; table `pricing/2026-12-13.json` (7 days of 14); formula 2026-12-12.

Inputs: W 400,000; K 368,000; C0 290,000 (measured: 287,744 at the last read); compacted yes; ttl `1h`; T 60 for the stage (estimate; Stage N2f, a larger formula stage, took 145 calls); the other inputs as above.

| Side | Compactions | USD |
|---|---|---|
| Continue on `claude-fable-5-2` | 2 | 23.66 |
| Fresh on `claude-opus-5-5`, one session | 1 | 15.87 |

Draft verdict: fresh, by cost, margin 7.78 USD (49.0 percent of the smaller). Matrix row 3: a change to the verdict rule and its specification is Opus work at `high`. The stage is design-heavy and this session has compacted, so guardrail 2 gives "fresh" also. Guardrail 8: this session does not do Opus work on Fable to save a handoff.

The fresh side compacts once at T 60. That is the case of finding A1, and by the operator's decision D30 the plan is two pieces that each end at or below K: B + R + 30 turns of 6,000 tokens is 331,037 tokens.

Adversarial pass. The opposite: one session is 4.34 USD cheaper and keeps the rule, the text and the example in one head. The answer: a compaction in a stage that changes the verdict rule loses the reasons, and the second piece reads the merged result of the first, which a handoff of this size carries. The input that moves the result most is T: at 45 turns for a piece (G 6,000) the piece reaches 421,037 tokens and compacts; if T1a passes 35 turns, it stops at a commit and hands the rest to T1b. Fragile at T of 37 or more for a piece.

Outside the formula: the weekly plan figure. At 2026-12-13T03:35 UTC the weekly Fable figure was 97 percent and the figure for all models 89 percent, with usage credits on and 0.00 USD spent. The stage starts after the reset of 12:00 UTC.

Cost of deciding: two calculator runs, about 1,900 tokens of output (self-estimate), about 8 minutes.
