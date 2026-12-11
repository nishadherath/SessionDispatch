---
stage: "Stage N2d: the skill text (design changes C2 to C6)"
model: claude-opus-5-5
effort: high
status: ready
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage N2d: the skill text

## Goal
`SKILL.md`, `templates/` and `models/claude-fable-5-2.md` hold the changes C2, C3, C4, C5 and C6 of `docs/design-2026-12-12-capability.md`, as that file specifies them and nothing more. Done when the gate exits 0, `npm test` has 0 failures, each worked example still gives its figures, and your final message has one table: the change, the section of the text that holds it, and the sentence of the design that it satisfies.

## Decisions already made
- The design is the specification. Section 6 gives each change; section 8 says what is ruled out; section 9 gives this piece its scope. Do not reopen a decision of the design. If the design and the text cannot agree, stop and report (the five lines below).
- The step 2 formula does not change here. Change C10 is Stage N2f, with its own worked example.
- The reasoning levels of each model are now data: each model row of `pricing/2026-12-06.json` has `effort: { levels, default, map }` (Stage N2a, merged). The text refers to that data. No vendor fact goes into `SKILL.md` (`AGENTS.md`, non-negotiable 3).
- Step 1.4.2 names the refresh step. Replace "name `node scripts/pricing-new.mjs` as the refresh step" with a sentence that names `node scripts/pricing-pull.mjs` first (it copies the newest table from the public repository; exit 3 means that no newer table exists) and then `node scripts/pricing-new.mjs`.
- The class floor paragraph (C6) says only what is measured on 2026-12-12. Stage N3 gives the new results; a later stage writes them in.
- The text stays one procedure for each class. The record cap of 4,000 tokens stays.
- No direct transport (protocol section 1.5): use no API key.
- You work in your own worktree and branch. Commit there with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md`, `docs/dispatch/calibration.md`, `eval/` or the scripts: write your changelog line in your final message. If a gate check or a test must change because the text changed, name it in your final message and change only that.

## Files and links that matter
- `docs/design-2026-12-12-capability.md`: sections 1, 2, 6 (C2 to C6), 8 and 9.
- `SKILL.md`; `templates/decision-record.md`; `templates/handoff.md`; `models/claude-fable-5-2.md`; `examples/`.
- `scripts/check.mjs`: the checks that read `SKILL.md`, the templates and the examples.

## Verified facts
- On 2026-12-12 `main` holds the merged stages M2 to M6, N2a and N2b. Gate: exit 0, 162 files, 0 findings (`node scripts/check.mjs`).
- The evaluation scenarios and the rubric follow in Stage N2e. They are not yours.

## Work completed
- None for this stage.

## Unresolved questions
- None for the operator.

## Exact next action
Read section 6 of the design (C2 to C6) and mark, for each change, the lines of `SKILL.md` that it replaces.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
From the design, section 9 (`node scripts/dispatch.mjs`, table `pricing/2026-12-06.json`, ttl `1h`): 9.82 USD. The figure is for the operator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N2d | 9.82 | see the design, section 9 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
45 to 90 minutes of wall clock; each test run takes 10 to 25 minutes when other sessions run. Operator review: about 20 minutes.

## Session dispatch decision
Date: 2026-12-12. The record for the pieces of Stage N2 is in `docs/design-2026-12-12-capability.md`, section 9, decided by `claude-fable-5-2` at `high` with the table `pricing/2026-12-06.json` and formula 2026-11-11. Verdict for this piece: fresh, by class and cost: matrix row 3 (writing a specification that lower classes execute), Opus, `high`, serial after N2a, own worktree. The coordinating session did not run the skill again: the inputs of that record did not change.
