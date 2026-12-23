// The arithmetic of SKILL.md step 2 (continue, fresh, split, break-even) and
// step 3.3 (cost per piece), shared by the calculator (scripts/dispatch.mjs)
// and the gate (scripts/check.mjs) so the two can never disagree. Pure
// functions over a parsed price table and stated inputs; standard library
// only, Node 20 or later.
//
// Not here: reading files, argument parsing, printing and exit codes (the
// calculator), and the guardrails, which are not arithmetic and stay in the
// record.
//
// Non-obvious: costs are summed turn by turn so a long-context tier applies
// only to the turns past its threshold. Turn t reads the context at its
// midpoint, C_start + (t - 1/2) * G between compactions, which makes the
// per-turn sum equal the closed form T * C_avg of step 1.3 whenever no tier
// applies; the gate checks the examples on that identity.
// Seven formulas are kept, selected by name, each adding to the one before:
// 2026-10-27 (as the records of that date applied it); 2026-10-29 (growth
// F + O, the miss term, the handoff at the current model); 2026-11-10
// (cost_coord, the session that coordinates a dispatched plan); 2026-11-11
// (every cache write at the row's price for the lifetime ttl the harness
// writes, and a coordinator the plan names is another session); 2026-12-12
// (design change C10: every session compacts before a turn that would end
// above K, goes back to B + S + R and grows again, and pays the compaction
// penalty once for each compaction, the fresh side and the coordinator too);
// 2026-12-22 (decision D30: the costs of 2026-12-12 to the cent, and a verdict
// rule: where the rules give fresh and the fresh side compacts too, the verdict
// is pieces that each end at or below K. It has its own date because records of
// 2026-12-12 state "fresh" in that case); 2026-12-24, in force (findings F19 and
// F20 of Stage U1: a piece keeps room below K for one more turn or its handoff,
// and cost_coord has the coordinator's cache misses, Mo for each piece).
// Before 2026-12-12 the context grows as C_start + T * G without a limit and
// only the continue side and a coordinator pay one penalty when they pass K.

export const FORMULA_OLD = "2026-10-27";
export const FORMULA_GROWTH = "2026-10-29";
export const FORMULA_COORD = "2026-11-10";
export const FORMULA_TTL = "2026-11-11";
export const FORMULA_WINDOW = "2026-12-12";
export const FORMULA_PIECES = "2026-12-22";
export const FORMULA_ROOM = "2026-12-24";
export const FORMULA_IN_FORCE = FORMULA_ROOM;
export const FORMULAS = Object.freeze([FORMULA_OLD, FORMULA_GROWTH, FORMULA_COORD, FORMULA_TTL, FORMULA_WINDOW, FORMULA_PIECES, FORMULA_ROOM]);
// The sides a computed draft can give (step 2, the verdict rule), for the gate and the scorer.
export const DRAFT_SIDES = Object.freeze(["continue", "fresh", "pieces"]);
// SKILL.md step 1.2, S: the tokens a compaction keeps above the baseline B (its
// summary and the messages it preserves). Measured in the Claude Code desktop
// app: postTokens 21,080 to 40,783 in seven compactions, mean 29,409 (the
// compaction records of seven session transcripts of this repository,
// 2026-10-29 to 2026-12-12). An estimate for any other harness; S overrides.
export const KEEP_DEFAULT = 30000;
/** Whether formula `f` carries the terms that formula `since` introduced. */
export const formulaHas = (f, since) => FORMULAS.includes(f) && FORMULAS.indexOf(f) >= FORMULAS.indexOf(since);
// SKILL.md step 1.2: the coordinator's turns are writing-heavy (briefs, notes,
// records), 3,000 in and 3,000 out; the one measurement (Tsunami 2026-11-02,
// 6,446 written and 2,825 output per call) supports both. Fo and Oo override.
export const COORD_F_DEFAULT = 3000;
export const COORD_O_DEFAULT = 3000;
// SKILL.md step 1.2, Mo: the coordinator's cache misses for each piece when the record
// states none. Under 5m the note of a piece comes after its entry has expired (13 of 16
// sub-agents of 10 or more calls ran longer than 5 minutes); under 1h no miss in 83 waits
// of 5 to 60 minutes (docs/dispatch/calibration.md, Stage T2). Mo overrides.
export const COORD_MISSES_DEFAULT = Object.freeze({ "5m": 1, "1h": 0 });
// SKILL.md step 2 verdict rule; retuned only on evaluation data (Stage F2).
export const BAND_PERCENT = 10;
// SKILL.md guardrail 1: no handoff at the same class for work under this many turns.
export const HANDOFF_FLOOR_TURNS = 10;
export const CLASS_RANK = Object.freeze({ haiku: 1, sonnet: 2, opus: 3, fable: 4 });
const PRICE_KEYS = ["input", "output", "cache_read", "cache_write"];
const USD_PER_TOKEN_PER_TABLE_UNIT = 1e-6; // table figures are USD per million tokens
// SKILL.md step 1.1: the lifetime of the cache entries the harness writes. Under
// 5m every write is priced at cache_write, under 1h at cache_write_1h; a row
// without that figure is a null price under 1h (step 1.4.4).
export const TTLS = Object.freeze(["5m", "1h"]);
export const TTL_DEFAULT = "5m";
const WRITE_KEY = Object.freeze({ "5m": "cache_write", "1h": "cache_write_1h" });

/** Integer inputs every formula needs, in record order. M, L and To default to 0, ttl to 5m, S to KEEP_DEFAULT, Mo to COORD_MISSES_DEFAULT. */
export const REQUIRED_SYMBOLS = Object.freeze(["W", "K", "C0", "T", "F", "O", "B", "R", "H"]);
export const OPTIONAL_SYMBOLS = Object.freeze(["M", "L", "Ta", "Ra", "To", "Fo", "Oo", "S", "Mo"]);

/**
 * Validates stated inputs. Returns a list of messages, each naming the input,
 * the value found and what is accepted; empty when the inputs are usable.
 */
export function validateInputs(inp) {
  const errors = [];
  const nonNeg = (k) => typeof inp[k] === "number" && Number.isFinite(inp[k]) && inp[k] >= 0;
  for (const k of REQUIRED_SYMBOLS) if (!nonNeg(k)) errors.push(`${k} must be a non-negative number, found ${JSON.stringify(inp[k])}`);
  for (const k of OPTIONAL_SYMBOLS) if (inp[k] !== undefined && !nonNeg(k)) errors.push(`${k} must be a non-negative number or left out, found ${JSON.stringify(inp[k])}`);
  for (const k of ["T", "Ta"]) if (inp[k] !== undefined && !(Number.isInteger(inp[k]) && inp[k] >= 1)) errors.push(`${k} must be a whole number of turns, 1 or more, found ${JSON.stringify(inp[k])}`);
  if (nonNeg("To") && !Number.isInteger(inp.To)) errors.push(`To must be a whole number of turns, 0 or more, per piece, found ${JSON.stringify(inp.To)}`);
  if (typeof inp.compacted !== "boolean") errors.push(`compacted must be yes or no, found ${JSON.stringify(inp.compacted)}`);
  if (inp.ttl !== undefined && !TTLS.includes(inp.ttl)) errors.push(`ttl must be ${TTLS.join(" or ")} (the cache lifetime the harness writes) or left out for ${TTL_DEFAULT}, found ${JSON.stringify(inp.ttl)}`);
  if (!FORMULAS.includes(inp.formula)) errors.push(`formula must be one of ${FORMULAS.join(", ")}, found ${JSON.stringify(inp.formula)}`);
  // Every coordinator miss is on one of the coordinator's turns; a larger Mo is a figure for the whole plan.
  if (errors.length === 0 && formulaHas(inp.formula, FORMULA_ROOM) && inp.To > 0 && inp.Mo > inp.To) errors.push(`Mo must be at or below To: it counts, for each piece, the coordinating turns that find the cache expired, found Mo ${inp.Mo} and To ${inp.To}`);
  // Formula 2026-12-12 bounds the context by the window: K and C0 inside W, and after a
  // compaction one turn of growth must still fit in W on a side that compacts.
  if (errors.length === 0 && formulaHas(inp.formula, FORMULA_WINDOW)) {
    if (inp.K > inp.W) errors.push(`K must be at or below W under formula ${inp.formula}: the compaction point is inside the window, found K ${inp.K} and W ${inp.W}`);
    if (inp.C0 > inp.W) errors.push(`C0 must be at or below W, found C0 ${inp.C0} and W ${inp.W}; read C0 and W from the same usage report`);
    const g = formulaTerms(inp).G, cRe = inp.B + (inp.S ?? KEEP_DEFAULT) + inp.R;
    const compacts = inp.C0 + inp.T * g > inp.K || inp.B + inp.R + inp.T * g > inp.K;
    if (compacts && cRe + g > inp.W) errors.push(`after a compaction the context is B + S + R = ${cRe}, and one turn of growth ${g} takes it above W ${inp.W}: the working set does not fit this window; split the stage into pieces with a smaller R`);
  }
  return errors;
}

/** The model row for an id, with its family, or null. */
export function findModel(table, id) {
  for (const [family, f] of Object.entries(table.families ?? {})) {
    // Own keys only: an id such as "constructor" is a property of every object, not a row (F10-5).
    const m = Object.hasOwn(f.models ?? {}, id) ? f.models[id] : null;
    if (m) return { id, family, ...m };
  }
  return null;
}

/**
 * The model for a class in one family: that class, else the next class up,
 * never down (step 3.1). Null when the family has none at or above it.
 */
export function modelForClass(table, family, cls) {
  const models = Object.entries(table.families?.[family]?.models ?? {});
  const ranks = Object.entries(CLASS_RANK).filter(([, r]) => r >= CLASS_RANK[cls]).sort((a, b) => a[1] - b[1]);
  for (const [want] of ranks) {
    const hit = models.find(([, m]) => m.class === want);
    if (hit) return { id: hit[0], family, ...hit[1] };
  }
  return null;
}

/** A model id, or a class name resolved in the given family. */
export function resolveModel(table, ref, family) {
  return Object.hasOwn(CLASS_RANK, ref) ? modelForClass(table, family, ref) : findModel(table, ref);
}

/** The lifetime a formula prices writes at: the stated ttl from formula 2026-11-11, else 5m. */
export function effectiveTtl(inp) {
  return formulaHas(inp.formula, FORMULA_TTL) ? (inp.ttl ?? TTL_DEFAULT) : TTL_DEFAULT;
}

/**
 * Names of the figures step 1.4 needs that are null for this model when writes
 * live `ttl` (pass effectiveTtl(inp)): under 1h, cache_write_1h null or absent.
 */
export function missingPrices(model, ttl = TTL_DEFAULT) {
  const keys = ttl === "1h" ? [...PRICE_KEYS, WRITE_KEY["1h"]] : PRICE_KEYS;
  const missing = keys.filter((k) => model[k] === null || model[k] === undefined);
  if (model.class === null || model.class === undefined) missing.push("class");
  const lc = model.long_context;
  if (lc) for (const k of keys) if (lc[k] === null || (k === WRITE_KEY["1h"] && lc[k] === undefined)) missing.push(`long_context.${k}`);
  return missing;
}

/** Per-token rates for one request whose prompt is `contextTokens` long, writes living `ttl`. */
export function ratesAt(model, contextTokens, ttl = TTL_DEFAULT) {
  const lc = model.long_context;
  const tier = Boolean(lc) && contextTokens > lc.threshold_tokens;
  const p = tier ? lc : model;
  const u = USD_PER_TOKEN_PER_TABLE_UNIT;
  const cw = p[WRITE_KEY[ttl]];
  if (typeof cw !== "number") throw new Error(`ratesAt: ${model.id ?? "the model"} has no ${WRITE_KEY[ttl]}${tier ? " in its long_context tier" : ""} for ttl ${ttl}; check missingPrices(model, ttl) first (SKILL.md step 1.4.4)`);
  return { cr: p.cache_read * u, cw: cw * u, out: p.output * u, tier };
}

/**
 * The compaction rule of formula 2026-12-12 for one session, or null before it.
 * The session compacts before a turn that would end above K; its context then
 * goes back to cRe = B + S + R (its baseline, what the compaction keeps, and its
 * working set read again), and each compaction costs `rewrite` = S + R tokens
 * written to cache and `restate` = H tokens of output (SKILL.md step 2,
 * penalty_compaction). R and B are the session's own: the stage's for the two
 * sides and a coordinator, Ra for an acceptance, a piece's own for a piece.
 */
export function windowOf(inp, R, B = inp.B) {
  if (!formulaHas(inp.formula, FORMULA_WINDOW)) return null;
  const S = inp.S ?? KEEP_DEFAULT;
  return { K: inp.K, cRe: B + S + R, rewrite: S + R, restate: inp.H };
}

/**
 * The context of one session turn by turn, before any price: `reads[t - 1]` is
 * what turn t reads (its midpoint), `compactions` how many times the session
 * goes back to window.cRe, `peak` the largest context at the end of a turn and
 * `average` the mean read (step 1.3's C_cont or C_fresh). Without a window
 * (formulas before 2026-12-12) turn t reads cStart + (t - 1/2) * G with no limit.
 * With one, a turn whose end would pass K is preceded by a compaction; where
 * cRe + G is above K too, the session compacts before every turn (`thrashes`).
 */
export function contextPath({ cStart, T, G, window = null }) {
  const reads = new Array(T);
  let c = cStart, compactions = 0, peak = cStart, sum = 0;
  for (let t = 1; t <= T; t += 1) {
    if (window && c + G > window.K) {
      c = window.cRe;
      compactions += 1;
    }
    reads[t - 1] = window ? c + G / 2 : cStart + (t - 0.5) * G;
    c = window ? c + G : cStart + t * G;
    sum += reads[t - 1];
    if (c > peak) peak = c;
  }
  const thrashes = Boolean(window) && compactions > 0 && window.cRe + G > window.K;
  return { reads, compactions, peak, average: sum / T, thrashes };
}

/**
 * T turns of one session on one model. Each turn reads its context (contextPath)
 * from cache, writes G new tokens to cache, emits O, and rewrites its whole
 * context M / T times (cache misses spread evenly over the stage). With a window
 * (formula 2026-12-12), `penalty` is the compaction penalty once for each
 * compaction, at the model's base rates: rewrite * p_cache_write + restate * p_output.
 */
export function sessionTurns(model, { cStart, T, G, O, M, ttl = TTL_DEFAULT, window = null }) {
  const path = contextPath({ cStart, T, G, window });
  const s = { reads: 0, writes: 0, output: 0, misses: 0, tierTurns: 0, compactions: path.compactions, peak: path.peak, average: path.average, thrashes: path.thrashes, penalty: 0 };
  for (const c of path.reads) {
    const r = ratesAt(model, c, ttl);
    s.reads += c * r.cr;
    s.writes += G * r.cw;
    s.output += O * r.out;
    s.misses += (M / T) * c * (r.cw - r.cr);
    if (r.tier) s.tierTurns += 1;
  }
  if (window && path.compactions > 0) {
    // At base rates, as the penalty always was: the summary's size, which decides any tier, is not known.
    const cb = ratesAt(model, 0, ttl);
    s.penalty = path.compactions * (window.rewrite * cb.cw + window.restate * cb.out);
  }
  return s;
}

/**
 * A fresh session (or sub-agent) on one model: the first read of B + R at the
 * cache-write rate, T turns from there, and L rediscovery turns priced at the
 * average context. With a window (formula 2026-12-12) it compacts like any
 * session and pays penaltyCompaction; before it, it never does. The handoff
 * that precedes it is priced by the caller.
 */
export function freshSession(model, { B, R, T, G, O, M = 0, L = 0, ttl = TTL_DEFAULT, window = null }) {
  const cStart = B + R;
  const first = cStart * ratesAt(model, cStart, ttl).cw;
  const turns = sessionTurns(model, { cStart, T, G, O, M, ttl, window });
  const cAvg = window ? turns.average : cStart + (T * G) / 2;
  const r = ratesAt(model, cAvg, ttl);
  const loss = L * (cAvg * r.cr + G * r.cw + O * r.out);
  const penaltyCompaction = turns.penalty;
  return { first, ...turns, penaltyCompaction, loss, cAvg, total: first + turns.reads + turns.writes + turns.output + turns.misses + penaltyCompaction + loss };
}

/**
 * The room a piece keeps below K (formula 2026-12-24, step 2, rule 4): one more turn of
 * growth G, or the handoff H where that is larger, because T does not count the handoff's
 * turn. 0 before that formula, where a piece could end at K exactly.
 */
export function pieceRoom(inp, G) {
  return formulaHas(inp.formula, FORMULA_ROOM) ? Math.max(G, inp.H) : 0;
}

/**
 * The tokens left below K at the end of one session that does not compact, and whether that is
 * less than pieceRoom (`short`: one turn more than planned, or its handoff, would compact it).
 */
function roomLeft(inp, { B, R, T, G }) {
  const room = pieceRoom(inp, G), left = inp.K - (B + R + T * G);
  return { room, left, short: left >= 0 && left < room };
}

/** The coordinator's cache misses for each piece: Mo, else the default for the lifetime; 0 before formula 2026-12-24. */
export function coordMisses(inp) {
  return formulaHas(inp.formula, FORMULA_ROOM) ? (inp.Mo ?? COORD_MISSES_DEFAULT[effectiveTtl(inp)]) : 0;
}

/** Growth per turn and the miss count under a formula. */
function formulaTerms(inp) {
  const isNew = formulaHas(inp.formula, FORMULA_GROWTH);
  return { G: isNew ? inp.F + inp.O : inp.F, M: isNew ? (inp.M ?? 0) : 0, isNew, ttl: effectiveTtl(inp) };
}

/**
 * cost_coord (formula 2026-11-10): To turns per piece, times `pieces`, of the
 * session that coordinates a plan after its briefs are written (start, note,
 * verify, merge, record). `continues` true: this session stays, so its turns
 * run from C0 + H on its own model (the continue side's arithmetic); false: a
 * fresh session of `model` that first reads B + H. Growth Fo + Oo, output Oo;
 * from formula 2026-12-24, coordMisses(inp) misses for each piece at the average
 * context (it waits for a piece longer than its cache entry lives), none before;
 * the continue side's compaction penalty when the coordinator would cross K
 * (before formula 2026-12-12 once, from it once for each compaction, restarting
 * at B + S + R). No turns, no session: 0.
 */
export function coordCost(inp, model, pieces, continues) {
  if (!(Number.isInteger(pieces) && pieces >= 1)) throw new Error(`coordCost: pieces must be a whole number, 1 or more, found ${JSON.stringify(pieces)}`);
  const turns = (inp.To ?? 0) * pieces;
  const Oo = inp.Oo ?? COORD_O_DEFAULT;
  const G = (inp.Fo ?? COORD_F_DEFAULT) + Oo;
  const cStart = continues ? inp.C0 + inp.H : inp.B + inp.H;
  const base = { model: model.id, continues, pieces, turns, G, O: Oo, cStart, crosses: false };
  if (turns === 0) return { ...base, first: 0, reads: 0, writes: 0, output: 0, misses: 0, tierTurns: 0, penaltyCompaction: 0, total: 0 };
  const ttl = effectiveTtl(inp);
  const first = continues ? 0 : cStart * ratesAt(model, cStart, ttl).cw;
  // The continue side's penalty with the stage's R as the re-read (F7-7): the
  // record does not size a coordinator's working set apart, and the term is
  // small (0.975 of 62.24 USD in the one case worked, Tsunami at To 40).
  const window = windowOf(inp, inp.R);
  const s = sessionTurns(model, { cStart, T: turns, G, O: Oo, M: coordMisses(inp) * pieces, ttl, window });
  const crosses = cStart + turns * G > inp.K;
  const cb = ratesAt(model, 0, ttl);
  const penaltyCompaction = window ? s.penalty : crosses ? inp.R * cb.cw + inp.H * cb.out : 0;
  return { ...base, crosses, first, ...s, penaltyCompaction, total: first + s.reads + s.writes + s.output + s.misses + penaltyCompaction };
}

/**
 * The plan's cost_coord at the coordinator. `coordinator` null or undefined:
 * this session. A model: from formula 2026-11-11 another session on that
 * model, the current one included (F7-3); before it, this session when the id
 * is the current model's, as the records of 2026-11-10 applied it. To counts
 * as 0 before formula 2026-11-10, so the older formulas reproduce their records.
 */
export function planCoord(inp, current, coordinator, pieces) {
  const x = formulaHas(inp.formula, FORMULA_COORD) ? inp : { ...inp, To: 0 };
  return coordCost(x, coordinator ?? current, pieces, coordContinues(inp, current, coordinator));
}

/** Whether the coordinator is this session (planCoord's rule); it needs no price. */
export function coordContinues(inp, current, coordinator) {
  return !coordinator || (!formulaHas(inp.formula, FORMULA_TTL) && coordinator.id === current.id);
}

/**
 * Step 1.3: growth and the context figures, before any price. Before formula
 * 2026-12-12, C_cont and C_fresh are the closed forms with no limit. From it,
 * they are each side's average read with its compactions (contextPath), equal
 * to the closed forms when the side stays at or below K; it adds C_re, the
 * compactions of each side, whether the fresh side crosses K, and the peaks.
 */
export function growth(inp) {
  const { G, M } = formulaTerms(inp);
  const cEnd = inp.C0 + inp.T * G;
  const base = { G, M, L: inp.L ?? 0, cEnd, crosses: cEnd > inp.K, cCont: inp.C0 + (inp.T * G) / 2, cFresh: inp.B + inp.R + (inp.T * G) / 2 };
  const window = windowOf(inp, inp.R);
  if (!window) return base;
  const cont = contextPath({ cStart: inp.C0, T: inp.T, G, window });
  const fresh = contextPath({ cStart: inp.B + inp.R, T: inp.T, G, window });
  const cEndFresh = inp.B + inp.R + inp.T * G;
  return {
    ...base, S: inp.S ?? KEEP_DEFAULT, cRe: window.cRe, cCont: cont.average, cFresh: fresh.average,
    cEndFresh, crossesFresh: cEndFresh > inp.K, nCont: cont.compactions, nFresh: fresh.compactions,
    peakCont: cont.peak, peakFresh: fresh.peak, thrashes: cont.thrashes || fresh.thrashes,
    freshRoom: roomLeft(inp, { B: inp.B, R: inp.R, T: inp.T, G }),
  };
}

/** Step A, `continue`: this session, on its own model, for T more turns. */
export function continueSide(inp, current) {
  const g = growth(inp);
  const ttl = effectiveTtl(inp);
  const window = windowOf(inp, inp.R);
  const ct = sessionTurns(current, { cStart: inp.C0, T: inp.T, G: g.G, O: inp.O, M: g.M, ttl, window });
  // The compaction's re-read and re-statement, at base rates: the summary's
  // size, which decides any tier, is unknown. From formula 2026-12-12 once for
  // each compaction, with the kept tokens S written again (sessionTurns).
  const cb = ratesAt(current, 0, ttl);
  const penaltyCompaction = window ? ct.penalty : g.crosses ? inp.R * cb.cw + inp.H * cb.out : 0;
  return { model: current.id, ...ct, penaltyCompaction, total: ct.reads + ct.writes + ct.output + ct.misses + penaltyCompaction };
}

/**
 * Step A, `fresh`: the handoff H written by this session at the current
 * model's output rate (formula 2026-10-27: at the target's, as the records of
 * that date did), then a fresh session on the target model, then (formula
 * 2026-11-10) cost_coord for one piece at the coordinator, default this session.
 */
export function freshSide(inp, current, target, coordinator) {
  const g = growth(inp);
  const isNew = formulaHas(inp.formula, FORMULA_GROWTH);
  const handoff = inp.H * (isNew ? ratesAt(current, inp.C0).out : ratesAt(target, 0).out);
  const fs = freshSession(target, { B: inp.B, R: inp.R, T: inp.T, G: g.G, O: inp.O, M: g.M, L: g.L, ttl: effectiveTtl(inp), window: windowOf(inp, inp.R) });
  const coord = planCoord(inp, current, coordinator, 1);
  return { model: target.id, handoff, ...fs, coord, total: handoff + fs.total + coord.total };
}

/**
 * The stage as pieces that each end at or below K (step 2, rule 4), or null where
 * the formula has no such rule or the fresh side never compacts. At the stage's R
 * a piece holds `turnsMax` = floor((K - B - R - E) / G) turns, where E is pieceRoom (0 before
 * formula 2026-12-24, so a piece could end at K with no room, finding F19). The stage needs
 * `count` = ceil(T / turnsMax) of them, as equal as whole turns allow. Each is a
 * fresh session on the target: its own first read and one handoff H (the first
 * written by this session, each later one by the piece before it), its share of M,
 * and cost_coord for `count` pieces; L falls on the first piece. `count` and
 * `total` are null when no turn fits at this R; `possible` is false when none fits
 * at any R, and `maxR` is the largest R that leaves room for one turn.
 */
export function piecesPlan(inp, current, target, coordinator) {
  if (!formulaHas(inp.formula, FORMULA_PIECES)) return null;
  const g = growth(inp);
  if (g.nFresh === 0) return null;
  const reserve = pieceRoom(inp, g.G);
  const maxR = inp.K - inp.B - g.G - reserve;
  const room = inp.K - inp.B - inp.R - reserve;
  const turnsMax = room >= g.G && g.G > 0 ? Math.floor(room / g.G) : 0;
  const base = { turnsMax, maxR, reserve, possible: maxR >= 0 };
  if (turnsMax === 0) return { ...base, count: null, turns: [], total: null };
  const count = Math.ceil(inp.T / turnsMax);
  const longer = inp.T % count;
  const turns = Array.from({ length: count }, (_, k) => Math.floor(inp.T / count) + (k < longer ? 1 : 0));
  const sessions = turns.map((T, k) => freshSession(target, { B: inp.B, R: inp.R, T, G: g.G, O: inp.O, M: (g.M * T) / inp.T, L: k === 0 ? g.L : 0, ttl: effectiveTtl(inp), window: windowOf(inp, inp.R) }));
  const first = sessions.reduce((sum, x) => sum + x.first, 0);
  const work = sessions.reduce((sum, x) => sum + x.total - x.first, 0);
  const handoffs = inp.H * (ratesAt(current, inp.C0).out + (count - 1) * ratesAt(target, 0).out);
  const coord = planCoord(inp, current, coordinator, count);
  return { ...base, count, turns, handoffs, first, work, coord, total: handoffs + first + work + coord.total };
}

/** Step A in full: both sides, the pieces where the fresh side compacts, and the draft verdict. */
export function stepA(inp, current, target, coordinator) {
  const g = growth(inp);
  const cont = continueSide(inp, current);
  const fresh = freshSide(inp, current, target, coordinator);
  const pieces = piecesPlan(inp, current, target, coordinator);
  const classUp = CLASS_RANK[target.class] > CLASS_RANK[current.class];
  return { formula: inp.formula, ...g, cont, fresh, pieces, classUp, verdict: draftVerdict(cont.total, fresh.total, { compacted: inp.compacted, crosses: g.crosses, classUp, pieces }) };
}

/**
 * Break-even turns T* = (H*p_out + (B+R)*p_cw + cost_coord) / ((C0 - B - R) * p_cr'), with
 * p_cr' = p_cr + (M/T)(p_cw - p_cr). Growth cancels: C_cont - C_fresh = C0 - B - R.
 * `settles` lists why it cannot stand in for the full step; empty means T < T*
 * settles step A as continue.
 */
export function breakEven(inp, current, target, a) {
  if (current.id !== target.id) return { turns: null, settles: ["the model changes; compare the totals"] };
  const r = ratesAt(current, 0, effectiveTtl(inp));
  // cost_coord is a fixed cost of the fresh plan: To does not grow with T.
  const fixed = inp.H * r.out + (inp.B + inp.R) * r.cw + (a.fresh.coord?.total ?? 0);
  const gap = inp.C0 - inp.B - inp.R;
  const perTurn = gap * (r.cr + (a.M / inp.T) * (r.cw - r.cr));
  const turns = gap > 0 ? fixed / perTurn : Infinity;
  const blockers = [];
  if (a.crosses) blockers.push("a compaction is ahead");
  else if (a.crossesFresh) blockers.push("the fresh side crosses K");
  if (inp.compacted) blockers.push("the session has compacted");
  if (a.L > 0) blockers.push("L is above 0");
  if (a.cont.tierTurns > 0 || a.fresh.tierTurns > 0 || ratesAt(current, inp.B + inp.R).tier) blockers.push("a long-context tier applies");
  if (inp.T >= turns) blockers.push(`T ${inp.T} is not under T*`);
  return { turns, fixed, gap, settles: blockers };
}

/**
 * The split: this session writes the brief (size H), a fresh sonnet-class
 * session runs the stage, a fresh opus-class session accepts it over Ta turns
 * reading Ra, and (formula 2026-11-10) cost_coord for its two pieces at the
 * coordinator, default this session. Null when Ta or Ra is not stated.
 */
export function splitCost(inp, current, runner, acceptor, coordinator) {
  if (inp.Ta === undefined || inp.Ra === undefined) return null;
  const { G, M, ttl } = formulaTerms(inp);
  const brief = inp.H * ratesAt(current, inp.C0).out;
  const run = freshSession(runner, { B: inp.B, R: inp.R, T: inp.T, G, O: inp.O, M, L: inp.L ?? 0, ttl, window: windowOf(inp, inp.R) });
  const accept = freshSession(acceptor, { B: inp.B, R: inp.Ra, T: inp.Ta, G, O: inp.O, ttl, window: windowOf(inp, inp.Ra) });
  const coord = planCoord(inp, current, coordinator, 2);
  return { brief, run, accept, coord, runner: runner.id, acceptor: acceptor.id, total: brief + run.total + accept.total + coord.total };
}

/** Step 3.3: one piece priced as a fresh session or sub-agent (no handoff). */
export function pieceCost(inp, model, piece) {
  const { G, ttl } = formulaTerms({ ...inp, F: piece.F, O: piece.O });
  const B = piece.B ?? inp.B;
  const fs = freshSession(model, { B, R: piece.R, T: piece.T, G, O: piece.O, M: piece.M ?? 0, ttl, window: windowOf(inp, piece.R, B) });
  return { ...fs, freshRoom: roomLeft(inp, { B, R: piece.R, T: piece.T, G }) };
}

/** Rules 1 to 3 of step 2: the class, the band, then the quality terms. */
function sideRule(costContinue, costFresh, { compacted, crosses, classUp }) {
  const margin = Math.abs(costContinue - costFresh);
  const smaller = Math.min(costContinue, costFresh);
  const percent = smaller > 0 ? (margin / smaller) * 100 : Infinity;
  if (classUp) return { side: "fresh", by: "class", margin, percent };
  if (percent > BAND_PERCENT) return { side: costContinue < costFresh ? "continue" : "fresh", by: "cost", margin, percent };
  return { side: compacted || crosses ? "fresh" : "continue", by: "quality", margin, percent };
}

/**
 * The verdict rule of step 2. `pieces` is piecesPlan's result: null leaves rules 1
 * to 3 alone, as every formula before 2026-12-22 does. With it, rule 4 turns fresh
 * into pieces, by the same reason. By cost, the pieces must beat continuing by more
 * than the band themselves; where they do not (`costFails`), the quality terms
 * decide between pieces and continue. `whole` is rule 5's verdict for a stage that
 * no split helps: rules 1 to 3 with `crosses` false, because both sides reach K. It
 * is the draft itself, marked `noSplit`, where no turn fits at any R. The margin is
 * always continue against fresh.
 */
export function draftVerdict(costContinue, costFresh, { compacted, crosses, classUp, pieces = null }) {
  const v = sideRule(costContinue, costFresh, { compacted, crosses, classUp });
  if (!pieces || v.side !== "fresh") return v;
  const whole = sideRule(costContinue, costFresh, { compacted, crosses: false, classUp });
  if (!pieces.possible) return { ...whole, noSplit: true };
  const costFails = v.by === "cost" && !(pieces.total !== null && costContinue - pieces.total > (BAND_PERCENT / 100) * pieces.total);
  if (costFails && !compacted && !crosses) return { ...v, side: "continue", by: "quality", costFails };
  return { ...v, side: "pieces", by: costFails ? "quality" : v.by, costFails, whole };
}

/** Round half away from zero at `places`, immune to binary noise below 1e-6. */
export function roundTo(n, places) {
  const micro = Math.round(n * 1e6);
  return Math.sign(micro) * Math.round(Math.abs(micro) / 10 ** (6 - places)) / 10 ** places;
}

/** Parses "1,000,000", "86k", "1.5m" or a number; NaN when it cannot. */
export function parseTokens(v) {
  if (typeof v === "number") return v;
  const m = String(v).trim().replace(/[,_]/g, "").match(/^(\d+(?:\.\d+)?)([km]?)$/i);
  if (!m) return Number.NaN;
  const scale = { "": 1, k: 1e3, m: 1e6 }[m[2].toLowerCase()];
  return Math.round(Number(m[1]) * scale);
}
