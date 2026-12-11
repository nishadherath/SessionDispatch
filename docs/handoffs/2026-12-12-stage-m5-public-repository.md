---
stage: "Stage M5: the public repository (D22 and D23, option A for each)"
model: claude-sonnet-5-5
effort: high
status: built; the push and the workflow result are in the stage report
created: 2026-12-12
from: "the coordinating session of 2026-12-12 (claude-fable-5-2, high)"
---

# Stage M5: the public repository

The coordinating session starts this stage after Stage M2 is committed, because M2 changes `README.md`.

## Goal
Three results. First, the changelog is in `CHANGELOG.md`, and `AGENTS.md` non-negotiable 8 names that file (D22). Second, a workflow on GitHub runs the gate (exit 0 or 2 passes; exit 1 fails) and `npm test` on Windows, Linux and macOS for each push and pull request, and a weekly run opens one issue when the price table is stale (D23). Third, the first screen of `README.md` tells a reader who is not the operator what the skill does, how to install it and how to run the check, in 40 lines or fewer before the first heading of detail. Done when the gate exits 0, `npm test` has 0 failures on this computer, and the workflow run for your branch is green on the three systems, or each red job has a named cause that is not in your change.

## Decisions already made
- D22 A and D23 A (operator, 2026-12-12: "Yes, all five").
- The workflow uses no secret and no model. A test that needs a harness command line that the runner does not have must skip itself with a stated reason; it must not fail. The weekly run uses only the token that GitHub gives each workflow run, with the smallest permissions that the issue step needs.
- Any check in `scripts/check.mjs`, the installer or the hook file `.claude/helpers/operator-protocol.cjs` that reads the changelog from `README.md` moves to `CHANGELOG.md` in the same change, with its test.
- The outward step: a push of your stage branch to `origin`. The standing approval `approvals.push_origin` covers a push of a stage branch after a green gate and a clean commit. It is public at once. No force push, no pull request, no new remote, and do not push `main`. If the push is refused (a token without the right for workflow files is possible), do not look for another way: report the refusal.
- Read the result of the workflow run through the public REST interface of GitHub without a token, or report that it could not be read. There is no `gh` command here. Never print a token.
- No direct transport (protocol section 1.5): use no API key.
- You work in your own worktree and branch. Commit there with `TZ=UTC`. Do not merge. Do not change `docs/status.md` or `docs/dispatch/calibration.md`. Other pieces (M3, M4, M6) run at the same time: each gives its changelog line to the coordinating session, which adds the lines to `CHANGELOG.md` at the merge. Write your own line in your final message too.

## Files and links that matter
- `README.md` (the changelog list and the first screen), `AGENTS.md` (non-negotiable 8), `scripts/check.mjs` and `scripts/check.test.mjs`, `package.json` (`npm test`).
- `docs/assessment-2026-12-06.md` section 6: D22 and D23 in full.

## Verified facts
- On 2026-12-12 the repository has no `.github` folder (`ls .github`). `npm test` takes about 570 seconds on this computer.
- `scripts/check.mjs` has no line with the word "changelog" (a search on 2026-12-12). Check the other scripts.

## Work completed
- 2026-12-12, by `claude-sonnet-5-5` (`high`), branch `claude/stage-m5-public-repo-3fb24b`.
- `CHANGELOG.md` holds the 39 lines that `README.md` held, unchanged, and the M5 line on top. `README.md` links it. `AGENTS.md` non-negotiable 8 and `docs/tasks/price-refresh.md` name it. No script read the changelog from `README.md`; the gate has a new check (`checkChangelog`) and a test.
- `.github/workflows/ci.yml`: the gate (exit 0 or 2 passes) and `npm test` on Windows, Linux and macOS, and the gate on Node 20. `.github/workflows/price-table.yml`: each Monday, `scripts/price-alarm.mjs` opens one issue (or comments on the open one) when the gate exits 2. `scripts/price-alarm.test.mjs` and `scripts/ci.test.mjs` hold the tests. No secret, no model; actions pinned by commit.
- The first screen of `README.md`: 37 lines before the first detail heading.
- The baseline `npm test` before the edits: 172 tests, 0 failures. No test needs a tool that a clean runner lacks: the harness command lines are fakes, and the git tests set their own identity.

## Unresolved questions
- Does the stored credential permit a push of a workflow file? You find out at the push.

## Exact next action
Run `npm test` once in your worktree and note each test that needs a tool that a clean runner does not have.

When blocked: write five lines (what you tried, what you found, the options, your recommendation, what you need) in your final message and end the turn.

## Cost projection
From `node scripts/dispatch.mjs` on 2026-12-12, table `pricing/2026-12-06.json`, ttl `1h`: T 50 (estimate), F 3,000, O 1,500, B 88,413, R 55,000. The figure is for the operator.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M5 | 3.50 | 50 | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
60 to 100 minutes of wall clock: the local tests take about 10 minutes for each run, and a workflow run takes 10 to 20. Operator review: about 10 minutes.

## Session dispatch decision

Date: 2026-12-12. Decided by `claude-fable-5-2`, `high`, Claude Code desktop app. Table `pricing/2026-12-06.json` (6 days of 14). Formula 2026-11-11. Model note applied for the coordinator: `models/claude-fable-5-2.md`. This record covers the pieces M4, M5 and M6.

Inputs: W 400,000 and K 368,000 (measured); C0 240,000 (estimate from the usage tool's 214,152 two turns earlier); compacted yes; ttl `1h` (measured); T 140 for the three pieces together (estimate); F 3,000; O 2,000; B 88,413 (measured); R 50,000 and H 6,000 (file sizes; three handoffs); M 0; L 0; To 8 for each piece (the floor by count: the pieces have oracles). Task types: row 2 for each piece. Not design-heavy: each design decision is in the handoff. Outward step: a push of the M5 stage branch.

```
C_end = C0 + T * G = 940,000             (crosses = true)
cost_continue on claude-fable-5-2  = 39.96 USD
cost_fresh    on claude-sonnet-5-5 = 15.39 USD
Draft verdict: fresh, by cost, margin 24.57 USD (159.6 percent of the smaller; band 10).
```

**Verdict: fresh, by cost.** The plan has three parallel sessions, each in its own worktree and branch, because they share no file set after the changelog lines go to the coordinating session.

| Piece | Model | Effort | Oracle | Cost USD |
|---|---|---|---|---|
| M4 value report | `claude-sonnet-5-5` | `medium` | gate 0, tests 0 failures, the output file | 3.71 |
| M5 public repository | `claude-sonnet-5-5` | `high` (a public interface and an outward step) | gate 0, tests 0 failures, a green workflow run | 3.50 |
| M6 open defects | `claude-sonnet-5-5` | `medium` | gate 0, tests 0 failures, one test for each fix | 3.50 |

Pieces 10.71 USD; `cost_coord` 7.75 USD (To 8 for each of 3 pieces, this session, with one compaction ahead); handoffs 0.24 USD: 18.70 USD. With the operator as the starter of each piece: 10.95 USD. Time: the longest piece, 60 to 100 minutes, then the merges in series.

Guardrails: 1 holds. 2 does not apply to the pieces; the coordinating session will cross K, and its remaining work has oracles and is not design-heavy. 3: the M5 brief names the approval for its push. 4, 5: the table in force. 6: no acceptance session for these pieces; the coordinating session, three classes above the author, runs each oracle before a merge. 7: the record is under 4,000 tokens; about 10 minutes. 8: no change in this session.

Adversarial pass. The opposite verdict is one session for the three pieces in series: one first read in place of three saves about 2 x (B + R) x 4 USD for each million = 1.11 USD, and it removes two merges. But it takes about three times the wall clock, and the operator asked for the maximum concurrency. T could double: fresh at T 280 stays far below continue. The merges can conflict: the pieces keep out of the shared files, so the risk is in `README.md` between M5 and M6; the M6 brief leaves `README.md` to M5. The verdict does not change.

Cost of deciding: about 6,000 tokens of output for the three handoffs and this record, about 15,000 tokens read, about 10 minutes; priced at about 0.50 USD (self-estimate, table 2026-12-06).
