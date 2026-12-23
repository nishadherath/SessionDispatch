#!/usr/bin/env node
// Copies the newest valid price table from the public repository into the copy where this
// script runs (its own pricing/ folder), so a copy of the skill need not wait for a person to
// refresh the table. Reads public files only, sends no credential and no data of the operator.
//
//   node scripts/pricing-pull.mjs                       from the default repository
//   node scripts/pricing-pull.mjs --dry-run             report only, write nothing
//   node scripts/pricing-pull.mjs --repo <owner/name>   another public repository
//   node scripts/pricing-pull.mjs --from <folder|url>   a folder of tables, or the URL of a
//                                                       GitHub contents listing (tests use it)
//   node scripts/pricing-pull.mjs --json                one JSON object on stdout
//   node scripts/pricing-pull.mjs --today YYYY-MM-DD    the clock (tests, dry runs)
//   node scripts/pricing-pull.mjs --accept-host <host>[,<host>]   take a table that names a page
//                                                       on a host that no table here names
//
// Each figure, source and row that differs from the newest table here is printed before the
// write. Free text is named as changed and not printed: it is text from outside.
//
// Exit codes: 0 written (with --dry-run: would be written); 1 usage fault; 3 nothing to write
// now (the newest table there is not newer than the newest here, or it is dated after the
// local day and so held until that day); 4 the source could not be read; 5 the newest table
// there is invalid (nothing is written); 6 the new table could not be written here; 7 the new
// table names a page on a host that no table here names, and --accept-host did not name it
// (nothing is written). 2 is not used: check-pricing.mjs and the gate use it for a stale table,
// and a pull never judges the local table.
//
// Not here: any price-table rule (scripts/price-table.mjs owns them all), a refresh of
// figures (docs/tasks/price-refresh.md), a judgement of a figure, or any write other than one new
// table file.
//
// Non-obvious: only the newest table by name is judged; an invalid newest table is refused,
// never skipped for an older one. An existing file is never overwritten or deleted. File
// names from the source are matched against a strict YYYY-MM-DD.json pattern before use, and
// the file URL is built from the listing URL, never taken from a field in the listing, so a
// hostile listing cannot steer the read to another host or path. A redirect is followed only
// within the host of the request (host and port, never from https down to http, at most
// MAX_REDIRECTS), and a body is read only up to MAX_TABLE_BYTES: a content-length above it is
// refused before the read, and the bytes that arrive are counted whatever the header says. A
// table dated up to CLOCK_SKEW_DAYS ahead of the local day is valid (a table is named for its
// maker's local day and time zones differ by up to two calendar days) but is held, not written,
// until the local day reaches it, because every reader here refuses a table from the future.
// Standard library only, Node 20 or later.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { clean, localToday, newestTableFile, staleFamilies, validDate, validateTable } from "./price-table.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRICING_DIR = path.join(ROOT, "pricing");

// The public repository whose pricing/ folder is the source. A configuration, not a price.
const DEFAULT_REPO = "nishadherath/SessionDispatch";
const API_ROOT = "https://api.github.com";
const TABLES_FOLDER = "pricing";
const TIMEOUT_MS = 20000;
const MAX_TABLE_BYTES = 1048576;
const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const CLOCK_SKEW_DAYS = 2;
const DAY_MS = 86400000;
const TABLE_NAME = /^\d{4}-\d{2}-\d{2}\.json$/;
const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

const VALUE_FLAGS = ["--repo", "--from", "--today", "--accept-host"];
/** The keys of a table whose value is prose for a reader: reported as changed, never repeated. */
const FREE_TEXT = new Set(["notes", "note", "fetched_by", "effort_fetched_by"]);
/** The keys of a family that name a page which a later refresh opens. */
const PAGE_KEYS = ["source", "effort_source"];
const BOOLEAN_FLAGS = ["--dry-run", "--json", "--help", "-h"];

/** A fault that ends the run with its own exit code. */
class Stop extends Error {
  constructor(code, status, message, errors = []) { super(message); this.code = code; this.status = status; this.errors = errors; }
}

// Strict parse: a mistyped flag fails with the accepted list instead of a silent default.
function parseArgs(argv) {
  const out = { flags: new Set(), values: {} };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (VALUE_FLAGS.includes(a)) {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith("--")) throw new Stop(1, "usage", `${a} needs a value (for example ${{ "--repo": "--repo owner/name", "--today": "--today 2026-12-12", "--from": "--from <folder or URL>", "--accept-host": "--accept-host docs.example.com" }[a]})`);
      out.values[a] = v;
      i += 1;
    } else if (BOOLEAN_FLAGS.includes(a)) out.flags.add(a);
    else throw new Stop(1, "usage", `unknown argument "${a}"; accepted: ${[...VALUE_FLAGS, ...BOOLEAN_FLAGS].join(", ")}`);
  }
  return out;
}

const addDays = (date, days) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

const describeError = (e) => e?.cause?.code ?? e?.cause?.message ?? e?.message ?? String(e);

/**
 * The next URL of a redirect, or a Stop(4) when it leaves the host of the request that started
 * the read (host and port; a step from https down to http is refused too). A redirect is the one
 * way a source could send this command to a host that the operator did not name.
 */
function redirectTarget(res, from, start) {
  const location = res.headers.get("location");
  let next;
  try { next = new URL(location ?? "", from); } catch { next = null; }
  if (next === null || !location) throw new Stop(4, "source-error", `cannot read ${from}: HTTP ${res.status} redirect with no usable Location header (found ${JSON.stringify(location)})`);
  const origin = new URL(start);
  if (next.host !== origin.host || (origin.protocol === "https:" && next.protocol !== "https:")) {
    throw new Stop(4, "source-error", `cannot read ${from}: the redirect to ${next.origin} is refused; only a redirect within ${origin.host} is followed`);
  }
  return next.toString();
}

/**
 * Reads at most MAX_TABLE_BYTES from a response: a content-length above the cap is refused
 * before any byte is read, and the bytes that arrive are counted whatever the header said, so a
 * chunked or understated body is cut off at the cap (the connection is then cancelled).
 */
async function readCapped(res, url) {
  const declared = res.headers.get("content-length");
  if (declared !== null && /^\d+$/.test(declared) && Number(declared) > MAX_TABLE_BYTES) {
    await res.body?.cancel().catch(() => {});
    throw new Stop(4, "source-error", `${url} sends content-length ${declared}, over ${MAX_TABLE_BYTES} bytes; a table that large is refused before it is read`);
  }
  const chunks = [];
  let total = 0;
  try {
    for await (const chunk of res.body ?? []) {
      total += chunk.length;
      if (total > MAX_TABLE_BYTES) {
        await res.body.cancel().catch(() => {});
        throw new Stop(4, "source-error", `${url} is over ${MAX_TABLE_BYTES} bytes (read ${total} before it stopped); a table that large is refused`);
      }
      chunks.push(chunk);
    }
  } catch (e) {
    if (e instanceof Stop) throw e;
    throw new Stop(4, "source-error", `cannot read ${url}: ${describeError(e)}`);
  }
  return Buffer.concat(chunks, total);
}

/**
 * A GET with a timeout, a size cap and no unvetted redirect. Returns the body as a Buffer; throws
 * Stop(4) with the URL named on a network fault, a non-200 status, a redirect to another host
 * (or more than MAX_REDIRECTS redirects), or a body over MAX_TABLE_BYTES.
 */
async function get(url, accept) {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let at = url;
  for (let hops = 0; ; hops += 1) {
    let res;
    try {
      res = await fetch(at, { headers: { Accept: accept, "User-Agent": "session-dispatch-pricing-pull" }, signal, redirect: "manual" });
    } catch (e) {
      throw new Stop(4, "source-error", `cannot read ${at}: ${describeError(e)}; check the network, then run this command again`);
    }
    if (REDIRECT_STATUSES.has(res.status)) {
      await res.body?.cancel().catch(() => {});
      if (hops >= MAX_REDIRECTS) throw new Stop(4, "source-error", `cannot read ${url}: too many redirects (more than ${MAX_REDIRECTS})`);
      at = redirectTarget(res, at, url);
      continue;
    }
    if (res.status !== 200) {
      await res.body?.cancel().catch(() => {});
      const hint = res.status === 403 || res.status === 429 ? " (a rate limit, probably; unauthenticated reads are limited per hour, so try again later)" : "";
      throw new Stop(4, "source-error", `cannot read ${at}: HTTP ${res.status}${hint}`);
    }
    return readCapped(res, at);
  }
}

/** The source: { label, names(), read(name) }. A folder of tables, or a GitHub contents listing. */
function openSource({ repo, from }) {
  const target = from ?? `${API_ROOT}/repos/${repo}/contents/${TABLES_FOLDER}`;
  if (!/^https?:\/\//i.test(target)) {
    const dir = path.resolve(target);
    return {
      label: dir,
      async names() {
        let entries;
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { throw new Stop(4, "source-error", `cannot read the folder ${dir}: ${describeError(e)}`); }
        return entries.filter((e) => e.isFile()).map((e) => e.name);
      },
      async read(name) {
        const file = path.join(dir, name);
        try {
          if (fs.statSync(file).size > MAX_TABLE_BYTES) throw new Error(`over ${MAX_TABLE_BYTES} bytes`);
          return fs.readFileSync(file);
        } catch (e) { throw new Stop(4, "source-error", `cannot read ${file}: ${describeError(e)}`); }
      },
    };
  }
  let url;
  try { url = new URL(target); } catch { throw new Stop(1, "usage", `--from "${target}" is not a valid URL or an existing folder path`); }
  if (url.protocol !== "https:" && !LOOPBACK.has(url.hostname)) throw new Stop(1, "usage", `--from ${target}: only https is accepted for a remote host (plain http only for 127.0.0.1 or localhost)`);
  const listing = url.toString();
  return {
    label: listing,
    async names() {
      let parsed;
      try { parsed = JSON.parse((await get(listing, "application/vnd.github+json")).toString("utf8")); } catch (e) {
        if (e instanceof Stop) throw e;
        throw new Stop(4, "source-error", `the listing at ${listing} is not valid JSON: ${clean(e.message)}`);
      }
      if (!Array.isArray(parsed)) throw new Stop(4, "source-error", `the listing at ${listing} is not an array (found ${JSON.stringify(parsed)?.slice(0, 80)}); a rate limit or a wrong path gives this`);
      return parsed.filter((e) => e && e.type === "file" && typeof e.name === "string").map((e) => e.name);
    },
    async read(name) {
      const file = new URL(listing);
      file.pathname = `${file.pathname.replace(/\/$/, "")}/${name}`;
      return get(file.toString(), "application/vnd.github.raw+json");
    },
  };
}

/**
 * Temp file, then a hard link at the table's name: an interrupted run never leaves half a table,
 * and the link fails when the name is taken, so a table that another pull wrote in the meantime
 * stays (a rename would replace it). On a file system with no hard links, an exclusive copy: it
 * refuses a taken name too, but an interruption can leave a part of a table.
 */
function writeNew(dest, data) {
  const tmp = `${dest}.tmp-${process.pid}`;
  let made = false; // true only once this run has created tmp: a file of that name that it did not make is never removed
  try {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const fd = fs.openSync(tmp, "wx"); // fails if the name is taken, so a stranger's file is never opened
    made = true;
    try { fs.writeFileSync(fd, data); } finally { fs.closeSync(fd); }
    try { fs.linkSync(tmp, dest); } catch (e) {
      if (e.code === "EEXIST") throw e;
      fs.copyFileSync(tmp, dest, fs.constants.COPYFILE_EXCL);
    }
  } catch (e) {
    if (made && e.code === "EEXIST") throw new Stop(3, "current", `${dest} already exists (another pull wrote it after this one started); it is never overwritten`);
    throw new Stop(6, "write-error", `cannot write ${dest}: ${describeError(e)}; make ${path.dirname(dest)} a writable folder, then run this command again`);
  } finally { if (made) fs.rmSync(tmp, { force: true, maxRetries: 3, retryDelay: 100 }); }
}

const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const quoted = (v) => (v === undefined ? "nothing" : clean(JSON.stringify(v)));

/** One line for each value that differs between two tables; a new or removed row is one line. */
function differences(here, there) {
  const out = [];
  const walk = (a, b, at) => {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const [x, y] = [a, b].map((o) => (Object.hasOwn(o, key) ? o[key] : undefined));
      if (isDeepStrictEqual(x, y)) continue;
      const keys = [...at, key];
      const where = clean(keys.join("."));
      const isRow = keys.length === 4 && keys[0] === "families" && keys[2] === "models";
      if (FREE_TEXT.has(key)) out.push(`${where}: free text changed (read it in the file, as data)`);
      else if (isRow && x === undefined) out.push(`${where}: new row (${Object.entries(y).filter(([k]) => !FREE_TEXT.has(k)).map(([k, v]) => `${clean(k)} ${quoted(v)}`).join(", ")})`);
      else if (isRow && y === undefined) out.push(`${where}: row removed`);
      else if ((x === undefined || isMap(x)) && (y === undefined || isMap(y))) walk(x ?? {}, y ?? {}, keys);
      else out.push(`${where}: ${quoted(x)} -> ${quoted(y)}`);
    }
  };
  walk(here, there, []);
  return out;
}

/** Each page a table names: { at, host }. A URL that cannot be read has itself as its host. */
function pagesOf(table) {
  return Object.entries(table?.families ?? {}).flatMap(([family, info]) => PAGE_KEYS.filter((key) => typeof info?.[key] === "string").map((key) => {
    let host;
    try { host = new URL(info[key]).host; } catch { host = info[key]; }
    return { at: `families.${family}.${key}`, host: clean(host || info[key]) };
  }));
}

/**
 * What the new table changes here: the lines of the differences from the newest table, and the
 * pages on hosts that no table here names. Every table here counts, so that a host the operator
 * had before is not asked about again. With no table that can be read there is nothing to compare.
 */
function compare(table) {
  const read = (file) => { try { return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "")); } catch { return null; } };
  let names;
  try { names = fs.readdirSync(PRICING_DIR).filter((n) => TABLE_NAME.test(n)).sort(); } catch { names = []; }
  const tables = names.map((n) => read(path.join(PRICING_DIR, n)));
  const newest = tables[tables.length - 1];
  const known = tables.filter(Boolean).flatMap(pagesOf).map((p) => p.host);
  const lines = isMap(newest) ? differences(newest, table) : ["no table here can be read, so no change is listed and no host is judged new"];
  const added = known.length ? pagesOf(table).filter((p) => !known.includes(p.host)) : [];
  return { lines: lines.map((l) => `  ${l}`), added };
}

async function pull({ flags, values }) {
  const repo = values["--repo"] ?? DEFAULT_REPO;
  if (values["--repo"] !== undefined && values["--from"] !== undefined) throw new Stop(1, "usage", "--repo and --from are alternatives; give one");
  if (!REPO_NAME.test(repo)) throw new Stop(1, "usage", `--repo must look like owner/name, found "${repo}"`);
  const today = values["--today"] ?? localToday();
  if (!validDate(today)) throw new Stop(1, "usage", `--today must be YYYY-MM-DD, found "${today}"`);
  const dryRun = flags.has("--dry-run");

  const source = openSource({ repo, from: values["--from"] });
  const tables = (await source.names()).filter((n) => TABLE_NAME.test(n)).sort();
  if (tables.length === 0) throw new Stop(4, "source-error", `${source.label} lists no YYYY-MM-DD.json table; check the source path or repository`);
  const there = tables[tables.length - 1];
  const localFile = newestTableFile(PRICING_DIR);
  const here = localFile ? path.basename(localFile) : null;
  const base = { source: source.label, there, here, dryRun, written: null, warnings: 0, stale: [], errors: [] };
  const header = `${source.label}: newest there ${there}; newest here ${here ?? "none"}`;

  // Names are YYYY-MM-DD, so the byte order is the date order.
  if (here !== null && there <= here) return { ...base, status: "current", code: 3, lines: [`${header}; already current, nothing written`] };

  const body = await source.read(there);
  // The calculator and the gate parse the file as it is, so a byte order mark makes it unreadable there.
  if (body[0] === 0xef && body[1] === 0xbb && body[2] === 0xbf) {
    throw new Stop(5, "invalid", `${there} starts with a byte order mark, which dispatch.mjs and check.mjs cannot parse; nothing written`, ["starts with a byte order mark"]);
  }
  let table;
  try { table = JSON.parse(body.toString("utf8")); } catch (e) {
    // The parser's message quotes the file, line breaks and all.
    const why = clean(e.message);
    throw new Stop(5, "invalid", `${there} is not valid JSON: ${why}; nothing written`, [`not valid JSON: ${why}`]);
  }
  // A table is named for its maker's local day; allow the zones' difference before calling it future.
  const { errors, warnings } = validateTable(table, { fileName: there, today: addDays(today, CLOCK_SKEW_DAYS) });
  if (errors.length) {
    throw new Stop(5, "invalid", `${there} is invalid (${errors.length} fault(s), checked against ${today} plus ${CLOCK_SKEW_DAYS} days for time zones); nothing written:\n${errors.map((m) => `  error: ${m}`).join("\n")}`, errors);
  }
  // Valid on the maker's day but not yet on this one: every reader here would refuse it, so hold it.
  if (validateTable(table, { fileName: there, today }).errors.length) {
    return { ...base, status: "ahead", code: 3, lines: [`${header}; ${there} is dated after the local day ${today}, and the calculator refuses a table from the future, so nothing is written; run this command again tomorrow`] };
  }
  const stale = staleFamilies(table, today);
  const dest = path.join(PRICING_DIR, there);
  const change = compare(table);
  const lines = [header, ...change.lines];
  const accepted = (values["--accept-host"] ?? "").toLowerCase().split(",").map((h) => h.trim()).filter(Boolean);
  const refused = change.added.filter((p) => !accepted.includes(p.host));
  if (refused.length) {
    const hosts = [...new Set(refused.map((p) => p.host))];
    const refusal = `${there} names a page on a host that no table here names: ${refused.map((p) => `${p.host} (${p.at})`).join(", ")}. Nothing written. Open no page there until the operator has judged the host; to accept it, run again with --accept-host ${hosts.join(",")}`;
    return { ...base, status: "new-host", code: 7, lines, refusal, errors: [refusal] };
  }
  if (!dryRun) writeNew(dest, body);
  lines.push(`${dryRun ? "would write" : "wrote"} ${dest}${warnings.length ? ` (${warnings.length} null figure(s) there; the skill refuses those models until they are filled)` : ""}`);
  return { ...base, status: dryRun ? "would-write" : "written", code: 0, written: dryRun ? null : dest, warnings: warnings.length, stale, lines };
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
    if (args.flags.has("--help") || args.flags.has("-h")) {
      console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
      return 0;
    }
    const r = await pull(args);
    if (args.flags.has("--json")) console.log(JSON.stringify({ ...r, lines: undefined, refusal: undefined }));
    else for (const l of r.lines) console.log(`pricing-pull: ${clean(l)}`);
    if (r.refusal) console.error(`pricing-pull: ${clean(r.refusal)}`);
    for (const s of r.stale) console.error(`stale: families.${s.family} was fetched ${s.fetched}, ${s.ageDays} days before ${args.values["--today"] ?? localToday()}, past the table's max_age_days; the table there is the newest, so a refresh is due (docs/tasks/price-refresh.md)`);
    return r.code;
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    if (args?.flags.has("--json") && e.code !== 1) console.log(JSON.stringify({ status: e.status, code: e.code, written: null, errors: e.errors.length ? e.errors : [e.message] }));
    console.error(`pricing-pull: ${e.message}`);
    return e.code;
  }
}

process.exitCode = await main();
