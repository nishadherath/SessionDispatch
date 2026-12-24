# Records under an older formula

Read this only to check a record of an earlier date. The formula in force is in
`SKILL.md` step 2, and the steps and rules named here are those of `SKILL.md`.

Records that name the formula of 2026-12-22 (those dated 2026-12-22 and
2026-12-23, before Stage T2) used no room and no Mo: a piece held `a`
turns and could end at K, and cost_coord had no misses. `node
scripts/dispatch.mjs --formula 2026-12-22` reproduces them.
Records that name the formula of 2026-12-12 (those dated 2026-12-12 to
2026-12-22, before Stage T1) used the same costs without rules 4 and 5: a
fresh side that also compacts got "fresh". `node scripts/dispatch.mjs
--formula 2026-12-12` reproduces them.
Records that name the formula of 2026-11-11 (those dated 2026-11-11 to
2026-12-12, before Stage N2f) used the costs of 2026-12-12 without
compactions: the context grows as C0 + T * G with no limit, C_cont and
C_fresh are always the usual case's figures of step 1.3, and only the
continue side and a coordinator that cross K pay penalty_compaction,
once, as `R * p_cache_write + H * p_output`. `node scripts/dispatch.mjs
--formula 2026-11-11` reproduces them.
Records dated 2026-11-10 used the formula of 2026-11-10: every write at
`cache_write`, the 5-minute figure, whatever lifetime the harness wrote,
and a coordinator named by the current model's id was this session.
`node scripts/dispatch.mjs --formula 2026-11-10` reproduces them.
Records dated before 2026-11-10 used the formula of 2026-10-29:
the formula of 2026-11-10 without `cost_coord` (To counts as 0). `node
scripts/dispatch.mjs --formula 2026-10-29` reproduces them. Records
dated before 2026-10-29 used the formula of 2026-10-27: growth F, no
miss term, and every fresh-side price, H included, at the target model.
`node scripts/dispatch.mjs --formula 2026-10-27` reproduces them.
