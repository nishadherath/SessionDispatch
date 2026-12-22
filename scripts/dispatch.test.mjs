// The calculator's command line for formula 2026-11-11 (Stage O6): the cache lifetime
// flag and its null price, the coordinator named as another session, the per-family
// staleness rule of scripts/price-table.mjs, and a fractional turn count refused.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT, newestTableDay, rm, tmpDir } from "./fixtures/helpers.mjs";

const BASE = ["--W", "1000000", "--K", "970000", "--C0", "400000", "--T", "13", "--F", "2000", "--O", "1000",
  "--B", "86450", "--R", "13550", "--H", "2500", "--M", "0", "--L", "0", "--compacted", "no"];
const T10 = ["--table", "pricing/2026-11-10.json"];
function calc(args) {
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "dispatch.mjs"), ...BASE, ...args], { cwd: ROOT, encoding: "utf8" });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}

test("--ttl 1h prices writes at cache_write_1h and names it; a table without it is a null price (exit 3)", () => {
  const on = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--ttl", "1h", "--today", "2026-11-11"]);
  assert.equal(on.status, 0, on.out);
  assert.match(on.out, /cache_write_1h 4\.00/);
  assert.match(on.out, /T\* = .* = 14\.2 turns/);
  const old = calc(["--current", "claude-sonnet-5-5", "--target", "sonnet", "--ttl", "1h", "--table", "pricing/2026-10-29.json", "--today", "2026-11-10"]);
  assert.equal(old.status, 3, old.out);
  assert.match(old.out, /claude-sonnet-5-5 \(cache_write_1h\) unknown/);
  const bad = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--ttl", "30m", "--today", "2026-11-11"]);
  assert.equal(bad.status, 1, bad.out);
  assert.match(bad.out, /ttl must be 5m or 1h/);
});

test("under formula 2026-10-29 or 2026-11-10 --ttl changes nothing", () => {
  for (const formula of ["2026-10-29", "2026-11-10"]) {
    const a = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--formula", formula, "--today", "2026-11-11"]);
    const b = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--formula", formula, "--ttl", "1h", "--today", "2026-11-11"]);
    assert.equal(a.out, b.out, formula);
  }
});

test("--coordinator <the current model> is another session from formula 2026-11-11; --coordinator this is this session (F7-3)", () => {
  const args = [...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--To", "4", "--today", "2026-11-11"];
  const named = calc([...args, "--coordinator", "claude-sonnet-5-5"]);
  const here = calc([...args, "--coordinator", "this"]);
  const dflt = calc(args);
  assert.match(named.out, /coordinator claude-sonnet-5-5 \(sonnet\), another session/);
  assert.match(named.out, /a fresh session from B \+ H = 88,950/);
  assert.match(here.out, /coordinator claude-sonnet-5-5 \(sonnet\), this session/);
  assert.equal(dflt.out, here.out);
  const before = calc([...args, "--coordinator", "claude-sonnet-5-5", "--formula", "2026-11-10"]);
  assert.match(before.out, /, this session/, "the records of 2026-11-10 named the current model for this session");
});

test("the calculator refuses only when a family it needs is stale (exit 2)", () => {
  // pricing/2026-11-10.json: anthropic fetched 2026-11-10, openai 2026-11-04; max_age_days 14.
  const anth = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--today", "2026-11-20"]);
  assert.equal(anth.status, 0, anth.out);
  assert.match(anth.out, /anthropic fetched 2026-11-10 \(10 days of 14\)/);
  const oai = calc([...T10, "--current", "gpt-6.1-sol", "--target", "opus", "--today", "2026-11-20"]);
  assert.equal(oai.status, 2, oai.out);
  assert.match(oai.out, /family openai was fetched 2026-11-04, 16 days before 2026-11-20; past max_age_days 14/);
  const late = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--today", "2026-11-25"]);
  assert.equal(late.status, 2, late.out);
});

test("a fractional turn count on a flag is refused, not rounded", () => {
  const r = calc([...T10, "--current", "claude-sonnet-5-5", "--target", "sonnet", "--To", "2.5", "--today", "2026-11-11"]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /To must be a whole number of turns/);
});

test("google models in 2026-11-20 resolve classes, long-context tier, 1h refusal and staleness", () => {
  const T20 = ["--table", "pricing/2026-11-20.json"];
  const up = calc([...T20, "--current", "gemini-4-hydrogen", "--target", "opus", "--today", "2026-11-20"]);
  assert.equal(up.status, 0, up.out);
  assert.match(up.out, /target gemini-4-neon \(opus\)/);
  assert.match(up.out, /google fetched 2026-11-20 \(0 days of 14\)/);
  const lc = calc([...T20, "--current", "gemini-3.1-pro-preview", "--target", "haiku", "--today", "2026-11-20"]);
  assert.equal(lc.status, 0, lc.out);
  assert.match(lc.out, /target gemini-3\.5-flash-lite \(haiku\)/);
  assert.match(lc.out, /Long-context tier: 13 of 13 turns \(continue\)/);
  const oneH = calc([...T20, "--current", "gemini-4-carbon", "--target", "fable", "--ttl", "1h", "--today", "2026-11-20"]);
  assert.equal(oneH.status, 3, oneH.out);
  const stale = calc([...T20, "--current", "gemini-4-carbon", "--target", "fable", "--today", "2026-12-05"]);
  assert.equal(stale.status, 2, stale.out);
  assert.match(stale.out, /family google was fetched 2026-11-20, 15 days before 2026-12-05; past max_age_days 14/);
});

// Stage N2a (change C1): the Step B table prints the level of the model that a step means, and says
// when a raise changes nothing. The pieces come from a JSON file; the table is the one in force.
function stepB(current, target, pieces, extra = []) {
  const dir = tmpDir("dispatch-effort");
  try {
    const file = path.join(dir, "in.json");
    fs.writeFileSync(file, JSON.stringify({ pieces: pieces.map((p, i) => ({ name: `p${i}`, T: 20, F: 2000, O: 1000, R: 10000, ...p })) }));
    return calc(["--json", file, "--current", current, "--target", target, "--today", newestTableDay(), ...extra]);
  } finally { rm(dir); }
}

test("a piece on gemini-4-carbon at xhigh prints the level high and 'lever used up'; max the same (C1)", () => {
  const r = stepB("gemini-4-carbon", "fable", [{ model: "gemini-4-carbon", effort: "xhigh" }, { model: "gemini-4-carbon", effort: "max" }, { model: "gemini-4-carbon", effort: "high" }]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /\| p0 \| gemini-4-carbon \| xhigh -> high \(lever used up\) \|/);
  assert.match(r.out, /\| p1 \| gemini-4-carbon \| max -> high \(lever used up\) \|/);
  assert.match(r.out, /\| p2 \| gemini-4-carbon \| high \|/); // high is a real step on this model: no arrow, not used up
});

test("a model with the step prints it unchanged; a model with null levels says so; a lowest step is never used up (C1)", () => {
  const r = stepB("claude-fable-5-2", "fable", [
    { model: "claude-fable-5-2", effort: "xhigh" }, { model: "gemini-4-neon", effort: "xhigh" },
    { model: "gpt-6.2-sol", effort: "high" }, { model: "gemini-4-carbon", effort: "low" }, { model: "claude-opus-5-5", effort: "" },
  ]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /\| p0 \| claude-fable-5-2 \| xhigh \|/);
  assert.match(r.out, /\| p1 \| gemini-4-neon \| xhigh \|/);
  assert.match(r.out, /\| p2 \| gpt-6\.2-sol \| high \(levels unknown for gpt-6\.2-sol\) \|/);
  assert.match(r.out, /\| p3 \| gemini-4-carbon \| low \|/);
  assert.match(r.out, /\| p4 \| claude-opus-5-5 \|  \|/);
  assert.doesNotMatch(r.out, /lever used up/);
});

test("a table from before the field prints the Effort cell as given", () => {
  const r = stepB("claude-sonnet-5-5", "sonnet", [{ model: "claude-sonnet-5-5", effort: "xhigh" }], ["--table", "pricing/2026-11-10.json", "--today", "2026-11-11"]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /\| p0 \| claude-sonnet-5-5 \| xhigh \|/);
});

// Stage N2f (design change C10): formula 2026-12-12 prints each side's compactions and its
// average read, and the fresh side's penalty; every older formula still gives the figures
// of the example written under it. Totals read in the order the calculator prints them:
// cost_continue, cost_fresh, then cost_split where it is computed.
function totals(args) {
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "dispatch.mjs"), ...args], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  return { out: r.stdout, usd: [...r.stdout.matchAll(/^  = (\d+\.\d\d) USD$/gm)].map((m) => m[1]) };
}

test("formula 2026-12-12 gives the N2f example's figures; --formula 2026-11-11 gives the handoff's, past the window", () => {
  const json = ["--json", "docs/dispatch/2026-12-12-example-n2f.json", "--table", "pricing/2026-12-06.json", "--today", "2026-12-13"];
  const now = totals([...json, "--formula", "2026-12-12"]);
  assert.match(now.out, /^Draft verdict: fresh, by cost, margin 12\.36 USD \(51\.8 percent/m, "the record's own verdict");
  assert.doesNotMatch(now.out, /pieces that each end|cost_pieces/);
  assert.deepEqual(now.usd, ["36.22", "23.86"]);
  assert.match(now.out, /^n_cont  = compactions, continue\s+= 2 /m);
  assert.match(now.out, /^C_cont  = average read, continue\s+= 278,477 /m);
  assert.match(now.out, /^n_fresh = compactions, fresh\s+= 2 /m);
  assert.match(now.out, /^C_fresh = average read, fresh\s+= 270,013 /m);
  assert.match(now.out, /^  penalty_compaction\s+= 2\.000\s+\(2 x \(\(S\+R\)\*p_cw \+ H\*p_out\)\)$/m, "the fresh side's line");
  const old = totals([...json, "--formula", "2026-11-11"]);
  assert.deepEqual(old.usd, ["42.57", "26.10"]);
  assert.match(old.out, /^C_cont  = C0 \+ T \* G \/ 2\s+= 422,233$/m, "above W 400,000");
  assert.doesNotMatch(old.out, /n_cont|n_fresh|C_re/);
});

test("the four older formulas give the figures of the examples written under them", () => {
  const o6 = ["--json", "docs/dispatch/2026-11-10-example-o6.json", "--table", "pricing/2026-11-10.json", "--today", "2026-11-12"];
  assert.deepEqual(totals([...o6, "--formula", "2026-11-11"]).usd.slice(0, 3), ["29.58", "18.53", "18.17"]);
  const ts = ["--json", "docs/dispatch/2026-11-10-example-tsunami.json", "--table", "pricing/2026-11-10.json", "--today", "2026-11-12"];
  assert.deepEqual(totals([...ts, "--formula", "2026-11-10"]).usd.slice(0, 3), ["15.88", "17.49", "28.05"]);
  assert.deepEqual(totals([...ts, "--formula", "2026-10-29"]).usd.slice(0, 3), ["15.88", "8.93", "9.57"]);
  const s0b = ["--current", "claude-fable-5-1", "--target", "opus", "--W", "1000000", "--K", "970000", "--C0", "254081", "--T", "60", "--F", "3000", "--O", "3000",
    "--B", "86450", "--R", "20000", "--H", "2500", "--M", "0", "--L", "0", "--Ta", "15", "--Ra", "30000", "--compacted", "no", "--table", "pricing/2026-10-18.json", "--today", "2026-10-29"];
  assert.deepEqual(totals([...s0b, "--formula", "2026-10-29"]).usd.slice(0, 3), ["20.01", "9.49", "7.23"]);
  assert.deepEqual(totals([...s0b, "--formula", "2026-10-27"]).usd.slice(0, 3), ["16.41", "7.44", "5.94"]);
});

test("formula 2026-12-12 refuses K above W and a working set that does not fit after a compaction (exit 1)", () => {
  const args = ["--current", "claude-sonnet-5-5", "--target", "sonnet", "--W", "200000", "--C0", "120000", "--T", "40", "--F", "3000", "--O", "1500",
    "--B", "25000", "--H", "2500", "--compacted", "no", "--formula", "2026-12-12", "--table", "pricing/2026-12-06.json", "--today", "2026-12-12"];
  const k = spawnSync(process.execPath, [path.join(ROOT, "scripts", "dispatch.mjs"), ...args, "--K", "210000", "--R", "20000"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(k.status, 1, k.stdout);
  assert.match(k.stderr, /K must be at or below W under formula 2026-12-12/);
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "dispatch.mjs"), ...args, "--K", "180000", "--R", "150000"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /after a compaction the context is B \+ S \+ R = 205,000|after a compaction the context is B \+ S \+ R = 205000/);
  const ok = spawnSync(process.execPath, [path.join(ROOT, "scripts", "dispatch.mjs"), ...args, "--K", "210000", "--R", "20000", "--formula", "2026-11-11"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
});

// Stage T1a (decision D30): under formula 2026-12-22 a stage that compacts on the fresh side
// too gets pieces that each end at or below K, not a fresh session that hands off again.
test("the calculator says to split the stage into pieces that each end at or below K where n_fresh is 1 or more", () => {
  const r = totals(["--json", "eval/scenarios/30-continue-past-the-window.json"]);
  assert.match(r.out, /formula 2026-12-22 \(in force\)/);
  assert.match(r.out, /^Draft verdict: pieces, by quality, margin 0\.65 USD \(6\.3 percent of the smaller; band 10\)\.$/m);
  assert.match(r.out, /^Split the stage into pieces that each end at or below K \(step 2, rule 4\)/m);
  assert.match(r.out, /^cost_pieces on claude-sonnet-5-5: 4 pieces of 20 turns/m);
  assert.match(r.out, /^If no split helps \(step 2, rule 5\), the stage runs whole: continue, by quality; a design-heavy stage goes to the operator\.$/m);
  assert.deepEqual(r.usd.slice(0, 2), ["10.38", "11.03"], "the costs of 2026-12-12");
  // The N2f example's inputs (its file pins 2026-12-12): fresh by cost becomes pieces by cost, with the same two totals.
  const n = totals(["--json", "docs/dispatch/2026-12-12-example-n2f.json", "--formula", "2026-12-22", "--table", "pricing/2026-12-06.json", "--today", "2026-12-13"]);
  assert.deepEqual(n.usd.slice(0, 2), ["36.22", "23.86"]);
  assert.match(n.out, /^Draft verdict: pieces, by cost, margin 12\.36 USD/m);
  assert.match(n.out, /^cost_pieces on claude-opus-5-5: 3 pieces of 23 or 24 turns/m);
});

test("the pieces plan is printed beside a continue draft, for guardrail 2, and names short pieces and an R that fits", () => {
  const c = totals(["--json", "eval/scenarios/12-crosses-design-heavy.json"]);
  assert.match(c.out, /^Draft verdict: continue, by cost/m);
  assert.match(c.out, /^The fresh side compacts too: where guardrail 2 gives fresh, it gives pieces \(step 2, rule 4\)\.$/m);
  assert.match(c.out, /^cost_pieces on claude-opus-5-5: 2 pieces of 6 turns/m);
  assert.match(c.out, /under 10 turns: guardrail 1 refuses them unless guardrail 2 applies/);
  const base = ["--current", "claude-sonnet-5-5", "--target", "sonnet", "--W", "400000", "--K", "368000", "--C0", "300000", "--T", "30", "--F", "2000", "--O", "1000",
    "--B", "88413", "--H", "3000", "--compacted", "yes", "--table", "pricing/2026-12-06.json", "--today", "2026-12-12"];
  const tight = totals([...base, "--R", "278000", "--target", "opus"]).out;
  assert.match(tight, /^cost_pieces: not computed; at R 278,000 no turn fits below K\. One turn fits at R 276,587 or less, 10 turns at 249,587 or less\.$/m);
  assert.match(tight, /^If no split helps \(step 2, rule 5\), stop and ask the operator: C_re \+ G = 399,413 is above K/m);
  const none = totals([...base, "--R", "5000", "--S", "1000", "--W", "200000", "--K", "100000", "--C0", "90000", "--B", "98000", "--target", "opus"]).out;
  assert.match(none, /^No split helps \(step 2, rule 5\): B \+ G = 101,000 is above K.*stop and ask the operator/m);
  assert.doesNotMatch(none, /^Draft verdict: pieces/m);
});
