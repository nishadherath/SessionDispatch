// Exit-code contract of the gate (scripts/check.mjs), run as a child
// process against temporary copies of the tree: 0 green, 2 stale table and
// nothing else, 1 any other finding. The copies keep the repository's own
// price tables, because the gate recomputes every worked example from the
// table that example names; staleness is tested through --today instead.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { addNullPrice, copyTree, FIXTURES, ROOT, newestTableDay, rm, run, tmpDir } from "./fixtures/helpers.mjs";

const runGate = (tree, args = []) => run(path.join(tree, "scripts", "check.mjs"), args, { cwd: tree });

// The day of the newest price table: its families are then inside max_age_days and no model note is dated after it, so neither a stale table nor a future note can fail a test that expects a finding count.
const FIXED_DAY = ["--today", newestTableDay()];

function withTree(label, fn) {
  const tree = tmpDir(label);
  try { copyTree(tree); fn(tree); } finally { rm(tree); }
}

test("the shipped tree is green, or stale and nothing else", () => {
  withTree("gate-shipped", (tree) => {
    const r = runGate(tree);
    if (r.status === 2) {
      // Past the table limit the gate is allowed exactly one finding.
      assert.match(r.stdout, /1 finding\(s\) \(one is the stale table\)/);
    } else {
      assert.equal(r.status, 0, r.out);
      assert.match(r.stdout, /0 finding\(s\)/);
    }
  });
});

test("a stale table exits 2 with that finding only", () => {
  withTree("gate-stale", (tree) => {
    // The clock moves, not the table: every table is stale on this day.
    const r = runGate(tree, ["--today", "2099-12-31"]);
    assert.equal(r.status, 2, r.out);
    const latest = fs.readdirSync(path.join(tree, "pricing")).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().pop();
    const { max_age_days } = JSON.parse(fs.readFileSync(path.join(tree, "pricing", latest), "utf8"));
    assert.match(r.stdout, new RegExp(`past max_age_days ${max_age_days}`));
    assert.match(r.stdout, /1 finding\(s\) \(one is the stale table\)/);
  });
});

test("a null price beside a fetched date exits 1", () => {
  withTree("gate-null", (tree) => {
    addNullPrice(tree);
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /1 null price\(s\) although the family was fetched/);
  });
});

test("an em-dash in a Markdown file exits 1 and names the line", () => {
  withTree("gate-emdash", (tree) => {
    fs.writeFileSync(path.join(tree, "docs", "fixture-note.md"), `# Note\n\nA clause ${String.fromCharCode(0x2014)} and another.\n`);
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /fixture-note\.md: line 3: em-dash/);
  });
});

test("a drifted ledger header or a missing Measured column exits 1 and names the file", () => {
  withTree("gate-ledger", (tree) => {
    const ledger = path.join(tree, "docs", "dispatch", "calibration.md");
    fs.writeFileSync(ledger, fs.readFileSync(ledger, "utf8").replace("| Measured USD |", "| Cost |"));
    const tpl = path.join(tree, "templates", "handoff.md");
    fs.writeFileSync(tpl, fs.readFileSync(tpl, "utf8").replace("| Calls measured | Measured USD |", "| Calls | USD |"));
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /calibration.md: the ledger header row/);
    assert.match(r.stdout, /handoff.md: the cost projection lacks the Measured columns/);
  });
});

test("a dispatch plan with a fault exits 1 and names the file; a finished plan may name a retired model", () => {
  withTree("gate-plan", (tree) => {
    const template = path.join(tree, "templates", "dispatch-plan.json");
    const record = JSON.parse(fs.readFileSync(template, "utf8"));
    for (const p of record.pieces) Object.assign(p, { state: "done", model: "claude-retired-0" });
    const dir = path.join(tree, "docs", "dispatch");
    fs.writeFileSync(path.join(dir, "2026-01-01-record.plan.json"), JSON.stringify(record));
    const green = runGate(tree, FIXED_DAY);
    assert.notEqual(green.status, 1, green.out);
    assert.doesNotMatch(green.stdout, /\.plan\.json|dispatch-plan\.json/);

    record.pieces[0].state = "todo";
    record.pieces[1].state = "todo";
    record.pieces[2].state = "todo";
    fs.writeFileSync(path.join(dir, "2026-01-02-open.plan.json"), JSON.stringify(record));
    fs.writeFileSync(path.join(dir, "2026-01-03-torn.plan.json"), "{");
    fs.writeFileSync(template, fs.readFileSync(template, "utf8").replace('"needs": []', '"needs": ["P1"]'));
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /2026-01-02-open\.plan\.json: piece P1: model/);
    assert.match(r.stdout, /2026-01-03-torn\.plan\.json: .*not valid JSON/);
    assert.match(r.stdout, /dispatch-plan\.json: piece P1: needs/);
    fs.rmSync(template);
    assert.match(runGate(tree, FIXED_DAY).stdout, /dispatch-plan\.json: cannot read the plan/);
  });
});

test("a banned word in a Markdown file exits 1", () => {
  withTree("gate-banned", (tree) => {
    fs.writeFileSync(path.join(tree, "docs", "fixture-note.md"), "# Note\n\nA robust claim.\n");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /banned word "robust"/);
  });
});

test("a table_date that disagrees with its filename exits 1", () => {
  withTree("gate-name", (tree) => {
    // Renamed to a date that keeps it the newest by name, so the gate reads it.
    const dir = path.join(tree, "pricing");
    const newest = fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().pop();
    fs.renameSync(path.join(dir, newest), path.join(dir, "2099-12-31.json"));
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /must equal the filename date 2099-12-31/);
  });
});

test("an approval without a recorded date exits 1", () => {
  withTree("gate-approval", (tree) => {
    const file = path.join(tree, "docs", "operator-preferences.json");
    const prefs = JSON.parse(fs.readFileSync(file, "utf8"));
    prefs.approvals = { fixture_step: { scope: "a fixture", answer: true, recorded: null } };
    fs.writeFileSync(file, JSON.stringify(prefs, null, 2) + String.fromCharCode(10));
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /approvals[.]fixture_step[.]recorded must be YYYY-MM-DD/);
  });
});

test("the fixtures are valid JSON", () => {
  for (const n of fs.readdirSync(FIXTURES).filter((f) => f.endsWith(".json"))) JSON.parse(fs.readFileSync(path.join(FIXTURES, n), "utf8").replaceAll("@TODAY@", "2020-01-01"));
});

// F1-3: the recompute reads the term lines inside Step A's block and Step B's cost column.
function mutateExample(tree, name, from, to) {
  const file = path.join(tree, "examples", name);
  const text = fs.readFileSync(file, "utf8");
  assert.ok(text.includes(from), `fixture line not found: ${from}`);
  fs.writeFileSync(file, text.replace(from, to));
}

test("a term line, a product line and a Step B cost that disagree with the inputs each exit 1", () => {
  withTree("gate-terms", (tree) => {
    mutateExample(tree, "2026-10-29-sessiondispatch-stage-0b.md", "T*C_fresh*p_cr                  = 3.437", "T*C_fresh*p_cr                  = 3.447");
    mutateExample(tree, "2026-10-29-sessiondispatch-stage-0b.md", "| 9.37 USD (T 60", "| 9.47 USD (T 60");
    mutateExample(tree, "2026-10-27-fork-graft-stage-26.md", "+ 60*3,000*12.5e-6    = 2.250   (fresh input written to cache)", "+ 60*3,000*12.5e-6    = 2.350   (fresh input written to cache)");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step A: cost_fresh term 3 \(cache reads\) states 3\.447, the inputs give 3\.4374/);
    assert.match(r.stdout, /Step B: piece "Stage O1[^"]*" costs 9\.47 USD, the inputs give 9\.3697 on claude-opus-5-5/);
    assert.match(r.stdout, /Step A: cost_continue term "60\*3,000\*12\.5e-6" multiplies to 2\.25000, the line states 2\.350/);
  });
});

// Stage O5: the coordinator term in the example of formula 2026-11-10, in all three places it is stated.
test("a wrong cost_coord figure in the Tsunami example exits 1, in the term line, the plan line and the sonnet line", () => {
  withTree("gate-coord", (tree) => {
    const ex = "2026-11-02-tsunami-rebalancing-dashboard.md";
    mutateExample(tree, ex, "  cost_coord                      = 8.562", "  cost_coord                      = 8.662");
    mutateExample(tree, ex, "  Step B, 4 pieces, 120 turns     = 42.35 USD", "  Step B, 4 pieces, 120 turns     = 42.45 USD");
    mutateExample(tree, ex, "fresh 2.14, split 4.58, Step B 11.09 USD", "fresh 2.14, split 4.58, Step B 11.19 USD");
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step A: cost_fresh term 8 \(cost_coord\) states 8\.662, the inputs give 8\.5621/);
    assert.match(r.stdout, /Step A: cost_coord Step B is 42\.45 USD, the inputs give 42\.3485 on claude-fable-5-1/);
    assert.match(r.stdout, /Step A: cost_coord Step B on claude-sonnet-5-5 is 11\.19 USD, the inputs give 11\.0929/);
    assert.match(r.stdout, /3 finding\(s\)/);
  });
});

test("F7-6: a wrong coordination row, plan total or draft margin in the Tsunami example exits 1", () => {
  withTree("gate-f7-6", (tree) => {
    const ex = "2026-11-02-tsunami-rebalancing-dashboard.md";
    mutateExample(tree, ex, "| throughout | To 30 x 4 pieces: 42.35 USD |", "| throughout | To 30 x 4 pieces: 42.95 USD |"); // M12
    mutateExample(tree, ex, "Pieces 33.36 USD, cost_coord 42.35 USD, plan 75.71 USD.", "Pieces 33.36 USD, cost_coord 42.35 USD, plan 76.71 USD."); // M13
    mutateExample(tree, ex, "Draft verdict: continue, by cost, margin 1.61 USD (10.2 percent", "Draft verdict: continue, by cost, margin 1.71 USD (11.2 percent"); // M18
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step B: the coordination row is 42\.95 USD, To 30 x 4 pieces gives 42\.3485 on claude-fable-5-1/);
    assert.match(r.stdout, /Step B: "plan 76\.71 USD" but pieces 33\.36 plus cost_coord 42\.35 is 75\.71/);
    assert.match(r.stdout, /Draft verdict: margin 1\.71 USD, the inputs give 1\.6135/);
    assert.match(r.stdout, /Draft verdict: 11\.2 percent of the smaller, the inputs give 10\.16/);
  });
});

test("the O6 example at the wrong cache lifetime, or without its ttl row, exits 1", () => {
  withTree("gate-ttl", (tree) => {
    mutateExample(tree, "2026-11-10-sessiondispatch-stage-o6.md", "| Cache lifetime ttl | 1h |", "| Cache lifetime ttl | 5m |");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step A: cost_continue is 29\.58 USD, the inputs give 26\.7024 under formula 2026-11-11/);
  });
  withTree("gate-ttl-row", (tree) => {
    mutateExample(tree, "2026-11-10-sessiondispatch-stage-o6.md", "| Cache lifetime ttl | 1h |", "| Cache lifetime | 1h |");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /"Cache lifetime ttl" must be stated under formula 2026-11-11/);
  });
});

// Stage N2f (change C10): the N2f example's context lines, the fresh side's penalty line and its S row.
test("the N2f example with a wrong context line, no fresh penalty line or no S row exits 1", () => {
  withTree("gate-window", (tree) => {
    const ex = "2026-12-12-sessiondispatch-stage-n2f.md";
    mutateExample(tree, ex, "C_cont  = average read, continue  = 278,477", "C_cont  = average read, continue  = 422,233");
    mutateExample(tree, ex, "n_fresh = compactions, fresh      = 2", "n_fresh = compactions, fresh      = 0");
    mutateExample(tree, ex, "  penalty_compaction              = 2.000   (2 x ((S+R)*p_cw + H*p_out))\n  penalty_loss", "  penalty_loss");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step A: C_cont states 422,233, the inputs give 278477\.3 under formula 2026-12-12/);
    assert.match(r.stdout, /Step A: n_fresh states 0, the inputs give 2\.0 under formula 2026-12-12/);
    assert.match(r.stdout, /Step A: cost_fresh states 8 term line\(s\), the formula gives 9 \(.*penalty_compaction, penalty_loss, cost_coord\)/);
  });
  withTree("gate-window-s", (tree) => {
    mutateExample(tree, "2026-12-12-sessiondispatch-stage-n2f.md", "| Kept after a compaction S | 30,000 |", "| Kept after a compaction | 30,000 |");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /"Kept after a compaction S" must be stated under formula 2026-12-12/);
  });
});

test("an example under formula 2026-11-10 without its To row exits 1", () => {
  withTree("gate-coord-row", (tree) => {
    mutateExample(tree, "2026-11-02-tsunami-rebalancing-dashboard.md", "| Coordinating turns To | 30 per piece |", "| Coordinating turns | 30 per piece |");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /"Coordinating turns To" must be stated under formula 2026-11-10/);
  });
});

test("a term line count that disagrees with the formula exits 1", () => {
  withTree("gate-term-count", (tree) => {
    mutateExample(tree, "2026-10-29-sessiondispatch-stage-0b.md", "  M*C_cont*(p_cw - p_cr)          = 0.000   (cache misses, M 0)\n", "");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step A: cost_continue states 4 term line\(s\), the formula gives 5/);
  });
});

// Stage S7: the model notes (models/<model id>.md), each seeded fault in a temporary copy of the tree.
function mutateNote(tree, from, to) {
  const file = path.join(tree, "models", "claude-fable-5-2.md");
  const text = fs.readFileSync(file, "utf8");
  assert.ok(text.includes(from), `fixture text not found: ${from}`);
  fs.writeFileSync(file, text.replace(from, to));
}

test("a model note for a model id that the price table does not list exits 1 and names the id", () => {
  withTree("gate-note-model", (tree) => {
    mutateNote(tree, "model: claude-fable-5-2", "model: claude-fable-9-9");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /claude-fable-5-2\.md: model claude-fable-9-9 is not in pricing\/\d{4}-\d{2}-\d{2}\.json/);
    assert.match(r.stdout, /the file name must be the front matter's model plus \.md, found model claude-fable-9-9/);
  });
});

test("a model note with effort_start ultra exits 1 and names the accepted values", () => {
  withTree("gate-note-effort", (tree) => {
    mutateNote(tree, "effort_start: high", "effort_start: ultra");
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /claude-fable-5-2\.md: effort_start must be one of low, medium, high, xhigh, max, found "ultra"/);
    assert.match(r.stdout, /1 finding\(s\)/);
  });
});

test("a model note of more than 5,000 characters exits 1 and says how many to cut", () => {
  withTree("gate-note-size", (tree) => {
    const file = path.join(tree, "models", "claude-fable-5-2.md");
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const pad = "A filler line of ordinary prose that adds weight to the note.\n".repeat(Math.ceil((5001 - text.length) / 62) + 1);
    fs.writeFileSync(file, text + "\n" + pad);
    const total = fs.readFileSync(file, "utf8").length;
    assert.ok(total > 5000, "the fixture must exceed the limit");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, new RegExp(`claude-fable-5-2\.md: ${total} characters, over the limit of 5000; cut ${total - 5000} characters`));
  });
});

// Stage F10: the size rule at its boundary. The paired check seeded >= in place of > and no test failed.
test("a model note of exactly 5,000 characters passes and one of 5,001 exits 1", () => {
  withTree("gate-note-boundary", (tree) => {
    const file = path.join(tree, "models", "claude-fable-5-2.md");
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    assert.ok(text.length < 5000, "the fixture needs room to pad the note to the limit");
    const padTo = (chars) => fs.writeFileSync(file, `${text}${"x".repeat(chars - text.length - 1)}\n`);
    padTo(5000);
    const atLimit = runGate(tree);
    // Not the exit code: a stale table would make it 2 on a later day. No finding may name the note.
    assert.doesNotMatch(atLimit.stdout, /claude-fable-5-2\.md/, atLimit.out);
    padTo(5001);
    const over = runGate(tree);
    assert.equal(over.status, 1, over.out);
    assert.match(over.stdout, /claude-fable-5-2\.md: 5001 characters, over the limit of 5000; cut 1 characters/);
  });
});

// Stage M6, F10-7: an adapter that lists the installed folder must list all of it, models/ and scripts/ included.
test("F10-7: an adapter that lists the installed folder without models/ or scripts/ exits 1 and names the missing items", () => {
  withTree("gate-adapter-folder", (tree) => {
    const file = path.join(tree, "adapters", "codex.md");
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    assert.ok(text.includes("`models/`") && text.includes("`scripts/`"), "the shipped adapter must name both items");
    fs.writeFileSync(file, text.replace("`models/`", "`examples-extra/`").replace("`scripts/`", "`tools/`"));
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /codex\.md: lists the installed folder but not models\/, scripts\/; name every item the installer copies/);
    assert.match(r.stdout, /1 finding\(s\)/);
  });
});

// Stage M6, F10-5: five edge cases of checkModels, each seeded in a tree copy. The shipped note is valid in every one
// except where the case says so; the first four must leave no finding that names the note, or must name the right rule.
const NOTE = /claude-fable-5-2\.md/;

test("F10-5: a model id that is a property of every object is not a row of the table", () => {
  withTree("gate-note-constructor", (tree) => {
    mutateNote(tree, "model: claude-fable-5-2", "model: constructor");
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /model constructor is not in pricing\/\d{4}-\d{2}-\d{2}\.json/);
  });
});

test("F10-5: a sources list with no indent, and a note with a byte order mark, pass", () => {
  withTree("gate-note-yaml", (tree) => {
    const file = path.join(tree, "models", "claude-fable-5-2.md");
    const text = fs.readFileSync(file, "utf8");
    const flat = text.replace(/^[ \t]+- /gm, "- ");
    assert.notEqual(flat, text, "the fixture note must have an indented list to flatten");
    fs.writeFileSync(file, flat);
    assert.doesNotMatch(runGate(tree, FIXED_DAY).stdout, NOTE, "an unindented sources list is valid YAML");
    fs.writeFileSync(file, `﻿${flat}`);
    assert.doesNotMatch(runGate(tree, FIXED_DAY).stdout, NOTE, "a byte order mark is not content");
  });
});

test("F10-5: a heading that stands only inside a code fence does not count, and the finding says how to fix it", () => {
  withTree("gate-note-fence", (tree) => {
    mutateNote(tree, "## 1. Effort\n", "```\n## 1. Effort\n```\n");
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /claude-fable-5-2\.md: missing required heading "## 1\. Effort"; add a line with exactly that text outside any code block/);
    assert.match(r.stdout, /1 finding\(s\)/);
  });
});

test("F10-5: the effort_start finding says how to fix it", () => {
  withTree("gate-note-effort-fix", (tree) => {
    mutateNote(tree, "effort_start: high", "effort_start: ultra");
    assert.match(runGate(tree, FIXED_DAY).stdout, /found "ultra"; set the effort at which a piece on this model starts/);
  });
});

// Stage M6: package.json carries the version of the newest release tag. A copy has no history, so the test makes one.
function tagged(tree, tag) {
  const git = (...a) => { const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...a], { cwd: tree, encoding: "utf8", env: { ...process.env, TZ: "UTC" } }); assert.equal(r.status, 0, r.stderr); };
  git("init", "-q"); git("add", "-A"); git("commit", "-q", "-m", "fixture"); git("tag", tag);
}

test("package.json behind the newest tag exits 1 and names the version to set; equal or ahead passes", () => {
  withTree("gate-version", (tree) => {
    const file = path.join(tree, "package.json");
    const setVersion = (v) => fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/"version": "[^"]*"/, `"version": "${v}"`));
    setVersion("0.1.0");
    tagged(tree, "v1.2.1");
    const behind = runGate(tree, FIXED_DAY);
    assert.equal(behind.status, 1, behind.out);
    assert.match(behind.stdout, /package\.json: version 0\.1\.0 is behind the newest tag v1\.2\.1; set it to 1\.2\.1/);
    assert.match(behind.stdout, /1 finding\(s\)/);
    setVersion("1.2.1");
    assert.doesNotMatch(runGate(tree, FIXED_DAY).stdout, /package\.json/, "equal to the newest tag");
    setVersion("1.3.0");
    assert.doesNotMatch(runGate(tree, FIXED_DAY).stdout, /package\.json/, "ahead of the newest tag: a release in preparation");
    setVersion("1.10.0");
    const extra = spawnSync("git", ["tag", "v1.9.0"], { cwd: tree, encoding: "utf8" });
    assert.equal(extra.status, 0, extra.stderr);
    assert.doesNotMatch(runGate(tree, FIXED_DAY).stdout, /package\.json/, "1.10.0 is ahead of v1.9.0: versions compare by number, not by text");
  });
});

test("the shipped package.json is not behind the newest tag of this repository", () => {
  const r = spawnSync("git", ["tag", "--list", "v*"], { cwd: ROOT, encoding: "utf8" });
  const tags = r.status === 0 ? r.stdout.split(/\r?\n/).filter((t) => /^v\d+\.\d+\.\d+$/.test(t)) : [];
  if (!tags.length) return; // an exported copy has no tags
  const n = (v) => v.replace(/^v/, "").split(".").map(Number);
  const newest = tags.sort((a, b) => { const x = n(a), y = n(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; })[0];
  const v = n(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version);
  const t = n(newest);
  assert.ok(v[0] > t[0] || (v[0] === t[0] && (v[1] > t[1] || (v[1] === t[1] && v[2] >= t[2]))), `package.json is behind ${newest}`);
});

// Stage M6: eval/README.md follows the code of eval/. It stopped at scenario 23 and lacked two flags of the runner.
test("eval/README.md without a scenario row, a runner flag or a script in its layout exits 1 and names each", () => {
  withTree("gate-eval-readme", (tree) => {
    const file = path.join(tree, "eval", "README.md");
    const text = fs.readFileSync(file, "utf8");
    assert.ok(/^\| 25 \|/m.test(text) && text.includes("--autocompact") && text.includes("`score.mjs`"), "the shipped README must hold all three");
    fs.writeFileSync(file, text.replace(/^\| 25 \|.*\n/m, "").replaceAll("--autocompact", "--compact-window").replace("`score.mjs`", "`scorer`"));
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /README\.md: "The set" has no row for scenario 25 \(25-fable-note-acceptance-effort\.json\); add the row/);
    assert.match(r.stdout, /README\.md: does not mention --autocompact, an option of eval\/run\.mjs/);
    assert.match(r.stdout, /README\.md: the layout table does not name score\.mjs/);
    assert.match(r.stdout, /3 finding\(s\)/);
  });
});

// Stage M5: the changelog is CHANGELOG.md (D22). The gate names a missing file, a dated line left in README.md, a README without the link and an AGENTS.md that does not name it.
test("a changelog that is missing, left in README.md, unlinked or unnamed in AGENTS.md exits 1 and names each", () => {
  withTree("gate-changelog", (tree) => {
    const readme = path.join(tree, "README.md"), agents = path.join(tree, "AGENTS.md"), log = path.join(tree, "CHANGELOG.md");
    assert.ok(fs.readFileSync(readme, "utf8").includes("](CHANGELOG.md)"), "the shipped README links the file");
    fs.writeFileSync(readme, fs.readFileSync(readme, "utf8").replaceAll("](CHANGELOG.md)", "](docs/none.md)") + "\n- 2026-12-12: Stage X. A line left behind.\n");
    fs.writeFileSync(agents, fs.readFileSync(agents, "utf8").replaceAll("CHANGELOG.md", "the changelog file"));
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /README\.md: does not link CHANGELOG\.md/);
    assert.match(r.stdout, /README\.md: holds a dated changelog entry/);
    assert.match(r.stdout, /AGENTS\.md: does not name CHANGELOG\.md/);
    assert.match(r.stdout, /3 finding\(s\)/);
    fs.rmSync(log);
    const gone = runGate(tree, FIXED_DAY);
    assert.equal(gone.status, 1, gone.out);
    assert.match(gone.stdout, /CHANGELOG\.md: missing; the changelog is CHANGELOG\.md/);
  });
});

// Stage N2a (change C1): the gate reads the effort data of the table in force through the rules of
// scripts/price-table.mjs, so a seeded fault in a tree copy exits 1 with the field and the value.
test("a map value outside levels, or a map that goes down, in the table in force exits 1 (C1)", () => {
  withTree("gate-effort", (tree) => {
    const dir = path.join(tree, "pricing");
    const newest = fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().pop();
    const file = path.join(dir, newest);
    const table = JSON.parse(fs.readFileSync(file, "utf8"));
    table.families.google.models["gemini-4-carbon"].effort.map.xhigh = "xhigh"; // carbon has no xhigh
    table.families.anthropic.models["claude-opus-5-5"].effort.map.max = "low"; // down as the steps go up
    fs.writeFileSync(file, JSON.stringify(table, null, 2) + "\n");
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /gemini-4-carbon\.effort\.map\.xhigh must be one of levels \(low, medium, high\), found "xhigh"/);
    assert.match(r.stdout, /claude-opus-5-5\.effort\.map goes down: max is "low", below xhigh "xhigh"/);
    assert.match(r.stdout, /2 finding\(s\)/);
  });
});

// Stage T1a (decision D30): the same inputs under formula 2026-12-22 give pieces, and a stated cost_pieces is recomputed.
test("the N2f example under formula 2026-12-22 must say pieces, and a wrong cost_pieces exits 1", () => {
  withTree("gate-pieces", (tree) => {
    const ex = "2026-12-12-sessiondispatch-stage-n2f.md";
    mutateExample(tree, ex, "| Formula | 2026-12-12 |", "| Formula | 2026-12-22 |");
    let r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Draft verdict says fresh, the arithmetic says pieces \(by cost\)/);
    mutateExample(tree, ex, "Draft verdict: fresh, by cost, margin 12.36 USD", "Draft verdict: pieces, by cost, margin 12.63 USD");
    mutateExample(tree, ex, "T* = n/a: the model changes; compare the totals\n", "T* = n/a: the model changes; compare the totals\ncost_pieces on claude-opus-5-5: 3 pieces\n  = 1.00 USD\n");
    r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.doesNotMatch(r.stdout, /the arithmetic says|missing a line starting/);
    assert.match(r.stdout, /Draft verdict: margin 12\.63 USD, the inputs give 12\.3/);
    assert.match(r.stdout, /Step A: cost_pieces is 1\.00 USD, the inputs give 31\.\d+ under formula 2026-12-22/);
  });
});

// Stage T2 (findings F19 and F20): the example of formula 2026-12-24 needs its Mo row, and its pieces and misses are recomputed.
test("the T1-again example without its Mo row, with two pieces' cost, or with no miss in the coordination row exits 1", () => {
  const ex = "2026-12-24-sessiondispatch-stage-t1-again.md";
  withTree("gate-mo-row", (tree) => {
    mutateExample(tree, ex, "| Coordinator misses per piece Mo | 1 |", "| Coordinator misses per piece | 1 |");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /"Coordinator misses per piece Mo" must be stated under formula 2026-12-24/);
  });
  withTree("gate-mo", (tree) => {
    mutateExample(tree, ex, "  = 37.51 USD", "  = 22.03 USD");
    mutateExample(tree, ex, "To 8 x 3 pieces: 20.96 USD", "To 8 x 3 pieces: 8.03 USD");
    const r = runGate(tree);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /Step A: cost_pieces is 22\.03 USD, the inputs give 37\.51\d* under formula 2026-12-24/);
    assert.match(r.stdout, /Step B: the coordination row is 8\.03 USD, To 8 x 3 pieces gives 20\.9\d+/);
  });
});

// Stage V3, P1-1: each adapter has a "Model and effort" section that is not empty.
test("an adapter with no Model and effort section, or with an empty one, exits 1 and names the file", () => {
  withTree("gate-adapter-effort", (tree) => {
    const dir = path.join(tree, "adapters");
    const rewrite = (name, fn) => {
      const file = path.join(dir, name);
      const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
      const next = fn(text);
      assert.notEqual(next, text, `fixture: ${name} has no section to change`);
      fs.writeFileSync(file, next);
    };
    rewrite("generic.md", (t) => t.replace(/^## Model and effort\n[\s\S]*?(?=^## )/m, ""));
    rewrite("zcode.md", (t) => t.replace(/^(## Model and effort\n)[\s\S]*?(?=^## )/m, "$1\n"));
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /generic\.md: missing adapter heading "## Model and effort"/);
    assert.match(r.stdout, /zcode\.md: the "## Model and effort" section is empty/);
    assert.match(r.stdout, /2 finding\(s\)/);
  });
});

// Stage V3, stage Q4 of the optimisation: the live status stays small.
test("docs/status.md of 16,000 bytes passes and one of 16,001 exits 1 and says what to move", () => {
  withTree("gate-status-size", (tree) => {
    const file = path.join(tree, "docs", "status.md");
    const text = fs.readFileSync(file, "utf8");
    assert.ok(Buffer.byteLength(text) < 16000, "the shipped status must leave room to pad it to the limit");
    const padTo = (bytes) => fs.writeFileSync(file, `${text}${"x".repeat(bytes - Buffer.byteLength(text) - 1)}\n`);
    padTo(16000);
    assert.doesNotMatch(runGate(tree, FIXED_DAY).stdout, /status\.md/);
    padTo(16001);
    const r = runGate(tree, FIXED_DAY);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /status\.md: 16001 bytes, over the limit of 16000; move old updates to docs\/status-archive\.md/);
    assert.match(r.stdout, /1 finding\(s\)/);
  });
});

// Stage V3, V3D-8: SKILL.md spells out the word list, because an installed copy has no persona; it must stay the gate's list.
test("a SKILL.md whose word list differs from the gate's, or has none, exits 1 and names the words", () => {
  withTree("gate-word-list", (tree) => {
    const file = path.join(tree, "SKILL.md");
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const rewrite = (from, to) => {
      const next = text.replace(from, to);
      assert.notEqual(next, text, `fixture: SKILL.md has no ${from}`);
      fs.writeFileSync(file, next);
      const r = runGate(tree, FIXED_DAY);
      assert.equal(r.status, 1, r.out);
      assert.match(r.stdout, /1 finding\(s\)/);
      return r.stdout;
    };
    assert.match(rewrite(/^> delve, nuanced, (.*)$/m, "> delve, $1, leverage"), /SKILL\.md: the word list under "Prose rules" lacks "nuanced" and has "leverage", which the gate does not ban; make it equal to BANNED in scripts\/check\.mjs/);
    assert.match(rewrite(/^> delve, .*\n/m, ""), /SKILL\.md: no word list under "Prose rules"; add one line "> " with the words of BANNED in scripts\/check\.mjs/);
  });
});
