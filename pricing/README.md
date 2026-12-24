# Price tables

One JSON file per refresh, named `YYYY-MM-DD.json`. The newest file by
name is the table in force. The skill reads it in step 1.4 and refuses
to compute from figures older than `max_age_days` (14 days, counted
from each family's `fetched` date) or from any `null` figure.

## Get the newest table

A copy of the skill (an installed copy, or a checkout that is behind)
takes the newest valid table from the public repository
`nishadherath/SessionDispatch` with one command, which reads public
files only and sends no credential:

```bash
node scripts/pricing-pull.mjs
```

It lists `pricing/` of the repository, takes the newest
`YYYY-MM-DD.json` by name, checks it with the rules of
`scripts/price-table.mjs`, and writes it into the `pricing/` folder of
the copy where it runs. It writes only when the table is valid and newer
than the newest one here. It never overwrites or deletes a file, and it
judges only the newest table there (an invalid one is refused, not
skipped). A table dated up to 2 days ahead of the local day is valid,
because time zones differ, but the command holds it (exit 3) until the
local day reaches it: the calculator refuses a table from the future. A
table that starts with a byte order mark is refused. The newest table is written even when a family
in it is stale; the command prints that on stderr.

The command prints each figure, `source` and row that differs from the
newest table here: read that list before you use the table. When a page
that a table names is on a host that no table here names, the command
stops (exit 7) and names the host; look at it, then run the command again
with `--accept-host <host>`.

| Exit | Meaning |
|---|---|
| 0 | Written (with `--dry-run`: would be written) |
| 1 | Usage fault: a flag or a value |
| 3 | Nothing to write now: nothing newer there, or the newer table is dated after the local day (run again tomorrow), or another pull wrote the same table while this one ran |
| 4 | The source could not be read (network, HTTP status, folder) |
| 5 | The newest table there is invalid; nothing written |
| 6 | The new table could not be written into this copy's `pricing/` folder |
| 7 | The new table names a source host that no table here names; nothing written until `--accept-host` names it |

Flags: `--dry-run`, `--json`, `--repo <owner/name>`, `--from <folder or URL>`
(a folder of tables, or the URL of a GitHub contents listing; the tests use
it), `--today YYYY-MM-DD`, `--accept-host <host,...>`. The refresh task below puts a new table on the
public repository each 7 days, so the pull has something to copy.

## Refresh

A scheduled session follows `docs/tasks/price-refresh.md` each 7 days
(decision D21, 2026-12-12). To refresh by hand:

```bash
node scripts/pricing-new.mjs
```

That copies the newest table to today's date and lists every null. Fill
the figures from each family's `source` page, set that family's
`fetched` to the day you read the page, place each model in a `class`,
re-read the levels of each model from its family's `effort_source` and set `effort_fetched`, then run `node scripts/check.mjs`. Commit the new file; never edit an
old one, because handoffs cite tables by date.

When a model meets a null mid-decision, it offers the operator the
choice of supplying the figure or authorising a live read of the source
page. With a further yes it commits the new table on a branch
`pricing/<date>` and opens a pull request against this repository's
origin through the REST API with the stored credential (there is no
`gh` CLI on the operator's machine).

## Schema

The rules refuse a key that they do not know, at each level of a table. So a new
key needs a release of the rules first, and each installed copy must have that
release before a table uses the key: an older copy refuses the table (the pull
ends with exit 5) and its own table becomes stale.

| Field | Meaning |
|---|---|
| `table_date` | Must equal the filename's date. Not in the future. |
| `max_age_days` | Days after a family's `fetched` date past which the skill refuses that family's figures. Only families with a numeric figure count; `table_date` decides nothing about age. A whole number from 1 to 14: the rules refuse a larger value (`MAX_AGE_DAYS_LIMIT` in `scripts/price-table.mjs`), and a copy may set a smaller one. |
| `families.<name>.source` | The vendor page the figures came from. |
| `families.<name>.fetched` | The date the page was read, or null. |
| `families.<name>.models.<id>.class` | `haiku`, `sonnet`, `opus`, `fable` or null. The skill's tiers; providers' names do not matter. |
| `input`, `output`, `cache_read`, `cache_write` | USD per million tokens, or null. `cache_write` is the 5-minute write. |
| `cache_write_1h` | Optional. USD per million tokens for 1-hour cache writes. Absent means the row offers none (the OpenAI rows write for 30 minutes); null in a fetched family is a missing figure. |
| `long_context` | Optional. `threshold_tokens` and the four prices that apply once a request's prompt exceeds it. |
| `families.<name>.effort_source`, `effort_fetched` | The page the reasoning levels came from (https URL or null) and the day it was read (or null). Both are required when any row of the family holds effort data. `effort_fetched` has no maximum age: a wrong level name makes the harness refuse the command, so the fault is not silent. The price figures keep the `max_age_days` rule. `effort_fetched_by` is free text: the pages and how they were read. |
| `families.<name>.models.<id>.effort` | `{ "levels", "default", "map" }` or null. A family that has `effort_source` or `effort_fetched` gives every row the field, an object or null; an older table without them stays valid. `levels`: the names the model accepts, least to most, as its harness accepts them (distinct, at least one). `default`: the vendor's default level, or null (also when the default is not a level, such as thinking off). `map`: for each step of the skill (`low`, `medium`, `high`, `xhigh`, `max`), the level of the model that the step means. The rules refuse a map value or default outside `levels`, a map that goes down while the steps go up, and a map without one of the five steps. Null means the vendor page did not give the levels (never a guess); the plan then says the levels are unknown for that model. For the `anthropic` rows the map is the identity. |

## Provenance of the first table

`2026-10-18.json` carries the Anthropic figures the operator verified
against the live pricing page on 2026-10-18 for the fork_graft
protocol. Every other family is null until the operator fills it; the
model ids listed for OpenAI and Kimi are the ones the operator's own
Codex and OpenCode configurations named on 2026-10-27.
