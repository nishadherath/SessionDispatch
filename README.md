# SessionDispatch

One portable skill, `session-dispatch`, for any agentic coding harness.
Before a long stage, at a model or effort change, after a compaction or
before delegating, it decides with arithmetic whether to continue the
current session or hand off to a fresh one, which model class and effort
the coming work needs, and what can run at the same time. It argues the
opposite in an adversarial pass, then records the verdict and the token
cost of reaching it in the handoff, so the operator can see over time
whether deciding pays for itself.

The procedure is written for a model one or two classes below the
frontier. The verdict comes from stated inputs and a formula, not from
the model's confidence.

**Current analysis of the project:**
[`docs/assessment-2026-12-06.md`](docs/assessment-2026-12-06.md). It
describes the deliverables, how the parts work, the assessment and the
status. It supersedes the earlier assessments. The improvements and
their order are in
[`docs/assessment-2026-12-12.md`](docs/assessment-2026-12-12.md), by
value for cost.

## Layout

| Path | What it is |
|---|---|
| `SKILL.md` | The canonical skill: triggers, inputs, the continue-or-hand-off formula, the model and effort matrix, concurrency rules, guardrails, the adversarial pass, the record. |
| `adapters/` | One file per harness: where the skill goes, how it loads, the pointer block to paste. Claude Code, Codex, Cline, OpenCode, Gemini CLI and Antigravity, Z-Code, Kimi Code, DeepSeek, generic. |
| `pricing/` | Dated price tables, `YYYY-MM-DD.json`. The newest is in force; stale or null means refuse, never guess. |
| `templates/` | `decision-record.md` (the section pasted into a handoff) and `handoff.md`. |
| `examples/` | Filled records. The first is the fork_graft decision of 2026-10-27 that this skill generalises. |
| `models/` | One model note per model that needs one, `<model id>.md`, read on demand by step 1.4.6. The gate checks its shape. Today: `claude-fable-5-2.md`. |
| `scripts/` | `check.mjs` (the gate), `install.mjs` (installs the skill, checks installed copies, seeds a new project), `pricing-new.mjs` (starts a refresh), `dispatch.mjs` (the step 2 and 3.3 calculator) with `dispatch-core.mjs` (its arithmetic, shared with the gate), `*.test.mjs` with `fixtures/` (tests for the three). |
| `eval/` | The skill's evaluation: 25 scenarios the calculator scores, each with the brief a subject sees and the expected verdict and guardrails; the rubric; the subject prompt. See `eval/README.md`. |
| `docs/` | `operator-protocol.md` (the operator's standing instructions), `handoffs/`, `status.md` (the live status), `operator-preferences.json` (the two questions asked once) and the dated assessments. |
| `ENGINEERING_PERSONA.*.md`, `ENGINEERING_PERSONA_LANGUAGES/` | The engineering persona, one edition per model class, copied from the operator's Orchestrator repository. |

## Install

Node 20 or later. Nothing to `npm install`. The step-by-step guide, with
a table of what each harness needs, is `docs/installing.md`.

After you clone the repository, from its root folder:

```bash
node scripts/install.mjs --harness all --dry-run
```

```bash
node scripts/install.mjs
```

The first command previews every harness. The second installs for
Claude Code. Then paste the pointer block it prints into your
instruction file, and run `node scripts/install.mjs --check`.

That copies `SKILL.md`, `pricing/`, `templates/`, `examples/`, `models/` and the
scripts an installed copy can run (`pricing-new.mjs` and, when present,
the calculator; not the gate, the installer or the tests) to
`~/.claude/skills/session-dispatch/`, where every Claude Code session on
the machine sees it. `--user` is the same thing spelt out. Other targets:

```bash
node scripts/install.mjs --project D:/path/to/repo
```

```bash
node scripts/install.mjs --harness codex,zcode,opencode,cline,gemini
```

The script never edits an instruction file. For each harness it prints
the pointer block, with the absolute path filled in, for you to paste
into that harness's `AGENTS.md`, `GEMINI.md` or rules file. `--dry-run`
prints without copying. `adapters/<harness>.md` has the detail and says
which locations were verified on the operator's machine.

After a price refresh or any change to the skill, find which installed
copies are behind (size and SHA-256, file by file; exit 1 if any):

```bash
node scripts/install.mjs --check
```

It looks at every known harness folder that exists; `--harness` or
`--project <repo>` narrows it, and then a missing copy counts as behind.
The fix it prints is the install command for that copy.

## Seed a new project

```bash
node scripts/install.mjs --seed D:/path/to/new-repo --dry-run
```

Copies the operator-protocol kit of `docs/operator-protocol.md` section 9
into an existing, empty project folder: the pointer paragraph and the
"Operator protocol" section as `AGENTS.md`, the protocol, the handoff
template, the session-start hook and its `settings.json` entry, the four
persona editions and the language profiles, a blank `docs/status.md` and
`docs/operator-preferences.json` with both answers null. It refuses to
overwrite a file that differs; `--force` replaces it, except that an
existing `AGENTS.md` and `.claude/settings.json` are merged and never
replaced. Run `node .claude/helpers/operator-protocol.cjs` in the new
project to see the reminder lines.

## Use

In Claude Code, `/session-dispatch`, or the model invokes it when a
trigger in the skill's step 0 fires. The output is a filled
`templates/decision-record.md` pasted into the stage's handoff under
"Session dispatch decision", with the six-row cost-of-deciding table at
the end.

## Price tables

```bash
node scripts/pricing-new.mjs
```

Copies the newest table to today's date and lists the nulls. Fill them
from each family's `source` page, set `fetched`, run the check, commit.
`pricing/README.md` has the schema. The first table carries the
Anthropic figures the operator verified on 2026-10-18; OpenAI, Google,
DeepSeek, Kimi and GLM rows are null until filled.

## Check

```bash
node scripts/check.mjs
```

Exit 0 is green. Exit 2 means only that a priced family is more than 14
days past its `fetched` date.
Exit 1 names each finding and its fix. The gate also runs the calculator
on every scenario under `eval/scenarios/` and fails on any figure that
differs from the scenario's stated expectation.

The scripts have tests (`node:test`, Node 21 or later for the glob):

```bash
npm test
```

They run each script as a child process against a temporary copy, never
writing into the working tree.

## Changelog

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

## Licence

MIT, see `LICENSE`.
