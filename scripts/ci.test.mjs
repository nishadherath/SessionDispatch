// The workflows under .github/workflows (decision D23) hold the promises of Stage M5: no secret,
// the smallest permissions, every action pinned by commit, the three systems, and the weekly
// schedule. The workflows cannot run here, so the test reads them as text.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT } from "./fixtures/helpers.mjs";

const dir = path.join(ROOT, ".github", "workflows");
const read = (name) => fs.readFileSync(path.join(dir, name), "utf8");
const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => /\.ya?ml$/.test(n)).sort() : [];

test("the repository has the CI workflow and the weekly price-table workflow", () => {
  assert.deepEqual(names, ["ci.yml", "price-table.yml"]);
});

test("no workflow reads a secret or a repository variable, and none uses pull_request_target", () => {
  for (const n of names) {
    const text = read(n);
    assert.doesNotMatch(text, /\$\{\{\s*secrets\./, `${n} reads a secret; the workflows use no secret`);
    assert.doesNotMatch(text, /\$\{\{\s*vars\./, `${n} reads a repository variable`);
    assert.doesNotMatch(text, /pull_request_target/, `${n} runs untrusted code with a write token`);
  }
});

test("every workflow sets permissions at the top and every action is pinned by a 40-character commit", () => {
  for (const n of names) {
    const text = read(n);
    assert.match(text, /^permissions:\n  contents: read\n/m, `${n} must set permissions with contents: read at the top level`);
    const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]);
    assert.ok(uses.length > 0, `${n} uses no action; it needs the checkout`);
    for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, `${n}: ${u} is not pinned by commit`);
  }
});

test("only the weekly workflow may write issues, and nothing else is granted", () => {
  const weekly = read("price-table.yml");
  assert.match(weekly, /^permissions:\n  contents: read\n  issues: write\n/m);
  assert.doesNotMatch(weekly, /(contents|pull-requests|actions|packages|id-token): write/);
  assert.doesNotMatch(read("ci.yml"), /: write/);
});

test("CI runs the gate (exit 0 and 2 pass) and npm test on Windows, Linux and macOS for push and pull_request", () => {
  const ci = read("ci.yml");
  for (const os of ["ubuntu-latest", "windows-latest", "macos-latest"]) assert.match(ci, new RegExp(`os: \\[[^\\]]*${os}`));
  assert.match(ci, /^on:\n  push:\n  pull_request:\n/m);
  assert.match(ci, /node scripts\/check\.mjs \|\| code=\$\?/);
  assert.match(ci, /-eq 2/);
  assert.match(ci, /run: npm test/);
  assert.match(ci, /fail-fast: false/);
});

test("the weekly workflow runs on a cron once a week and on demand, with only the run's own token", () => {
  const weekly = read("price-table.yml");
  assert.match(weekly, /cron: "\d+ \d+ \* \* \d"/);
  assert.match(weekly, /workflow_dispatch:/);
  assert.match(weekly, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(weekly, /node scripts\/price-alarm\.mjs/);
});
