# Task: refresh the price table

A scheduled session follows this file each 7 days with no question to the
operator. The limit for a price is 14 days from its family's `fetched`
date (`max_age_days`). One run each 7 days gives one missed run of
margin: a family read on day 0 is still valid on day 14 and stale on
day 15. Two missed runs in a row make the table stale.

The operator decided this on 2026-12-12 (D21, option C). The task needs
the standing approval `approvals.push_origin` in
`docs/operator-preferences.json`. If that approval is withdrawn there,
do steps 1 to 6, do not push (step 7), and report.

Run the task in the main checkout of the repository, not in a git
worktree: step 1 switches to `main`, and git refuses that in a worktree
while the main checkout holds `main`.

## Rules that hold for every step

- Take each figure from a live read of the family's `source` page, made in
  this run. Never take a figure from memory, from an older table, or
  from another page.
- Do not use an API key from the environment, the project or the skill.
  Read pages with the web-fetch tool of the session, or with one
  sub-agent for each page.
- Do not edit an old table. A refresh makes a new file.
- In the new table, change only figures and `fetched` dates. Do not
  change `max_age_days`, `table_date`, `currency`, `unit`, a `source`
  URL, a `class`, or the list of rows. The gate does not stop every such
  change, and the pull command copies the table to every copy.
- Write the prose in Australian English. Use no em-dash.
- Stop and report on any step that fails in a way this file does not
  describe. Do not guess.

## Steps

1. **Start from a clean `main`.** Run `git status --short` (it must print
   nothing), `git switch main`, `git pull --ff-only origin main`, then
   `git rev-list --count origin/main..main` (it must print 0). If the
   tree is not clean, the pull is not a fast-forward, or the count is not
   0, stop and report: the push in step 7 would publish commits that this
   run did not make.
2. **Check the need.** Run `node scripts/check-pricing.mjs --age`. It
   prints one line that starts with a number: the age in days of the
   oldest family that holds a figure, for example `6 days: the oldest
   priced family is anthropic, fetched 2026-12-06 (today 2026-12-12,
   max_age_days 14)`. Do not count days yourself. If the number is less
   than 7, there is nothing to do: report "no refresh needed", with the
   number and the table date, and end the run. If the number is 7 or
   more, or the line starts with `none`, go to step 3. If the command
   fails, stop and report: exit 1 means that a rule refuses the table, and
   each fault is named. (The pull in step 1 already brings in a table
   that another machine pushed; `node scripts/pricing-pull.mjs` is for a
   copy of the skill outside this repository.)
3. **Make the new table.** Run `node scripts/pricing-new.mjs`. It copies the
   newest table to today's date with every figure unchanged and lists the
   nulls. If it says today's file exists, do not start again: edit that
   file, and read again only the families whose `fetched` is not today.
4. **Read each family's page.** Open each `families.<name>.source` URL.
   For every model already in the table, compare the four figures
   (`input`, `output`, `cache_read`, `cache_write`), `cache_write_1h`
   where the row has it, and the `long_context` block where the row has
   one. Change a figure only to what the page shows. When a family is
   read in full, set its `fetched` to today's date (the local day, the
   same clock as `pricing-new.mjs`).
   - **A figure that differs from the table:** read the page again in a
     separate read (a new sub-agent, or a new fetch) and name, in each
     read, the row label and the column heading of the figure. Change
     the figure only when both reads give the same value from the same
     row and column. When they differ, keep that family's figures and
     its old `fetched` date, and report both values.
   - **A page that cannot be read** (network fault, a block, a page that
     no longer shows the rows): keep that family's figures and its old
     `fetched` date, and report the family by name. Do not set `fetched`
     for a page you did not read.
   - **A model on the page that the table does not list:** do not add
     it. A row needs a `class`, and that is a judgement for the
     operator. Name the model in the report.
   - **A listed model that the page no longer shows:** the family is not
     read in full. Keep its row, keep that family's figures and its old
     `fetched` date, and report the model.
5. **Run the gate.** Run `node scripts/check.mjs`. Exit 0 is green. Exit 2
   is allowed only when a family you could not read is now stale and
   there is no other finding. Exit 1 means a fault: fix the new table. If
   you cannot, delete the new table you made (it is uncommitted),
   restore the tree, and report. Do not push a red gate. Quote the
   counts the gate prints.
6. **Write the changelog line and commit.** Add one line at the top of
   `CHANGELOG.md`: the date, "price table of <date>", the families
   re-read, and each figure that changed, old and new. Then run, with the
   time zone fixed to UTC (`$env:TZ = 'UTC'` first in PowerShell):
   `git add pricing CHANGELOG.md` and
   `git commit -m "feat(pricing): table of <date>, figures re-read"`. End
   the message with the attribution lines the session was given.
   Check the date: `git log -1 --format=%ad --date=raw` must show
   `+0000`.
7. **Push.** Run `git rev-list --count origin/main..main` (it must print
   1, the commit of step 6; otherwise stop and report), then
   `git push origin main`. This is the step that puts the table
   where `node scripts/pricing-pull.mjs` reads it, so a copy of the
   skill on another machine can get it. Name the push in the report.
8. **Update the operator's installed copies.** Run
   `node scripts/install.mjs --harness all`, then
   `node scripts/install.mjs --harness all --check`. The check must end
   with `0 file(s) behind`. A file listed as `extra` is not a fault.
9. **Report in ASD-STE100.** Use short active sentences. Give: the new table
    date; each family read, and each family not read, with the reason;
    each figure that changed; the gate exit code and its counts; the
    commit hash; the push; the result of the `--check`; and any model
    you did not add. Name the operator's decision, in the five-part shape,
    only if one is needed.

## When the run cannot finish

Keep the tree as it was: no half-made table stays in `pricing/`. The
next run in 7 days starts again from step 1. Report the step that failed,
the command and the output you saw (at most 20 lines). A table that
nobody refreshed is stale on day 15, so a failed run needs the operator
within 7 days.

## Cost

Stage M1 made one refresh by hand: 0.934 USD on 20 calls (the
ledger, `docs/dispatch/calibration.md`). Expect 1 to 2 USD for each
run that reads three pages; a run that ends at step 2 costs
a small part of that (estimate, not measured).

## Related

- `pricing/README.md`: the schema and the manual refresh.
- `scripts/pricing-pull.mjs`: the pull command and its exit codes (0 written, 3 nothing to write
  now, 4 source unreadable, 5 invalid table, 6 cannot write,
  7 a new source host, 1 usage).
- `scripts/price-table.mjs`: the one owner of the table rules.
- `scripts/check-pricing.mjs`: the validator; `--age` prints the age that
  step 2 compares with 7.
