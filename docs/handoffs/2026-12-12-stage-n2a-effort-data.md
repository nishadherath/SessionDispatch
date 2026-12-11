---
stage: "Stage N2a: the effort levels of each model as data in the price table (change C1)"
model: claude-sonnet-5-5
effort: high
status: ready
created: 2026-12-12
from: "Stage N1 (claude-fable-5-2, high)"
---

# Stage N2a: the effort levels as data

Start condition: Stage M3 is merged into `main`. M3 changes `scripts/price-table.mjs`,
`scripts/check.mjs`, `scripts/pricing-new.mjs` and the table. Two writers do not change the same
files.

## Goal
Each model row of the newest `pricing/<date>.json` has an `effort` field, and each family has
`effort_source` and `effort_fetched`. The validation, the gate and the calculator read the field.
The contract is section 6, change C1, of `docs/design-2026-12-12-capability.md`. Done when:
`node scripts/check.mjs` exits 0; `npm test` has 0 failures; each refusal in the contract has a
test that fails without the code; `node scripts/dispatch.mjs` with a piece on `gemini-4-carbon` at
`xhigh` prints the level `high` and "lever used up"; the work is committed by path.

## Decisions already made
- The data is in the price table, not in a note for each model (design, C1). Do not reopen.
- The field: `effort: { levels, default, map }` or null. `map` has the five keys `low`, `medium`,
  `high`, `xhigh`, `max`. For each `anthropic` row the map is the identity.
- `effort_fetched` has no maximum age. The price figures keep the 14-day rule.
- Vendor facts come from a live read of the vendor pages, with the URL and the date. Never from
  memory (`AGENTS.md`, non-negotiable 3). Section 4 of the design gives the values that one
  sub-agent read on 2026-12-12. They are the expected values, not the source: read the pages
  again, and report each difference.
- Where a page does not give the levels of a model, `effort` is null for that row. Do not guess.
- No direct transport: use no API key from the environment, the project or the skill.
- `SKILL.md` does not change in this piece. Piece N2d writes the rule that reads the data.
- Do not change `README.md`, `CHANGELOG.md`, `docs/status.md` or `docs/dispatch/calibration.md`.
  Give your changelog line in your report. Do not push; the coordinating session does it.

## Files and links that matter
- `docs/design-2026-12-12-capability.md`: sections 4 and 6 (C1).
- `pricing/README.md`; the newest `pricing/<date>.json`; `scripts/pricing-new.mjs` (it must copy
  the new fields into the file of a new day).
- `scripts/price-table.mjs` and `scripts/price-table.test.mjs`: the rules of the table.
- `scripts/check.mjs` (the table section) and `scripts/check.test.mjs`. Memory: run a seeded
  fault in a copy of the tree, not in the live tree.
- `scripts/dispatch.mjs` (the Step B table) and `scripts/dispatch.test.mjs`.
- The pages: `platform.claude.com/docs/en/build-with-claude/effort`,
  `developers.openai.com/api/docs/guides/reasoning` and the model pages,
  `aistudio.google.com/docs/thinking`.

## Verified facts
- Gate on 2026-12-12 at commit `95c62d2`: `node scripts/check.mjs` exits 0, 144 files read, 0
  findings. `node scripts/install.mjs --harness all --check`: 4 copies, 0 files behind.
- The table has 27 model rows: 5 `anthropic`, 7 `openai`, 11 `google`, 4 `kimi` (all null).
  `deepseek` and `glm` have no rows (a count of `pricing/2026-12-06.json`, 2026-12-12).
- Claude Code runs a level that the model does not have as the highest level below it, with no
  error (the Claude Code model configuration page, read 2026-12-12 by a sub-agent). So a wrong
  map can be silent in that harness: the monotone check and the tests are the protection.

## Work completed
- The design: `docs/design-2026-12-12-capability.md`, in the commit that holds this file.

## Unresolved questions
- D26 (operator): prices and classes for `deepseek`, `kimi` and `glm`. With a yes for option A,
  this piece also reads those three pages; with no answer, leave the rows as they are.
- The levels of `gpt-6.2-astra` and `gpt-6.2-sol` were not found on 2026-12-12. You: read the
  model pages; null if the pages do not say.

## Exact next action
Read section 6, C1, of the design. Then write the failing tests for the four refusals in
`scripts/price-table.test.mjs`.

When blocked: write the five lines (task, tried, evidence, hypothesis, decision) in your report
and stop.

## Cost projection
`claude-sonnet-5-5`, `high`, a fresh session (B 88,413, `1h`): T 55, F 3,300, O 1,000 (ledger rows
S7 and O6b), R 58,000 (file sizes, characters divided by 4). `node scripts/dispatch.mjs --json
<inputs> --today 2026-12-12`, table `pricing/2026-12-06.json`: 3.54 USD. The three page reads by
Haiku sub-agents are not in this figure (Stage M1: 0.93 USD for the whole refresh). These figures
are for the operator. They are not a limit for you.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| N2a | 3.54 | 55 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
20 to 45 minutes of wall clock. Operator review: about 5 minutes (the new fields of one family).

## Session dispatch decision

Date: 2026-12-12. Decided by: `claude-fable-5-2`, effort `high`, in Claude Code (desktop app).
Price table: `pricing/2026-12-06.json` (Anthropic read 2026-12-06, 6 days of 14). Formula
2026-11-11. Model note applied: `models/claude-fable-5-2.md`. This record is for the chain N2a to
N2f and N3; the handoffs of N2b and N2c point here.

### Inputs
| Input | Value | Source |
|---|---|---|
| W, K | 400,000; 368,000 | measured, the usage tool (92 percent) |
| C0 | 243,000 | the usage tool gave 241,066 at 20:41 UTC; the rest is an estimate |
| Compacted already | no | this session |
| ttl | `1h` | step 7, the desktop app (measured there); not measured in this transcript |
| T | 160 (range 80 to 200) | estimate: the three pieces that can start (55, 60, 45) |
| F, O | 3,000; 950 | estimate from ledger rows S6, S7, O6a, O6b |
| B | 88,413 | measured (the N1 handoff) |
| R, H | 58,000; 7,500 | file sizes, characters divided by 4; three handoffs |
| M, L | 0; 0 | no review pause is planned; the design is on disk |
| To, Fo, Oo | 12 for each piece; 3,000; 3,000 | the count of the coordinating session (start 1, note 1, verification 6, record 4) |
| Coordinator | another session on `claude-fable-5-2` | a child session cannot start sessions (the note, section 4) |
| Task type | rows 2 (N2a, N2b, N2c, N2e), 3 (N2d, N2f), 4 and 5 (N3); design-heavy: no for the pieces that start | step 3.1 |
| Outward steps | none in a piece; the coordinating session pushes `main` | standing approval `approvals.push_origin` |

### Step A
```
G       = F + O                   = 3,950
C_end   = C0 + T * G              = 875,000   (crosses = true)
cost_continue on claude-fable-5-2 = 35.31 USD (reads 17.888, writes 10.112, output 6.080, penalty 1.228)
cost_fresh on claude-sonnet-5-5   = 16.78 USD (handoff 0.300, first read 0.586, reads 7.399,
                                               writes 2.528, output 1.520, cost_coord 4.443)
Draft verdict: fresh, by cost, margin 18.53 USD (110.5 percent of the smaller; band 10).
```
The formula prices the 160 turns as one session (C_fresh 462,413, above W: finding 5 of the
design). The work is three sessions, so Step B has the correct figures.

### Step B
| Piece | Class, model | Effort | Oracle | Order | Cost USD |
|---|---|---|---|---|---|
| N2a effort data | sonnet, `claude-sonnet-5-5` | `high` (a storage format) | gate exit 0; `npm test` 0 failures | after M3 | 3.54 |
| N2b evaluation runner | sonnet, `claude-sonnet-5-5` | `high` (a format that the scorer reads) | gate; `npm test`; the dry run | after M6 | 3.79 |
| N2c notes and adapters | sonnet, `claude-sonnet-5-5` | `medium` | gate; each figure names its source | now | 2.41 |
| N2d skill text | opus, `claude-opus-5-5` | `high` | gate; `npm test`; copies current | after N2a | 9.82 |
| N2e scenarios and rubric | sonnet, `claude-sonnet-5-5` | `high` | `npm test`; the scorer on fixed records | after N2b, N2d | 3.23 |
| N2f formula | opus, `claude-opus-5-5` | `high` | the new example in the gate; `npm test` | after N2d, N2e | 14.21 |
| N3 acceptance and cells | fable, `claude-fable-5-2` | `high` (the note: `xhigh` gave no gain, row F10). At `medium`: not priced, the note has no row | the bar in the design, section 10 | after N2 | 22.76 |

Pieces: 59.76 USD. The evaluation cells of N3 are not in this figure (the design, section 10:
about 110 USD at list price, an estimate; decision D27). Coordinator: 26.75 USD for 7 pieces at To
12 on `claude-fable-5-2` (it crosses K one time). On `claude-sonnet-5-5` the same turns cost 8.15
USD. With cards that the operator starts: 0. Serial chain: N2a, N2d, N2e, N2f, N3: about 4 to 7
hours (an estimate). Operator review: about 30 minutes for N2, most of it for N2d.

### Guardrails
1 holds (45 turns or more for each piece). 2: the pieces that start are not design-heavy, and
this session has not compacted. 3: no piece has an outward step. 4 and 5: models from the table,
6 days old. 6: N3 accepts in a fresh session, one class above the Opus authors. 7: about 8 minutes
and a record under 4,000 tokens. 8: no change of model or effort in this session.

### Adversarial pass
1. The opposite verdict: continue here. This session holds the design, so it reads nothing again.
   But it is the Fable class for Sonnet work, and 160 turns cross K. Continue costs 2.1 times
   fresh.
2. The inputs: T is an estimate (the ledger has 41 to 72 calls for such pieces). To is the count
   of another session. R omits the persona and the protocol that each fresh session reads (about
   30,000 tokens more: about 0.12 USD on the first read of each Sonnet piece).
3. Recomputed: To 30: fresh 21.46, continue 35.31; fresh, by cost. T 80: fresh 9.79, continue
   15.74; fresh, by cost. To 30 and T 80: fresh 14.48, continue 15.74; inside the band, and fresh
   by quality because the stage crosses K.
4. The verdict does not change. It is fragile only where To is 30 and T is 80 together.

### Cost of deciding
| Row | Value | Source |
|---|---|---|
| Context at start | 241,066 | the usage tool, 20:41 UTC |
| Context at end | about 262,000 | self-estimate |
| Input tokens read | about 4,000 | three calculator outputs; self-estimate |
| Output tokens | about 9,000 | self-estimate; it includes the three handoffs. This record is about 1,700 tokens |
| Wall clock | about 8 minutes | the shell clock, 20:43 to 20:51 UTC |
| Priced | 4,000 at 16 USD and 9,000 at 40 USD for each million: 0.42 USD | table 2026-12-06; self-estimate |
