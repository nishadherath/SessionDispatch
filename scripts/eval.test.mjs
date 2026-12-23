// The gate's evaluation step (checkEval in scripts/check.mjs) against a
// temporary copy of the tree with three faults seeded in three scenarios: a
// figure that disagrees with the calculator, a guardrail the vocabulary does
// not allow, and a banned word in a brief. One gate run must name all three.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { copyTree, newestTableDay, rm, run, tmpDir } from "./fixtures/helpers.mjs";

// The day of the newest price table, so neither a stale table nor a future note adds a finding.
const FIXED_DAY = ["--today", newestTableDay()];

function edit(tree, id, fn) {
  const file = path.join(tree, "eval", "scenarios", `${id}.json`);
  const s = JSON.parse(fs.readFileSync(file, "utf8"));
  fn(s);
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + "\n");
}

test("the gate names a wrong figure, a guardrail outside the vocabulary and a banned word in a brief", () => {
  const tree = tmpDir("gate-eval");
  try {
    copyTree(tree);
    edit(tree, "03-break-even-continue", (s) => { s.expected.calculator.cost_continue = "0.99"; });
    edit(tree, "05-class-up-eval-design", (s) => { s.expected.guardrails = [4]; });
    edit(tree, "06-haiku-long-context-tier", (s) => { s.brief.push("A robust chore."); });
    const r = run(path.join(tree, "scripts", "check.mjs"), FIXED_DAY, { cwd: tree });
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /03-break-even-continue\.json: expected\.calculator\.cost_continue is "0\.99", the calculator gives "0\.98"/);
    assert.match(r.stdout, /05-class-up-eval-design\.json: expected\.guardrails must be a sorted list/);
    assert.match(r.stdout, /06-haiku-long-context-tier\.json: brief, title or notes: banned word "robust"/);
    assert.match(r.stdout, /3 finding\(s\)/);
  } finally { rm(tree); }
});

test("the gate names a wrong cost_coord figure in a scenario and in one of its alternatives (Stage O5)", () => {
  const tree = tmpDir("gate-eval-coord");
  try {
    copyTree(tree);
    edit(tree, "22-split-coordinator-class", (s) => {
      s.expected.calculator.cost_coord.split = "4.64";
      s.expected.alternatives[0].calculator.cost_coord_sonnet.step_b = "4.44";
    });
    const r = run(path.join(tree, "scripts", "check.mjs"), FIXED_DAY, { cwd: tree });
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /22-split-coordinator-class\.json: expected\.calculator\.cost_coord is \{"fresh":"2\.54","split":"4\.64","step_b":"5\.83"\}, the calculator gives \{"fresh":"2\.54","split":"5\.83","step_b":"5\.83"\}/);
    assert.match(r.stdout, /22-split-coordinator-class\.json: expected\.alternatives\[0\]\.calculator\.cost_coord_sonnet is/);
    assert.match(r.stdout, /2 finding\(s\)/);
  } finally { rm(tree); }
});

test("the gate names a wrong pieces plan and a verdict of fresh where the fresh side compacts too (Stage T1a)", () => {
  const tree = tmpDir("gate-eval-pieces");
  try {
    copyTree(tree);
    edit(tree, "30-continue-past-the-window", (s) => { s.expected.calculator.draft.side = "fresh"; });
    edit(tree, "12-crosses-design-heavy", (s) => { s.expected.calculator.pieces.count = 3; });
    edit(tree, "01-compacted-assessment", (s) => { s.expected.final.outcome = "chunks"; });
    const r = run(path.join(tree, "scripts", "check.mjs"), FIXED_DAY, { cwd: tree });
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /30-continue-past-the-window\.json: expected\.calculator\.draft is \{"side":"fresh","by":"quality"\}, the calculator gives \{"side":"pieces","by":"quality"\}/);
    assert.match(r.stdout, /12-crosses-design-heavy\.json: expected\.calculator\.pieces is \{"count":3,"turns":"6","cost":"2\.17"\}, the calculator gives \{"count":2,"turns":"6","cost":"2\.17"\}/);
    assert.match(r.stdout, /01-compacted-assessment\.json: expected\.final\.outcome must be one of continue, fresh, pieces, split,/);
    assert.match(r.stdout, /3 finding\(s\)/);
  } finally { rm(tree); }
});
