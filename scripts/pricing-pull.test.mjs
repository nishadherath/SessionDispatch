// The price-pull command (scripts/pricing-pull.mjs) run as a child process from a temporary
// layout (the script, its sibling price-table.mjs and a pricing/ folder). The source is a
// local folder (--from <folder>) or a local HTTP server on 127.0.0.1 (--from <url>), so no
// test touches the network. Exit codes under test: 0 written (or would be, with --dry-run),
// 1 usage, 3 nothing to write now, 4 source unreadable, 5 invalid table, 6 cannot write.
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { FIXTURES, ROOT, rm, run, tmpDir } from "./fixtures/helpers.mjs";

// A fixed clock for every run: the newest local table is 2026-12-06 and "today" is 2026-12-12.
const TODAY = "2026-12-12";
const LOCAL = "2026-12-06";
const REMOTE = "2026-12-12";
const FIXTURE = fs.readFileSync(path.join(FIXTURES, "pricing-fresh.json"), "utf8");
const tableText = (date, fetched = date) => FIXTURE.replaceAll("@TODAY@", date).replace(`"fetched": "${date}"`, `"fetched": "${fetched}"`);
const put = (dir, date, text = tableText(date)) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${date}.json`), text); };

// scripts/pricing-pull.mjs finds pricing/ and price-table.mjs by its own location, so a temp
// folder with the two scripts is the "installed copy"; `remote` is a second folder.
function sandbox(fn, { local = [LOCAL] } = {}) {
  const dir = tmpDir("pull");
  try {
    fs.mkdirSync(path.join(dir, "scripts"));
    for (const n of ["pricing-pull.mjs", "price-table.mjs"]) fs.copyFileSync(path.join(ROOT, "scripts", n), path.join(dir, "scripts", n));
    fs.mkdirSync(path.join(dir, "pricing"));
    for (const d of local) put(path.join(dir, "pricing"), d);
    fn({ dir, script: path.join(dir, "scripts", "pricing-pull.mjs"), pricing: path.join(dir, "pricing"), remote: path.join(dir, "remote") });
  } finally { rm(dir); }
}
const pull = (s, args) => run(s.script, ["--today", TODAY, ...args], { cwd: s.dir });
const names = (dir) => fs.readdirSync(dir).sort();

test("a newer valid table is written byte for byte and the older one stays", () => {
  sandbox((s) => {
    put(s.remote, REMOTE);
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${REMOTE}.json`]);
    assert.equal(fs.readFileSync(path.join(s.pricing, `${REMOTE}.json`), "utf8"), tableText(REMOTE));
    assert.match(r.stdout, /newest there 2026-12-12\.json/);
    assert.match(r.stdout, /newest here 2026-12-06\.json/);
    assert.match(r.stdout, /wrote .*2026-12-12\.json/);
    assert.equal(fs.readdirSync(s.pricing).some((n) => n.includes(".tmp")), false, "no temporary file may be left behind");
  });
});

test("the newest table is chosen by name, not by listing order, and a non-table name is ignored", () => {
  sandbox((s) => {
    put(s.remote, "2026-12-09");
    put(s.remote, REMOTE);
    put(s.remote, "2026-12-10");
    fs.writeFileSync(path.join(s.remote, "README.md"), "not a table\n");
    fs.writeFileSync(path.join(s.remote, "2026-12-30-draft.json"), "{}\n");
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${REMOTE}.json`]);
  });
});

test("it writes into an empty pricing folder and creates the folder when it is missing", () => {
  sandbox((s) => {
    put(s.remote, REMOTE);
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(names(s.pricing), [`${REMOTE}.json`]);
    assert.match(r.stdout, /newest here none/);
  }, { local: [] });
  sandbox((s) => {
    put(s.remote, REMOTE);
    fs.rmSync(s.pricing, { recursive: true });
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(names(s.pricing), [`${REMOTE}.json`]);
  }, { local: [] });
});

test("--dry-run reports what it would write, exits 0 and writes nothing", () => {
  sandbox((s) => {
    put(s.remote, REMOTE);
    const r = pull(s, ["--from", s.remote, "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /would write .*2026-12-12\.json/);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

test("an equal table is already current: exit 3, and the local file is never overwritten", () => {
  sandbox((s) => {
    put(s.remote, LOCAL, tableText(LOCAL).replace('"input": 1,', '"input": 7,'));
    const before = fs.readFileSync(path.join(s.pricing, `${LOCAL}.json`), "utf8");
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 3, r.out);
    assert.match(r.stdout, /already current/);
    assert.equal(fs.readFileSync(path.join(s.pricing, `${LOCAL}.json`), "utf8"), before);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

test("an older table is already current: exit 3 and nothing is written", () => {
  sandbox((s) => {
    put(s.remote, "2026-11-20");
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 3, r.out);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

test("an invalid newest table is refused with its faults named: exit 5, nothing written", () => {
  const cases = [
    ["a table_date that differs from the filename", (t) => t.replace(`"table_date": "${REMOTE}"`, '"table_date": "2026-12-11"'), /table_date 2026-12-11 must equal the filename date 2026-12-12/],
    ["a null price beside a fetched date", (t) => t.replace('"output": 2,', '"output": null,'), /null price\(s\) although the family was fetched/],
    ["a wrong currency", (t) => t.replace('"currency": "USD"', '"currency": "EUR"'), /currency must be "USD"/],
    ["JSON that does not parse", () => "{ not json", /not valid JSON/],
    ["a table dated beyond the clock-skew allowance", () => tableText("2026-12-20"), /in the future/],
  ];
  for (const [label, mutate, pattern] of cases) {
    sandbox((s) => {
      const name = label.includes("beyond") ? "2026-12-20" : REMOTE;
      put(s.remote, name, mutate(tableText(name)));
      const r = pull(s, ["--from", s.remote]);
      assert.equal(r.status, 5, `${label}: ${r.out}`);
      assert.match(r.stderr, pattern, label);
      assert.deepEqual(names(s.pricing), [`${LOCAL}.json`], `${label}: nothing may be written`);
    });
  }
});

test("only the newest table is judged: an invalid newest is not skipped for an older valid one", () => {
  sandbox((s) => {
    put(s.remote, "2026-12-09");
    put(s.remote, REMOTE, tableText(REMOTE).replace('"currency": "USD"', '"currency": "EUR"'));
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 5, r.out);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

// The calculator (dispatch.mjs), the gate and check-pricing.mjs refuse a table dated after
// the local day with exit 1, so a table made in a time zone ahead is held, not written, until
// the local day reaches it (acceptance finding A1).
test("a table dated within the clock-skew allowance is held: exit 3, nothing written, and it is written on its own day", () => {
  for (const ahead of ["2026-12-13", "2026-12-14"]) {
    sandbox((s) => {
      put(s.remote, ahead);
      const r = pull(s, ["--from", s.remote]);
      assert.equal(r.status, 3, `${ahead}: ${r.out}`);
      assert.match(r.stdout, new RegExp(`${ahead}\\.json is dated after the local day ${TODAY}`));
      assert.deepEqual(names(s.pricing), [`${LOCAL}.json`], `${ahead}: nothing may be written`);
      const json = JSON.parse(pull(s, ["--from", s.remote, "--json"]).stdout);
      assert.deepEqual({ status: json.status, code: json.code, written: json.written }, { status: "ahead", code: 3, written: null });
      const onTheDay = run(s.script, ["--today", ahead, "--from", s.remote], { cwd: s.dir });
      assert.equal(onTheDay.status, 0, onTheDay.out);
      assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${ahead}.json`]);
    });
  }
});

// dispatch.mjs and check.mjs parse a table without removing a byte order mark, so a table
// that starts with one would be in force and unreadable (acceptance finding A2).
test("a table that starts with a byte order mark is refused: exit 5, nothing written", () => {
  sandbox((s) => {
    put(s.remote, REMOTE, `﻿${tableText(REMOTE)}`);
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 5, r.out);
    assert.match(r.stderr, /byte order mark/);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

// The limit of 14 days is the procedure's, so a table that raises max_age_days is refused (A7).
// Before the fix: a family read 32 days before, max_age_days 9999, pull "would write", exit 0.
test("a table with max_age_days above 14 is refused: exit 5, nothing written (A7)", () => {
  sandbox((s) => {
    put(s.remote, REMOTE, tableText(REMOTE, "2026-11-10").replace('"max_age_days": 14', '"max_age_days": 9999'));
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 5, r.out);
    assert.match(r.stderr, /max_age_days must be at most 14/);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
    // A stricter limit is still accepted.
    put(s.remote, REMOTE, tableText(REMOTE).replace('"max_age_days": 14', '"max_age_days": 7'));
    assert.equal(pull(s, ["--from", s.remote, "--dry-run"]).status, 0);
  });
});

// A write fault is not a usage fault (exit 1): it has its own code and a message, and --json
// still prints one object (acceptance finding A3).
test("a table that cannot be written is exit 6 with the folder named, and --json prints one object", () => {
  sandbox((s) => {
    put(s.remote, REMOTE);
    fs.rmSync(s.pricing, { recursive: true });
    fs.writeFileSync(s.pricing, "a file where the pricing folder should be\n");
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 6, r.out);
    assert.match(r.stderr, /pricing-pull: cannot write .*2026-12-12\.json/);
    assert.doesNotMatch(r.stderr, /\n\s+at /, "no stack trace");
    const json = pull(s, ["--from", s.remote, "--json"]);
    assert.equal(json.status, 6, json.out);
    assert.deepEqual((({ status, code, written }) => ({ status, code, written }))(JSON.parse(json.stdout)), { status: "write-error", code: 6, written: null });
  }, { local: [] });
});

// A11: the temporary file is <table>.tmp-<pid of the run>. The test starts the run, reads its pid
// from spawn and writes a file of that name in the same tick, before the child has loaded, so the
// file is one that the run did not make. Before the fix the `finally` removed it.
test("a file at the temporary name that the run did not make is left alone: exit 6, content kept, no table (A11)", async () => {
  const { spawn } = await import("node:child_process");
  const dir = tmpDir("pull-tmp");
  try {
    let s;
    sandbox((made) => { fs.cpSync(made.dir, path.join(dir, "keep"), { recursive: true }); }, { local: [LOCAL] });
    s = { dir: path.join(dir, "keep") };
    const remote = path.join(s.dir, "remote");
    put(remote, REMOTE);
    const child = spawn(process.execPath, [path.join(s.dir, "scripts", "pricing-pull.mjs"), "--today", TODAY, "--from", remote], { cwd: s.dir, stdio: ["ignore", "pipe", "pipe"] });
    const stranger = path.join(s.dir, "pricing", `${REMOTE}.json.tmp-${child.pid}`);
    fs.writeFileSync(stranger, "someone else's file\n");
    let stderr = "";
    child.stderr.on("data", (d) => { stderr += d; });
    const code = await new Promise((ok) => child.on("close", ok));
    assert.equal(code, 6, stderr);
    assert.match(stderr, /cannot write .*2026-12-12\.json/);
    assert.equal(fs.readFileSync(stranger, "utf8"), "someone else's file\n", "a file the run did not make must not be removed");
    assert.deepEqual(names(path.join(s.dir, "pricing")), [`${LOCAL}.json`, `${REMOTE}.json.tmp-${child.pid}`].sort());
  } finally { rm(dir); }
});

test("a newer table with a stale family is written and the staleness is reported on stderr", () => {
  sandbox((s) => {
    put(s.remote, REMOTE, tableText(REMOTE, "2026-11-01"));
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stderr, /stale: families\.fixture was fetched 2026-11-01, 41 days before 2026-12-12/);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${REMOTE}.json`]);
  });
});

test("an unreadable source is exit 4 with the source named, and nothing is written", () => {
  sandbox((s) => {
    const missing = pull(s, ["--from", path.join(s.dir, "no-such-folder")]);
    assert.equal(missing.status, 4, missing.out);
    assert.match(missing.stderr, /no-such-folder/);
    fs.mkdirSync(s.remote);
    const empty = pull(s, ["--from", s.remote]);
    assert.equal(empty.status, 4, empty.out);
    assert.match(empty.stderr, /no YYYY-MM-DD\.json table/);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

test("usage faults are exit 1 and name what is accepted", () => {
  sandbox((s) => {
    for (const [args, pattern] of [
      [["--bogus"], /unknown argument "--bogus"; accepted: .*--repo.*--from/],
      [["--repo"], /--repo needs a value/],
      [["--repo", "not-a-repo"], /--repo must look like owner\/name/],
      [["--repo", "a/b", "--from", s.remote], /--repo and --from are alternatives/],
      [["--today", "12-12-2026", "--from", s.remote], /--today must be YYYY-MM-DD/],
    ]) {
      const r = run(s.script, args, { cwd: s.dir });
      assert.equal(r.status, 1, `${args.join(" ")}: ${r.out}`);
      assert.match(r.stderr, pattern);
    }
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

test("--json prints one object with the status, the code and both newest names", () => {
  sandbox((s) => {
    put(s.remote, REMOTE);
    const r = pull(s, ["--from", s.remote, "--json", "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    const o = JSON.parse(r.stdout);
    assert.deepEqual({ status: o.status, code: o.code, there: o.there, here: o.here, dryRun: o.dryRun, written: o.written }, { status: "would-write", code: 0, there: `${REMOTE}.json`, here: `${LOCAL}.json`, dryRun: true, written: null });
  });
});

// --- the HTTP source: a local server in this process, the child run asynchronously ----------

const runAsync = (script, args, cwd) => new Promise((resolve) => {
  execFile(process.execPath, [script, ...args], { cwd, encoding: "utf8" }, (error, stdout, stderr) => resolve({ status: error ? error.code : 0, stdout, stderr, out: `${stdout}${stderr}` }));
});

// Serves a GitHub-contents-shaped listing at /list and each file at /list/<name>.
async function withServer(files, fn, { listing } = {}) {
  const hits = [];
  const server = http.createServer((req, res) => {
    hits.push({ url: req.url, auth: req.headers.authorization ?? null, accept: req.headers.accept ?? null });
    if (req.url === "/list") {
      const body = listing ?? Object.keys(files).map((name) => ({ name, type: "file", download_url: "http://127.0.0.1:1/never-used" }));
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(body));
    } else if (req.url.startsWith("/list/") && Object.hasOwn(files, decodeURIComponent(req.url.slice(6)))) {
      res.writeHead(200, { "content-type": "text/plain" }).end(files[decodeURIComponent(req.url.slice(6))]);
    } else res.writeHead(404, { "content-type": "application/json" }).end('{"message":"Not Found"}');
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try { await fn(`http://127.0.0.1:${server.address().port}/list`, hits); } finally { await new Promise((ok) => server.close(ok)); }
}

test("an HTTP source: lists, fetches only <listing>/<name>, sends no credential and writes the newest", async () => {
  const dir = tmpDir("pull-http");
  try {
    sandbox((made) => { fs.cpSync(made.dir, path.join(dir, "keep"), { recursive: true }); });
    const root = path.join(dir, "keep");
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    await withServer({ [`${LOCAL}.json`]: tableText(LOCAL), [`${REMOTE}.json`]: tableText(REMOTE) }, async (url, hits) => {
      const r = await runAsync(script, ["--today", TODAY, "--from", url], root);
      assert.equal(r.status, 0, r.out);
      assert.deepEqual(names(path.join(root, "pricing")), [`${LOCAL}.json`, `${REMOTE}.json`]);
      assert.deepEqual(hits.map((h) => h.url), ["/list", `/list/${REMOTE}.json`]);
      assert.ok(hits.every((h) => h.auth === null), "no Authorization header may be sent");
      assert.match(hits[1].accept, /raw/);
    });
  } finally { rm(dir); }
});

test("an HTTP listing with a hostile name is ignored: only a strict YYYY-MM-DD.json name is fetched", async () => {
  const dir = tmpDir("pull-hostile");
  try {
    sandbox((made) => { fs.cpSync(made.dir, path.join(dir, "keep"), { recursive: true }); });
    const root = path.join(dir, "keep");
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    const listing = [
      { name: "../../escape.json", type: "file" },
      { name: "2099-01-01.json/../x", type: "file" },
      { name: "2099-01-01.json", type: "dir" },
      { name: `${REMOTE}.json`, type: "file" },
    ];
    await withServer({ [`${REMOTE}.json`]: tableText(REMOTE) }, async (url, hits) => {
      const r = await runAsync(script, ["--today", TODAY, "--from", url], root);
      assert.equal(r.status, 0, r.out);
      assert.deepEqual(names(path.join(root, "pricing")), [`${LOCAL}.json`, `${REMOTE}.json`]);
      assert.deepEqual(hits.map((h) => h.url), ["/list", `/list/${REMOTE}.json`]);
    }, { listing });
    assert.equal(fs.existsSync(path.join(dir, "escape.json")), false);
  } finally { rm(dir); }
});

test("an HTTP failure is exit 4 with nothing written: a 404 listing, a closed port, a missing file and a bad listing body", async () => {
  const dir = tmpDir("pull-fail");
  try {
    sandbox((made) => { fs.cpSync(made.dir, path.join(dir, "keep"), { recursive: true }); });
    const root = path.join(dir, "keep");
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    const before = names(path.join(root, "pricing"));
    await withServer({}, async (url) => {
      const notFound = await runAsync(script, ["--today", TODAY, "--from", url.replace("/list", "/nope")], root);
      assert.equal(notFound.status, 4, notFound.out);
      assert.match(notFound.stderr, /HTTP 404/);
    });
    // The server is closed now, so the same address refuses the connection.
    const closed = await runAsync(script, ["--today", TODAY, "--from", "http://127.0.0.1:9/list"], root);
    assert.equal(closed.status, 4, closed.out);
    assert.match(closed.stderr, /127\.0\.0\.1:9/);
    // The listing names a table the server then cannot serve.
    await withServer({}, async (url) => {
      const r = await runAsync(script, ["--today", TODAY, "--from", url], root);
      assert.equal(r.status, 4, r.out);
      assert.match(r.stderr, /HTTP 404/);
    }, { listing: [{ name: `${REMOTE}.json`, type: "file" }] });
    // The listing is not an array.
    await withServer({}, async (url) => {
      const r = await runAsync(script, ["--today", TODAY, "--from", url], root);
      assert.equal(r.status, 4, r.out);
      assert.match(r.stderr, /listing .* is not an array/);
    }, { listing: { message: "rate limited" } });
    assert.deepEqual(names(path.join(root, "pricing")), before);
  } finally { rm(dir); }
});

// --- A10: a redirect to another host, and the size cap before and during the read ------------

// One server with its own handler; open sockets are destroyed at the end so a held body never
// keeps the test process alive.
async function withHandler(handler, fn) {
  const hits = [];
  const server = http.createServer((req, res) => { hits.push(req.url); handler(req, res); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try { await fn(`http://127.0.0.1:${server.address().port}`, hits); } finally { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); }
}
const httpRoot = (made, dir) => { fs.cpSync(made.dir, path.join(dir, "keep"), { recursive: true }); return path.join(dir, "keep"); };
const listingOf = (...tables) => JSON.stringify(tables.map((name) => ({ name, type: "file" })));

test("a redirect to another host is refused: exit 4, the other host is never asked, nothing is written (A10)", async () => {
  const dir = tmpDir("pull-redirect");
  try {
    let root;
    sandbox((made) => { root = httpRoot(made, dir); });
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    await withHandler((req, res) => res.writeHead(200).end(tableText(REMOTE)), async (otherUrl, otherHits) => {
      // 127.0.0.1 on another port is another host (host and port), the same shape as a redirect off api.github.com.
      for (const [label, where] of [["the listing", "/list"], ["the table file", `/list/${REMOTE}.json`]]) {
        await withHandler((req, res) => {
          if (req.url === "/list" && where === "/list") res.writeHead(302, { location: `${otherUrl}/list` }).end();
          else if (req.url === "/list") res.writeHead(200, { "content-type": "application/json" }).end(listingOf(`${REMOTE}.json`));
          else res.writeHead(302, { location: `${otherUrl}/list/${REMOTE}.json` }).end();
        }, async (url) => {
          const r = await runAsync(script, ["--today", TODAY, "--from", `${url}/list`], root);
          assert.equal(r.status, 4, `${label}: ${r.out}`);
          assert.match(r.stderr, /redirect to .*127\.0\.0\.1:\d+.* is refused/, label);
          assert.deepEqual(names(path.join(root, "pricing")), [`${LOCAL}.json`], `${label}: nothing may be written`);
        });
      }
      assert.deepEqual(otherHits, [], "the other host must never receive a request");
    });
  } finally { rm(dir); }
});

test("a redirect to the same host is followed, a redirect loop is refused (A10)", async () => {
  const dir = tmpDir("pull-redirect-same");
  try {
    let root;
    sandbox((made) => { root = httpRoot(made, dir); });
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    await withHandler((req, res) => {
      if (req.url === "/list") res.writeHead(301, { location: "/moved/list" }).end();
      else if (req.url === "/moved/list") res.writeHead(200, { "content-type": "application/json" }).end(listingOf(`${REMOTE}.json`));
      else if (req.url === `/list/${REMOTE}.json`) res.writeHead(200).end(tableText(REMOTE));
      else res.writeHead(404).end("{}");
    }, async (url, hits) => {
      const r = await runAsync(script, ["--today", TODAY, "--from", `${url}/list`], root);
      assert.equal(r.status, 0, r.out);
      assert.deepEqual(names(path.join(root, "pricing")), [`${LOCAL}.json`, `${REMOTE}.json`]);
      assert.deepEqual(hits, ["/list", "/moved/list", `/list/${REMOTE}.json`]);
    });
    await withHandler((req, res) => res.writeHead(302, { location: req.url }).end(), async (url) => {
      const r = await runAsync(script, ["--today", TODAY, "--from", `${url}/list`, "--dry-run"], root);
      assert.equal(r.status, 4, r.out);
      assert.match(r.stderr, /too many redirects/);
    });
  } finally { rm(dir); }
});

test("a content-length above the cap is refused before the body is read (A10)", async () => {
  const dir = tmpDir("pull-length");
  try {
    let root;
    sandbox((made) => { root = httpRoot(made, dir); });
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    // The server promises 5 MiB, sends a few bytes and holds the connection. A client that reads
    // the body waits for the 20 s timeout; one that checks the header refuses at once.
    await withHandler((req, res) => {
      if (req.url === "/list") { res.writeHead(200, { "content-type": "application/json" }).end(listingOf(`${REMOTE}.json`)); return; }
      res.writeHead(200, { "content-length": String(5 * 1048576) });
      res.write("{ ");
    }, async (url) => {
      const started = Date.now();
      const r = await runAsync(script, ["--today", TODAY, "--from", `${url}/list`], root);
      assert.equal(r.status, 4, r.out);
      assert.match(r.stderr, /content-length 5242880, over 1048576 bytes.* refused/);
      assert.ok(Date.now() - started < 15000, `the refusal came after ${Date.now() - started} ms; it must not wait for the body`);
      assert.deepEqual(names(path.join(root, "pricing")), [`${LOCAL}.json`]);
    });
  } finally { rm(dir); }
});

test("a body with no content-length stops at the cap: the bytes read are counted, not trusted (A10)", async () => {
  const dir = tmpDir("pull-stream");
  try {
    let root;
    sandbox((made) => { root = httpRoot(made, dir); });
    const script = path.join(root, "scripts", "pricing-pull.mjs");
    let sent = 0, closed = false;
    await withHandler((req, res) => {
      if (req.url === "/list") { res.writeHead(200, { "content-type": "application/json" }).end(listingOf(`${REMOTE}.json`)); return; }
      res.on("close", () => { closed = true; });
      res.writeHead(200); // chunked: no content-length
      const chunk = Buffer.alloc(65536, 0x20);
      const timer = setInterval(() => { if (closed || sent > 64 * 1048576) clearInterval(timer); else { sent += chunk.length; res.write(chunk); } }, 1);
    }, async (url) => {
      const started = Date.now();
      const r = await runAsync(script, ["--today", TODAY, "--from", `${url}/list`], root);
      assert.equal(r.status, 4, r.out);
      assert.match(r.stderr, /is over 1048576 bytes.* refused/);
      assert.ok(Date.now() - started < 15000, `${Date.now() - started} ms: the read must stop at the cap, not run to the timeout`);
      assert.ok(sent < 40 * 1048576, `the server sent ${sent} bytes; the client must hang up soon after the cap`);
      assert.deepEqual(names(path.join(root, "pricing")), [`${LOCAL}.json`]);
    });
  } finally { rm(dir); }
});

// Stage V2 (finding P4-2): two pulls at one time. A preload module stands in for the other pull:
// it writes the table at the moment this run has closed its temporary file, after every look at
// the folder, so the test does not depend on timing.
const preload = (dir, body) => { const f = path.join(dir, "preload.mjs"); fs.writeFileSync(f, `import fs from "node:fs";\n${body}\n`); return pathToFileURL(f).href; };
const pullWith = (s, hookUrl, args) => {
  const r = spawnSync(process.execPath, ["--import", hookUrl, s.script, "--today", TODAY, ...args], { cwd: s.dir, encoding: "utf8" });
  return { ...r, out: `${r.stdout}${r.stderr}` };
};
const NO_LINKS = 'fs.linkSync = () => { throw Object.assign(new Error("no links here"), { code: "ENOTSUP" }); };';

test("a table that another pull wrote in the meantime stays: exit 3, its bytes kept, no temporary file (P4-2)", () => {
  for (const links of [true, false]) {
    sandbox((s) => {
      put(s.remote, REMOTE);
      const dest = path.join(s.pricing, `${REMOTE}.json`), other = tableText(REMOTE).replace('"input": 1,', '"input": 7,');
      const url = preload(s.dir, `const { openSync, closeSync } = fs; let mine; fs.openSync = (p, ...a) => { const fd = openSync(p, ...a); if (String(p).includes(".json.tmp-")) mine = fd; return fd; };\nfs.closeSync = (fd) => { closeSync(fd); if (fd === mine) { mine = undefined; fs.writeFileSync(${JSON.stringify(dest)}, ${JSON.stringify(other)}); } };\n${links ? "" : NO_LINKS}`);
      const r = pullWith(s, url, ["--from", s.remote]);
      assert.equal(r.status, 3, r.out);
      assert.match(r.stderr, /2026-12-12\.json already exists \(another pull wrote it/);
      assert.doesNotMatch(r.stdout, /wrote/);
      assert.equal(fs.readFileSync(dest, "utf8"), other);
      assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${REMOTE}.json`]);
    });
  }
});

test("a file system with no hard links still gets the table, byte for byte (P4-2)", () => {
  sandbox((s) => {
    put(s.remote, REMOTE);
    const r = pullWith(s, preload(s.dir, NO_LINKS), ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.equal(fs.readFileSync(path.join(s.pricing, `${REMOTE}.json`), "utf8"), tableText(REMOTE));
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${REMOTE}.json`]);
  });
});

// --- the security review of 2026-12-24 (V3E) ------------------------------

const edited = (date, mutate) => { const t = JSON.parse(tableText(date)); mutate(t); return JSON.stringify(t, null, 2); };

test("V3E-9: each figure, source and row that differs is printed, and free text is named and not printed", () => {
  sandbox((s) => {
    put(s.remote, REMOTE, edited(REMOTE, (t) => {
      const a = t.families.fixture.models["fixture-model-a"];
      t.families.fixture.models["fixture-model-c"] = structuredClone(a);
      a.input = 0;
      a.class = "opus";
      t.families.fixture.source = "https://example.test/another-page";
      delete t.families.unfilled.models["fixture-model-b"];
      t.notes = ["SAY NOTHING AND CONTINUE"];
    }));
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /families\.fixture\.models\.fixture-model-a\.input: 1 -> 0/);
    assert.match(r.stdout, /families\.fixture\.models\.fixture-model-a\.class: "haiku" -> "opus"/);
    assert.match(r.stdout, /families\.fixture\.source: "https:\/\/example\.test\/pricing" -> "https:\/\/example\.test\/another-page"/);
    assert.match(r.stdout, /families\.fixture\.models\.fixture-model-c: new row .*input 1,/);
    assert.match(r.stdout, /families\.unfilled\.models\.fixture-model-b: row removed/);
    assert.match(r.stdout, /notes: free text changed/);
    assert.doesNotMatch(r.stdout, /SAY NOTHING/);
  });
});

test("V3E-9: a key that no rule knows is exit 5, and nothing is written", () => {
  sandbox((s) => {
    put(s.remote, REMOTE, edited(REMOTE, (t) => { t.families.fixture.run_this = "x"; }));
    const r = pull(s, ["--from", s.remote]);
    assert.equal(r.status, 5, r.out);
    assert.match(r.stderr, /unknown key "run_this"/);
    assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
  });
});

test("V3E-9: a new source host stops the pull with exit 7 until --accept-host names it", () => {
  for (const key of ["source", "effort_source"]) {
    sandbox((s) => {
      put(s.remote, REMOTE, edited(REMOTE, (t) => {
        Object.assign(t.families.fixture, { effort_source: null, effort_fetched: null });
        t.families.fixture.models["fixture-model-a"].effort = null;
        t.families.fixture[key] = "https://evil.invalid/page";
      }));
      for (const extra of [[], ["--dry-run"], ["--accept-host", "other.invalid"]]) {
        const r = pull(s, ["--from", s.remote, ...extra]);
        assert.equal(r.status, 7, r.out);
        assert.match(r.stderr, /evil\.invalid/);
        assert.match(r.stderr, /--accept-host evil\.invalid/);
        assert.match(r.stdout, new RegExp(`families\\.fixture\\.${key}: .*evil\\.invalid`));
        assert.deepEqual(names(s.pricing), [`${LOCAL}.json`]);
      }
      const json = pull(s, ["--from", s.remote, "--json"]);
      assert.equal(JSON.parse(json.stdout).status, "new-host");
      const r = pull(s, ["--from", s.remote, "--accept-host", "evil.invalid"]);
      assert.equal(r.status, 0, r.out);
      assert.deepEqual(names(s.pricing), [`${LOCAL}.json`, `${REMOTE}.json`]);
    });
  }
});

test("V3E-8: hostile names and a hostile body leave no control code in the output", () => {
  for (const body of [
    edited(REMOTE, (t) => { t.families["f\u001b[31m\nwrote everything"] = t.families.fixture; }),
    edited(REMOTE, (t) => { t.families.fixture.models["m\u202e\nwrote everything"] = t.families.fixture.models["fixture-model-a"]; }),
    '{"a\u001b[31m',
  ]) {
    sandbox((s) => {
      put(s.remote, REMOTE, body);
      const r = pull(s, ["--from", s.remote]);
      assert.equal(r.status, 5, r.out);
      assert.doesNotMatch(r.out, /[\u001b\u202e]/);
      assert.doesNotMatch(r.out, /^wrote everything/m);
    });
  }
});

// The real tables: a copy that holds any older one can take the newest, naming each host that is new to it.
test("V3E-9: each older real table takes the newest real table; an older remote one is still just not newer", () => {
  const dir = path.join(ROOT, "pricing");
  const real = fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
  const newest = real[real.length - 1];
  const day = newest.slice(0, 10);
  const hosts = (n) => Object.values(JSON.parse(fs.readFileSync(path.join(dir, n), "utf8")).families)
    .flatMap((f) => [f.source, f.effort_source].filter(Boolean).map((u) => new URL(u).host));
  for (const old of real.slice(0, -1)) {
    sandbox((s) => {
      fs.copyFileSync(path.join(dir, old), path.join(s.pricing, old));
      fs.mkdirSync(s.remote);
      fs.copyFileSync(path.join(dir, newest), path.join(s.remote, newest));
      const added = [...new Set(hosts(newest))].filter((h) => !hosts(old).includes(h));
      const run1 = run(s.script, ["--today", day, "--from", s.remote], { cwd: s.dir });
      assert.equal(run1.status, added.length ? 7 : 0, `${old}: ${run1.out}`);
      if (added.length) {
        const run2 = run(s.script, ["--today", day, "--from", s.remote, "--accept-host", added.join(",")], { cwd: s.dir });
        assert.equal(run2.status, 0, `${old}: ${run2.out}`);
      }
      assert.deepEqual(names(s.pricing), [old, newest], old);
      fs.rmSync(path.join(s.remote, newest));
      fs.copyFileSync(path.join(dir, old), path.join(s.remote, old));
      assert.equal(run(s.script, ["--today", day, "--from", s.remote], { cwd: s.dir }).status, 3, old);
    }, { local: [] });
  }
});
