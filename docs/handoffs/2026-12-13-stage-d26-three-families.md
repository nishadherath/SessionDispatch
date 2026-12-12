---
stage: "Stage D26: a live read of the three families without prices (deepseek, kimi, glm)"
model: claude-sonnet-5-5
effort: medium
status: done
created: 2026-12-13
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage D26: the three families without prices

## Goal
A new price table, `pricing/2026-12-13.json`, in which the families `deepseek`, `kimi` and `glm` have their figures and their reasoning levels from a live read of the vendor pages, and a report that lets the operator decide the class of each model. Done when the gate exits 0 in local time and with `TZ=UTC` on or after 2026-12-13 UTC, `npm test` has 0 failures, and your final message has one table for each family: the model id, each figure with the URL and the read date, the levels, the vendor's own words on the place of the model in its range, and the class that you propose with one sentence of reason.

## Decisions already made
- The operator decided D26 on 2026-12-13: option A, a live read of the three vendor pages, and a class for each model for the operator's yes (`docs/design-2026-12-12-capability.md`, section 11). This is the operator's yes for the live read that `AGENTS.md` non-negotiable 3 requires.
- Never write a figure from memory. Each figure comes from a page that you read in this stage. Start from the `source` URL of the family in `pricing/2026-12-06.json`; if the page moved, follow the vendor's own site and record the new URL as the `source`.
- Two reads that agree: read each family's page two times (two sub-agents, or two fetches at different times). Write a figure only when the two reads give the same number. Where they differ, or a page cannot be read, the figure stays null and your report gives the two values or the fault.
- Start the table with `node scripts/pricing-new.mjs`. It copies the table in force to today's file. Do not edit `pricing/2026-12-06.json`.
- In the new table you change only the three families: their `fetched` and `effort_fetched` dates, `effort_source`, the `source` if it moved, the model rows (the models that the page lists for use through an API today), each row's figures, and each row's `effort` field in the form that Stage N2a set (`levels`, `default`, `map`; `effort` can be null when the page does not give the levels). Do not change a figure, a date or a row of `anthropic`, `openai` or `google`.
- **The `class` of each new or filled row stays null.** The class is the operator's decision. Propose it in your report only. A row with figures and a null class is valid; check that with the validator before you go on, and if it is not valid, stop and report.
- Units: the table is in USD for each million tokens. If a vendor page gives another currency, do not convert: leave the figure null and give the page's figure and currency in your report. If a page gives a price for cache reads or cache writes, use it; where the vendor has no such price, follow what `pricing/README.md` says for that case.
- The file name is the local day, 2026-12-13. Tests with a fixed day can refuse a table that is dated after their day: where such a test fails, change the test as Stage N2c did for 2026-12-12 (`docs/handoffs/2026-12-12-stage-n2c-notes-adapters.md`), and name each test that you changed.
- No direct transport and no API key (protocol section 1.5). Read the pages with your web tools or with sub-agents that have them. If a page needs a login, stop for that family and report.
- You work in your own worktree and branch. Commit there by path with `TZ=UTC`. Do not push and do not merge. Do not change `README.md`, `CHANGELOG.md`, `docs/status.md`, `docs/dispatch/calibration.md`, `SKILL.md` or anything under `eval/` (Stage N3 runs at the same time and has `eval/`). Write your changelog line in your final message.

## Files and links that matter
- `pricing/2026-12-06.json` (the three families: `deepseek` and `glm` have no model row; `kimi` has four rows with null figures) and `pricing/README.md` (the rules of the table).
- `scripts/pricing-new.mjs`, `scripts/check-pricing.mjs`, `scripts/price-table.mjs` (the validation; a `max_age_days` above 14 is refused).
- `docs/tasks/price-refresh.md`: the standing steps of a refresh. This stage differs in one way: it may add rows and it fills nulls in three families.
- The sources in the table today: `https://api-docs.deepseek.com/quick_start/pricing`, `https://platform.moonshot.ai/docs/pricing`, `https://docs.z.ai/guides/overview/pricing`.

## Verified facts
- On 2026-12-13 `main` is on `origin` at the commit that holds this file; on the code commit `c33d9c6`: `npm test` 267 tests, 267 pass; `node scripts/check.mjs` exit 0.
- At 2026-12-12T22:35 UTC the local day was 2026-12-13. A table named 2026-12-13 is in the future for a UTC clock until 2026-12-13T00:00 UTC. The coordinating session pushes only after that time.
- Stage M1 (2026-12-06) did the same kind of read for three families with one sub-agent for each: 0.93 USD, Sonnet, `medium`.

## Work completed
- None for this stage.

## Unresolved questions
- The class of each model: for the operator, after your report.

## Exact next action
Run `node scripts/pricing-new.mjs`, then start the reads of the three pages.

Checklist:
1. The new table file from the script.
2. For each family: two reads, the figures that agree, the levels, the rows.
3. `node scripts/check-pricing.mjs` and `node scripts/check.mjs`, in local time and with `TZ=UTC`.
4. The tests with a fixed day, then one full `npm test` in the background.
5. One commit for the table and one for each test change.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
`node scripts/dispatch.mjs`, table `pricing/2026-12-06.json`, formula 2026-12-12. Inputs: T 30, F 3,000, O 1,500, R 40,000 and B 30,000 (estimates), M 1, ttl `5m` (a sub-agent): 1.71 USD for the piece. Stage M1 measured 0.93 USD for the same kind of work.

The projection is for the operator. It is not a limit for you. When the turns pass 2 times T, write one line with the cause and continue, unless an escalation trigger is true.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| D26 read | 1.71 | 30 | 60 | 1.409 | `node scripts/session-cost.mjs 6e4112c4-62de-4f4d-b165-e249b7f8a8fa`, the sub-agent's rows |

## Time projection
30 to 70 minutes of wall clock, with one full test run. Operator review: about 10 minutes (the classes).

## Session dispatch decision
Date: 2026-12-13. Decided by `claude-fable-5-2` at `high`; table `pricing/2026-12-06.json` (7 days of 14); formula 2026-12-12.

Inputs: W 400,000; K 368,000; C0 about 305,000 (estimate from the usage tool's last figure, 289,628); compacted yes; T 30, F 3,000, O 1,500, R 40,000, H 3,000, M 1, S 30,000, To 8.

| Plan | USD |
|---|---|
| Continue: the coordinating session does the read (1 compaction) | 7.60 |
| A Sonnet sub-agent (1.71) and this session as the coordinator (1.97) | 3.80 with the brief |

**Verdict: delegate, by cost**, margin 3.80 USD (100 percent of the smaller). Matrix row 1 and 2: a read with fixed rules and the validator as the oracle; Sonnet, because the piece also decides which rows a page lists; `medium`, as Stage M1. It runs in parallel with Stage N3: the two share no file.

Guardrails: 1 holds (30 turns). 2 does not apply. 3: no outward step in the piece; the live read has the operator's yes of D26. 4, 5: the model is from the table, 7 days old. 8: the sub-agent gets its model and effort at the start.

Adversarial pass. The opposite: three page reads are small, and the coordinating session could do them in ten turns. The answer: at a context of 305,000 tokens each turn here costs about 4 times a Sonnet turn, and the session would compact. The input that moves the result most is T: at 60 the piece is about 3.40 USD (an estimate by proportion) and the verdict holds.

Cost of deciding: one calculator run, about 1,700 tokens of output (self-estimate), about 6 minutes.
