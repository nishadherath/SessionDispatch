// Tests of scripts/price-alarm.mjs (the weekly alarm of decision D23). The gate is replaced by a
// stub that exits with a chosen code, and GitHub by a local HTTP server that records each
// request, so no test reaches the network and none needs a credential. One test runs the real
// gate with a far-future day to prove the join between the two scripts.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { ROOT, rm, tmpDir } from "./fixtures/helpers.mjs";

const SCRIPT = path.join(ROOT, "scripts", "price-alarm.mjs");
const TOKEN = "ghs_FAKE_TOKEN_FOR_TESTS_1234567890";

// A stub gate: prints the given lines on stdout, exits with the code.
function stubGate(dir, code, lines = []) {
  const file = path.join(dir, `gate-${code}.mjs`);
  fs.writeFileSync(file, `console.log(${JSON.stringify(lines.join("\n"))}); process.exit(${code});\n`);
  return file;
}

// The alarm as an asynchronous child, so the mock server in this process can answer while it runs.
function alarm(args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], { cwd: ROOT, env: { ...process.env, GITHUB_TOKEN: "", GITHUB_REPOSITORY: "", GITHUB_RUN_ID: "", ...env } });
    let stdout = "", stderr = "";
    child.stdout.on("data", (d) => { stdout += d; });
    child.stderr.on("data", (d) => { stderr += d; });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, stdout, stderr, out: stdout + stderr }));
  });
}

// A mock of the three routes the alarm uses. `open` is the list that GET returns; `refuse` makes every call return 403.
async function withApi({ open = [], refuse = false }, fn) {
  const seen = [];
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => { body += d; });
    req.on("end", () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, body: body ? JSON.parse(body) : null });
      const send = (status, obj) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
      if (refuse) return send(403, { message: "Resource not accessible by integration" });
      if (req.method === "GET") return send(200, open);
      if (/\/comments$/.test(req.url)) return send(201, { id: 1 });
      send(201, { number: 42 });
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try { await fn({ seen, env: { GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`, GITHUB_REPOSITORY: "owner/name", GITHUB_TOKEN: TOKEN, GITHUB_RUN_ID: "77" } }); }
  finally { server.close(); }
}

const STALE_LINE = "check: pricing/2026-12-06.json: families.anthropic was fetched 2026-12-06, 16 days before 2026-12-22, past max_age_days 14";

test("a gate that exits 0 files nothing and exits 0", async () => {
  const dir = tmpDir("alarm-0");
  try {
    const r = await alarm(["--gate", stubGate(dir, 0)]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /the price table is current, no issue/);
  } finally { rm(dir); }
});

test("a gate fault (exit 1) is not a stale table: the run goes red and no issue is filed", async () => {
  const dir = tmpDir("alarm-1");
  try {
    await withApi({}, async ({ seen, env }) => {
      const r = await alarm(["--gate", stubGate(dir, 1, ["check: SKILL.md: a fault"])], env);
      assert.equal(r.status, 1, r.out);
      assert.match(r.out, /SKILL\.md: a fault/);
      assert.match(r.stderr, /a fault and not a stale table/);
      assert.equal(seen.length, 0, "no API call");
    });
  } finally { rm(dir); }
});

test("a stale table with --dry-run prints the issue and calls nothing", async () => {
  const dir = tmpDir("alarm-dry");
  try {
    const r = await alarm(["--dry-run", "--gate", stubGate(dir, 2, [STALE_LINE, "check: 20 files read, 1 finding(s) (one is the stale table)"])], { GITHUB_REPOSITORY: "owner/name", GITHUB_RUN_ID: "77" });
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /title: Price table is stale/);
    assert.match(r.stdout, /- pricing\/2026-12-06\.json: families\.anthropic was fetched/);
    assert.doesNotMatch(r.stdout, /files read/);
    assert.match(r.stdout, /docs\/tasks\/price-refresh\.md/);
    assert.match(r.stdout, /https:\/\/github\.com\/owner\/name\/actions\/runs\/77/);
  } finally { rm(dir); }
});

test("a stale table with no open issue opens one, with the token in the header and never in the output", async () => {
  const dir = tmpDir("alarm-new");
  try {
    await withApi({ open: [{ number: 5, title: "Something else" }] }, async ({ seen, env }) => {
      const r = await alarm(["--gate", stubGate(dir, 2, [STALE_LINE])], env);
      assert.equal(r.status, 0, r.out);
      assert.match(r.stdout, /opened issue 42/);
      assert.equal(seen.length, 2);
      assert.equal(seen[0].method, "GET");
      assert.match(seen[0].url, /^\/repos\/owner\/name\/issues\?state=open/);
      assert.equal(seen[1].method, "POST");
      assert.equal(seen[1].url, "/repos/owner/name/issues");
      assert.equal(seen[1].auth, `Bearer ${TOKEN}`);
      assert.equal(seen[1].body.title, "Price table is stale");
      assert.match(seen[1].body.body, /families\.anthropic/);
      assert.ok(!r.out.includes(TOKEN), "the token is never printed");
    });
  } finally { rm(dir); }
});

test("a stale table with an open issue comments on it, and a pull request of the same title does not count", async () => {
  const dir = tmpDir("alarm-comment");
  try {
    const user = { login: "github-actions[bot]" };
    const open = [{ number: 9, title: "Price table is stale", pull_request: {}, user }, { number: 7, title: "Price table is stale", user }];
    await withApi({ open }, async ({ seen, env }) => {
      const r = await alarm(["--gate", stubGate(dir, 2, [STALE_LINE])], env);
      assert.equal(r.status, 0, r.out);
      assert.match(r.stdout, /commented on issue 7/);
      assert.equal(seen.length, 2);
      assert.equal(seen[1].url, "/repos/owner/name/issues/7/comments");
      assert.ok(!r.out.includes(TOKEN));
    });
  } finally { rm(dir); }
});

test("a refused API call exits 1 with the status, the missing permission and no token", async () => {
  const dir = tmpDir("alarm-refused");
  try {
    await withApi({ refuse: true }, async ({ env }) => {
      const r = await alarm(["--gate", stubGate(dir, 2, [STALE_LINE])], env);
      assert.equal(r.status, 1, r.out);
      assert.match(r.stderr, /returned 403/);
      assert.match(r.stderr, /issues: write/);
      assert.ok(!r.out.includes(TOKEN));
    });
  } finally { rm(dir); }
});

test("a stale table with no token or no repository exits 1 and names the variable", async () => {
  const dir = tmpDir("alarm-env");
  try {
    const gate = stubGate(dir, 2, [STALE_LINE]);
    const noRepo = await alarm(["--gate", gate]);
    assert.equal(noRepo.status, 1, noRepo.out);
    assert.match(noRepo.stderr, /GITHUB_REPOSITORY is ""/);
    const noToken = await alarm(["--gate", gate], { GITHUB_REPOSITORY: "owner/name" });
    assert.equal(noToken.status, 1, noToken.out);
    assert.match(noToken.stderr, /GITHUB_TOKEN is not set/);
  } finally { rm(dir); }
});

test("an unknown option exits 1 and the real gate on a far-future day gives the stale issue", async () => {
  const bad = await alarm(["--nope"]);
  assert.equal(bad.status, 1, bad.out);
  const r = await alarm(["--dry-run", "--today", "2099-12-31"]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /title: Price table is stale/);
  assert.match(r.stdout, /past max_age_days/);
});

test("V3E-10: an issue of another author with the same title is not used; the query asks for the workflow's own issues", async () => {
  const dir = tmpDir("alarm-stranger");
  try {
    const open = [{ number: 3, title: "Price table is stale", user: { login: "a-stranger" } }, { number: 4, title: "Price table is stale" }];
    await withApi({ open }, async ({ seen, env }) => {
      const r = await alarm(["--gate", stubGate(dir, 2, [STALE_LINE])], env);
      assert.equal(r.status, 0, r.out);
      assert.match(r.stdout, /opened issue 42/);
      assert.equal(new URL(seen[0].url, "http://x").searchParams.get("creator"), "github-actions[bot]");
      assert.equal(seen[1].url, "/repos/owner/name/issues");
    });
  } finally { rm(dir); }
});

test("V3E-11: the gate is started without the token", async () => {
  const dir = tmpDir("alarm-token");
  try {
    const gate = path.join(dir, "gate.mjs");
    fs.writeFileSync(gate, 'console.log(`check: token in the gate: ${Object.keys(process.env).some((k) => k.toUpperCase() === "GITHUB_TOKEN")}`); process.exit(2);\n');
    const r = await alarm(["--dry-run", "--gate", gate], { GITHUB_TOKEN: TOKEN });
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /token in the gate: false/);
  } finally { rm(dir); }
});
