# Changelog

User-visible changes to SessionDispatch, newest first. One entry for each change: the date, the stage, what changed.

- 2026-12-26: Version 1.6.1 (`package.json`; the tag `v1.6.1`). The price table of 2026-12-26, in the two
  entries below. After this tag the gate refuses a tree with the older version: merge `main` into an
  open branch first.
- 2026-12-26: The row `gemini-4-argon` is removed from the price table of 2026-12-26 (the operator's decision).
  The Google page no longer lists the model. Google is now read in full, with the read date 2026-12-26,
  and no figure changed. The model that each class selects is unchanged.
- 2026-12-26: price table of 2026-12-26. Anthropic, OpenAI, DeepSeek, Kimi and GLM re-read live. No figure
  changed. Google keeps its read date of 2026-12-24: its page does not list `gemini-4-argon`, so the
  family was not read in full.
- 2026-12-24: Version 1.6.0 (`package.json`; the tag `v1.6.0`). The work since `v1.5.0`, in the entries
  below: decision D40, the model notes of Stage W1 and the price table of 2026-12-24. After this tag
  the gate refuses a tree with the older version: merge `main` into an open branch first.
- 2026-12-24: Price table of 2026-12-24. OpenAI and Google read live. Two models are new:
  `gpt-6.3-astra` (class `fable`, 8 / 40 USD) and `gemini-helium` (class `sonnet`, 1.5 / 7.5 USD).
  Each is now the model that its class selects in its family. No earlier figure changed. The notes
  of the table name the price changes that Google announces for 2027-01-01 and 2027-01-12.
- 2026-12-24: Stage W1, model notes for `claude-opus-5-6` and `claude-sonnet-5-6` (flag 2 of the
  prompt audit). At `high`, a build piece now uses the measured output per turn when both sides run
  on that model (1,604 on Opus from 7 pieces, 2,093 on Sonnet from 10). Sonnet at `medium` and
  reviews keep the default of 1,500: 2 pieces each are too few. The default in the skill does not move.
- 2026-12-24: Decision D40. Trigger 4 of the skill covers delegated work that writes files or takes
  more than 10 turns. A short sub-agent that only reads and answers does not call the skill. The
  pointer blocks of the adapters say the same: paste the new block where you pasted the old one.
- 2026-12-24: Version 1.5.0 (`package.json`; the tag `v1.5.0`). The work since `v1.4.0`: Stages T2,
  V1, V2 and V3, in the entries below. Acceptance: `docs/acceptance-2026-12-24-stage-v3.md`. After
  this tag the gate refuses a tree with the older version: merge `main` into an open branch first.
- 2026-12-24: Stage V3, the findings of its acceptance (V3J-4 to V3J-15). The commit check reads each
  heredoc end word and says when it cannot name the tree. The dispatch hook accepts the long spelling
  of a local path. The runner gives a run that crashed a clean sandbox and never collects its part
  record; `prepare` checks the text before it changes a sandbox; a run that never started is in no rate.
  A test that measured the clock now measures processor time.
- 2026-12-24: Stage V3, the text of the skill. `SKILL.md` is shorter and clearer after an audit
  against the latest models: when a model note's output figure applies, a stale price table gives
  `continue` and not a stop, the split has two pieces, step 3.1 is read before step 1.4, and the
  escalation format and the word list are in the text. An effort field that a program reads holds
  one word. The description starts with the words that trigger the skill. The older formulas moved
  to `templates/older-formulas.md`. Proof: `eval/results-2026-12-24-v3.md`.
- 2026-12-24: Stage V3, security (`docs/security-review-2026-12-24.md`). `install.mjs --seed` no
  longer copies this repository's push approval into a new project: look at `approvals` in each
  project that you seeded before. `--seed` and `--project` refuse a link that leaves the project,
  and `--seed --force` keeps a copy of each file that it changes. `pricing-pull.mjs` prints each
  change and stops for a new source host (exit 7, `--accept-host`). Price tables with an unknown key
  or an unsafe name are refused. The dispatch hook refuses a network path of another computer, and
  plan text is cleaned and limited. The weekly alarm trusts only its own issues.
- 2026-12-24: Stage V3, the evaluation runner and scorer (P2-2 to P2-6, P3-2). A second attempt
  starts in a clean sandbox, a record that is not collected is never removed, a subject gets only
  permitted environment names and narrow grants, long-context prices or their bounds are recorded,
  and a run with no record is a miss. The scorer accepts `cost_split` for one piece where the verdict
  is `pieces`, and reads S from the record.
- 2026-12-24: Stage V3, this project's own Claude Code set-up. New hooks: a reminder after a
  compaction and after a model change, instructions for the summary, and a check that refuses a
  `git commit` without `TZ=UTC` or with a red gate. Four sub-agent files in `.claude/agents/`. The
  gate checks the "Model and effort" section of each adapter, the word list, and the size of
  `docs/status.md` (16,000 bytes at most; older text is in `docs/status-archive.md`).
- 2026-12-24: Stage V2, the price rules (findings P4-1, P1-6, P4-2 and P4-3). The calculator refuses a
  price table that breaks a rule of the table (exit 1, each fault named); before, a `max_age_days` above
  14, or one that is not a whole number, turned the stale check off. It also refuses a piece whose
  effort is not one of the five steps. Two `pricing-pull.mjs` runs at one time no longer replace each
  other's table: the second gives exit 3. `check-pricing.mjs --age` gives exit 1 and the faults, not
  an age, for a table that is not valid.

- 2026-12-24: `session-cost.mjs`, `value-report.mjs`, `price-alarm.mjs` and `eval/run.mjs` now run
  when they are started through a symlink or a junction. Before, they exited 0 and did nothing.
  Run `node scripts/install.mjs` to update an installed copy.
- 2026-12-24: Stage T2, formula 2026-12-24 (findings F19 and F20). A piece keeps room below K for
  one more turn or for its handoff, whichever is larger. The coordinator's cache misses while it
  waits for pieces have a price: the new input `Mo` (`--Mo`), misses for each piece, default 1 at
  `5m` and 0 at `1h`. New worked example `examples/2026-12-24-sessiondispatch-stage-t1-again.md` and
  scenario 36. The calculator names a session or a piece that has less than its room. The six older
  formulas stay available with `--formula`. Fixed: a table with no 1-hour price gives exit 3 when a
  coordinator is priced, not a stack trace.

- 2026-12-22: Version 1.4.0 (`package.json`; the tag `v1.4.0`). The work since `v1.3.0`: the
  operator's standing orders, the plan checker, the Claude Code hook, formula 2026-12-22 with
  the verdict `pieces`, and the price tables of 2026-12-19 and 2026-12-22. Open findings (F19
  and F20) are in `docs/acceptance-2026-12-22-stage-u1.md`.

- 2026-12-22: Stage U1, the operator's standing orders. `SKILL.md` opens with a block that
  holds for the whole run: analyse as a panel of experts, the best result for the lowest
  cost, the fastest finish with nothing lost, reports and five-part decisions. A plan with a
  shorter chain is taken when it costs up to 2 times the cheapest plan. An explicit
  call of the skill always runs it. New run guide `templates/dispatch-run.md`.

- 2026-12-22: New `scripts/plan-check.mjs` and `templates/dispatch-plan.json`. A run with a
  delegated piece writes a plan file, and the checker refuses a requirement with no piece,
  two concurrent writers of one file, a circular dependency, and a piece with no oracle or
  save point. `--ready` lists what can start; `--progress` reads the commits.

- 2026-12-22: New `scripts/dispatch-hook.mjs` for Claude Code, installed with
  `node scripts/install.mjs --hook claude` and removed with `--unhook claude`. After
  `/session-dispatch` it refuses the start of an agent, a session or a workflow that names
  no valid, ready piece of a plan. `SESSION_DISPATCH_HOOK=off` switches it off.

- 2026-12-22: Formula 2026-12-22 (Stage T1, decision D30). Where the fresh side also reaches
  the compaction point, the verdict is `pieces`: split the stage into pieces that each end at
  or below it. The calculator prints `cost_pieces`. Scenarios 01, 12 and 30 have new results,
  and `examples/2026-12-22-sessiondispatch-stage-t1.md` is the worked example.

- 2026-12-22: Three text items of Stage T1. A model note's `effort_start` never cancels a
  raise (step 1.4.6); the range printed beside a default is a stress test and not a stated
  range (step 5 part 4); the Fable note names the time factor for a decision at `xhigh`.

- 2026-12-22: Price table of 2026-12-22. It adds `claude-opus-5-6` and `claude-sonnet-5-6`,
  which are now the models of their classes. The anthropic and google families were re-read
  live on that day.

- 2026-12-22: The tests take their day and their models from the newest price table, so a
  price refresh no longer breaks them. Evaluation scenarios 32 to 35 test the standing orders.

- 2026-12-19: Price table of 2026-12-19. Families re-read live on that day: anthropic,
  openai, deepseek, kimi and glm. No figure changed. The google family keeps its figures
  and its `fetched` date of 2026-12-06: its page no longer shows `gemini-4-argon`, so the
  family was not read in full (its other ten rows equal the page), and it goes stale on
  2026-12-21.

- 2026-12-19: New guide `docs/optimisation-2026-12-19.md` in ASD-STE100. It explains the
  skills and Claude Code features that cut cost and raise quality for this project, with
  the baseline measured on that day, and a plan of ten stages (Q1 to Q10) and three
  decisions (D31 to D33). No change to `SKILL.md`, the scripts or the price table.

- 2026-12-13: Version 1.3.0 (`package.json`; the tag `v1.3.0`). The work
  since `v1.2.1`: formula 2026-12-12 (each compaction priced on each side),
  the effort data and the level map, the rules for the top class and the
  reasoning levels (design changes C1 to C10), the price automation, the
  table of 2026-12-13 with six vendor families, and the proof by evaluation
  of Stage N3. Open findings are in `docs/acceptance-2026-12-13-stage-n2.md`.

- 2026-12-13: Stage N3, the proof by evaluation (`eval/results-2026-12-13.md`).
  Nine cells, 118 runs, formula 2026-12-12, calculator arm, one run for each
  scenario. Pass: Sonnet at `medium` (30 of 31) and `low` (10 of 10), Opus at
  `high` (10 of 10), Fable at `high` (10 of 10), `xhigh` (4 of 4) and `max`
  (2 of 2), and through Codex the Fable-class model at `high` (10 of 10).
  Below the bar: Haiku at `medium` (26 of 31) and through Codex the
  Sonnet-class model at `medium` (7 of 10; 9 of 10 by hand). The class floor
  paragraph of `SKILL.md` has these figures (design change C6). Not run:
  Haiku at `low`, and the Antigravity cells.

- 2026-12-13: Stage N3, the acceptance of Stage N2 and Stage M3b
  (`docs/acceptance-2026-12-13-stage-n2.md`): accepted with 53 findings; the
  3 high ones are fixed. `eval/run.mjs` `score` now scores a day that holds
  several cells and gives the scorer each run's cell, its harness-limited
  mark and its model note (the operator permitted the removal of the
  one-cell guard). The briefs of scenarios 28 and 29 say that the split is
  not an option. The subject prompt defines `final.effort` and the form of
  `outside_formula.usd`. On Windows the Codex adapter of the runner names
  the Windows sandbox, so a subject can run the calculator.

- 2026-12-13: Decision D29. The 17 models of deepseek, kimi and glm in
  the table of 2026-12-13 have a class: the vendor's flagship models are
  `opus`; the flash models and the others are `sonnet`; none is `haiku` or
  `fable`. Each class is the operator's decision from the vendor's words
  and the prices, not a measurement, and each row's note says so. The
  table has no incomplete entry. In deepseek and glm, work of the haiku
  and sonnet classes goes to the flash model (`deepseek-flash`,
  `glm-5.3-flash`), the first sonnet row of its family.

- 2026-12-13: Stage D26 (decision D26, option A). The price table of
  2026-12-13 has figures and reasoning levels for deepseek (2 models), kimi
  (6) and glm (9), from a live read of the vendor pages with two reads that
  agree. The class of each of the 17 rows is null until the operator
  decides it. The Kimi source moved to `platform.kimi.ai`. Four test files
  use the fixed day 2026-12-13.

- 2026-12-12: Stage N2f (design change C10). Formula 2026-12-12 is in force:
  each session is priced turn by turn, compacts before a turn that would end
  above K, goes back to B + S + R, grows again, and pays the compaction
  penalty one time for each compaction. The fresh side, a coordinator, an
  acceptance session and each piece pay it too. New input S, the context
  that stays after a compaction (default 30,000 tokens, measured in the
  Claude Code desktop app). New worked example
  `examples/2026-12-12-sessiondispatch-stage-n2f.md`; new scenarios 30 and
  31; scenarios 01, 12 and 20 use the new formula. The four older formula
  dates give their old figures. `SKILL.md` step 3.1 has the rule of change
  C1 (write the level of the model from `effort.map`), and step 7 says that
  a desktop session starts a fresh session with its model and effort set.

- 2026-12-12: Stage M3b (findings A7, A9, A10 and A11 of the M3 acceptance).
  The table rules refuse a `max_age_days` above 14; a value from 1 to 14 stays
  valid. The pull follows a redirect only to the same host, refuses a body
  above 1 MiB before it reads it, and removes its temporary file only when
  it made it. `node scripts/check-pricing.mjs --age` prints the age in days
  of the oldest priced family, and step 2 of the refresh task compares that
  number with 7.

- 2026-12-12: Stage N2e. Evaluation scenarios 26 to 29 and a new result for
  scenario 21 (the proofs of C4, C1, C2, C5 and C3). The scorer groups the
  runs by cell, counts harness-limited runs apart, scales the decision cap
  with the effort and scores fixed marks in the record. The runner still
  refuses to score a day that holds more than one cell.

- 2026-12-12: Stage N2d (design changes C2 to C6). `SKILL.md` gets one ladder
  after a failure on reasoning (effort up or class up, whichever is cheaper,
  then `max`, then the operator). Past the cap, the adversarial pass keeps
  its two reasoning parts, and the 10 minutes scale above `high`. The record
  has a place for a cost outside the formula. Each brief has the shape for
  the class that receives it. The class floor paragraph says only what is
  measured. Step 1.4.2 names `pricing-pull.mjs` before `pricing-new.mjs`.

- 2026-12-12: Stage N2c (design changes C7 and C9). Model notes for
  `claude-sonnet-5-5` and `claude-opus-5-5` give the step 1.2 inputs by
  effort from the ledger. Each adapter has a "Model and effort" section
  that names the flags of its harness, the version and the date, or says
  "not verified".

- 2026-12-12: Stage N2b (design change C8). The evaluation runner takes
  the four classes, `--efforts`, `--family` and a `codex` harness
  (`--harness`). It prints its commands with `--dry-run`, marks and
  reruns a run that the harness limited, and passes no API key to a
  subject.

- 2026-12-12: Stage N2a (design change C1). The price table holds the
  reasoning levels of each model (`effort`: the levels, the default and
  a map from the five steps of the skill), with validation, a gate check
  and a calculator column that prints the model's level and "lever used
  up".

- 2026-12-12: Acceptance of Stage M3 (`docs/acceptance-2026-12-12-stage-m3.md`).
  `node scripts/pricing-pull.mjs` holds a table that is dated after the
  local day, refuses a table with a byte order mark (exit 5), and gives
  exit 6 for a write fault. `docs/tasks/price-refresh.md` pushes one
  commit only, needs two reads that agree for a changed figure, and
  changes only figures and `fetched` dates.

- 2026-12-12: Stage M5 (D22, D23). The changelog moves from `README.md` to this file, and `AGENTS.md` non-negotiable 8 names it (the gate checks both). `.github/workflows/ci.yml` runs the gate (exit 0 or 2 passes) and `npm test` on Windows, Linux and macOS for each push and pull request. `.github/workflows/price-table.yml` runs `scripts/price-alarm.mjs` each Monday and opens one issue, titled "Price table is stale", when the table is past `max_age_days`; it comments on that issue while it stays open. No secret and no model; the weekly run holds `issues: write` and nothing else. The first screen of `README.md` now says what the skill does, how to install it and how to run the check.

- 2026-12-12: Stage M6. Seven low defects are closed, each with a test:
  F8-5 (1-hour cache writes are priced at the 1-hour figure in the
  evaluation), F10-4 (the run manifest hashes `models/`), F10-5 (five edge
  cases of `checkModels`), F10-7 (the four adapters name `models/` and
  `scripts/`), the two harness faults of Stage F5, the version in
  `package.json` (now 1.2.1; the gate finds a version behind the newest
  tag), and the drift of `eval/README.md` (the gate checks it now).

- 2026-12-12: Stage M4. `scripts/value-report.mjs` and
  `docs/dispatch/value-report-2026-12-12.md`: the script counts the
  dispatch decisions, their verdicts, their margins and the cost of
  deciding, and the projected and measured cost of each stage in the
  ledger.

- 2026-12-12: Stage M3 (decision D21, option C). Price refresh with no
  manual step. `node scripts/pricing-pull.mjs` copies the newest valid
  table from the public repository into the copy where it runs (exit 0
  written, 3 already current, 4 source unreadable, 5 invalid table).
  `docs/tasks/price-refresh.md` holds the steps of a refresh that a
  scheduled session follows each 7 days. The messages for a stale table
  name the pull command.

- 2026-12-12: Stage N1. The capability design,
  `docs/design-2026-12-12-capability.md`: where the skill limits a model
  for each class, vendor family and reasoning level, ten changes that
  remove the limits, and the pieces of the build and the proof. No change
  to `SKILL.md` yet.

- 2026-12-12: Stage M2. `docs/status.md` keeps the current update and the
  work still to do; the older updates, old Done rows, the history of the
  earlier chains and decisions D8 to D20 are in `docs/status-archive.md`.
  Protocol section 5 gives the measured context window (400,000 tokens)
  and compaction point (92 percent) in place of 1,000,000 and 97. No
  change to `SKILL.md`.

- 2026-12-12: The order of the improvements by value for cost,
  `docs/assessment-2026-12-12.md`, in ASD-STE100. It supersedes section 5
  of the analysis of 2026-12-06. Three stages are new (N1, N2, N3): they
  answer the operator's instruction that the skill must not limit the
  model for each class, vendor family and reasoning level (protocol
  section 1.5). No stage uses an API key. No change to `SKILL.md`.

- 2026-12-06: Price table refresh (`pricing/2026-12-06.json`), Stage M1.
  Anthropic, OpenAI and Google were read live, one sub-agent for each page
  (`fetched: 2026-12-06`). The Anthropic and OpenAI figures are unchanged
  and the Anthropic figures equal the installed-only table of 2026-11-27.
  Google: `gemini-4-carbon` and `gemini-4-argon` are now 4 / 20 / 0.20
  (the introductory prices ended 2026-11-30); `gemini-4-argon` is deprecated;
  `gemini-2.5-pro` and `gemini-2.5-flash` are removed because the page no
  longer lists them. Four tests that expect a finding count now run the gate
  with `--today 2026-12-06`, so a stale table cannot fail them. No change to
  `SKILL.md`.

- 2026-12-06: Analysis of the full project, `docs/assessment-2026-12-06.md`,
  in ASD-STE100. It supersedes the four earlier assessments. It finds the
  price table stale from 2026-11-25, four tests that depend on the date
  and an installed-only table, and it proposes eight stages (M1 to M8)
  and five decisions (D21 to D25). `AGENTS.md` gains a Roles section:
  the session is product manager, chief architect, lead developer and
  primary maintainer (protocol section 1.4). No change to `SKILL.md`,
  the scripts or the price tables.

- 2026-11-21: History rewritten after the repository became public. A
  scan found no credential or email address. Four kinds of local detail
  were removed from every commit and tag at the operator's decision: the
  account name in paths (now `<user>`), the local projects folder (now
  `<projects>`), connector names in seven run results, and time zone,
  version and credential store details. Commit and tag dates are in UTC.
  Every commit id changed; a clone made before this date must be made
  again. No change to `SKILL.md`, the templates or the price tables.

- 2026-11-20: Price table refresh (`pricing/2026-11-20.json`) and release
  v1.2.1. Added 13 Google Gemini models from the live Gemini Developer API
  pricing page (`fetched: 2026-11-20`; implicit caching, so `cache_write`
  equals `input` and `cache_write_1h` is omitted; primary picks `fable`
  `gemini-4-carbon`, `opus` `gemini-4-neon`, `sonnet` `gemini-4-hydrogen`,
  `haiku` `gemini-3.5-flash-lite`; introductory rates for Carbon and Argon
  expire 2026-11-30). Refreshed `families.openai` (`fetched: 2026-11-20`),
  verifying all five earlier GPT-6 rows unchanged and adding `gpt-6.2-astra`
  (`fable`) and `gpt-6.2-sol` (`opus`). Updated
  `adapters/gemini-cli-antigravity.md`, pinned historical 2026-11-10 tests
  in `scripts/dispatch.test.mjs` and `scripts/price-table.test.mjs`, and
  synced all four installed harness copies.
- 2026-11-12: Stage F10, the acceptance of Stage S7 and the paired check
  (`docs/acceptance-2026-11-12-f10.md`): eleven claims accepted, none
  rejected. Two sub-agents on `claude-fable-5-2`, one at `high` and one at
  `xhigh`, accepted S7 on identical copies with six seeded faults: each
  found six of six, so the note's cap at `high` stays (threshold P1). The
  arm at `xhigh` cost 1.63 times the arm at `high` (8.77 against 5.37 USD)
  and found four low defects in code that the other did not; one pair is
  weak evidence. The note's table and the ledger hold a row for each arm.
  The mini-evaluation (`eval/results-2026-11-12.md`): scenario 25 states
  effort `high` in 2 of 2 runs, and scenarios 09 and 02 keep their
  expected model and effort with the note in the sandbox. Two new tests
  hold the note's size rule at its boundary and an installed-only note in
  `--check`. `eval/README.md` now describes scenario 25. Released as
  v1.2.0 (D18, the operator's yes of 2026-11-12).
- 2026-11-12: Stage S7, the model note for `claude-fable-5-2` (D17 option C;
  plan `docs/assessment-2026-11-12.md`). `models/claude-fable-5-2.md` holds
  this model's facts: effort starts at `high` and goes above it only on a
  measurement, the output and turn inputs by effort from the ledger, the
  price of an effort change (`effort_switch: kept` in the desktop app) and
  six rules for a brief. `SKILL.md` gains two sentences: a line in the file
  list and step 1.4 item 6, which tells a reader to look for a note for the
  current, piece and coordinator models. No note, no change. The template
  gains a Model note row; protocol section 2 gains one clause. The gate
  checks each note (`checkModels`: name, model in the table, date, https
  sources, effort values, two headings, 5,000 characters), the installer
  ships `models/`, the evaluation sandbox carries it, and scenario 25
  tests that a subject on this model states `high` where matrix row 4
  says `xhigh`. The formula, the calculator and the other 24 scenarios do
  not change. Stage F10 accepts the work and runs the paired check.
- 2026-11-10: Stage F8, the acceptance of Stage O6 and of formula
  2026-11-11 (`docs/acceptance-2026-11-10-f8.md`): 23 claims accepted,
  none rejected. The 24-scenario rerun on the Sonnet subject
  (`eval/results-2026-11-10.md`, calculator arm, one run each) met its
  three thresholds: final agreement 24 of 24, scenarios 22 to 24 right
  with To, the coordinator and `ttl` as expected, and no miss on To and
  `ttl` in scenarios 01 to 21. The class floor in `SKILL.md` states those
  figures in place of the sentence that said the two terms were
  unscored. One figure in the new example is corrected (40.61 USD, not
  40.62). For the evaluation: a calculator-arm sandbox now carries
  `price-table.mjs` and moves each family's `fetched` date with the
  table; without the first no subject could run the calculator.
- 2026-11-10: Stage O6, formula 2026-11-11 (D15 option A, D14 option
  A-now). Every cache write is priced at the lifetime the harness writes:
  the new input `ttl` (`5m` or `1h`, `--ttl` on the calculator, a row in
  the Inputs table) picks the row's `cache_write` or `cache_write_1h`; a
  row without the 1-hour figure is a null price under `1h`. The Claude
  Code desktop app writes 1-hour entries (measured), so its projections
  rise by about 10 to 20 percent. A coordinator the plan names is another
  session, the current model included (`--coordinator this` is this
  session). `pricing/2026-11-10.json` gains `cache_write_1h`, the
  `claude-fable-5-1` row again and `max_age_days` 14; staleness counts
  from each family's `fetched` date, in one module
  (`scripts/price-table.mjs`) that the gate, `check-pricing.mjs`, the
  calculator and the scorer share. The pricer prices 1-hour writes at
  their figure, and the ledger's rows are re-priced at it. The
  evaluation's result block carries `To`, `Fo`, `Oo`, `coordinator` and
  `ttl`, the scorer recomputes under the formula in force, and scenario 24
  is one where the lifetime decides. New worked example
  `examples/2026-11-10-sessiondispatch-stage-o6.md`. Formulas 2026-11-10,
  2026-10-29 and 2026-10-27 reproduce their records.
- 2026-11-10: Stage F7, acceptance and release of v1.1.0. O5, S6 and the
  pricing work of `5ceeb74` are accepted (`docs/acceptance-2026-11-10-f7.md`:
  21 claims, none rejected, 13 findings handed on, decisions D14 and D15)
  and the installed copies refreshed. The skill text is unchanged by this
  stage. Recorded here because `5ceeb74` carried no line for it: the table
  in force is `pricing/2026-11-10.json`, in which `claude-fable-5-2`
  replaces `claude-fable-5-1` as the fable-class model, at that row's
  prices; a session on Fable 5.1 has no row there (the table's note says
  what to do).
- 2026-11-10: Stage S6, the calibration loop. `scripts/session-cost.mjs`
  prices a Claude Code transcript (a path, or a session id under
  `~/.claude/projects/`) with the table in force or `--table`: calls counted
  once per message id, context at the last call, cache write and output per
  call, cost per model, sub-agent transcripts listed apart, `--json`. The
  cost projection in `templates/handoff.md` and `docs/handoffs/README.md`
  gains the Measured columns. `docs/dispatch/calibration.md` is the ledger,
  seeded with the five Tsunami rows, O1, F1 and O5, and the gate checks its
  header. `SKILL.md` step 1.2 states a sample size on each default and moves
  none. Formula 2026-11-10 is unchanged.
- 2026-11-10: Stage O5, the coordinator term (D12 option A'). Formula
  2026-11-10 adds `cost_coord`: To coordinating turns per piece, priced at
  the coordinator's model (this session from C0 + H, or a fresh session
  from B + H), on the fresh side (1 piece), the split (2) and the Step B
  plan (every piece); T* adds it to the fresh plan's fixed cost. `SKILL.md`
  steps 1.2, 2, 2.1, 3.1 (a Sonnet row for coordinating a chain), 3.2
  (rule 7: the briefing session proposes the chain and ends) and 3.3, and
  the class floor's sentence that the term is unscored. The calculator
  takes `--To`, `--coordinator`, `--Fo` and `--Oo` and prints the term
  per plan beside the same turns on the sonnet model; the gate recomputes
  it in examples and scenarios. New example from the Tsunami dispatch of
  2026-11-02 (a Fable coordinator at To 30 prices 42.35 USD, about 56
  measured); scenarios 22 and 23. Formulas 2026-10-29 and 2026-10-27 kept;
  scenarios 01 to 21 unchanged.
- 2026-11-04: add the operator-confirmed Codex model classes and OpenAI API
  pricing, including long-context rates, to the portable price table.

- 2026-11-02: assessment of the Tsunami coordinating session's report on the
  cost of coordinating a dispatched chain, `docs/assessment-2026-11-02.md`.
  The measured figures checked (orchestration about 56 USD against 5.3
  projected; pieces 25.49 against 33.4), the report's one-tenth corrected
  to about one quarter, and a term To with a coordinator rule and a
  calibration loop proposed as stages O5, S6 and F7; D12 waits on the
  operator. The skill is unchanged.
- 2026-10-30: v1.0.0, the first release tag (Stage R1,
  `docs/handoffs/2026-10-30-stage-r1-release.md`). The skill at its
  measured class position, the evaluation harness and runner, the adapters
  verified or marked on the operator's machine. The tagged commit records
  the operator's last two decisions: variant C closed (D10) and the Haiku
  rerun declined (D11). The merged Stage S1 worktree and branch are removed
  after the tag is pushed.
- 2026-10-30: Stage S3, adapters verified on the operator's machine. One session
  per harness given scenario 03 by hand wrote a record in the skill shape:
  Claude Code, Codex, Z-Code, OpenCode, Cline, Antigravity and DeepSeek;
  Kimi Code is not installed; Gemini CLI deferred. Each adapter carries a
  dated line. New `docs/installing.md` (ASD-STE100 style install guide)
  and a quick-start in the Install section.
- 2026-10-30: Stage F5, the closing assessment on H3
  (`docs/assessment-2026-10-30-f5.md`). Sonnet threshold met (21 of 21);
  Haiku not met (13 of 21), ruled the subject's record formatting and the
  harness (a 200,000-token window the CLI applied to `claude-haiku-5-5`,
  and a calculator grant that refused every Haiku command form), not the
  procedure or the contract. D10 ruled A (variant C closed); D11 raised
  (a Haiku rerun, recommended declined). The class floor in `SKILL.md`
  gained two measured sentences on the H3 cells (no figure, formula,
  matrix row or guardrail changed); `eval/README.md` gained the H3 entry.
  S3 handoff written; the project is not done until S3.
- 2026-10-30: Stage H3, the clean-harness regression (`eval/results-2026-11-01.md`,
  42 runs through the CLI runner on the S5 text). Sonnet calculator 21 of 21
  (threshold 20 of 21 met); Haiku calculator 13 of 21 (threshold 19 of 21 not
  met: all scorable records right, 8 format or no-record misses). Measured
  subject cost 6.61 USD. No change to `SKILL.md`; D10's reopening condition
  holds and F5 rules on it.
- 2026-10-30: Stage S5, three additions to `SKILL.md` under matrix row 5
  (assessment F4): a class floor stating the measured Sonnet and Haiku
  results, a definition of writing-heavy for the O default in step 1.2,
  and a fragility sentence on the fresh side's two omitted terms in step 2.
  No formula, figure, matrix row or guardrail changed.
- 2026-10-30: Stage S4, harness hardening and the evaluation contract.
  `node eval/run.mjs run --runner cli` runs the prepared prompts through
  `claude -p` from each sandbox with measured usage and a table-priced
  cost per run; the probe found that a default CLI subject sees the
  installed copy of this skill and the user's hooks, so the runner turns
  both off. `prepare` merges into the day's manifest. The gate now
  recomputes the cost term lines and Step B's cost column of each worked
  example. The block contract changed (`t_star` null on a model change,
  `usd` string or null, the block on its own lines) and scenario 21
  covers guardrail 7 with no draft, so the set is 21 scenarios.
- 2026-10-30: reassessment on the H2 results (Stage F4),
  `docs/assessment-2026-10-30-f4.md`. The Sonnet thresholds are met
  (40 of 40 in both arms, arms not different); Haiku's 18-of-20
  threshold is ruled not met on the pre-registered scorer's count, the
  two format failures counting as misses with the hand reading (19 of
  20) recorded as a second figure. The text gains a class floor (Stage
  S5); variant C is left unstaged for want of a measurable target
  (decision D10 for the operator); O4 is declined in favour of one
  sentence on the omitted terms; the Sonnet `t_star` misses are a block
  encoding fault, fixed in the prompt (Stage S4); scenario 10's Haiku
  misses are an undefined term in step 1.2, defined in S5; a 21st
  scenario covers guardrail 7's fallback (S4). H1 to H2 compared cell by
  cell without scenario 17. Roadmap re-priced from
  `docs/dispatch/2026-10-30-f4-roadmap.json`: S4, S5, H3, S3, F5 remain.
  Handoffs for S4 and S5 written. No change to the skill, the scripts or
  the evaluation.
- 2026-10-30: evaluation rerun on the revised text (Stage H2).
  `prepare --repeat <n>` gives repeat runs of a scenario, subject and
  arm distinct ids (`.2` and on), with its test. 120 sub-agent runs on
  the `Agent` runner, labelled 2026-10-31 so H1's run folder stays:
  `eval/results-2026-10-31.md` (thresholds, comparability and reading
  notes first). Final agreement: Sonnet 40 of 40 in both arms (n = 40
  each), Haiku calculator 17 of 20 and hand 19 of 20 (n = 20 each); the
  Sonnet threshold is met, the Haiku calculator threshold (18 of 20) is
  not met on the scorer's count. No change to the skill or the scorer.
  F4 handoff written.
- 2026-10-30: acceptance of Stage O3 (Stage F3),
  `docs/acceptance-2026-10-30-stage-o3.md`. Sixteen claims accepted,
  none rejected: the text carries F2's verdicts and the scenario 17
  ruling as written; one run rescored by hand, the over-cap column and
  the overrun diagnostic recomputed from the 80 records, the scorer
  probed with twenty-one mutations. Seven findings handed on (the
  rubric's row 7 against the guardrail order where 5 and 7 both bind;
  a repeat index for `prepare` before H2; the runner choice for H2).
  H2 handoff written for 120 runs on the `Agent` runner. No change to
  the skill, the scripts or the evaluation.
- 2026-10-30: skill text revision and evaluation contract (Stage O3).
  `SKILL.md` carries F2's verdicts: the decision cap is on the record
  (under 4,000 tokens) and the minutes (10), reading is measured, never
  capped, and past the cap step 2's draft stands; guardrail 1 applies
  at the same class only; the guardrails gain an order (a cost rule
  never overrides a quality rule); matrix row 4 is the one acceptance
  effort rule; a stress-test flip in step 5 is recorded as fragile and
  kept; a target the table cannot name is written null; measured
  cost-of-deciding figures name their source. The evaluation contract
  follows (null `target`, `over_cap` on the record's size, guardrail 7's
  new consequence, an overrun diagnostic); scenario 17's expected final
  moves to fresh on Opus with the rule. Two H1 runs rescored, both
  figures in `eval/results-2026-10-30.md`. No formula change.
- 2026-10-30: reassessment on the evaluation results (Stage F2),
  `docs/assessment-2026-10-30-f2.md`. Sonnet runs the skill with or
  without the calculator (20/20 and 17/20, not separable at n = 20);
  all 19 Haiku misses took guardrail 7's default after a correct draft
  in 14 of 17, so the 8,000-token cap is the defect. Verdicts on the
  cap, the guardrail order, the adverse-value rule, the acceptance
  effort rule, a null target and the rerun; roadmap re-priced from
  `docs/dispatch/2026-10-30-f2-roadmap.json`. No change to the skill;
  Stage O3 writes the verdicts in from
  `docs/handoffs/2026-10-30-stage-o3-skill-text-revision.md`.
- 2026-10-30: evaluation runs (Stage H1). 80 sub-agent runs (20 scenarios,
  Haiku and Sonnet, calculator and hand arms) scored into
  `eval/results-2026-10-30.md`: final agreement Sonnet 20/20 with the
  calculator and 17/20 by hand, Haiku 11/20 and 10/20 (n = 20 per cell).
  No change to the skill; F2 reassesses from
  `docs/handoffs/2026-10-30-stage-f2-reassessment.md`.
- 2026-10-30: evaluation runner and scorer (Stage S2). `eval/score.mjs`
  scores one record into the rubric's four measures and writes the report
  with Wilson intervals; `eval/run.mjs` prepares a sandbox and prompt per
  run (`prepare`), records the sub-agents' usage (`usage`), copies the
  records (`collect`) and scores (`score`);
  `scripts/eval-score.test.mjs` pins both to a perfect block on all 20
  scenarios, seven mutations and the Wilson values. A dry run on scenario 03
  with a Haiku and a Sonnet sub-agent scored both correct
  (`eval/results-2026-10-30.md`). Stage H1 runs the set from
  `docs/handoffs/2026-10-30-stage-h1-eval-runs.md`.
- 2026-10-30: evaluation design (Stage O2). New `eval/`: 20 scenarios in
  the calculator's input shape, each with a brief, the calculator's figures
  and the expected verdict and binding guardrails after them; a stale
  fixture table; `eval/rubric.md` (verdict agreement, guardrail
  compliance, arithmetic error, tokens and dollars to decide, each scored
  from a result block without a model); the subject prompt. The gate's new
  `checkEval` step reruns the calculator on every scenario;
  `scripts/eval.test.mjs` seeds three faults and checks the gate names
  them. Stage S2 builds the runner from
  `docs/handoffs/2026-10-30-stage-s2-eval-runner.md`.
- 2026-10-30: standing approvals. `docs/operator-preferences.json` gains
  an `approvals` object the gate checks; its first entry records the
  operator's yes of 2026-10-30 to pushes to `origin`, which AGENTS.md
  rule 7 and protocol section 1.3 apply.
- 2026-10-29: Stage S1 merged. The gate and the calculator judge a table's
  age by the local calendar day, as `pricing-new.mjs` names tables;
  `check.mjs` takes `--today YYYY-MM-DD` for tests and dry runs, and the
  gate tests keep the repository's tables, since every worked example is
  recomputed from the table it names.
- 2026-10-29: step 2 formula revised (Stage O1). `continue` priced at the
  current model and `fresh` at the target class; context grows by F + O;
  a cache-miss term with M stated; the break-even T* as a short path; the
  split comparison (brief, Sonnet run, Opus acceptance). New calculator
  `node scripts/dispatch.mjs` (per-turn long-context pricing; `--formula
  2026-10-27` reproduces older records). The gate recomputes every
  example's figures from its inputs. New worked example
  `examples/2026-10-29-sessiondispatch-stage-0b.md`; template rows for
  the formula, the two models, M, L and the split.
- 2026-10-29: `install.mjs` ships `scripts/` in the payload (the installed
  copy can run its own price refresh), adds `--check` (installed copies
  against the repository by hash) and `--seed <repo>` (the protocol kit
  into a new project), parses `--user` and rejects unknown flags;
  `pricing-new.mjs` names tables by the local day; tests for the gate, the
  installer and the refresh script (`npm test`).
- 2026-10-29: first assessment, `docs/assessment-2026-10-29.md`, with a
  priced roadmap staged by model class. Operator protocol revised: the
  standing instructions of 2026-10-29 recorded, session mechanics
  re-verified (`start_session` sets model and effort), two operator
  questions in `docs/operator-preferences.json`, live status in
  `docs/status.md`; the hook announces both and the gate checks them.
- 2026-10-27: first commit. Skill, nine adapters, first price table,
  templates, the fork_graft worked example, check and install scripts,
  operator protocol, persona copies.
