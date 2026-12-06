---
stage: "Stage M1: price refresh, the installed-only table, four tests with a fixed date"
model: claude-sonnet-5-5
effort: medium
status: ready
created: 2026-12-06
from: "the assessment session of 2026-12-06 (claude-fable-5-2, high)"
---

# Stage M1: price refresh

Do not start this stage without the operator's word. On 2026-12-06 the operator said: "Don't start any of the improvement work yet."

## Goal
The price table in the repository is inside its limit for the Anthropic, OpenAI and Google families. Done when `node scripts/check.mjs` exits 0, `npm test` has 0 failures, and `node scripts/install.mjs --harness all --check` reports 0 files behind and no extra file.

## Decisions already made
- Prices come from a live read of each family's `source` page (D3, 2026-10-29). Never from memory.
- A push of `main` after a green gate has the standing yes (`approvals.push_origin`). It is public at once.
- The order of the stages is in `docs/assessment-2026-12-06.md` section 5. The operator has not yet confirmed it.

## Files and links that matter
- `pricing/2026-11-20.json`: the table in force. `pricing/README.md`: the refresh steps and the schema.
- `~/.claude/skills/session-dispatch/pricing/2026-11-27.json`: an installed-only table. A session in a different project read the Anthropic page on 2026-11-27. Compare it with your own read; do not copy it without a check.
- `scripts/check.test.mjs`, `scripts/eval.test.mjs`: four tests run the gate without `--today`.
- `README.md` changelog; `docs/status.md`; `docs/dispatch/calibration.md`.

## Verified facts
- Gate on 2026-12-06: exit 2, 139 files read, 1 finding. Anthropic was read on 2026-11-10 (26 days), OpenAI and Google on 2026-11-20 (16 days); the limit is 14 (`node scripts/check.mjs`).
- Tests on 2026-12-06: 128 tests, 124 pass, 4 fail, 571 seconds (`npm test`). The four expect a finding count and get one more, the stale table. Their names: "a model note with effort_start ultra", "a wrong cost_coord figure in the Tsunami example", "the gate names a wrong cost_coord figure in a scenario", "the gate names a wrong figure, a guardrail outside the vocabulary and a banned word in a brief".
- Installed copies: 4 copies, 0 files behind; the Claude Code copy lists `pricing/2026-11-27.json` as extra (`node scripts/install.mjs --harness all --check`).
- The introductory prices of `gemini-4-carbon` and `gemini-4-argon` ended on 2026-11-30 (changelog of 2026-11-20). Not checked.

## Work completed
- The assessment `docs/assessment-2026-12-06.md`, the Roles section of `AGENTS.md`, protocol section 1.4, the README link, and the superseded line in four older assessments. All in the commit that holds this file.

## Unresolved questions
- Decisions D21 to D25 (assessment section 6). Operator. M1 does not wait for them.
- Who wrote the table of 2026-11-27, and in which project. Operator.

## Exact next action
Run `node scripts/pricing-new.mjs`. Then read the three `source` pages, one sub-agent for each page, and fill the new table.

Then: give the four tests a fixed date (`--today`), so that a stale table cannot fail them. Run the gate and the tests. Add a changelog line. Commit, push, run `node scripts/install.mjs --harness all`, then `--check`. Update `docs/status.md` and the ledger.

## Cost projection
`claude-sonnet-5-5`, medium. The calculator refuses the table (exit 2), so there is no arithmetic projection. Estimate from the ledger's measured Sonnet rows (S6 2.34 USD on 72 calls, S7 2.48 USD on 48 calls): 1 to 3 USD.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M1 | 1 to 3 (estimate, not from the calculator) | 40 (estimate) | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
20 to 45 minutes of wall clock, of which the tests take about 10. Operator review: about 10 minutes.

## Session dispatch decision

Date: 2026-12-06. Decided by: claude-fable-5-2, effort high, in Claude Code (desktop app). Price table: `pricing/2026-11-20.json` (Anthropic figures 26 days old; the limit is 14).

The skill stopped at step 1.4.2. `node scripts/dispatch.mjs` refuses each model in the table (exit 2), so no verdict comes from arithmetic. The skill's default is: continue, same model, same effort. The staleness is recorded here.

The default does not apply to the work, because the operator stopped the work after the assessment. The class for M1 is not a price question: protocol section 2 gives a scoped change with a stated check to the Sonnet class at `medium`. Guardrail 8 holds: this session did not change its model or effort. After M1, each later stage gets a full record.

Measured for this session, with a table past its limit: 16 calls and 6.754 USD before the closing commit (`node scripts/session-cost.mjs 6e4112c4`). Context window 400,000 tokens, compaction at 92 percent, baseline 84,258 tokens (the usage tool).

### Cost of deciding
Not measured apart: the skill text was read as part of the assessment. No record was computed.
