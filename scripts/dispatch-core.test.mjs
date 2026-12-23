// The coordinator term of formula 2026-11-10 (Stage O5, D12 option A') and the cache
// lifetime of formula 2026-11-11 (Stage O6, D15 option A), tested on the pure functions
// of dispatch-core.mjs against the repository's table of 2026-10-29, the table the
// Tsunami stage and the example of Stage O1 were priced with. The older formulas must
// give the figures their records state, whatever To and ttl say.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  FORMULAS, FORMULA_IN_FORCE, COORD_F_DEFAULT, COORD_O_DEFAULT, validateInputs, findModel, modelForClass,
  sessionTurns, freshSession, coordCost, continueSide, freshSide, splitCost, stepA, breakEven, roundTo,
  effectiveTtl, missingPrices, ratesAt, planCoord,
  FORMULA_TTL, FORMULA_WINDOW, FORMULA_PIECES, FORMULA_ROOM, COORD_MISSES_DEFAULT, coordMisses, KEEP_DEFAULT, draftVerdict, piecesPlan, contextPath, windowOf, pieceCost, growth,
} from "./dispatch-core.mjs";
import { ROOT } from "./fixtures/helpers.mjs";

const table = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", "2026-10-29.json"), "utf8"));
const fable = findModel(table, "claude-fable-5-1");
const opus = findModel(table, "claude-opus-5-5");
const sonnet = modelForClass(table, "anthropic", "sonnet");

// The inputs of examples/2026-10-29-sessiondispatch-stage-0b.md.
const stage0b = { W: 1000000, K: 970000, C0: 254081, compacted: false, T: 60, F: 3000, O: 3000, B: 86450, R: 20000, H: 2500, M: 0, L: 0, Ta: 15, Ra: 30000 };
const total = (x) => roundTo(x.total, 2);
const sum = (s) => s.reads + s.writes + s.output + s.misses;

// Stage N2f made 2026-12-12 the formula in force (the tests at the end of this file); the four
// before it keep their dates and their order. The tests below that pass FORMULA_IN_FORCE use
// stages that never reach K, where 2026-12-12 gives what 2026-11-11 gives.
test("the four older formulas keep their dates and their order", () => {
  assert.deepEqual([...FORMULAS].slice(0, 4), ["2026-10-27", "2026-10-29", "2026-11-10", "2026-11-11"]);
  assert.notEqual(FORMULA_IN_FORCE, "2026-11-11");
});

// Formula 2026-11-11. The table of 2026-10-29 has no cache_write_1h; these rows add the
// page's figure (2 times input, read 2026-11-10) so the lifetime can be priced by hand.
const with1h = (m) => ({ ...m, cache_write_1h: m.input * 2 });
const sonnet1h = with1h(sonnet);
// Scenario 23: Sonnet to Sonnet, C0 180,000, B 86,450, R 15,000, H 2,500, T 45, F 3,000, O 1,500.
const sc23 = { W: 1000000, K: 970000, C0: 180000, compacted: true, T: 45, F: 3000, O: 1500, B: 86450, R: 15000, H: 2500, M: 0, L: 0 };

test("ttl is 5m or 1h, or left out for 5m; it is ignored before formula 2026-11-11", () => {
  const ok = { ...stage0b, formula: FORMULA_IN_FORCE };
  assert.deepEqual(validateInputs({ ...ok, ttl: "1h" }), []);
  assert.deepEqual(validateInputs({ ...ok, ttl: "5m" }), []);
  assert.match(validateInputs({ ...ok, ttl: "30m" }).join("\n"), /ttl must be 5m or 1h .* found "30m"/);
  assert.equal(effectiveTtl({ formula: FORMULA_IN_FORCE }), "5m");
  assert.equal(effectiveTtl({ formula: FORMULA_IN_FORCE, ttl: "1h" }), "1h");
  assert.equal(effectiveTtl({ formula: "2026-11-10", ttl: "1h" }), "5m");
});

test("under 1h a row without cache_write_1h is a null price, and ratesAt refuses it", () => {
  assert.deepEqual(missingPrices(sonnet), []);
  assert.deepEqual(missingPrices(sonnet, "1h"), ["cache_write_1h"]);
  assert.deepEqual(missingPrices(sonnet1h, "1h"), []);
  const haiku = { id: "h", class: "haiku", input: 0.1, output: 0.5, cache_read: 0.01, cache_write: 0.125, cache_write_1h: 0.2, long_context: { threshold_tokens: 100000, input: 0.5, output: 2.5, cache_read: 0.05, cache_write: 0.625 } };
  assert.deepEqual(missingPrices(haiku, "1h"), ["long_context.cache_write_1h"]);
  assert.throws(() => ratesAt(sonnet, 0, "1h"), /has no cache_write_1h for ttl 1h/);
  assert.ok(Math.abs(ratesAt(sonnet1h, 0, "1h").cw - 4e-6) < 1e-15);
  assert.ok(Math.abs(ratesAt(sonnet1h, 0, "5m").cw - 2.5e-6) < 1e-15);
});

test("formula 2026-11-11 at 5m gives what 2026-11-10 gives; at 1h only the write terms move", () => {
  const coordinated = { ...stage0b, To: 30, Mo: 0 }; // the misses are formula 2026-12-24's own term
  const a10 = stepA({ ...coordinated, formula: "2026-11-10" }, fable, opus);
  const a11 = stepA({ ...coordinated, formula: FORMULA_IN_FORCE, ttl: "5m" }, fable, opus);
  assert.equal(a11.cont.total, a10.cont.total);
  assert.equal(a11.fresh.total, a10.fresh.total);
  // Scenario 23 on the continue side, by hand: writes T * G * cw, everything else unchanged.
  const c5 = stepA({ ...sc23, formula: FORMULA_IN_FORCE }, sonnet1h, sonnet1h).cont;
  const c1 = stepA({ ...sc23, formula: FORMULA_IN_FORCE, ttl: "1h" }, sonnet1h, sonnet1h).cont;
  assert.ok(Math.abs(c5.writes - 45 * 4500 * 2.5e-6) < 1e-9);
  assert.ok(Math.abs(c1.writes - 45 * 4500 * 4e-6) < 1e-9);
  assert.equal(c1.reads, c5.reads);
  assert.equal(c1.output, c5.output);
});

test("scenario 23 at To 0: T* is 35.5 turns at 5m and 54.8 at 1h (F7-1, by hand)", () => {
  // (H * p_out + (B + R) * p_cw) / ((C0 - B - R) * p_cr): (0.025 + 101,450 x 2.5e-6) / (78,550 x 0.1e-6) = 35.47;
  // with p_cw 4e-6: (0.025 + 0.4058) / 0.007855 = 54.84.
  for (const [ttl, want] of [["5m", 35.47], ["1h", 54.84]]) {
    const inp = { ...sc23, compacted: false, formula: FORMULA_IN_FORCE, ttl, To: 0 };
    const be = breakEven(inp, sonnet1h, sonnet1h, stepA(inp, sonnet1h, sonnet1h));
    assert.equal(roundTo(be.turns, 2), want);
  }
});

test("a coordinator the plan names is another session from formula 2026-11-11, even on the current model (F7-3)", () => {
  const inp = { ...stage0b, To: 30 };
  const here = planCoord({ ...inp, formula: FORMULA_IN_FORCE }, fable, undefined, 1);
  const named = planCoord({ ...inp, formula: FORMULA_IN_FORCE }, fable, fable, 1);
  const before = planCoord({ ...inp, formula: "2026-11-10" }, fable, fable, 1);
  assert.equal(here.continues, true);
  assert.equal(named.continues, false);
  assert.equal(named.cStart, stage0b.B + stage0b.H);
  assert.equal(before.continues, true, "the records of 2026-11-10 named the current model for this session");
  assert.ok(named.total < here.total, "a fresh Fable coordinator reads B + H, not C0 + H");
});

test("To is a whole number of turns per piece, 0 or more; Fo and Oo are token counts", () => {
  const ok = { ...stage0b, formula: FORMULA_IN_FORCE };
  assert.deepEqual(validateInputs({ ...ok, To: 0 }), []);
  assert.deepEqual(validateInputs({ ...ok, To: 30, Fo: 3000, Oo: 3000 }), []);
  assert.deepEqual(validateInputs(ok), [], "To may be left out; it then counts as 0");
  assert.match(validateInputs({ ...ok, To: 2.5 }).join("\n"), /To must be a whole number of turns, 0 or more, per piece, found 2\.5/);
  assert.match(validateInputs({ ...ok, To: -1 }).join("\n"), /To must be a non-negative number or left out, found -1/);
  assert.match(validateInputs({ ...ok, Oo: "x" }).join("\n"), /Oo must be a non-negative number or left out/);
});

test("formula 2026-10-29 still gives the Stage O1 example's 20.01, 9.49 and 7.23 USD, with or without To", () => {
  for (const extra of [{}, { To: 30 }]) {
    const inp = { ...stage0b, ...extra, formula: "2026-10-29" };
    const a = stepA(inp, fable, opus);
    assert.equal(total(a.cont), 20.01);
    assert.equal(total(a.fresh), 9.49);
    assert.equal(total(splitCost(inp, fable, sonnet, opus)), 7.23);
  }
});

test("cost_coord on the current model is the continue side's arithmetic from C0 + H", () => {
  const inp = { ...stage0b, formula: FORMULA_IN_FORCE, To: 30, Mo: 0 };
  const c = coordCost(inp, fable, 2, true);
  const G = COORD_F_DEFAULT + COORD_O_DEFAULT;
  const want = sessionTurns(fable, { cStart: stage0b.C0 + stage0b.H, T: 60, G, O: COORD_O_DEFAULT, M: 0 });
  assert.equal(c.turns, 60);
  assert.equal(c.cStart, stage0b.C0 + stage0b.H);
  assert.equal(c.penaltyCompaction, 0);
  assert.ok(Math.abs(c.total - sum(want)) < 1e-9);
  // Fo and Oo override the writing-heavy defaults.
  const lean = coordCost({ ...inp, Fo: 1000, Oo: 500 }, fable, 2, true);
  assert.ok(Math.abs(lean.total - sum(sessionTurns(fable, { cStart: 256581, T: 60, G: 1500, O: 500, M: 0 }))) < 1e-9);
});

test("cost_coord on another model is a fresh session reading B + H; To 0 costs nothing", () => {
  const inp = { ...stage0b, formula: FORMULA_IN_FORCE, To: 30, Mo: 0 };
  const c = coordCost(inp, sonnet, 1, false);
  const want = freshSession(sonnet, { B: stage0b.B, R: stage0b.H, T: 30, G: 6000, O: 3000 });
  assert.equal(c.cStart, stage0b.B + stage0b.H);
  assert.ok(Math.abs(c.total - want.total) < 1e-9);
  assert.equal(coordCost({ ...inp, To: 0 }, sonnet, 4, false).total, 0);
  assert.equal(coordCost({ ...inp, To: undefined }, fable, 4, true).total, 0);
});

test("formula 2026-11-11: a coordinator that crosses K pays the continue side's compaction penalty once", () => {
  const inp = { ...stage0b, formula: "2026-11-11", To: 40, K: 500000 };
  const c = coordCost(inp, fable, 2, true);
  assert.equal(c.crosses, true);
  assert.ok(Math.abs(c.penaltyCompaction - (stage0b.R * 12.5e-6 + stage0b.H * 50e-6)) < 1e-9);
});

test("under 2026-11-10 the fresh side carries To for 1 piece and the split for 2, at the coordinator's model", () => {
  const old = { ...stage0b, formula: "2026-10-29" };
  const inp = { ...stage0b, formula: FORMULA_IN_FORCE, To: 30 };
  const fOld = freshSide(old, fable, opus), fNew = freshSide(inp, fable, opus);
  assert.ok(Math.abs(fNew.total - fOld.total - coordCost(inp, fable, 1, true).total) < 1e-9);
  assert.ok(Math.abs(fNew.coord.total - coordCost(inp, fable, 1, true).total) < 1e-9);
  const sOld = splitCost(old, fable, sonnet, opus), sNew = splitCost(inp, fable, sonnet, opus);
  assert.ok(Math.abs(sNew.total - sOld.total - coordCost(inp, fable, 2, true).total) < 1e-9);
  // A sonnet coordinator: a fresh session, priced at sonnet rates.
  const sSon = splitCost(inp, fable, sonnet, opus, sonnet);
  assert.ok(Math.abs(sSon.total - sOld.total - coordCost(inp, sonnet, 2, false).total) < 1e-9);
  assert.ok(sSon.total < sNew.total);
  // To 0: the formulas agree.
  assert.ok(Math.abs(freshSide({ ...inp, To: 0 }, fable, opus).total - fOld.total) < 1e-9);
  assert.ok(Math.abs(splitCost({ ...inp, To: 0 }, fable, sonnet, opus).total - sOld.total) < 1e-9);
});

test("T* adds the fresh plan's cost_coord to its fixed cost", () => {
  const same = { ...stage0b, formula: FORMULA_IN_FORCE, To: 4 };
  const a = stepA(same, fable, fable);
  const be = breakEven(same, fable, fable, a);
  const r = 0.25e-6, cw = 12.5e-6, out = 50e-6;
  const fixed = same.H * out + (same.B + same.R) * cw + a.fresh.coord.total;
  assert.ok(Math.abs(be.fixed - fixed) < 1e-9);
  assert.ok(Math.abs(be.turns - fixed / ((same.C0 - same.B - same.R) * r)) < 1e-9);
});

// F8-3 (2026-11-10): the compaction penalty is a write term too. Two seeded faults that priced
// it at the 5-minute figure under 1h (one on each side) passed every test and the gate, so both
// are pinned here by hand on the Sonnet row: R 20,000 x 4e-6 + H 2,500 x 10e-6 = 0.105 USD at
// 1h, and 20,000 x 2.5e-6 + 0.025 = 0.075 at 5m.
test("formula 2026-11-11: under 1h the compaction penalty is priced at the 1-hour write, for the continue side and for a coordinator (F8-3)", () => {
  const inp = { ...stage0b, formula: "2026-11-11", C0: 900000, T: 30, To: 10 }; // 900,000 + 30 x 6,000 is past K 970,000
  for (const [ttl, want] of [["1h", 0.105], ["5m", 0.075]]) {
    const cont = continueSide({ ...inp, ttl }, sonnet1h);
    assert.ok(Math.abs(cont.penaltyCompaction - want) < 1e-9, `continue side at ${ttl}: ${cont.penaltyCompaction}`);
    const coord = coordCost({ ...inp, ttl }, sonnet1h, 2, true); // 902,500 + 20 turns x 6,000 is past K
    assert.equal(coord.crosses, true);
    assert.ok(Math.abs(coord.penaltyCompaction - want) < 1e-9, `coordinator at ${ttl}: ${coord.penaltyCompaction}`);
  }
});

// Stage M6, F10-5: an id that is a property of every object is not a model.
test("findModel finds a row by its own key only", () => {
  const table = { families: { fam: { models: { "real-model": { class: "haiku" } } } } };
  assert.equal(findModel(table, "real-model")?.family, "fam");
  for (const id of ["constructor", "toString", "__proto__", "hasOwnProperty"]) assert.equal(findModel(table, id), null, id);
});

// Formula 2026-12-12 (Stage N2f, design change C10 of docs/design-2026-12-12-capability.md):
// each session is priced turn by turn and compacts before a turn that would end above K, goes
// back to B + S + R and grows again, and pays the compaction penalty once for each compaction,
// the fresh side too. Tested on the pure functions of dispatch-core.mjs against the table of
// 2026-12-06. The probe of the design's finding 5 and 6 is the first case; the older formulas
// must still give the figures their records state.
// The models below are the table of 2026-12-06's, named w* to keep them apart from the
// 2026-10-29 rows above.
const wTable = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", "2026-12-06.json"), "utf8"));
const wFable = findModel(wTable, "claude-fable-5-2");
const wOpus = findModel(wTable, "claude-opus-5-5");
const wSonnet = modelForClass(wTable, "anthropic", "sonnet");

// The probe of the design (section 7, findings 5 and 6): W 400,000, C0 157,349, T 80, F 6,500,
// O 4,000 gave C_end 997,349 and C_cont 577,349 under formula 2026-11-11, and C_fresh 572,413
// (B + R 152,413) with no penalty on the fresh side. B is the desktop app's 88,413 (design
// section 9); H 5,000 is this test's choice.
const probe = { W: 400000, K: 368000, C0: 157349, compacted: false, T: 80, F: 6500, O: 4000, B: 88413, R: 64000, H: 5000, M: 0, L: 0, ttl: "1h" };
const at = (formula, extra = {}) => ({ ...probe, ...extra, formula });

test("seven formulas, the room's in force; S defaults to the measured 30,000", () => {
  assert.deepEqual([...FORMULAS], ["2026-10-27", "2026-10-29", "2026-11-10", "2026-11-11", "2026-12-12", "2026-12-22", "2026-12-24"]);
  assert.equal(FORMULA_IN_FORCE, FORMULA_ROOM);
  assert.equal(KEEP_DEFAULT, 30000);
  assert.equal(windowOf(at(FORMULA_TTL), probe.R), null, "no window before 2026-12-12");
  assert.deepEqual(windowOf(at(FORMULA_WINDOW), probe.R), { K: 368000, cRe: 88413 + 30000 + 64000, rewrite: 94000, restate: 5000 });
  assert.equal(windowOf(at(FORMULA_WINDOW, { S: 20000 }), probe.R).cRe, 172413);
});

test("finding 5 under formula 2026-11-11: the context passes the window (the fault this formula removes)", () => {
  const g = growth(at(FORMULA_TTL));
  assert.equal(g.cEnd, 997349);
  assert.equal(g.cCont, 577349);
  assert.equal(g.cFresh, 572413);
  assert.ok(g.cCont > probe.W && g.cFresh > probe.W, "both averages are above W");
});

test("the context is never above W: each side, a coordinator, an acceptance and a piece stay at or below K", () => {
  const inp = at(FORMULA_WINDOW, { To: 40, Ta: 60, Ra: 120000 });
  const g = growth(inp);
  assert.ok(g.peakCont <= inp.K && g.peakFresh <= inp.K, `peaks ${g.peakCont} and ${g.peakFresh}`);
  assert.ok(g.cCont < inp.K && g.cFresh < inp.K);
  assert.ok(g.nCont >= 2 && g.nFresh >= 2, `compactions ${g.nCont} and ${g.nFresh}`);
  const coord = coordCost(inp, wFable, 4, true); // 160 turns of 6,000 from C0 + H
  assert.ok(coord.compactions >= 2 && coord.peak <= inp.K, `coordinator ${coord.compactions} compactions, peak ${coord.peak}`);
  const sp = splitCost(inp, wFable, wSonnet, wOpus);
  for (const s of [sp.run, sp.accept]) assert.ok(s.peak <= inp.K, `peak ${s.peak}`);
  const piece = pieceCost(inp, wOpus, { T: 200, F: 6500, O: 4000, R: 50000, B: 20000 });
  assert.ok(piece.compactions >= 3 && piece.peak <= inp.K);
  // A sweep: no stage of any length, at any growth, reads or ends above K (and so above W).
  for (const T of [1, 7, 40, 133, 500]) for (const G of [1000, 7777, 30000]) for (const C0 of [90000, 250000, 367999]) {
    const p = contextPath({ cStart: C0, T, G, window: windowOf({ ...inp, C0 }, inp.R) });
    assert.ok(p.peak <= inp.K && Math.max(...p.reads) <= inp.K, `T ${T}, G ${G}, C0 ${C0}: peak ${p.peak}`);
  }
});

test("the fresh side has the penalty, once for each compaction (finding 6)", () => {
  const before = stepA(at(FORMULA_TTL), wFable, wOpus).fresh;
  assert.equal(before.penaltyCompaction, 0, "formula 2026-11-11: the fresh side never pays it");
  const a = stepA(at(FORMULA_WINDOW), wFable, wOpus);
  const each = (m) => (KEEP_DEFAULT + probe.R) * m.cache_write_1h * 1e-6 + probe.H * m.output * 1e-6;
  assert.ok(a.crossesFresh && a.nFresh > 0);
  assert.ok(Math.abs(a.fresh.penaltyCompaction - a.nFresh * each(wOpus)) < 1e-9, `${a.fresh.penaltyCompaction}`);
  assert.ok(Math.abs(a.cont.penaltyCompaction - a.nCont * each(wFable)) < 1e-9, `${a.cont.penaltyCompaction}`);
  assert.ok(Math.abs(a.fresh.total - (a.fresh.handoff + a.fresh.first + a.fresh.reads + a.fresh.writes + a.fresh.output + a.fresh.misses + a.fresh.penaltyCompaction + a.fresh.loss + a.fresh.coord.total)) < 1e-9);
});

// The hand rule of SKILL.md step 1.3, written as the text gives it, must equal the turn loop.
function handRule(Cs, T, G, K, Cre) {
  if (Cs + T * G <= K) return { n: 0, avg: Cs + (T * G) / 2 };
  const a = Math.max(0, Math.floor((K - Cs) / G));
  const b = Math.max(1, Math.floor((K - Cre) / G));
  const n = Math.ceil((T - a) / b);
  const l = T - a - (n - 1) * b;
  return { n, avg: (a * (Cs + (a * G) / 2) + (n - 1) * b * (Cre + (b * G) / 2) + l * (Cre + (l * G) / 2)) / T };
}

test("step 1.3's hand rule (a, b, n, l, C_avg) gives the calculator's compactions and average read", () => {
  let cases = 0;
  for (const K of [160000, 368000, 970000]) for (const Cre of [100000, 150000, 158000, 170000]) {
    if (Cre > K + 50000) continue;
    for (const Cs of [86450, 126450, 155000, 159999, 200000]) for (const T of [1, 12, 45, 120]) for (const G of [2500, 4000, 6500, 10500]) {
      if (Cs > K) continue;
      const p = contextPath({ cStart: Cs, T, G, window: { K, cRe: Cre } });
      const h = handRule(Cs, T, G, K, Cre);
      assert.equal(p.compactions, h.n, `K ${K}, Cre ${Cre}, Cs ${Cs}, T ${T}, G ${G}`);
      assert.ok(Math.abs(p.average - h.avg) < 1e-6, `K ${K}, Cre ${Cre}, Cs ${Cs}, T ${T}, G ${G}: ${p.average} against ${h.avg}`);
      cases += 1;
    }
  }
  assert.ok(cases > 500, `${cases} cases`);
});

test("a side that never reaches K gives the 2026-11-11 figures to the cent", () => {
  const short = at(FORMULA_WINDOW, { T: 10, To: 4, Ta: 10, Ra: 30000 });
  const old = { ...short, formula: FORMULA_TTL };
  const a = stepA(short, wFable, wOpus), b = stepA(old, wFable, wOpus);
  assert.equal(a.nCont + a.nFresh, 0);
  for (const k of ["cont", "fresh"]) assert.ok(Math.abs(a[k].total - b[k].total) < 1e-9, k);
  assert.ok(Math.abs(splitCost(short, wFable, wSonnet, wOpus).total - splitCost(old, wFable, wSonnet, wOpus).total) < 1e-9);
});

test("after a compaction the side reads less: the new continue side is below the old one's reads, and pays more penalty", () => {
  const n = continueSide(at(FORMULA_WINDOW), wFable), o = continueSide(at(FORMULA_TTL), wFable);
  assert.ok(n.reads < o.reads);
  assert.ok(n.penaltyCompaction > o.penaltyCompaction);
  assert.equal(n.writes, o.writes, "growth is written once a turn in both");
  assert.equal(n.output, o.output);
});

test("C_re + G above K: the side compacts before every turn, and says so", () => {
  const inp = { W: 200000, K: 160000, C0: 126450, compacted: false, T: 12, F: 2500, O: 1500, B: 86450, R: 45000, H: 2500, M: 0, L: 0, formula: FORMULA_WINDOW };
  const g = growth(inp); // C_re = 86,450 + 30,000 + 45,000 = 161,450, above K
  assert.equal(g.cRe, 161450);
  assert.equal(g.thrashes, true);
  const p = contextPath({ cStart: inp.C0, T: inp.T, G: 4000, window: windowOf(inp, inp.R) });
  assert.equal(p.compactions, inp.T - Math.floor((inp.K - inp.C0) / 4000));
  assert.ok(p.peak <= inp.W);
});

test("validateInputs under the new formula: K and C0 inside W, and the working set must fit after a compaction", () => {
  const ok = at(FORMULA_WINDOW);
  assert.deepEqual(validateInputs(ok), []);
  assert.match(validateInputs({ ...ok, K: 410000 }).join("\n"), /K must be at or below W under formula 2026-12-12.*found K 410000 and W 400000/);
  assert.match(validateInputs({ ...ok, C0: 401000 }).join("\n"), /C0 must be at or below W, found C0 401000/);
  assert.match(validateInputs({ ...ok, R: 290000 }).join("\n"), /after a compaction the context is B \+ S \+ R = 408413.*above W 400000/);
  assert.match(validateInputs({ ...ok, S: -1 }).join("\n"), /S must be a non-negative number or left out/);
  // The same inputs pass under 2026-11-11, which has no window.
  assert.deepEqual(validateInputs({ ...ok, K: 410000, formula: FORMULA_TTL }), []);
  // A stage that never compacts is not refused for a large R.
  assert.deepEqual(validateInputs({ ...ok, T: 5, C0: 90000, R: 250000, K: 368000 }), []);
});

test("the short path does not settle step A when only the fresh side crosses K", () => {
  // Same model, C0 under B + R (T* is never): the continue side ends below K, the fresh side passes it.
  const inp = { W: 400000, K: 368000, C0: 150000, compacted: false, T: 30, F: 4000, O: 2000, B: 88413, R: 110000, H: 3000, M: 0, L: 0, ttl: "1h", formula: FORMULA_WINDOW };
  const a = stepA(inp, wSonnet, wSonnet);
  assert.equal(a.crosses, false);
  assert.equal(a.crossesFresh, true);
  const be = breakEven(inp, wSonnet, wSonnet, a);
  assert.equal(be.turns, Infinity);
  assert.ok(be.settles.includes("the fresh side crosses K"), be.settles.join("; "));
  assert.deepEqual(breakEven({ ...inp, formula: FORMULA_TTL }, wSonnet, wSonnet, stepA({ ...inp, formula: FORMULA_TTL }, wSonnet, wSonnet)).settles, [], "formula 2026-11-11 settles it by break-even");
});

test("a coordinator pays the penalty once for each compaction and restarts at B + S + R", () => {
  const inp = at(FORMULA_WINDOW, { To: 40 });
  const c = coordCost(inp, wFable, 4, true);
  const each = (KEEP_DEFAULT + probe.R) * wFable.cache_write_1h * 1e-6 + probe.H * wFable.output * 1e-6;
  assert.ok(c.crosses);
  assert.ok(Math.abs(c.penaltyCompaction - c.compactions * each) < 1e-9);
  const old = coordCost({ ...inp, formula: FORMULA_TTL }, wFable, 4, true);
  const once = probe.R * wFable.cache_write_1h * 1e-6 + probe.H * wFable.output * 1e-6;
  assert.ok(Math.abs(old.penaltyCompaction - once) < 1e-9, "formula 2026-11-11: once, R and H only");
  assert.ok(sessionTurns(wFable, { cStart: 0, T: 1, G: 1, O: 1, M: 0, ttl: "1h" }).penalty === 0);
  assert.equal(freshSession(wFable, { B: 1, R: 1, T: 1, G: 1, O: 1, ttl: "1h" }).penaltyCompaction, 0);
});

// Formula 2026-12-22 (Stage T1a, decision D30): the costs of 2026-12-12 and a new verdict rule.
// Where the rules give fresh and the fresh side compacts too, a fresh session that runs the
// skill at its start gets fresh again (finding A1), so the verdict is pieces that each end at
// or below K. The probe is that case: 4 compactions on each side, same model.
test("D30: fresh becomes pieces where the fresh side compacts too; 2026-12-12 still says fresh, and no cost moves", () => {
  const was = stepA(at(FORMULA_WINDOW), wSonnet, wSonnet), now = stepA(at(FORMULA_PIECES), wSonnet, wSonnet);
  assert.equal(now.nFresh, 4);
  assert.deepEqual([was.verdict.side, was.verdict.by], ["fresh", "quality"]);
  assert.deepEqual([now.verdict.side, now.verdict.by], ["pieces", "quality"]);
  assert.equal(now.cont.total, was.cont.total);
  assert.equal(now.fresh.total, was.fresh.total);
  assert.equal(was.pieces, null, "no pieces plan before 2026-12-22");
  // By class too: the target is above the current class.
  const up = stepA(at(FORMULA_PIECES), wSonnet, wOpus).verdict;
  assert.deepEqual([up.side, up.by], ["pieces", "class"]);
});

test("the pieces rule ends: a session that runs one piece never gets fresh or pieces for it", () => {
  let cases = 0;
  for (const T of [21, 45, 80, 133]) for (const R of [40000, 64000, 120000]) for (const G of [4000, 7000, 10500]) {
    const inp = at(FORMULA_PIECES, { T, R, F: G - 1500, O: 1500, C0: 200000 });
    const plan = piecesPlan(inp, wSonnet, wSonnet);
    if (plan === null) { assert.equal(growth(inp).nFresh, 0); continue; }
    assert.equal(plan.turns.reduce((x, y) => x + y, 0), T, "no turn is lost");
    assert.equal(plan.count, Math.ceil(T / plan.turnsMax));
    for (const t of plan.turns) {
      assert.ok(inp.B + inp.R + t * G <= inp.K, `T ${T}, R ${R}, G ${G}: a piece of ${t} turns ends above K`);
      const v = stepA({ ...inp, T: t, C0: inp.B + inp.R, compacted: false }, wSonnet, wSonnet).verdict;
      assert.equal(v.side, "continue", `T ${T}, R ${R}, G ${G}: the piece of ${t} turns hands off again`);
      cases += 1;
    }
    assert.ok(inp.B + inp.R + (plan.turnsMax + 1) * G > inp.K, "one turn more would pass K");
  }
  assert.ok(cases > 50, `${cases} pieces`);
});

test("cost_pieces is the sum of its sessions: n first reads, n handoffs, T turns, no compaction, cost_coord for n", () => {
  const inp = at(FORMULA_PIECES, { M: 2, L: 3, To: 10 });
  const p = piecesPlan(inp, wFable, wOpus);
  assert.deepEqual([p.count, p.turnsMax, p.turns], [4, 20, [20, 20, 20, 20]]);
  const u = 1e-6, G = 10500, avg = 88413 + 64000 + 10 * G, m = wOpus;
  const cw = m.cache_write_1h * u, cr = m.cache_read * u, out = m.output * u;
  assert.ok(Math.abs(p.handoffs - (5000 * wFable.output * u + 3 * 5000 * out)) < 1e-9, "the first at the current model, the rest at the target");
  assert.ok(Math.abs(p.first - 4 * 152413 * cw) < 1e-9);
  const turns = 80 * avg * cr + 80 * G * cw + 80 * 4000 * out + 2 * avg * (cw - cr) + 3 * (avg * cr + G * cw + 4000 * out);
  assert.ok(Math.abs(p.work - turns) < 1e-9, `${p.work} against ${turns}`);
  assert.equal(p.coord.pieces, 4);
  assert.ok(Math.abs(p.total - (p.handoffs + p.first + p.work + p.coord.total)) < 1e-9);
  // An uneven T: the pieces differ by one turn at most.
  assert.deepEqual(piecesPlan(at(FORMULA_PIECES, { T: 41 }), wSonnet, wSonnet).turns, [14, 14, 13]);
});

test("continue is kept where the fresh side compacts and this session wins (scenario 31's shape)", () => {
  const v = draftVerdict(3.78, 3.69, { compacted: false, crosses: false, classUp: false, pieces: { total: 3.5, possible: true } });
  assert.deepEqual([v.side, v.by], ["continue", "quality"]);
  const c = draftVerdict(1.65, 1.92, { compacted: false, crosses: true, classUp: false, pieces: { total: 2, possible: true } });
  assert.deepEqual([c.side, c.by], ["continue", "cost"], "guardrail 2 changes the final verdict, not the draft");
});

test("by cost, the pieces must win the cost themselves; else the quality terms decide", () => {
  const v = (total, extra = {}) => draftVerdict(10, 8, { compacted: false, crosses: false, classUp: false, pieces: { total, possible: true }, ...extra });
  assert.deepEqual([v(8.5).side, v(8.5).by, v(8.5).costFails], ["pieces", "cost", false]);
  assert.deepEqual([v(9.5).side, v(9.5).by, v(9.5).costFails], ["continue", "quality", true]);
  assert.deepEqual([v(9.5, { crosses: true }).side, v(9.5, { crosses: true }).by], ["pieces", "quality"]);
  assert.deepEqual([v(9.5, { compacted: true }).side, v(9.5, { compacted: true }).by], ["pieces", "quality"]);
  assert.equal(v(null).side, "continue", "no piece fits at this R: no cost to win with");
  assert.equal(v(8.5).percent, 25, "the margin stays continue against fresh");
});

test("a stage that cannot be split runs whole: crosses counts against neither side", () => {
  const v = (cc, cf, extra = {}) => draftVerdict(cc, cf, { compacted: false, crosses: true, classUp: false, pieces: { total: cf, possible: true }, ...extra }).whole;
  assert.deepEqual([v(10, 10.5).side, v(10, 10.5).by], ["continue", "quality"]);
  assert.deepEqual([v(10, 10.5, { compacted: true }).side, v(10, 10.5, { compacted: true }).by], ["fresh", "quality"]);
  assert.deepEqual([v(10, 8).side, v(10, 8).by], ["fresh", "cost"]);
  assert.deepEqual([v(10, 10.5, { classUp: true }).side, v(10, 10.5, { classUp: true }).by], ["fresh", "class"]);
});

test("no split can help: B + R + G above K needs a smaller R, and B + G above K has no R that fits", () => {
  // No turn fits at this R, and one fits at a smaller one: pieces, with no count and no cost.
  const tight = { W: 400000, K: 368000, C0: 300000, compacted: false, T: 12, F: 2000, O: 1000, B: 88413, R: 278000, H: 3000, M: 0, L: 0, ttl: "1h", formula: FORMULA_PIECES };
  assert.deepEqual(validateInputs(tight), []);
  const p = piecesPlan(tight, wSonnet, wSonnet);
  assert.deepEqual([p.turnsMax, p.count, p.total, p.possible, p.maxR], [0, null, null, true, 368000 - 88413 - 3000]);
  // B + G is above K: no R fits, so the draft is the whole stage's verdict and never pieces.
  const none = { ...tight, W: 200000, K: 100000, C0: 90000, B: 98000, R: 5000, S: 1000 };
  assert.deepEqual(validateInputs(none), []);
  assert.equal(piecesPlan(none, wSonnet, wSonnet).possible, false);
  const v = stepA(none, wSonnet, wOpus).verdict;
  assert.deepEqual([v.side, v.by, v.noSplit], ["fresh", "class", true]);
  // C_re + G above K stops no split: a piece never compacts, so it never starts from C_re.
  const thrash = { ...tight, W: 200000, K: 160000, C0: 126450, B: 86450, R: 45000, T: 30, F: 2500, O: 1500 };
  assert.equal(growth(thrash).thrashes, true);
  assert.equal(piecesPlan(thrash, wSonnet, wSonnet).turnsMax, 7);
});

// Formula 2026-12-24 (Stage T2). F19: a piece of exactly `a` turns ended at K, with no room for one
// more turn or for the handoff that T does not count. F20: the coordinator's cache misses while it
// waits for a piece had no price.
test("F19: every piece keeps room for one more turn and for its handoff; at 2026-12-22 a piece could end at K", () => {
  const was = piecesPlan(at(FORMULA_PIECES), wSonnet, wSonnet), now = piecesPlan(at(FORMULA_ROOM), wSonnet, wSonnet);
  assert.deepEqual([was.turnsMax, was.count, was.turns[0]], [20, 4, 20]);
  assert.deepEqual([now.turnsMax, now.count, now.turns[0], now.reserve], [19, 5, 16, 10500]);
  assert.ok(probe.B + probe.R + 21 * 10500 > probe.K, "the old piece of 20 turns had no room for a turn 21");
  // K set so that B + R + 20 turns is K to the token: the exact case of the finding.
  const exact = { K: probe.B + probe.R + 20 * 10500 };
  assert.equal(piecesPlan(at(FORMULA_PIECES, exact), wSonnet, wSonnet).turnsMax, 20);
  assert.equal(piecesPlan(at(FORMULA_ROOM, exact), wSonnet, wSonnet).turnsMax, 19);
  let cases = 0;
  for (const T of [21, 45, 80, 133]) for (const R of [40000, 64000, 120000]) for (const G of [4000, 7000, 10500]) for (const H of [2500, 5000, 20000]) {
    const inp = at(FORMULA_ROOM, { T, R, F: G - 1500, O: 1500, H, C0: 200000 });
    const plan = piecesPlan(inp, wSonnet, wSonnet);
    if (plan === null) { assert.equal(growth(inp).nFresh, 0); continue; }
    const why = `T ${T}, R ${R}, G ${G}, H ${H}`;
    assert.equal(plan.turns.reduce((x, y) => x + y, 0), T, `${why}: no turn is lost`);
    for (const t of plan.turns) {
      const end = inp.B + R + t * G;
      assert.ok(end + G <= inp.K && end + H <= inp.K, `${why}: a piece of ${t} turns has no room`);
      assert.equal(growth({ ...inp, T: t + 1 }).nFresh, 0, `${why}: one turn more compacts the piece`);
      assert.equal(stepA({ ...inp, T: t, C0: inp.B + R, compacted: false }, wSonnet, wSonnet).verdict.side, "continue", `${why}: the piece hands off again`);
      cases += 1;
    }
    assert.ok(inp.B + R + (plan.turnsMax + 1) * G + Math.max(G, H) > inp.K, `${why}: the piece is shorter than it needs to be`);
  }
  assert.ok(cases > 150, `${cases} pieces`);
});

test("F19: the room can take the last turn that fits, and one session with no room is named and stays one session", () => {
  const base = { W: 200000, K: 100000, C0: 90000, compacted: false, T: 20, F: 2000, O: 1000, B: 50000, R: 46000, H: 3000, S: 1000, M: 0, L: 0, ttl: "1h" };
  assert.equal(piecesPlan({ ...base, formula: FORMULA_PIECES }, wSonnet, wSonnet).turnsMax, 1);
  const p = piecesPlan({ ...base, formula: FORMULA_ROOM }, wSonnet, wSonnet);
  assert.deepEqual([p.turnsMax, p.count, p.possible, p.maxR], [0, null, true, 100000 - 50000 - 3000 - 3000]);
  // B + G fits below K, but not with the room: no R helps, so no split does.
  assert.equal(piecesPlan({ ...base, B: 95000, R: 1000, formula: FORMULA_ROOM }, wSonnet, wSonnet).possible, false);
  // T is exactly a: n_fresh is 0, so rule 4 does not start; the room is reported as short.
  const a = at(FORMULA_ROOM, { T: 20 }), g = growth(a);
  assert.deepEqual([g.nFresh, piecesPlan(a, wSonnet, wSonnet), g.freshRoom], [0, null, { room: 10500, left: 5587, short: true }]);
  assert.equal(growth(at(FORMULA_ROOM, { T: 19 })).freshRoom.short, false);
  assert.equal(growth(at(FORMULA_PIECES, { T: 20 })).freshRoom.short, false, "no room rule before 2026-12-24");
  // A piece given by the plan is judged by its own R, B and growth.
  const piece = (T) => pieceCost(a, wOpus, { T, F: 3000, O: 3000, R: 60000, B: 91037 }).freshRoom;
  assert.deepEqual([piece(36).short, piece(36).left, piece(35).short], [true, 963, false]);
});

test("F20: cost_coord has Mo misses for each piece at the coordinator's average context, and none before 2026-12-24", () => {
  const inp = at(FORMULA_ROOM, { K: 390000, C0: 100000, To: 8, Mo: 1 });
  const none = coordCost({ ...inp, Mo: 0 }, wFable, 1, true), one = coordCost(inp, wFable, 1, true);
  const avg = 100000 + 5000 + (8 * 6000) / 2, each = (wFable.cache_write_1h - wFable.cache_read) * 1e-6;
  assert.ok(Math.abs(one.misses - avg * each) < 1e-9, `${one.misses}`);
  assert.ok(Math.abs(one.total - none.total - one.misses) < 1e-9, "the miss is in the total, once");
  // Three pieces: three misses over 24 turns. Two pieces that share one wait: Mo 0.5 is one miss.
  assert.ok(Math.abs(coordCost(inp, wFable, 3, true).misses - 3 * (105000 + 72000) * each) < 1e-9);
  assert.ok(Math.abs(coordCost({ ...inp, Mo: 0.5 }, wFable, 2, true).misses - (105000 + 48000) * each) < 1e-9);
  // Another session starts from B + H; nobody coordinating has no miss.
  assert.ok(Math.abs(coordCost(inp, wSonnet, 1, false).misses - (88413 + 5000 + 24000) * (wSonnet.cache_write_1h - wSonnet.cache_read) * 1e-6) < 1e-9);
  assert.equal(coordCost({ ...inp, To: 0, Mo: undefined }, wFable, 2, true).total, 0);
  // It reaches fresh, the split and the pieces, never continue, and no older formula.
  const stage = (formula, Mo) => stepA(at(formula, { To: 8, Mo }), wFable, wOpus);
  assert.equal(stage(FORMULA_ROOM, 1).cont.total, stage(FORMULA_ROOM, 0).cont.total);
  assert.ok(stage(FORMULA_ROOM, 1).fresh.total > stage(FORMULA_ROOM, 0).fresh.total && stage(FORMULA_ROOM, 1).pieces.total > stage(FORMULA_ROOM, 0).pieces.total);
  for (const f of FORMULAS.filter((x) => x !== FORMULA_ROOM)) assert.equal(stage(f, 3).fresh.total, stage(f, 0).fresh.total, f);
  assert.equal(stage(FORMULA_ROOM, 0).fresh.total, stage(FORMULA_PIECES, undefined).fresh.total, "with no miss the total is that of 2026-12-22");
});

test("F20: Mo defaults to 1 at 5m and 0 at 1h, a stated value wins, and it cannot pass To", () => {
  assert.deepEqual({ ...COORD_MISSES_DEFAULT }, { "5m": 1, "1h": 0 });
  assert.equal(coordMisses(at(FORMULA_ROOM)), 0);
  assert.equal(coordMisses(at(FORMULA_ROOM, { ttl: "5m" })), 1);
  assert.equal(coordMisses(at(FORMULA_ROOM, { ttl: undefined })), 1, "an unknown lifetime is 5m");
  assert.equal(coordMisses(at(FORMULA_ROOM, { ttl: "5m", Mo: 0 })), 0);
  assert.equal(coordMisses(at(FORMULA_PIECES, { ttl: "5m", Mo: 2 })), 0);
  assert.match(validateInputs(at(FORMULA_ROOM, { To: 2, Mo: 3 })).join("\n"), /Mo must be at or below To.*found Mo 3 and To 2/);
  assert.match(validateInputs(at(FORMULA_ROOM, { Mo: -1 })).join("\n"), /Mo must be a non-negative number/);
  assert.deepEqual(validateInputs(at(FORMULA_ROOM, { To: 2, Mo: 0.5 })), []);
  assert.deepEqual(validateInputs(at(FORMULA_PIECES, { To: 2, Mo: 3 })), [], "ignored before 2026-12-24");
});
