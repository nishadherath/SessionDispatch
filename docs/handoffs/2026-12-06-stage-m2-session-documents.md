---
stage: "Stage M2: make the session documents small and true"
model: claude-sonnet-5-5
effort: medium
status: done
created: 2026-12-06
from: "the Stage M1 session of 2026-12-06 (claude-sonnet-5-5, medium)"
---

# Stage M2: make the session documents small and true

Do not start this stage without the operator's word.

## Goal
`docs/status.md` holds the current update and the work still to do, and the old updates are in an archive file. The false lines in the protocol and the README are corrected. Done when `node scripts/check.mjs` exits 0, `npm test` has 0 failures, and `node scripts/install.mjs --harness all --check` reports 0 files behind.

## Decisions already made
- The scope is `docs/assessment-2026-12-06.md` section 5, stage M2. Do not widen it.
- The operator started this stage on 2026-12-12 (protocol section 1.5). No direct transport: use no API key from the environment, the project or the skill.
- Stage N1 (`claude-fable-5-2`) works in this folder at the same time. It writes only new files: `docs/design-2026-12-12-capability.md` and new files in `docs/handoffs/`. Do not change them. Commit only your own files, by path. Switch no branch.
- Keep protocol section 1.5 and the fifty-sixth update of `docs/status.md` as they are; the current update stays in `docs/status.md`.
- The stage order in force is `docs/assessment-2026-12-12.md`. Section 5 of `docs/assessment-2026-12-06.md` still names the false lines.
- The price table `pricing/2026-12-06.json` is in force. It is stale for all three families from 2026-12-21, so finish before then or expect a refresh first.

## Files and links that matter
- `docs/status.md` (55 updates in one file); `docs/operator-protocol.md`; `README.md`.
- `docs/assessment-2026-12-06.md` section 5 names the false lines.

## Verified facts
- On 2026-12-06 after M1: `node scripts/check.mjs` exits 0, 141 files, 0 findings. `npm test`: 128 tests, 128 pass, 0 fail (450 s).
- M1 cost 0.934 USD on 20 calls (`node scripts/session-cost.mjs ddda7dec-07e3-4a9c-8818-8713d470fddc --table pricing/2026-12-06.json`).

## Work completed
- Stage M1: the table of 2026-12-06, four tests with `--today 2026-12-06`, changelog, status, ledger.

## Unresolved questions
- D21 to D25 (assessment section 6). Operator. M2 does not wait for them.
- Who wrote the table of 2026-11-27 in the Claude Code copy only. Operator. M1 did not copy it; the copy is replaced by the installer.

## Exact next action
Read section 5 of `docs/assessment-2026-12-06.md` and list the false lines it names in the protocol and the README. Then move the old updates of `docs/status.md` to an archive file.

## Result (2026-12-12)
Done. `node scripts/check.mjs`: 146 files read, 0 findings. `npm test`: 128 tests, 128 pass, 0 fail (791 s). `node scripts/install.mjs --harness all --check`: 4 copies, 0 files behind. `docs/status.md` 397 to 109 lines; archive in `docs/status-archive.md`. Protocol section 5: window 400,000, compaction 92 percent. README had no false window line; it gained a changelog line.

## Cost projection
`claude-sonnet-5-5`, medium. Calculator on 2026-12-12 (`node scripts/dispatch.mjs`, table 2026-12-06): T 40 (estimate), F 3,000, O 1,500, B 88,413, R 55,000: 2.83 USD.

| Piece | Projected USD | T projected | Calls measured | Measured USD | Source |
|---|---|---|---|---|---|
| M2 | 2.83 | 40 (estimate) | pending | pending | `node scripts/session-cost.mjs <transcript>` |

## Time projection
20 to 45 minutes of wall clock, of which the tests take about 8. Operator review: about 10 minutes.

## Session dispatch decision
Not run. M2 keeps the model and effort of M1 (Sonnet, medium) and the operator's word starts it, so guardrail 8 does not apply. The default is: continue in a fresh session of the same class, with this handoff as the brief.
