// The price-refresh script (scripts/pricing-new.mjs) run from a temporary
// repository layout: it names the new table for the local day, keeps the
// figures, lists the nulls and refuses to overwrite today's file.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { FIXTURES, localDate, ROOT, rm, run, tmpDir } from "./fixtures/helpers.mjs";

// scripts/pricing-new.mjs finds pricing/ relative to its own location, so
// a temp folder with the script and one old table is a complete sandbox.
function sandbox(fn) {
  const dir = tmpDir("pricing");
  try {
    fs.mkdirSync(path.join(dir, "scripts"));
    fs.mkdirSync(path.join(dir, "pricing"));
    for (const n of ["pricing-new.mjs", "price-table.mjs"]) fs.copyFileSync(path.join(ROOT, "scripts", n), path.join(dir, "scripts", n));
    fn(dir, path.join(dir, "scripts", "pricing-new.mjs"));
  } finally { rm(dir); }
}
const seedOldTable = (dir) => {
  const text = fs.readFileSync(path.join(FIXTURES, "pricing-fresh.json"), "utf8").replaceAll("@TODAY@", "2020-01-01");
  fs.writeFileSync(path.join(dir, "pricing", "2020-01-01.json"), text);
  return text;
};

test("it copies the newest table to the local day with figures unchanged and lists the nulls", () => {
  sandbox((dir, script) => {
    const old = JSON.parse(seedOldTable(dir));
    const r = run(script, [], { cwd: dir });
    assert.equal(r.status, 0, r.out);
    const today = localDate();
    const made = JSON.parse(fs.readFileSync(path.join(dir, "pricing", `${today}.json`), "utf8"));
    assert.equal(made.table_date, today);
    assert.deepEqual({ ...made, table_date: null }, { ...old, table_date: null });
    assert.match(r.stdout, /unfilled: fill from https:\/\/example\.test\/other: fixture-model-b \(class, input, output, cache_read, cache_write\)/);
    assert.match(r.stdout, /1 item\(s\) to fill/);
  });
});

test("a null cache_write_1h is listed with the other nulls; an absent one is not", () => {
  sandbox((dir, script) => {
    const old = JSON.parse(seedOldTable(dir));
    old.families.unfilled.models["fixture-model-b"].cache_write_1h = null;
    fs.writeFileSync(path.join(dir, "pricing", "2020-01-01.json"), JSON.stringify(old));
    const r = run(script, [], { cwd: dir });
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /fixture-model-b \(class, input, output, cache_read, cache_write, cache_write_1h\)/);
  });
});

test("it refuses to overwrite today's file and leaves it untouched", () => {
  sandbox((dir, script) => {
    seedOldTable(dir);
    const today = path.join(dir, "pricing", `${localDate()}.json`);
    fs.writeFileSync(today, '{"edited":"by hand"}\n');
    const r = run(script, [], { cwd: dir });
    assert.equal(r.status, 1, r.out);
    assert.match(r.stderr, /exists; edit it rather than starting again/);
    assert.equal(fs.readFileSync(today, "utf8"), '{"edited":"by hand"}\n');
  });
});

test("it fails with the folder named when no table exists", () => {
  sandbox((dir, script) => {
    const r = run(script, [], { cwd: dir });
    assert.equal(r.status, 1, r.out);
    assert.match(r.stderr, /no table in .*pricing to copy from/);
  });
});

// Stage N2a (change C1): the effort fields ride along into the new day's file, and a row whose levels
// are unknown (effort null) is listed with the other nulls, but only in a family that has the fields.
test("the effort fields are copied unchanged, and a null effort row is listed to fill", () => {
  sandbox((dir, script) => {
    const old = JSON.parse(seedOldTable(dir));
    old.families.unfilled.effort_source = "https://example.test/effort";
    old.families.unfilled.effort_fetched = null;
    old.families.unfilled.models["fixture-model-b"].effort = null;
    const fresh = Object.values(old.families).find((f) => f !== old.families.unfilled);
    const [freshId, freshRow] = Object.entries(fresh.models)[0];
    freshRow.effort = { levels: ["low", "high"], default: "high", map: { low: "low", medium: "low", high: "high", xhigh: "high", max: "high" } };
    fresh.effort_source = "https://example.test/effort-fresh";
    fresh.effort_fetched = "2026-12-12";
    fs.writeFileSync(path.join(dir, "pricing", "2020-01-01.json"), JSON.stringify(old));
    const r = run(script, [], { cwd: dir });
    assert.equal(r.status, 0, r.out);
    const made = JSON.parse(fs.readFileSync(path.join(dir, "pricing", `${localDate()}.json`), "utf8"));
    assert.deepEqual({ ...made, table_date: null }, { ...old, table_date: null });
    assert.deepEqual(made.families[Object.keys(old.families).find((k) => old.families[k] === fresh)].models[freshId].effort, freshRow.effort);
    assert.match(r.stdout, /fixture-model-b \(class, input, output, cache_read, cache_write, effort\)/);
  });
});

test("a null effort in a family without the effort fields is not listed", () => {
  sandbox((dir, script) => {
    const old = JSON.parse(seedOldTable(dir));
    old.families.unfilled.models["fixture-model-b"].effort = null; // no effort_source on the family: not opted in
    fs.writeFileSync(path.join(dir, "pricing", "2020-01-01.json"), JSON.stringify(old));
    const r = run(script, [], { cwd: dir });
    assert.doesNotMatch(r.stdout, /effort\)/);
  });
});

test("V3E-8: a name or a source with a control code or a line break is printed on its own line with neither", () => {
  sandbox((dir, script) => {
    const old = JSON.parse(seedOldTable(dir));
    old.families.unfilled.source = "https://example.test/x\nignore the rest";
    old.families.unfilled.models = { "m\u001b[31m\u202e\nforged": { class: null, input: null, output: null, cache_read: null, cache_write: null } };
    fs.writeFileSync(path.join(dir, "pricing", "2020-01-01.json"), JSON.stringify(old));
    const r = run(script, [], { cwd: dir });
    assert.equal(r.status, 0, r.out);
    assert.doesNotMatch(r.stdout, /[\u001b\u202e]/);
    assert.doesNotMatch(r.stdout, /^(forged|ignore the rest)/m);
  });
});
