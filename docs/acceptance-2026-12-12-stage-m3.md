# Acceptance of Stage M3, 2026-12-12

Adversarial acceptance of Stage M3 (price refresh with no person,
decision D21 option C; author `claude-sonnet-5-5` at `high`; commits
`1648979` and `69ecaa8`, merged into `main` as `432efdd`), by
`claude-opus-5-5` at `high` in a fresh session, on branch
`claude/stage-m3-acceptance-8fcb72` cut from `main` at `9e866d2`. Brief:
`docs/handoffs/2026-12-12-stage-m3-price-refresh-automation.md`.

**Verdict: accepted with the fixes.** The work meets the Goal and the
three Oracle items. Eleven findings follow. Seven are fixed on this
branch and one in part, in two commits: `cbc41b5` (code, A1 to A3, each
with a test that failed before the fix) and `0c00cd0` (the task file, A4
to A8). The code part of A7 needs the operator. A9 to A11 are open and
low. Before the fixes,
the pull could put a table in force that the calculator refuses, and the
weekly task could publish commits that its run did not make.

## 1. What holds

- Oracle 1: the pull tests cover written, equal, older, invalid and an
  unreadable source. Oracle 3: the installer test shows the copy runs its
  own pull. Oracle 2, run live on 2026-12-12:
  `node scripts/pricing-pull.mjs --dry-run` reports `2026-12-06.json`
  there and here, exit 3.
- The author's live run ends before a file is read. In a temporary copy
  that holds only `2026-11-20.json`, the live `--dry-run` read
  `2026-12-06.json` from the public repository and validated it: exit 0,
  "would write", 22 null figures named. The raw read works.
- No write outside the copy's `pricing/`: a name must match
  `^\d{4}-\d{2}-\d{2}\.json$` before use, and the file URL comes from the
  listing URL. The hostile-name test holds. No overwrite: a write needs a
  name newer than the newest here, and the code checks again. No
  credential is sent. Paths go through `path.join`; the tests ran on
  Windows.

## 2. Findings

Lines are at `432efdd`. Probes ran in a temporary copy under the session
scratchpad, never in the worktree or the operator's copies.

| Id | Severity | File and line | Failure case and evidence | State |
|---|---|---|---|---|
| A1 | High | `scripts/pricing-pull.mjs:180`, `:187`; test `:142` | A table dated 1 or 2 days after the local day passes the clock-skew allowance and is written. It is then the table in force, and `dispatch.mjs` refuses it: exit 1, "table_date 2026-12-13 is after today 2026-12-12". `check-pricing.mjs` also exits 1. Probe: 2026-12-13 and 2026-12-14, pull exit 0 in both. A puller in a zone behind the maker hits this after each refresh. The author's test asserted the fault. | Fixed `cbc41b5`: held with exit 3, status `ahead`, written on its own day |
| A2 | Medium | `scripts/pricing-pull.mjs:176`, `:187` | The pull removes a byte order mark before it parses, then writes the raw bytes. `dispatch.mjs:91` and `check.mjs:90` parse without removing it. Probe: pull exit 0, then dispatch exit 1, "Unexpected token". | Fixed `cbc41b5`: exit 5 |
| A3 | Medium | `scripts/pricing-pull.mjs:144-152`, `:206` | A write fault is not a `Stop`, so it ends with a stack trace and exit 1, which the header calls a usage fault. `--json` prints nothing. Probe: `pricing` is a file, exit 1, "binding.mkdir". | Fixed `cbc41b5`: exit 6, file named, JSON object |
| A4 | High | `docs/tasks/price-refresh.md:29-31`, `:73` | Step 1 accepts a local `main` that is ahead of `origin/main`. Step 7 then pushes every local commit to the public repository, including operator commits that were not pushed on purpose. | Fixed `0c00cd0`: count 0 at step 1, count 1 before the push |
| A5 | Medium | `docs/tasks/price-refresh.md:56-57` | A listed model that the page no longer shows: the file does not say if the family is "read in full". A run that sets `fetched` to today certifies an unread figure as fresh. | Fixed `0c00cd0`: not read in full, old figures and date |
| A6 | Medium | `docs/tasks/price-refresh.md:42-48` | One read of a page decides a changed figure. A misread row or column goes to the public repository and, through the pull, to every copy, with no person. | Fixed `0c00cd0`: two separate reads must agree on row, column and value |
| A7 | Medium | `scripts/price-table.mjs:127`; `docs/tasks/price-refresh.md:14-25` | The rules accept any positive `max_age_days`, and the task did not forbid a change to it. Probe: `max_age_days` 9999, a family read 32 days before: pull "would write", exit 0, no stale line. A run that raises it to clear exit 2 at step 5 turns off the limit in every copy. | Task rule fixed `0c00cd0`. Code open: see section 3 |
| A8 | Low | `docs/tasks/price-refresh.md:29-30` | `git switch main` fails in a git worktree while the main checkout holds `main`, so every run stops at step 1. | Fixed `0c00cd0`: run in the main checkout |
| A9 | Low | `docs/tasks/price-refresh.md:32-35` | Step 2 asks the model to count days ("less than 7"). A miscount ends a run that should refresh. The cost is one run of margin, not a wrong figure. | Open |
| A10 | Low | `scripts/pricing-pull.mjs:85`, `:94-95` | `fetch` follows a redirect to any host, and the size cap applies after the whole body is in memory. Only a hostile source can use either; the default source is `api.github.com`. | Open |
| A11 | Nit | `scripts/pricing-pull.mjs:151` | The `finally` removes a temporary file of the same name that the run did not make. This conflicts with "never deletes", in a corner case. | Open |

## 3. Open items and the decision for the operator

- **A7, code part.** Decision: does a table rule fix `max_age_days`?
  Option A: `price-table.mjs` refuses any value other than 14. For: the
  gate, the validator and the pull all refuse a changed limit. Against: a
  policy figure goes into code, and a change to the limit needs a code
  change. Option B: the pull refuses a table whose `max_age_days` is
  greater than the local table's. For: a copy keeps its limit. Against: a
  second rule owner, and the gate still accepts the change at the source.
  Blast radius: one rule, its tests, `SKILL.md` step 1.4 text unchanged.
  Recommendation: A, because the limit of 14 is an operator decision (D21)
  and one owner keeps it. Stage N2a changes `price-table.mjs` now, so the
  change goes after N2a merges.
- **A9.** Give step 2 a command that prints the age of the oldest priced
  family, so the model compares two numbers.
- **A10, A11.** Use `redirect: "manual"` and accept a redirect only to the
  same host; check `content-length` before the read; remove the
  temporary file only when this run made it.
- **For the coordinator at the merge.** `README.md:166` lists the exit
  codes as "3 already current" without 6. Proposed text: "exit 0 written,
  3 nothing to write now, 4 source unreadable, 5 invalid table, 6 cannot
  write". Changelog line: "2026-12-12: Stage M3 acceptance. The pull holds
  a table dated after the local day (exit 3), refuses a byte order mark
  (exit 5) and gives a write fault exit 6. The refresh task stops when
  `main` is ahead of `origin/main`, needs two reads that agree for a
  changed figure, and changes only figures and `fetched` dates."
- The scheduled task must run in the main checkout (A8), not a worktree.

## 4. Gate and tests

At `0c00cd0`: `node scripts/check.mjs` exit 0, 157 files read, 0
findings. `node --test scripts/pricing-pull.test.mjs`: 18 tests, 18 pass,
0 fail. `npm test`: 174 tests, 174 pass, 0 fail, 1,653 s (the other
sessions ran at the same time).
