---
stage: "Stage M3: a price refresh that needs no person (D21, option C)"
model: claude-sonnet-5-5
effort: high
status: in-progress
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage M3: a price refresh that needs no person

This stage runs in its own worktree and branch, at the same time as other stages.

## Goal
Two parts keep the price table inside its limit without a manual step. Part A: one file with the full steps of a refresh, which a scheduled session can follow each 7 days without a question. Part B: one command, `node scripts/pricing-pull.mjs`, that copies the newest valid table from the public repository into the copy where it runs. Done when `node scripts/check.mjs` exits 0, `npm test` has 0 failures, and the proof in "Oracle" passes.

## Decisions already made
- D21, option C (operator, 2026-12-12: "Yes, all five"). The limit of 14 days does not change.
- No direct transport (protocol section 1.5): no API key from the environment, the project or the skill. The pull command reads public files only and sends no data of the operator.
- Part A is a document, not a scheduler: `docs/tasks/price-refresh.md`. It holds the steps of Stage M1 as standing instructions: `node scripts/pricing-new.mjs`, a live read of each family's `source` page, the figures with the read date, the gate, a changelog line, a commit with `TZ=UTC`, a push of `main` under `approvals.push_origin`, `node scripts/install.mjs --harness all`, then `--check`. It says what to do when a page cannot be read (keep the old figures and the old `fetched` date for that family, and report), and it never fills a figure from memory. The coordinating session makes the scheduled task in the desktop app after the acceptance; do not make one.
- Part B: standard library only (Node 20 `fetch`). It lists `pricing/` of the public repository through the unauthenticated GitHub contents interface, takes the newest `<date>.json` by name, checks it with the rules in `scripts/price-table.mjs` (the one owner of the table rules), and writes it only when it is valid and newer than the newest local table. It never overwrites a file, never deletes one, and exits with a different code for each of: written, already current, network failure, invalid table. `--repo <owner/name>` and `--from <folder or URL>` change the source; the tests use `--from` with a local folder, so no test needs the network. Paths through `path.join`.
- The installer copies the new script into each installed copy (`scripts/install.mjs` owns the file list). The message that the calculator and `check-pricing.mjs` print for a stale table names the pull command beside `pricing-new.mjs`.
- Do not change `SKILL.md`. Step 1.4.2 names the refresh step; write the sentence that you propose for it in your final message, and Stage N2 applies it with its other changes to the text.
- Update `pricing/README.md`. Do not change `README.md`, `docs/status.md` or `docs/dispatch/calibration.md`: write your changelog line in your final message, and the coordinating session adds it at the merge.
- You work in your own worktree and branch. Commit there with `TZ=UTC`. Do not push and do not merge. Do not run the installer against the copies of the operator: the coordinating session installs from `main` after the merge. The installer tests use their own folders.

## Files and links that matter
- `scripts/price-table.mjs`, `scripts/check-pricing.mjs`, `scripts/pricing-new.mjs` and their tests; `scripts/install.mjs` and `scripts/install.test.mjs`; `scripts/dispatch.mjs` (the exit 2 message).
- `pricing/README.md`: the refresh steps and the schema. `docs/handoffs/2026-12-06-stage-m1-price-refresh.md`: the refresh as Stage M1 did it.
- `docs/assessment-2026-12-06.md` section 6, D21.

## Verified facts
- Gate on 2026-12-12: exit 0, 144 files read, 0 findings (`node scripts/check.mjs`). The table `pricing/2026-12-06.json` is stale for three families from 2026-12-21.
- The public repository is `nishadherath/SessionDispatch` on GitHub (`git remote -v`).
- Stage M1 cost 0.934 USD on 20 calls for one manual refresh (the ledger).

## Work completed
- Build: `1648979`, `69ecaa8`, merged as `432efdd`.
- Acceptance: accepted with the fixes, `docs/acceptance-2026-12-12-stage-m3.md`; fixes `cbc41b5` and `0c00cd0` on `claude/stage-m3-acceptance-8fcb72`.

## Unresolved questions
- None for the operator.

## Oracle
1. `npm test` passes with new tests for the pull command: a newer valid table is written; an equal or older one is not; an invalid one is refused and nothing is written; a failed read gives its own exit code.
2. One live run on this computer: `node scripts/pricing-pull.mjs --dry-run` against the public repository reports the newest table there and exits with the "already current" code.
3. The gate exits 0, and a test shows that the installer copies the new script.

## Exact next action
Read `scripts/price-table.mjs` and `scripts/pricing-new.test.mjs`, then write the tests for the pull command before the command.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
From `node scripts/dispatch.mjs --json <inputs> --today 2026-12-12`, table `pricing/2026-12-06.json`, ttl `1h`, B 88,413. These figures are for the operator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M3 build (`claude-sonnet-5-5`, `high`; F 3,000, O 3,000, R 47,000) | 5.67 | 60 | 34 | 1.600 | `node scripts/session-cost.mjs <transcript>` |
| M3 acceptance (`claude-opus-5-5`, `high`; F 3,000, O 1,500, R 45,000) | 3.67 | 25 | 43 | 3.603 | `node scripts/session-cost.mjs e4c42a81-2f85-4610-9f33-9264ccc52d78.jsonl` (at the record; the last turns are not in it) |
| Coordinator (the coordinating session, To 10 for each piece) | 5.43 | 20 | pending | pending | `node scripts/session-cost.mjs 6e4112c4-62de-4f4d-b165-e249b7f8a8fa` |

## Time projection
Build: 45 to 90 minutes, of which the tests take about 10 for each run. Acceptance: 30 to 45 minutes. The chain is serial: 75 to 135 minutes. Operator review: about 10 minutes.

## Session dispatch decision

Date: 2026-12-12. Decided by: `claude-fable-5-2`, effort `high`, in Claude Code (desktop app). Price table: `pricing/2026-12-06.json` (6 days of 14). Formula 2026-11-11. Model note applied for the coordinator: `models/claude-fable-5-2.md`.

Inputs: W 400,000 and K 368,000 (measured); C0 214,152 (measured); compacted yes; ttl `1h` (measured); T 60 (estimate, range 40 to 120); F 3,000 (default); O 3,000 (a new module from a blank file); B 88,413 (measured); R 47,000 and H 2,500 (file sizes; estimate); M 0; L 0; To 10 for each piece. Task type: row 2, scoped module work with a stated test; `high` because the command is a public interface. Not design-heavy: the design is in "Decisions already made". Outward step: a push of `main`, standing approval.

```
C_end   = C0 + T * G = 574,152          (crosses = true)
cost_continue on claude-fable-5-2  = 18.54 USD
cost_fresh    on claude-sonnet-5-5 = 8.43 USD
Draft verdict: fresh, by cost, margin 10.11 USD (120.0 percent of the smaller; band 10).
```

**Verdict: fresh, by cost.** Plan: build on `claude-sonnet-5-5` at `high`, then acceptance on `claude-opus-5-5` at `high` in a fresh session (row 4: one class above the author). Serial. Pieces 9.34 USD, `cost_coord` 5.43 USD, handoff 0.10 USD: 14.87 USD. With the operator as the starter of each piece (To 0): 9.44 USD.

Guardrails: 1 holds (60 turns). 2 does not apply (not design-heavy). 3: the push has the standing approval and the brief names it; the scheduled task stays with the coordinating session. 4, 5: models from the table in force. 6: acceptance by Opus at `high`, fresh. 7: the record is under 4,000 tokens; the decision took about 10 minutes. 8: no change in this session.

Adversarial pass. The opposite verdict is to build here: this session knows the reasons for D21. But the work is two classes below this session, and continuing crosses K. T 120 (the top of the range): continue 40.55, fresh 15.72 USD; the verdict holds. The task type can hide a design choice (how to find the newest table on the remote); the brief decides it, so the piece stays row 2. The verdict does not change.

Cost of deciding: context at start about 205,000 and at end about 222,000 (self-estimate from the usage tool's 214,152 during the decision); about 4,000 tokens of output; about 10 minutes; priced at about 0.45 USD (table 2026-12-06, self-estimate).
