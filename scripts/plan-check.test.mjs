// Tests of the plan checker (scripts/plan-check.mjs): one failing plan for each rule of section 3
// of docs/design-2026-12-22-standing-orders.md, the save-point report of --progress against a
// temporary Git repository, and the exports the hook imports. Plans and a price table with invented
// model ids are written into a temp folder, so a price refresh cannot change these results; only the
// shipped template is judged against the tree's newest table.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { ROOT, rm, run, tmpDir } from "./fixtures/helpers.mjs";
import { checkPlan, newestTable, readPlan, readyPieces, waves } from "./plan-check.mjs";

const SCRIPT = path.join(ROOT, "scripts", "plan-check.mjs");
const TEMPLATE = path.join(ROOT, "templates", "dispatch-plan.json");
const work = tmpDir("plan-check");
after(() => rm(work));

const row = (cls) => ({ class: cls, input: 1, output: 2, cache_read: 0.1, cache_write: 1.25 });
const TABLE = {
  table_date: "2026-12-19",
  max_age_days: 14,
  families: { fixture: { source: "https://example.test/p", fetched: "2026-12-19", models: { "m-haiku": row("haiku"), "m-sonnet": row("sonnet"), "m-opus": row("opus"), "m-fable": row("fable") } } },
};
const TABLE_FILE = path.join(work, "2026-12-19.json");
fs.writeFileSync(TABLE_FILE, JSON.stringify(TABLE));
const TODAY = "2026-12-22";

const piece = (id, more = {}) => ({
  id,
  title: `piece ${id}`,
  row: 2,
  class: "sonnet",
  model: "m-sonnet",
  effort: "medium",
  covers: ["R1"],
  needs: [],
  writes: [`src/${id}/**`],
  uses: [],
  oracle: "node --test",
  savepoints: ["the failing test", "the oracle passes"],
  branch: `claude/x-${id}`,
  turns: 30,
  outward: [],
  approval: null,
  reason: null,
  state: "todo",
  restarts: 0,
  ...more,
});

const plan = (pieces = [piece("P1"), piece("P2")], more = {}) => ({
  schema: 1,
  task: "one line",
  created: "2026-12-22",
  repository: true,
  integration_branch: "claude/x",
  panel: ["a", "b", "c"].map((f) => ({ field: f, risk: "r", split: "s", proof: "p" })),
  requirements: [{ id: "R1", text: "what was asked" }],
  pieces,
  reports: { interval_minutes: 15, timer: true },
  ...more,
});

const check = (p) => checkPlan(p, { table: TABLE, today: TODAY });

let serial = 0;
function write(value, dir = work) {
  serial += 1;
  const file = path.join(dir, `${serial}.plan.json`);
  fs.writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
  return file;
}
const cli = (value, args = []) => run(SCRIPT, [write(value), "--table", TABLE_FILE, "--today", TODAY, ...args]);

// The command line rejects the plan with exit 2, and one line names both the place and the field.
function rejects(value, ...patterns) {
  const r = cli(value);
  assert.equal(r.status, 2, r.out);
  const lines = r.stdout.split("\n");
  assert.ok(lines.some((l) => patterns.every((re) => re.test(l))), `no line matches ${patterns.join(" and ")} in:\n${r.stdout}`);
}
const broken = (more, first = "P1") => plan([piece(first, more), piece("P2")]);

test("a valid plan exits 0 and prints the waves, the widest wave, the longest chain and the start set", () => {
  const r = cli(plan([piece("P1"), piece("P2", { turns: 50 }), piece("P3", { needs: ["P1", "P2"], turns: 10 })]));
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /^waves: 1: P1 P2 \| 2: P3$/m);
  assert.match(r.stdout, /^widest wave: 2 pieces$/m);
  assert.match(r.stdout, /^longest chain: 60 turns \(P2 -> P3\)$/m);
  assert.match(r.stdout, /^can start now: P1 P2$/m);
});

test("the shipped template is valid against the newest table of the tree, with two parallel pieces and one after both", () => {
  const p = readPlan(TEMPLATE);
  assert.deepEqual(checkPlan(p, { table: newestTable(), today: p.created }).errors, []);
  const w = waves(p);
  assert.equal(w.length, 2);
  assert.equal(w[0].length, 2);
  assert.equal(w[1].length, 1);
  assert.deepEqual([...p.pieces.find((x) => x.id === w[1][0]).needs].sort(), [...w[0]].sort());
  assert.deepEqual(readyPieces(p), w[0]);
  const r = run(SCRIPT, [TEMPLATE]);
  assert.equal(r.status, 0, r.out);
});

test("plan fields: schema, task, created, repository, integration_branch", () => {
  rejects(plan(undefined, { schema: 2 }), /plan: schema/);
  rejects(plan(undefined, { task: "" }), /plan: task/);
  rejects(plan(undefined, { created: "22/12/2026" }), /plan: created/);
  rejects(plan(undefined, { repository: "yes" }), /plan: repository/);
  rejects(plan(undefined, { integration_branch: null }), /plan: integration_branch/);
  rejects(plan([]), /plan: pieces/);
  rejects(plan(undefined, { pieces: {} }), /plan: pieces/);
});

test("panel: 3 to 5 entries, each with the four texts, no field twice", () => {
  const entry = (field, more = {}) => ({ field, risk: "r", split: "s", proof: "p", ...more });
  rejects(plan(undefined, { panel: [entry("a"), entry("b")] }), /plan: panel/, /3 to 5/);
  rejects(plan(undefined, { panel: "abcdef".split("").map((f) => entry(f)) }), /plan: panel/, /3 to 5/);
  rejects(plan(undefined, { panel: [entry("a"), entry("b"), entry("c", { proof: " " })] }), /panel entry 3: proof/);
  rejects(plan(undefined, { panel: [entry("a"), entry("b"), entry("A ")] }), /panel entry 3: field/, /twice/);
});

test("requirements: at least one, each covered, no unknown cover, each piece covers one", () => {
  rejects(plan(undefined, { requirements: [] }), /plan: requirements/);
  rejects(plan(undefined, { requirements: [{ id: "R1", text: "a" }, { id: "R2", text: "b" }] }), /requirement R2: covers/, /no piece/);
  rejects(plan(undefined, { requirements: [{ id: "R1", text: "a" }, { id: "R1", text: "b" }] }), /requirement R1: id/);
  rejects(plan(undefined, { requirements: [{ id: "R1", text: "" }] }), /requirement R1: text/);
  rejects(broken({ covers: ["R1", "R9"] }), /piece P1: covers/, /R9/);
  rejects(broken({ covers: [] }), /piece P1: covers/);
});

test("id: distinct (case ignored), letters, digits, - and _", () => {
  rejects(broken({ id: "P 1" }), /pieces\[1\]: id/, /P 1/);
  rejects(plan([piece("P1"), piece("p1", { branch: "claude/x-other", writes: ["o/**"] })]), /piece p1: id/, /same/);
});

test("row and class: rows 1 to 6, a class below the row refused, one above needs a reason", () => {
  rejects(broken({ row: 7 }), /piece P1: row/);
  rejects(broken({ class: "large" }), /piece P1: class/);
  rejects(broken({ row: 3 }), /piece P1: class/, /below/);
  rejects(broken({ class: "opus", model: "m-opus" }), /piece P1: reason/);
  assert.deepEqual(check(broken({ class: "opus", model: "m-opus", reason: "a public interface" })).errors, []);
  for (const [cls, rowNo] of [["haiku", 1], ["sonnet", 6], ["opus", 3], ["fable", 5], ["haiku", 4], ["fable", 4]]) {
    assert.deepEqual(check(broken({ row: rowNo, class: cls, model: `m-${cls}` })).errors, [], `row ${rowNo} with ${cls}`);
  }
});

test("model: in the newest table, in the piece's class", () => {
  rejects(broken({ model: "m-nothing" }), /piece P1: model/, /m-nothing/);
  rejects(broken({ model: "m-opus" }), /piece P1: model/, /opus/);
  rejects(broken({ model: "constructor" }), /piece P1: model/);
});

test("effort: a known step; low refused for a writing piece in a repository only", () => {
  rejects(broken({ effort: "extreme" }), /piece P1: effort/);
  rejects(broken({ effort: "low" }), /piece P1: effort/, /low/);
  assert.deepEqual(check(broken({ effort: "low", writes: [] })).errors, []);
  const noRepo = plan([piece("P1", { effort: "low", branch: undefined, output: "out/a" })], { repository: false, integration_branch: null });
  assert.deepEqual(check(noRepo).errors, []);
});

test("needs: known ids, not itself, an array", () => {
  rejects(broken({ needs: ["P9"] }), /piece P1: needs/, /P9/);
  rejects(broken({ needs: "P2" }), /piece P1: needs/);
  rejects(broken({ needs: undefined }), /piece P1: needs/);
});

test("cycles of length 1, 2 and 3 are named", () => {
  rejects(broken({ needs: ["P1"] }), /piece P1: needs/, /P1 -> P1/);
  rejects(plan([piece("P1", { needs: ["P2"] }), piece("P2", { needs: ["P1"] })]), /piece P1: needs/, /cycle: P1 -> P2 -> P1/);
  const three = plan([piece("P1", { needs: ["P3"] }), piece("P2", { needs: ["P1"] }), piece("P3", { needs: ["P2"] }), piece("P4")]);
  rejects(three, /piece P1: needs/, /cycle: P1 -> P3 -> P2 -> P1/);
  assert.deepEqual(waves(three), [["P4"]]);
});

test("writes: relative paths with /, no .., an array", () => {
  for (const bad of ["a\\b", "/abs/x", "C:/x", "../x", "a/../b", "", "!x"]) rejects(broken({ writes: [bad] }), /piece P1: writes/);
  rejects(broken({ writes: undefined }), /piece P1: writes/);
  rejects(broken({ writes: [3] }), /piece P1: writes/);
});

const together = (a, b) => check(plan([piece("P1", { writes: [a] }), piece("P2", { writes: [b] })])).errors;

test("glob overlap is found in both directions", () => {
  const overlap = [
    ["src/**", "src/a/b.mjs"],
    ["src/a/b.mjs", "src/a/b.mjs"],
    ["src/a", "src/a/b.mjs"],
    ["src/a/", "src/a/b.mjs"],
    ["Src/A/B.mjs", "src/a/b.mjs"],
    ["./src//a.mjs", "src/a.mjs"],
    ["*.md", "README.md"],
    ["**/*.md", "docs/x.md"],
    ["docs/*.md", "docs/x.md"],
    ["src/*/index.js", "src/a/*.js"],
    ["src/**/test/*", "src/a/b/**"],
    ["a?.txt", "ab.txt"],
    ["src/*.{js,ts}", "src/a.ts"],
    ["{src,lib}/x", "lib/x"],
    ["app/[id]/page.tsx", "app/[id]/page.tsx"],
    ["v[12].txt", "v1.txt"],
    ["**", "anything/at/all"],
    ["a/x**", "a/x/y/z"],
    ["src/*/", "src/a/b.mjs"],
    ["src/*", "src/a/b.mjs"],
  ];
  for (const [a, b] of overlap) {
    for (const [x, y] of [[a, b], [b, a]]) assert.ok(together(x, y).some((e) => /piece P1: writes.*piece P2/.test(e)), `${x} against ${y} must overlap`);
  }
  const apart = [
    ["*.md", "docs/x.md"],
    ["src/a/**", "src/b/**"],
    ["src/*.js", "src/a.ts"],
    ["docs/x.md", "docs/y.md"],
    ["app/[id]/page.tsx", "app/about/page.tsx"],
    ["src/*.{js,ts}", "src/a.md"],
  ];
  for (const [a, b] of apart) {
    for (const [x, y] of [[a, b], [b, a]]) assert.deepEqual(together(x, y), [], `${x} against ${y} must not overlap`);
  }
});

function assertOverlap(pairs) {
  for (const [a, b] of pairs) {
    for (const [x, y] of [[a, b], [b, a]]) assert.ok(together(x, y).some((e) => /piece P1: writes.*piece P2/.test(e)), `${x} against ${y} must overlap`);
  }
}
function assertApart(pairs) {
  for (const [a, b] of pairs) {
    for (const [x, y] of [[a, b], [b, a]]) assert.deepEqual(together(x, y), [], `${x} against ${y} must not overlap`);
  }
}

test("two route names with brackets are two files; a class of characters still is a glob", () => {
  assertApart([
    ["app/[id]/page.tsx", "app/[slug]/page.tsx"],
    ["app/[userId]/page.tsx", "app/[postId]/page.tsx"],
    ["app/[id]/page.tsx", "app/x/page.tsx"],
    ["app/[...slug]/page.tsx", "app/[[...slug]]/page.tsx"],
    ["app/[user-id].ts", "app/[post-id].ts"],
    ["src/[ab].js", "src/c.js"],
  ]);
  assertOverlap([
    ["src/[ab].js", "src/a.js"],
    ["src/[ab].js", "src/[bc].js"],
    ["src/[12].js", "src/[23].js"],
    ["src/[a-c].js", "src/b.js"],
    ["src/[!a].js", "src/b.js"],
    ["src/[a-c].js", "src/[id].js"],
    ["app/[id]/page.tsx", "app/i/page.tsx"],
    ["app/[id]/page.tsx", "app/*/page.tsx"],
    ["app/[id]/page.tsx", "app/[ID]/page.tsx"],
  ]);
});

test("a last name with * can be a folder, and a piece that owns the folder owns what is in it", () => {
  assertOverlap([
    ["src/*", "src/a/b.js"],
    ["src/report-*", "src/report-1/x.js"],
    ["src/*.js", "src/chart.js/index.ts"],
    ["src/*", "src/**/*.md"],
    ["src/a?", "src/ab/c"],
  ]);
  // "*.md" names files: only a path that writes out a folder of that name can be under it.
  assertApart([
    ["src/*", "lib/a/b.js"],
    ["src/*.js", "src/a/b.js"],
    ["src/**/*.ts", "src/**/*.md"],
    ["**/*.ts", "**/*.md"],
    ["docs/*.md", "docs/a/x.md"],
    ["src/*.js", "src/*/x.ts"],
    ["test/*.test.mjs", "test/fixtures/**"],
  ]);
});

test("trailing dots and spaces of a name are one file on Windows", () => {
  assertOverlap([
    ["src/a.js", "src/a.js."],
    ["src/a.js", "src/a.js "],
    ["src/a.js", "src /a.js"],
    ["src/a.js", "src./a.js. ."],
    ["src/a/b", "src/a./b"],
  ]);
  assertApart([["src/.env", "src/env"], ["src/a.b.js", "src/a.js"], ["my docs/a b.md", "my docs/ab.md"], [".github/x.yml", "github/x.yml"]]);
  for (const bad of ["src/.../a.js", "src/.. /a.js", "a/ /b"]) rejects(broken({ writes: [bad] }), /piece P1: writes/, /only dots and spaces/);
});

test("an extended glob is a wildcard", () => {
  assertOverlap([
    ["src/@(a|b).js", "src/a.js"],
    ["src/+(a).js", "src/aaa.js"],
    ["src/?(x)a.js", "src/a.js"],
    ["src/*(x)a.js", "src/a.js"],
    ["src/!(a).js", "src/b.js"],
    ["src/@(a|+(b)).js", "src/bb.js"],
    ["src/@(a|{b,c}).js", "src/c.js"],
    ["src/@(x/y|z).js", "src/x/y.js"],
  ]);
  assertApart([["src/@(a|b).js", "lib/a.js"], ["src/@(a|b).js", "src/a.md"], ["app/(shop)/page.tsx", "app/(admin)/page.tsx"], ["app/@modal/(.)photo/page.tsx", "app/photo/page.tsx"]]);
});

test("a slash-less glob reaches the top folder only, and a note says so", () => {
  const { errors, notes } = check(broken({ writes: ["*.md"] }));
  assert.deepEqual(errors, []);
  assert.ok(notes.some((n) => /piece P1: writes.*\*\*\/\*\.md/.test(n)), notes.join("\n"));
});

test("transitive dependencies may write the same file; two siblings may not", () => {
  const same = (id, needs) => piece(id, { needs, writes: ["CHANGELOG.md"], uses: ["port 8080"] });
  assert.deepEqual(check(plan([same("A", []), same("B", ["A"]), same("C", ["B"])])).errors, []);
  assert.deepEqual(check(plan([same("C", ["B"]), piece("B", { needs: ["A"] }), same("A", [])])).errors, []);
  const siblings = plan([piece("A"), same("B", ["A"]), same("C", ["A"])]);
  rejects(siblings, /piece B: writes/, /piece C/);
  rejects(siblings, /piece B: uses/, /port 8080/, /piece C/);
});

test("uses: two pieces that can run together may not hold one thing", () => {
  rejects(plan([piece("P1", { uses: ["Test-DB"] }), piece("P2", { uses: ["test-db"] })]), /piece P1: uses/, /P2/);
  rejects(broken({ uses: [""] }), /piece P1: uses/);
  rejects(broken({ uses: undefined }), /piece P1: uses/);
});

test("oracle, savepoints and turns", () => {
  rejects(broken({ oracle: "" }), /piece P1: oracle/);
  for (const oracle of ["none", "TBD", " n/a. "]) rejects(broken({ oracle }), /piece P1: oracle/);
  rejects(broken({ savepoints: [] }), /piece P1: savepoints/);
  rejects(broken({ savepoints: ["only one"], turns: 21 }), /piece P1: savepoints/, /2/);
  assert.deepEqual(check(broken({ savepoints: ["only one"], turns: 20 })).errors, []);
  rejects(broken({ turns: 0 }), /piece P1: turns/);
  rejects(broken({ turns: 2.5 }), /piece P1: turns/);
});

test("branch: necessary for a writing piece, distinct, not the integration branch, a name git accepts", () => {
  rejects(broken({ branch: undefined }), /piece P1: branch/);
  rejects(broken({ branch: "claude/x-P2" }), /piece P2: branch|piece P1: branch/, /same/);
  rejects(broken({ branch: "claude/x" }), /piece P1: branch/, /integration/);
  for (const bad of ["--upload-pack=x", "a b", "a..b", "a~1", "x.lock", "a/", "refs:x"]) rejects(broken({ branch: bad }), /piece P1: branch/);
  assert.deepEqual(check(broken({ writes: [], branch: undefined })).errors, []);
});

test("branch: no branch may be a folder of another, because git cannot hold both", () => {
  rejects(broken({ branch: "claude/x/p1" }), /piece P1: branch/, /integration branch/, /cannot both exist/, /rename/);
  rejects(broken({ branch: "Claude" }), /piece P1: branch/, /cannot both exist/);
  const pair = (a, b) => plan([piece("P1", { branch: a }), piece("P2", { branch: b })]);
  rejects(pair("claude/y", "claude/y/p2"), /piece P2: branch/, /piece P1/, /cannot both exist/, /rename/);
  rejects(pair("claude/y/p2", "claude/Y"), /piece P2: branch/, /piece P1/, /cannot both exist/);
  assert.deepEqual(check(pair("claude/x-a/one", "claude/x-a-two")).errors, []);
  assert.deepEqual(check(pair("claude/y/p1", "claude/y/p2")).errors, []);
});

test("output: without a repository each writing piece has its own folder", () => {
  const noRepo = (a, b) => plan([piece("P1", { branch: undefined, output: a }), piece("P2", { branch: undefined, output: b })], { repository: false, integration_branch: undefined });
  assert.deepEqual(check(noRepo("out/a", "out/b")).errors, []);
  rejects(noRepo(undefined, "out/b"), /piece P1: output/);
  rejects(noRepo("out/a", "out/A/"), /piece P2: output/, /P1/);
  rejects(noRepo("out", "out/b"), /piece P2: output/, /P1/);
});

test("output: without a repository a piece that writes nothing may give null", () => {
  const reader = (output) => plan([piece("P1", { branch: undefined, output: "out/a" }), piece("P2", { branch: undefined, writes: [], output })], { repository: false, integration_branch: null });
  assert.deepEqual(check(reader(null)).errors, []);
  assert.deepEqual(check(reader(undefined)).errors, []);
  rejects(reader(""), /piece P2: output/, /null/);
  rejects(reader(3), /piece P2: output/);
});

test("a done piece runs beside nothing, so a later piece may correct its files without needing it", () => {
  const fix = (first, second = {}) => plan([piece("P1", { writes: ["src/a/**"], uses: ["port 1"], ...first }), piece("P2", { writes: ["src/a/x.js"], uses: ["port 1"], ...second })]);
  assert.deepEqual(check(fix({ state: "done" })).errors, []);
  assert.deepEqual(check(fix({}, { state: "done" })).errors, []);
  rejects(fix({ state: "running" }), /piece P1: writes/, /piece P2/);
  rejects(fix({ state: "done" }, { branch: "claude/x-P1" }), /piece P2: branch/, /same/);
  const noRepo = plan([piece("P1", { branch: undefined, output: "out/a", state: "done" }), piece("P2", { branch: undefined, output: "out/a" })], { repository: false, integration_branch: null });
  rejects(noRepo, /piece P2: output/, /P1/);
});

test("outward and approval", () => {
  rejects(broken({ outward: ["push"] }), /piece P1: approval/);
  rejects(broken({ outward: "push" }), /piece P1: outward/);
  rejects(broken({ approval: 1 }), /piece P1: approval/);
  assert.deepEqual(check(broken({ outward: ["push"], approval: "the operator says yes in chat" })).errors, []);
});

test("without a repository no piece writes into the output folder of a piece that can run beside it", () => {
  const two = (first, second = {}) => plan([piece("P1", { branch: undefined, output: "out/a", ...first }), piece("P2", { branch: undefined, output: "out/b", ...second })], { repository: false, integration_branch: null });
  rejects(two({ writes: ["out/b/steal.txt"] }), /piece P1: writes/, /output folder/, /piece P2/);
  rejects(two({}, { writes: ["out/A./x.md"] }), /piece P2: writes/, /piece P1/);
  rejects(two({ writes: ["out/**"] }), /piece P1: writes/, /piece P2/);
  assert.deepEqual(check(two({ writes: ["out/a/x.txt"] }, { writes: ["out/b/x.txt"] })).errors, []);
  assert.deepEqual(check(two({ writes: ["notes.txt"] }, { writes: ["src/**"] })).errors, []);
  assert.deepEqual(check(two({ writes: ["out/b/report.md"], needs: ["P2"] })).errors, []);
  assert.deepEqual(check(two({ writes: ["out/b/report.md"] }, { state: "done" })).errors, []);
  // In a repository the output key names no folder that another piece could reach into.
  assert.deepEqual(check(plan([piece("P1", { writes: ["out/b/x"], output: "out/a" }), piece("P2", { output: "out/b" })])).errors, []);
});

test("an approval that approves nothing is no approval", () => {
  for (const approval of ["none", "No", "N/A", "-", "TBD", " none. ", undefined]) rejects(broken({ outward: ["push"], approval }), /piece P1: approval/, /outward/);
  for (const approval of ["no push before the operator says yes", "none of the steps runs until the operator says yes"]) {
    assert.deepEqual(check(broken({ outward: ["push"], approval })).errors, []);
  }
  assert.deepEqual(check(broken({ approval: "none" })).errors, []);
});

test("a piece that has left todo has each of its needs done", () => {
  const after = (state, first = "todo") => plan([piece("P1", { state: first }), piece("P2", { needs: ["P1"], state })]);
  for (const state of ["running", "done", "failed", "stopped"]) {
    for (const first of ["todo", "running", "failed", "stopped"]) rejects(after(state, first), /piece P2: state/, /P1/, /not done/, /todo/);
    assert.deepEqual(check(after(state, "done")).errors, [], state);
  }
  assert.deepEqual(check(after("todo", "failed")).errors, []);
});

test("state and restarts", () => {
  rejects(broken({ state: "finished" }), /piece P1: state/);
  rejects(broken({ state: "running", needs: ["P2"] }), /piece P1: state/, /P2/);
  rejects(broken({ state: "done", needs: ["P2"] }), /piece P1: state/, /P2/);
  rejects(broken({ restarts: -1 }), /piece P1: restarts/);
  rejects(broken({ restarts: 0.5 }), /piece P1: restarts/);
  for (const state of ["failed", "stopped"]) {
    const r = cli(broken({ state, restarts: 2 }));
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /note: piece P1: restarts.*the operator decides/);
  }
});

test("reports: interval_minutes 5 or more, timer true or false", () => {
  rejects(plan(undefined, { reports: { interval_minutes: 4, timer: true } }), /reports: interval_minutes/);
  rejects(plan(undefined, { reports: { interval_minutes: 15, timer: "yes" } }), /reports: timer/);
  rejects(plan(undefined, { reports: undefined }), /plan: reports/);
});

test("an unknown key is refused with the nearest known key", () => {
  rejects(broken({ writs: [] }), /piece P1: writs/, /"writes"/);
  rejects(plan(undefined, { integration_brach: "x" }), /plan: integration_brach/, /"integration_branch"/);
  rejects(plan(undefined, { reports: { interval_minutes: 15, timer: true, timr: 1 } }), /reports: timr/, /"timer"/);
  rejects(plan(undefined, { requirements: [{ id: "R1", text: "a", txt: "b" }] }), /requirement R1: txt/, /"text"/);
  const panel = plan().panel;
  panel[0] = { ...panel[0], risks: "x" };
  rejects(plan(undefined, { panel }), /panel entry 1: risks/, /"risk"/);
});

test("values of the wrong shape are faults, never a crash", () => {
  for (const value of [{}, { schema: 1, pieces: [null, 3, []] }, plan([null]), plan(undefined, { panel: [null, 1, "x"], requirements: [null], reports: [] })]) {
    const r = cli(value);
    assert.equal(r.status, 2, r.out);
    assert.equal(r.stderr, "", r.out);
  }
});

test("a plan whose pieces are all done is a record: a model the table no longer lists is a note", () => {
  const old = [piece("P1", { model: "m-retired", state: "done" }), piece("P2", { state: "done" })];
  const r = cli(plan(old));
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /note: piece P1: model.*m-retired/);
  old[1].state = "todo";
  rejects(plan(old), /piece P1: model/);
});

test("a stale family is a note, not a fault", () => {
  const r = run(SCRIPT, [write(plan()), "--table", TABLE_FILE, "--today", "2099-01-01"]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /note: .*fixture.*past max_age_days/);
});

test("readyPieces and --ready follow the states", () => {
  const p = plan([piece("P1"), piece("P2"), piece("P3", { needs: ["P1", "P2"] })]);
  const ready = () => {
    const r = cli(p, ["--ready"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(r.stdout.split("\n").filter(Boolean), readyPieces(p));
    return readyPieces(p);
  };
  assert.deepEqual(ready(), ["P1", "P2"]);
  p.pieces[0].state = "running";
  assert.deepEqual(ready(), ["P2"]);
  p.pieces[0].state = "done";
  assert.deepEqual(ready(), ["P2"]);
  p.pieces[1].state = "stopped";
  assert.deepEqual(ready(), ["P2"], "a stopped piece can be restarted");
  p.pieces[1].restarts = 2;
  assert.deepEqual(ready(), [], "after 2 restarts the operator decides");
  p.pieces[1].state = "done";
  assert.deepEqual(ready(), ["P3"]);
});

test("--ready names no piece of a plan with a fault", () => {
  const r = cli(broken({ oracle: "" }), ["--ready"]);
  assert.equal(r.status, 2, r.out);
  assert.equal(r.stdout, "");
  assert.match(r.stderr, /piece P1: oracle/);
});

test("--json gives the same facts as data", () => {
  const r = cli(plan(), ["--json"]);
  assert.equal(r.status, 0, r.out);
  const out = JSON.parse(r.stdout);
  assert.deepEqual(out.errors, []);
  assert.deepEqual(out.waves, [["P1", "P2"]]);
  assert.equal(out.widest, 2);
  assert.deepEqual(out.longest_chain, { turns: 30, pieces: ["P1"] });
  assert.deepEqual(out.ready, ["P1", "P2"]);
  assert.deepEqual(JSON.parse(cli(plan(), ["--json", "--ready"]).stdout).ready, ["P1", "P2"]);
});

test("usage faults exit 1; a plan or table that cannot be read exits 3", () => {
  const good = write(plan());
  for (const args of [[], [good, good], [good, "--nope"], [good, "--today", "soon"], [good, "--table"], [good, "--ready", "--progress"], [good, "--progress", "--stall-minutes", "x"]]) {
    const r = run(SCRIPT, args);
    assert.equal(r.status, 1, `${args.join(" ")}: ${r.out}`);
  }
  for (const args of [[path.join(work, "absent.plan.json")], [write("{ not json")], [write("[1]")], [good, "--table", path.join(work, "absent.json")], [good, "--table", write("{}")]]) {
    const r = run(SCRIPT, args);
    assert.equal(r.status, 3, `${args.join(" ")}: ${r.out}`);
    assert.match(r.stderr, /^plan-check: /);
  }
});

test("--help prints the usage and exits 0", () => {
  const r = run(SCRIPT, ["--help"]);
  assert.equal(r.status, 0, r.out);
  for (const word of ["--json", "--ready", "--progress", "--stall-minutes", "--today", "--table", "Exit codes"]) assert.ok(r.stdout.includes(word), word);
});

test("readPlan accepts a byte order mark and names the file in its error", () => {
  assert.equal(readPlan(write(`\uFEFF${JSON.stringify(plan())}`)).schema, 1);
  const bad = write("{ not json");
  assert.throws(() => readPlan(bad), (e) => e.message.includes(path.basename(bad)));
});

test("control characters from a plan are stripped before they are printed", () => {
  const nasty = "P1\u001b[31m\u0007\u202e";
  const r = cli(plan([piece("P1", { needs: [nasty], model: nasty })], { [`task\u001b`]: 1 }));
  assert.equal(r.status, 2, r.out);
  // eslint-disable-next-line no-control-regex
  assert.doesNotMatch(r.out, /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202e]/);
});

test("200 pieces are checked in under 2 seconds of processor time", () => {
  const pieces = Array.from({ length: 200 }, (_, i) => piece(`P${i}`, {
    needs: i >= 20 ? Array.from({ length: 10 }, (_, k) => `P${i - 20 + k}`) : [],
    writes: [`src/m${i}/**`, `test/m${i}.*.mjs`, `docs/m${i}.md`],
    uses: [`port ${i}`],
  }));
  const file = write(plan(pieces));
  // Processor time of this process, not the clock: the clock also counts the start of a program and each other program on a
  // busy computer, and failed there with no fault in the code (V3J-15).
  const start = process.cpuUsage();
  const { errors } = check(readPlan(file));
  const used = process.cpuUsage(start), ms = (used.user + used.system) / 1000;
  assert.deepEqual(errors, []);
  assert.ok(ms < 2000, `${ms} ms`);
  assert.equal(run(SCRIPT, [file, "--table", TABLE_FILE, "--today", TODAY]).status, 0);
});

test("an installed copy finds pricing/ beside scripts/, and importing it prints nothing", () => {
  const dir = path.join(work, "installed copy");
  for (const rel of ["scripts/plan-check.mjs", "scripts/dispatch-core.mjs", "scripts/price-table.mjs", "templates/dispatch-plan.json"]) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), path.join(dir, rel));
  }
  fs.cpSync(path.join(ROOT, "pricing"), path.join(dir, "pricing"), { recursive: true });
  const r = run(path.join(dir, "scripts", "plan-check.mjs"), [path.join(dir, "templates", "dispatch-plan.json")], { cwd: work });
  assert.equal(r.status, 0, r.out);
  const importer = path.join(dir, "importer.mjs");
  fs.writeFileSync(importer, 'await import("./scripts/plan-check.mjs");\n');
  const quiet = run(importer, ["x"]);
  assert.equal(quiet.status, 0, quiet.out);
  assert.equal(quiet.out, "");
});

// A repository with one branch for each save-point case; commit dates are set so ages are known.
function repository() {
  const dir = fs.mkdtempSync(path.join(work, "repo-"));
  fs.mkdirSync(path.join(dir, "docs", "dispatch"), { recursive: true });
  const empty = path.join(work, "gitconfig");
  fs.writeFileSync(empty, "");
  const git = (args, minutesAgo = 0) => {
    const date = `${Math.floor(Date.now() / 1000) - minutesAgo * 60} +0000`;
    const env = {
      ...process.env, TZ: "UTC", GIT_CONFIG_GLOBAL: empty, GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.test", GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.test", GIT_COMMITTER_DATE: date,
    };
    return execFileSync("git", args, { cwd: dir, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  };
  git(["init", "-q"]);
  git(["symbolic-ref", "HEAD", "refs/heads/claude/x"]);
  git(["commit", "-q", "--allow-empty", "-m", "base"], 600);
  const save = (branch, message, minutesAgo) => {
    git(["checkout", "-q", "-B", branch, "claude/x"], minutesAgo);
    git(["commit", "-q", "--allow-empty", "-m", message], minutesAgo);
  };
  return { dir, git, save };
}

test("--progress: one line for each piece, with the save point, its age and STALLED?", () => {
  const { dir, git, save } = repository();
  save("claude/x-fresh", "work\n\nDispatch-Piece: fresh\nDispatch-State: running\nDispatch-Next: write the parser\u001b[31m\nCo-Authored-By: t <t@example.test>", 3);
  save("claude/x-old", "work\n\nDispatch-Piece: old\nDispatch-State: blocked\nDispatch-Next: ask", 95);
  git(["branch", "claude/x-new", "claude/x"]); // made just now, no commit of its own, on an old base
  git(["checkout", "-q", "claude/x"]);
  const running = (id) => piece(id, { state: "running" });
  const p = plan([running("fresh"), running("old"), running("new"), running("lost"), piece("waiting", { needs: ["fresh"] }), piece("reader", { state: "running", writes: [], branch: undefined })]);
  const file = write(p, path.join(dir, "docs", "dispatch"));
  const args = [file, "--table", TABLE_FILE, "--today", TODAY, "--progress"];
  const r = run(SCRIPT, args, { cwd: work });
  assert.equal(r.status, 0, r.out);
  const line = (id) => r.stdout.split("\n").find((l) => l.startsWith(`${id} `));
  assert.match(line("fresh"), /running.*claude\/x-fresh.*[234] min.*Dispatch-Piece: fresh.*Dispatch-State: running.*Dispatch-Next: write the parser/);
  assert.doesNotMatch(line("fresh"), /STALLED/);
  assert.match(line("old"), /9[567] min.*Dispatch-State: blocked.*STALLED\?/);
  assert.match(line("new"), /no save point/);
  assert.doesNotMatch(line("new"), /STALLED/);
  assert.match(line("lost"), /no branch.*STALLED\?/);
  assert.match(line("waiting"), /todo/);
  assert.doesNotMatch(line("waiting"), /STALLED/);
  assert.doesNotMatch(line("reader"), /STALLED/);
  assert.doesNotMatch(r.out, /\u001b/);

  const wider = run(SCRIPT, [...args, "--stall-minutes", "120"], { cwd: work });
  assert.doesNotMatch(wider.stdout.split("\n").find((l) => l.startsWith("old ")), /STALLED/);
  const json = JSON.parse(run(SCRIPT, [...args, "--json"], { cwd: work }).stdout);
  const old = json.progress.find((x) => x.id === "old");
  assert.equal(old.stalled, true);
  assert.deepEqual(old.trailers, { piece: "old", state: "blocked", next: "ask" });
});

test("--progress outside a repository: the plan states with repository false, exit 3 with it true", () => {
  const p = plan([piece("P1", { branch: undefined, output: "out/a", state: "running" })], { repository: false, integration_branch: null });
  const r = run(SCRIPT, [write(p), "--table", TABLE_FILE, "--today", TODAY, "--progress"], { cwd: work });
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /^P1 running/m);
  const none = run(SCRIPT, [write(plan()), "--table", TABLE_FILE, "--today", TODAY, "--progress"], { cwd: work, env: { GIT_CEILING_DIRECTORIES: path.dirname(work) } });
  assert.equal(none.status, 3, none.out);
  assert.match(none.stderr, /[Gg]it/);
});

// --- the security review of 2026-12-24 (V3E) ------------------------------

// A harmless system program under the name git.exe: were it run in place of Git, it would refuse
// Git's arguments and the check would exit 3.
test("V3E-3: a git.exe in the project folder does not run in place of Git", { skip: process.platform === "win32" ? false : "only Windows searches the working folder for a program" }, () => {
  const { dir, save } = repository();
  save("claude/x-P1", "work", 1);
  fs.copyFileSync(path.join(process.env.SystemRoot, "System32", "where.exe"), path.join(dir, "git.exe"));
  const file = write(plan([piece("P1", { state: "running" })]), path.join(dir, "docs", "dispatch"));
  // The Claude Code shell sets this variable, which hides the fault; a usual terminal does not.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toLowerCase() !== "nodefaultcurrentdirectoryinexepath"));
  const r = spawnSync(process.execPath, [SCRIPT, file, "--table", TABLE_FILE, "--today", TODAY, "--progress"], { cwd: dir, env, encoding: "utf8" });
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /P1 running: claude\/x-P1/);
});

const INVISIBLE = "\u00ad\u034f\u2060\u2064\u{e0001}\u{e0041}\u{e007f}\u{e0100}\ufe0f";
test("V3E-7: characters that a person cannot see are removed from fault texts", () => {
  const hidden = `x${INVISIBLE}y`;
  const r = cli(plan([piece("P1", { model: hidden, needs: [hidden] })], { [`task${INVISIBLE}`]: 1 }));
  assert.equal(r.status, 2, r.out);
  assert.doesNotMatch(r.out, /[\u00ad\u034f\u2060-\u2064\ufe0f\u{e0000}-\u{e0fff}]/u);
});

test("V3E-7: a writes, uses, id or output text over 300 characters is a fault, found in a short time, and each fault is cut", () => {
  const long = "a*".repeat(128_000);
  const start = process.hrtime.bigint();
  const r = cli(plan([piece("P1", { writes: [long], uses: [long] }), piece("P2", { writes: [long], uses: [long] })]));
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  assert.equal(r.status, 2, r.out.slice(0, 2000));
  assert.ok(ms < 5000, `${ms} ms`);
  assert.match(r.stdout, /piece P1: writes: .*300 characters/);
  assert.match(r.stdout, /piece P2: uses: .*300 characters/);
  assert.ok(Math.max(...r.stdout.split("\n").map((l) => l.length)) <= 1100);
  rejects(plan([piece("A".repeat(301))]), /id: .*300 characters/);
  rejects(plan([piece("P1", { output: long, writes: ["x/**"], branch: undefined })], { repository: false }), /output: .*300 characters/);
  const many = cli(plan([piece("P1", { covers: Array.from({ length: 2000 }, (_, i) => `R${i}`).concat("R1") })]));
  assert.ok(Math.max(...many.stdout.split("\n").map((l) => l.length)) <= 1100);
  // 300 characters is still a name.
  const atLimit = `src/${"a".repeat(296)}`;
  assert.equal(atLimit.length, 300);
  assert.deepEqual(check(plan([piece("P1", { writes: [atLimit] })])).errors, []);
});

test("V3E-7, V3E-15: the plans of docs/dispatch/ are still read with no fault of length or approval", () => {
  const dir = path.join(ROOT, "docs", "dispatch");
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
    const { errors } = checkPlan(readPlan(path.join(dir, name)), { table: newestTable(), today: TODAY });
    assert.deepEqual(errors.filter((e) => /characters|approval/.test(e)), [], name);
  }
});
