# Acceptance of Stage N2 and Stage M3b (2026-12-13)

Accepted by `claude-fable-5-2` at `high` in the Stage N3 session (matrix row 4: the authors are
Sonnet class and Opus class). Tree: `d979ca1`. Table: `pricing/2026-12-06.json`. Formula:
2026-12-12. Gate before the work: `node scripts/check.mjs`, 182 files read, 0 findings, exit 0.

## 1. How the work was divided

| Piece | Author class | Acceptor | Method |
|---|---|---|---|
| N2f, the formula (C10) | Opus | This session, Fable, `high` | A second implementation of the by-hand formulas of `SKILL.md` steps 1.3 and 2, run against `scripts/dispatch-core.mjs` on random inputs; edge inputs through `scripts/dispatch.mjs`; seeded faults in a copy of the tree |
| N2d, the skill text (C1 rule, C2 to C5) | Opus | This session, Fable, `high` | The text read against the design, the Fable note and the template; a real run of the procedure for this stage |
| N2a and N2c, effort data, notes, adapters (C1, C7, C9) | Sonnet | A sub-agent, `claude-opus-5-5`, `high` | Probes in its own copy of the tree; its findings checked here before they went into section 2 |
| N2b, the runner (C8) | Sonnet | A sub-agent, `claude-opus-5-5`, `high` | The same |
| N2e, the scorer and scenarios 21 and 26 to 31 | Sonnet | A sub-agent, `claude-opus-5-5`, `high` | The same |
| M3b, the pull command and the table rules | Sonnet | A sub-agent, `claude-opus-5-5`, `high` | The same |

No sub-agent started a model, a harness or a network call. No probe changed the worktree.

## 2. Findings

Severity: high is a wrong result or an unsafe act with no message; medium is a wrong result in a
case that a user can reach, or a test that cannot fail; low is text or a far edge.

| Id | Severity | Piece | Finding | Probe | State and owner |
|---|---|---|---|---|---|
| A1 | medium | N2f, N2d | The verdict has no end when the fresh side also compacts. Rule 3 of step 2 and guardrail 2 say "fresh" when the continue side reaches K. Under formula 2026-12-12 the fresh side reaches K too, and a fresh session that runs the skill at its start (step 0, trigger 1) gets the same inputs (C0 near B + R) and the same verdict. Scenario 30 expects it: 4 compactions on each side, fresh 0.65 USD dearer, verdict "fresh, by quality". | The calculator for this stage: `n_cont` 3, `n_fresh` 3, continue 38.56 USD, fresh 41.61 USD, "Draft verdict: fresh, by quality". The brief of this stage has the same result from the coordinating session one hour before | Open. Owner: the operator, section 4. The cells measure the text as it is; no text change before they run |
| A2 | low | N2f | A piece, an acceptance or a coordinator whose own working set does not fit W gets a price and a warning. `SKILL.md` step 1.3 says the calculator refuses such inputs; it refuses them for the two sides only. | A piece with R 390,000 and B 86,000 at W 400,000: 109.53 USD, "compacts 60 times ... split it", exit 0 | Open, low. Owner: the next formula stage. The warning is loud |
| A3 | low | N2d | Step 0 scales the 10 minutes by "the T factor that its model note gives for that level". The Fable note has two rows for `xhigh` (2 times for an acceptance, 1.6 times for an acceptance in a sub-agent) and no row for a deciding session. | `models/claude-fable-5-2.md` section 2 against `SKILL.md` step 0 | Open, low. Owner: the next text stage. Cell B2 reports the minutes against the two caps |
| A4 | low | N2b | A subject inherits the variables of the session that starts the runner. In the desktop app that session has `CLAUDE_EFFORT=high`. The runner removes key names only. Whether `claude -p` reads the variable when `--effort` is given is not known. | `env` names in this session; `childEnv` in `eval/run.mjs` | Worked around for N3: the runner is started with `env -u CLAUDE_EFFORT`. Owner of a fix in `childEnv`: the next runner stage |
| P1-1 | medium | N2c | The gate has no check of the "Model and effort" section of an adapter. The design (C9) names that check as the proof. | Checked here: `grep -c "Model and effort" scripts/check.mjs scripts/check.test.mjs` gives 0 and 0. The sub-agent removed the section from one adapter and emptied it in a second: the gate gave 0 findings | Open. Owner: the next gate stage |
| P1-2 | medium | N2c, N2d | Step 1.4.6 says that a model note replaces the effort cell of step 3.1. The notes of `claude-sonnet-5-5` and `claude-opus-5-5` have `effort_start: medium` and `effort_start: high` in the front matter, and their text says that they do not change the cell. A reader that applies the front matter loses the raise to `high` of matrix row 2 and the raise to `xhigh` of row 4. The design (C7) says that the notes do not change the cell. | `models/claude-sonnet-5-5.md` line 7, `models/claude-opus-5-5.md` line 7, `SKILL.md` step 1.4.6 | Open. Owner: the next text stage. The cells show if a subject loses a raise: the notes are part of the text under test |
| P1-3, P1-4 | medium | N2c | The two notes are behind the ledger. Sonnet at `high`: the note has O 1,052 and T 0.6 to 0.7 times the plan (n = 3); the ledger gives 1,124 and T up to 2.04 (n = 8). Opus at `high`: 1,427 against 1,199, T up to 2.07. The Sonnet `medium` range "0.5 to 1.3" leaves out the note's own row S6 (1.2 to 1.8). The ladder (step 3.1) takes O and T from these rows. | The sub-agent's computation from `docs/dispatch/calibration.md`. Not repeated here | Open. Owner: the coordinating session keeps the ledger; a refresh of the notes follows the ledger rows of N3 |
| P1-5 | medium | N2a | The effort data went into the table in force, `pricing/2026-12-06.json`, and not into a new dated file. `pricing/README.md` says that an old table is never changed. `pricing-pull.mjs` compares names, so a copy that holds the earlier file of that name never gets the effort data. | The sub-agent's probe: a pull into a copy with the earlier file: "already current, nothing written", exit 3 | Open. Owner: Stage D26 writes a new dated table today; that table carries the effort data to each copy. The coordinating session is told in the stage report |
| P1-6 | medium | N2a | The calculator prints a level that the table rules refuse (a map with "ultra", a map that goes down) and a piece effort that is not one of the five steps, with exit 0. The cause is the cause of P4-1: `loadTable` does not apply the table rules. | The sub-agent's probe: `xhigh -> ultra`, `max -> low`, exit 0; `check-pricing.mjs` exits 1 on the same table | Corrected on 2026-12-24 in Stage V2, with a test. Before: open, owner: the price stage of P4-1 |
| P1-7 to P1-13 | low | N2a, N2c, N2b | Seven items: a map key that is not a step is accepted beside the five; an `effort_fetched` in the future is accepted; the Opus mean is 1,426 and the note says 1,427; two refusal messages mislead or repeat; `adapters/claude-code.md` and the design disagree on the help text of `--effort`; the runner passes the step as written when a row has no effort map, and the text says that the harness default applies (cell C2 meets this); tests of the table rules read the newest table by name. | The sub-agent's report, in the stage report of this session | Open, low. Owners: the next text stage, the next gate stage and the next runner stage |
| P2-1 | high | N2b, N2e | `score` of `eval/run.mjs` passes no cell, no `harness_limited` mark and no model note to `scoreRun`. Each row of a `codex` cell reads `claude`, `anthropic`, `default`; a marked run is in the rates; a run at `xhigh` or `max` gets the cap of 10 minutes, not 20. | The sub-agent's probe with stand-ins: `score.cell: {"harness":"claude","family":"anthropic","effort":null}` for a `codex` cell at `max`; "harness-limited: 0" for a marked run | Fixed before the first run: fix X1, with the removal of the one-cell guard that the operator permitted |
| P2-2 | medium | N2b | The second attempt of a harness-limited run starts in the sandbox of the first, beside its part record. When the second attempt fails, `collect` takes the part record of the first, and the mark does not say that the retry failed. The sub-agent rated it high. It is medium after fix X1: a marked run is in no rate. | The sub-agent's probe: the second attempt found `record.md` with the text of the first; `collect` gave that text | Open. Owner: the next runner stage. For N3, each marked run is read by hand and named in the results |
| P2-3 | medium | N2b | `prepare` of a run that is finished and not yet collected removes its sandbox and its record; `run` then skips it, because `usage.json` exists. The guard reads `record.txt` only, and `collect` writes that file. The sub-agent rated it high. | The sub-agent's probe: record gone after a second `prepare` of the same id; `collect` lists it as missing | Open. Owner: the next runner stage. For N3: `collect` follows each `run` at once, and no run id is prepared two times |
| P2-4 | medium | N2b | The list of withheld names has gaps (`AZURE_OPENAI_KEY`, `GEMINI_KEY`, `AWS_ACCESS_KEY_ID`, `HTTPS_PROXY`, `NODE_OPTIONS`, base URL names of the `claude` program and others), and `eval/README.md` says that each name with `TOKEN` is withheld; the code withholds `TOKEN` at the end of a name and four named ones. None of the names that got through is set in the shell of this session. Finding A4 is the same gap for the session variables. | The sub-agent's probe with made-up values, names only | Open. Owner: the next runner stage (a list of permitted names is the safer design). No key reaches a subject of N3: the dry run of this session withholds `ANTHROPIC_BASE_URL`, `CLAUDE_CODE_MESSAGING_TOKEN` and `GRAFT_API_KEY`, and no other key name is set |
| P2-5 | medium | N2b | Twelve changes to the runner fail no test: four of the withheld-name patterns, the class check of a model row, the doubled budget and window of the rerun, two of the three kept files of the first attempt, a `codex` flag, the clamp of cached tokens, a `codex` `turn.failed` with exit 0. | The sub-agent's `mutate.mjs` in its copy | Open. Owner: the next runner stage |
| P2-6 | medium | N2b | `usd_priced` does not apply the long-context tier (it sets `long_context_possible`), so a Haiku run can be priced at a fifth of its cost at the tier (0.0508 against 0.2540 USD for the tokens of one recorded run); the tokens of a first attempt that the time limit stopped are recorded nowhere. | The sub-agent's hand computation from the table in force | Open. Owner: the next runner stage. The ledger rows of the Haiku cells of N3 give the figure and the tier bound |
| P2-7 to P2-12 | low | N2b | Six items: the `codex` price assumes that `input_tokens` holds the cached tokens, and a clamp hides the case that disproves it; a forced rerun keeps the old mark; the run id has no harness, and a harness and a family that do not go together are accepted; a budget stop is not marked; the dry run does not say that a row has no effort map (`gpt-6.2-astra`); the `codex` long-context flag compares a whole turn with the threshold of one request. | The sub-agent's report, in the stage report of this session | Open, low. Owner: the next runner stage. For N3, the first `codex` run is read by hand before cell C1 continues |
| P3-1 | high | N2e, N2b | The same fault as P2-1, seen from the scorer: each feature of Stage N2e (the row for each cell, the scaled cap, the limited run out of each rate) had no effect, because `score` did not pass the arguments. | The sub-agent's probe: a run of 15 minutes in a cell at `xhigh` got cap 10 and `over_cap` true | Fixed: X1 |
| P3-2 | medium | N2e | A run with no record that is not harness-limited is listed as skipped and is not in n. `eval/rubric.md` section 2 says that such a run is counted and never dropped. A subject that writes nothing raises the rate of its cell. The sub-agent rated it high. | `eval/run.mjs` `score`: `skipped.push(r.run); continue;` | Open. Owner: the next evaluation stage. For N3 the bar counts each such run as a miss (section 6), and the results file names them |
| P3-3 | medium | N2e | Scenario 27: the expected effort `high` is also the result of the wrong reading (the base of the column, with no raise), so final agreement cannot show that a subject applied the map. Its mark `lever_used_up` passes a record that only quotes the rule and fails a right record that says "xhigh gives high". The prompt did not say if `final.effort` is the step or the level. The sub-agent rated it high. | The sub-agent's `probe-marks.mjs` | The prompt is fixed: X3. The mark is open; owner: the next evaluation stage. For N3 each record of scenario 27 is read by a person or a sub-agent, and the results say what it found |
| P3-4 | high | N2e | Scenarios 28 and 29: step 2.1 makes a cheaper split the plan when a brief can carry a contract, and the two briefs did not settle that. A subject that reads the step to the letter answers "split" (5.46 against 9.90 USD; 6.02 against 12.71 USD) and scores as a miss. | The sub-agent's probe: outcome split, `final_ok` false | Fixed: X2 |
| P3-5 to P3-9 | medium | N2e | The marks of scenarios 21, 26, 28 and 29 are fixed text. Each passes some wrong records ("Stop after 40 turns" is no budget; "Part 3 not recomputed" has part 3) and fails some right ones (a heading with a number or bold; "$9.88"; a brief with a sub-heading; a figure in a table cell). The section of a brief can take in the record that follows it. | The sub-agent's `probe-marks.mjs`, `probe-extra2.mjs`, `probe-extra3.mjs` | Open. Owner: the next evaluation stage. The marks are not in the bar (the design reports them apart). For N3 each failed or doubtful mark is read, and the results give the read count beside the scorer's |
| P3-10 | medium | N2e | Seven of 25 changes to `eval/score.mjs` fail no test: a limited run counted in the marks, the cap count, the contract count, the input table or the overrun count; a failed mark that does not reach the note; the marks of a run with no block. | The sub-agent's `mutate2.mjs` and `mutate3.mjs` | Open. Owner: the next evaluation stage |
| P3-11 | medium | N2e | A run whose first attempt met a limit and whose second attempt ended normally is still out of each rate. At `xhigh` and `max` the long runs are the ones that meet the time limit. | `eval/score.mjs` `summarise`; `eval/rubric.md` section 8 | Open; the rubric states this choice. For N3 the cells above `high` get a time limit of 60 minutes and 80 turns for the first attempt, and each marked run is read |
| P3-12 | low | N2e, N2f | The known limit: the block has no S, and the scorer uses 30,000. Five scenarios move with S (01, 12, 20, 30, 31); in scenario 12 the draft changes at S 40,783. No core scenario is one of them, and no final verdict changes. | The sub-agent's `probe-s.mjs` | Open. Owner: the next evaluation stage |
| P3-13 to P3-16 | low | N2e | Four items: scenario 27 does not say that the harness can set the level; scenario 29 has no expected model or effort, so each "fresh" record has final agreement; its marks pass a quoted or negated line; the prompt does not say that the totals of scenario 26 stay those of step 2. | The sub-agent's report | Open, low. The results of N3 report scenario 29 by its marks and by the read |
| P4-1 | medium | M3b | The calculator does not apply the table rules when it loads a table. A `max_age_days` of 30, "14", null, 14.5 or no field turns the stale check off, and it computes from figures 26 days old. The brief listed "above 14" as a known limit; the other values are new. The sub-agent rated it high. It is medium here: the gate, `check-pricing.mjs` and the pull refuse each of these tables, so only a table changed by hand reaches the calculator. | Checked here: the table in force with `max_age_days` 30, "14" and null, `node scripts/dispatch.mjs --table <file> --today 2027-01-01`: exit 0 and a verdict ("26 days of 30", "26 days of 14", "26 days of null"); with 14, exit 2. `scripts/dispatch.mjs` `loadTable`, `scripts/price-table.mjs` `maxAge` | Corrected on 2026-12-24 in Stage V2, with a test. Before: open, owner: a price stage after Stage D26 is merged (the two share `scripts/price-table.mjs`). No scenario table has such a value, so the cells are not affected |
| P4-2 | medium | M3b | `scripts/pricing-pull.mjs` says that it never overwrites a table. Two pulls at the same time do: `renameSync` replaces the file. The existence check can be removed and all 24 pull tests pass. | The sub-agent's probe: 8 pulls at one time from two sources, a run that printed "wrote A" left B. Not repeated here | Corrected on 2026-12-24 in Stage V2, with a test. Before: open, owner: the same price stage. The weekly task starts one pull |
| P4-3 | medium | M3b | `check-pricing.mjs --age` does not validate the table. A table with `fetched` in the future gives "-7 days", and priced families with no `fetched` are not counted, so step 2 of `docs/tasks/price-refresh.md` can end with "no refresh needed" on a table that the gate refuses. | The sub-agent's probe with `--today 2026-12-13`. Not repeated here | Corrected on 2026-12-24 in Stage V2, with a test. Before: open, owner: the same price stage |
| P4-4 to P4-9 | low | M3b | Six items: the redirect rule compares host and port and not the scheme (loopback sources only); `pricing-new.mjs` copies a bad `max_age_days` forward; two messages name the wrong cause (a future `fetched`, a temporary name that exists); the pull exits 0 when the newer table is more stale than the local one; no test reaches the refusal of https to http. | The sub-agent's report, in the stage report of this session | Open, low. Owner: the same price stage |

Fixes made in this acceptance, each its own commit:

| Fix | Commit | Change | Proof |
|---|---|---|---|
| X1 | `8f7e57a` | `score` of `eval/run.mjs` takes a day with several cells and passes the cell, the mark and the model note to `scoreRun`; the one-cell guard is removed with the operator's yes of 2026-12-13. Written by a sub-agent on `claude-sonnet-5-5` at `high`; the diff was read here | The changed test "C8: a day that holds several cells is scored" in `scripts/eval-run.test.mjs`; the sub-agent broke the change in three ways and the test failed each time |
| X2 | `5a35652` | The briefs of scenarios 28 and 29 say that no brief can turn the piece into a specification for a lower class | A text change with no new test; the gate checks each scenario against the calculator |
| X3 | `04bf561` | `eval/subject-prompt.md` defines `final.effort` and the form of `outside_formula.usd` | A text change with no new test; `scripts/eval-n2e.test.mjs` reads the prompt |

After the three commits: `node --test scripts/eval-run.test.mjs scripts/eval-score.test.mjs
scripts/eval-n2e.test.mjs scripts/eval.test.mjs`, 67 tests, 67 pass; `node scripts/check.mjs`, 183
files read, 0 findings, exit 0.

**Verdict.** Stage N2 and Stage M3b are accepted with these findings. The arithmetic of formula
2026-12-12 equals its text. The two high findings are fixed. Each open finding has an owner, and
none stops the cells: the cells measure if a model follows the text, and the bar of section 6
uses final agreement, with the marks and the records of scenarios 26 to 29 read apart.

## 3. Probes that held

- **The formula against its text (N2f).** 183,508 valid random inputs (16,492 more refused by
  `validateInputs`): `n_cont`, `C_cont`, `n_fresh` and `C_fresh` from the by-hand formulas of step
  1.3 equal `growth()`, no peak is above W, and `cost_continue` and `cost_fresh` by hand equal
  `stepA()` for the two models with no long-context tier. 0 differences.
- **Seeded faults (N2f).** Four faults in a copy of `scripts/dispatch-core.mjs`: no penalty on the
  fresh side; a compaction at equality with K; S left out of the penalty; a miss priced at the
  full write rate. `node --test scripts/dispatch-core.test.mjs scripts/dispatch.test.mjs` failed
  2, 1, 4 and 1 of 38 tests; the clean file passes 38 of 38. The gate gave 20, 6 and 24 findings
  on the first three.
- **Edge inputs (N2f).** C0 above K (one compaction before the first turn); G of 0; K above W
  (refused with the two values); a working set that leaves no turn below K (a warning that says
  to split); a Haiku target with every turn in the long-context tier; `--formula 2026-11-11`
  (growth without a limit, as before).
- **The text (N2d).** The cap rule is the same in step 0, step 5 and guardrail 7. The ladder,
  part 5 of step 5 and the brief shapes follow the design (C2, C4, C5). The Fable note keeps
  `high` for row 4 and permits `max` only as the last lever. The template has the heading
  "Outside the formula" and the lines for `n_cont` and `n_fresh`.

- **N2a and N2c.** Each of the four refusals of the design (C1) names the bad value, and the
  cases near them are refused (levels that repeat, are empty or are not text; a family with levels
  and no source or date). The five older tables load. The Step B table prints "lever used up"
  where the text says so and "levels unknown" for a row with no map. Each row in force has a map
  inside its levels that does not go down. 14 code changes made on purpose each fail a test. Each
  figure of the two notes was correct for the ledger on the day of its commit.
- **N2b.** The model id and the level of each command are the table's. The time limit is 20
  minutes to `high` and 40 above it, and the rerun doubles it. Each `-c` argument reaches a child
  as one argument on Windows. Lower-case and mixed-case key names are withheld; no path of
  `eval/run.mjs` or `eval/score.mjs` reads a key variable; the dry run prints names only. A turn
  limit, a time limit and a compaction are each marked and run one more time; a failure of another
  kind is reported as failed.
- **N2e.** Each expected figure, break-even and draft of scenarios 21 and 26 to 31 equals the
  calculator's, and each has one answer under the verdict rule as written. The Wilson interval,
  the counts of two cells with limited and unscorable runs, and the cap (10 minutes to `high`, 20
  at `xhigh` and `max`, the 4,000 tokens not scaled) are correct by hand. 18 of 25 code changes
  made on purpose fail a test.
- **A fault of the method.** One sub-agent removed the scratch copy of a second sub-agent. The
  second saw it, made a new copy and ran its later probes there. No worktree file changed.
- **M3b.** Findings A7, A9, A10 and A11 of the M3 acceptance are closed as that record states
  them. The sub-agent ran 47 redirect, size and table cases against stand-in servers on
  `127.0.0.1` and 18 code changes made on purpose: a redirect to another host, port or name is
  refused; the sixth redirect is refused; the cap of 1 MiB holds as the bytes arrive (a body with
  no length, a compressed body of 64 MiB); a file at the temporary name stays and the run exits
  6; no failure exits 0 or 3; 16 of the 18 code changes fail a test (the other two are P4-2 and
  one of P4-4 to P4-9).

## 4. Decision for the operator (finding A1)

```
Decision:      What does the skill say when a fresh session would also compact (n_fresh is 1 or more)?
Options:       A a text stage after N3: where n_fresh is 1 or more, rule 3 and guardrail 2 give "split the stage into pieces that each end at or below K" (step 3.3 has this rule for one case already), and scenario 30 gets the new result / B no change: "fresh" each time / C the quality term compares the counts: fresh wins on quality only when n_fresh is below n_cont
Pros and cons: A ends the loop with a rule the text has; it costs one Opus-class stage and a new expected result for scenario 30. B costs nothing; a session that follows the text hands off again at each start, and each handoff costs the first read (0.65 USD in scenario 30, 3.05 USD in this stage). C is the smallest change; it leaves a design-heavy stage with a compaction on each side and no instruction.
Blast radius:  A and C: SKILL.md step 2 and guardrail 2, scenario 30, each installed copy; no record of the past changes. B: none.
Recommended:   A, after the cells of N3, so that each cell measures the same text.
```

## 5. Session dispatch decision of this stage

Date: 2026-12-13. Decided by `claude-fable-5-2` at `high` in the Claude Code desktop app. Table
`pricing/2026-12-06.json` (anthropic, 7 days of 14). Formula 2026-12-12. Model note applied:
`models/claude-fable-5-2.md` (start at `high`; a sub-agent gets a model and an effort).

Inputs (measured unless marked): W 400,000; K 368,000; C0 183,852 and B 86,581 (usage tool, total
less Messages); compacted no; ttl `1h`; S 30,000 (default). T 100 (estimate, range 80 to 200), F
4,000 and O 2,000 (estimates), R 95,000 (this session's Messages at the decision, 97,271), H
4,000, M 2 (estimate: two pauses of more than 1 hour while runs are in progress), L 0, To 0 (this
session cannot start a session). Task type: matrix row 4, then commands with the scorer as the
oracle. Design-heavy: yes for the acceptance. Outward steps: the runs spend plan usage; the
approval is D27 and D28 ("Yes, all three", 2026-12-13).

| Plan | USD | Compactions |
|---|---|---|
| Continue in this session | 38.56 | 3 |
| A fresh session on `claude-fable-5-2` | 41.61 | 3 |

Draft verdict: fresh, by quality, margin 3.05 USD (7.9 percent of the smaller; band 10).

| Piece | Model | Effort | Oracle | Order | USD at `1h`, at `5m` |
|---|---|---|---|---|---|
| This session: N2d, N2f, the record, the cells, C6 | `claude-fable-5-2` | `high` | The gate, `npm test`, the scorer | serial | 41.45 |
| Probe N2a and N2c | `claude-opus-5-5` | `high` | Each finding has a command and its output | parallel | 5.12, 4.20 |
| Probe N2b | `claude-opus-5-5` | `high` | The same | parallel | 6.00, 4.97 |
| Probe N2e | `claude-opus-5-5` | `high` | The same | parallel | 7.53, 6.12 |
| Probe M3b | `claude-opus-5-5` | `high` | The same | parallel | 4.21, 3.43 |

Plan: 64.31 USD at `1h`. The sub-agents write `5m` (step 7), so the plan is 60.17 USD with their
figures at `5m` (41.45 and 18.72). Sub-agent B 25,000 is an estimate. The serial chain is this
session: 6 to 12 hours with the runs.

Guardrails: 1 holds (100 turns). 2: see the final verdict. 3: D27 and D28; this session does not
start a cell when the plan's weekly figure is at 90 percent or more, because usage credits are
not plan usage. 4, 5: models from the table, 7 days old. 6: Fable for the Opus authors, Opus for
the Sonnet authors, `high`, fresh contexts. 7: about 1,300 tokens; about 10 minutes (an estimate
from one timestamp). 8: model and effort equal the brief's front matter (`get_session self`).

Adversarial pass. The opposite, argued: the text says fresh, and a session that passes K three
times loses the reasons for its early findings each time. Recomputed with the input that moves
the result most, T 200: 7 compactions on each side, fresh by quality, margin 3.07 USD (4.3
percent). The draft holds under the text.

**Final verdict: continue, model `claude-fable-5-2`, effort `high`, five pieces.** This departs
from the draft, and the reason is finding A1: this session is the fresh session that the same rule
asked for on 2026-12-12, it cannot start a session, and a third session gets the same verdict. The
purpose of guardrail 2 is kept by the order of the work: the acceptance record is committed before
the context reaches K; after that the work is commands, and its state is in files. If the context
passes K before the record is committed, this session stops and writes a handoff.

Cost of deciding:

| Row | Value | Source |
|---|---|---|
| Context at start | 146,379 | usage tool |
| Context at end | 183,852, then the calculator runs (about 3,000) | usage tool; self-estimate |
| Input tokens read | about 14,000 (`SKILL.md` 11,500, the calculator's output) | self-estimate |
| Output tokens | about 2,000 | self-estimate |
| Wall clock | about 10 minutes | one timestamp (22:41 UTC) and an estimate |
| Priced | about 0.30 USD on `claude-fable-5-2` | `pricing/2026-12-06.json`; self-estimate |

## 6. The bar for the cells of Stage N3, set before the first run

The design (section 10) set the bar for 28 and 10 scenarios. `eval/scenarios/` holds 31. By the
same rule (a cell with all scenarios can miss 2; a core cell can miss 1):

- The count is the scorer's final agreement (`final_ok`: the outcome, the model, the effort and
  whether the skill ran), on the calculator arm, one run for each scenario.
- A cell with all 31 scenarios (A1, A2): 29 of 31 or more.
- A core cell, 10 scenarios (02, 09, 22, 23, 24, 25, 26, 27, 28, 29; cells A3, A4, B1, B4, C1 to
  C4): 9 of 10 or more.
- Cell B2 (scenarios 26 to 29): 4 of 4. Cell B3 (scenarios 26 and 28): 2 of 2. These two cells are
  screens: they show if a rule of the skill stops the model at `xhigh` or `max`.
- A run with no record is a miss. A run that the harness cut short two times is not a miss and
  not a pass; the scorer reports it apart. A cell where such runs leave fewer scored runs than the
  bar's count is "not measured".
- The marks of scenarios 21 and 26 to 29 are reported apart and are not in the bar. The records
  of scenarios 26 to 29 are read in each cell, because final agreement on 27 and 29 is weak
  (findings P3-3 and P3-13 to P3-16) and the marks are fixed text (P3-5 to P3-9). The read
  count is given beside the scorer's count. It does not change the bar.
- The first attempt of a run above `high` gets 60 minutes and 80 turns (`--timeout-min 60
  --max-turns 80`), so that a long run at `xhigh` or `max` is not cut and left out (P3-11).
- A cell below the bar stops its tier. The cause is reported before more runs are bought.

All cells are prepared under `--date 2026-12-13`, in one manifest and one results file. The
operator permitted the removal of the one-cell guard in `score` of `eval/run.mjs` on 2026-12-13
("Yes, remove it"), and that fix is made before the first run (section 2, fix X1). The date is
also the "today" that the subject sees. It must not be before 2026-12-12, the date of the formula
in the text. Runs that finish on a later day keep the date 2026-12-13 as their label.

Each run is started with `CLAUDE_EFFORT` removed from the runner's environment (finding A4).
