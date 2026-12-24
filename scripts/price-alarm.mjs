#!/usr/bin/env node
// The weekly alarm for a stale price table (decision D23, option A). It runs the gate, and
// when the gate exits 2 (the table is past max_age_days and nothing else is wrong) it files
// one GitHub issue: a comment on the open one that the workflow filed before, if it exists, so
// a table that stays stale for four weeks gives one issue and four comments, not four issues.
// An issue of another author is never used, whatever its title. Exit 0 means the table is
// current or the issue is filed; exit 1 means the gate found a fault (a red run is the
// alarm), the API refused, or an option is wrong.
//
// It does not refresh the table (docs/tasks/price-refresh.md does) and it uses no model.
// Credential: the token that GitHub gives each workflow run, read from GITHUB_TOKEN and never
// printed. With --dry-run it prints the issue and calls nothing. Standard library only,
// Node 20 or later (fetch is built in).
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isMainModule } from "./main-module.mjs";
import { parseArgs } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ISSUE_TITLE = "Price table is stale";
const API_TIMEOUT_MS = 30_000;
/** The account that writes with a workflow run's token. No other account can have this name. */
const ISSUE_AUTHOR = "github-actions[bot]";

// The issue text from the gate's output. Pure, so the test can read it without a network.
export function issueText(gateStdout, runUrl) {
  const lines = gateStdout.split(/\r?\n/).filter((l) => l.startsWith("check: ") && !/ files read, /.test(l)).map((l) => `- ${l.slice(7)}`);
  const body = [
    "The weekly run of `node scripts/check.mjs` exited 2: a price family is more than `max_age_days` past its `fetched` date, and nothing else is wrong.",
    "",
    ...(lines.length ? lines : ["- (the gate named no line; read the run log)"]),
    "",
    "Fix: follow `docs/tasks/price-refresh.md` (`node scripts/pricing-new.mjs`, fill each figure from its family's `source` page, set `fetched`, run the gate, commit).",
    ...(runUrl ? ["", `Run: ${runUrl}`] : []),
  ].join("\n");
  return { title: ISSUE_TITLE, body };
}

async function api(method, route, token, payload) {
  const base = (process.env.GITHUB_API_URL ?? "https://api.github.com").replace(/\/+$/, "");
  const res = await fetch(`${base}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "session-dispatch-price-alarm",
      ...(payload ? { "Content-Type": "application/json" } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${route} returned ${res.status}: ${text.slice(0, 300)}; check that the workflow grants "issues: write" and that GITHUB_REPOSITORY names the repository`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  const { values } = parseArgs({
    options: { "dry-run": { type: "boolean" }, gate: { type: "string" }, today: { type: "string" } },
    strict: true,
  });
  const gate = values.gate ?? path.join(ROOT, "scripts", "check.mjs");
  // The gate needs no credential, and the token can write issues.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== "GITHUB_TOKEN"));
  const r = spawnSync(process.execPath, [gate, ...(values.today ? ["--today", values.today] : [])], { cwd: ROOT, encoding: "utf8", timeout: 120_000, env });
  if (r.error) { console.error(`price-alarm: cannot run ${gate}: ${r.error.message}; pass --gate <path to a check script>`); return 1; }
  if (r.status === 0) { console.log("price-alarm: the gate exited 0; the price table is current, no issue"); return 0; }
  if (r.status !== 2) {
    process.stdout.write(r.stdout ?? "");
    console.error(`price-alarm: the gate exited ${r.status}, a fault and not a stale table; fix it with the lines above, no issue was filed`);
    return 1;
  }
  const { GITHUB_REPOSITORY: repo, GITHUB_SERVER_URL: server, GITHUB_RUN_ID: runId, GITHUB_TOKEN: token } = process.env;
  const runUrl = repo && runId ? `${server ?? "https://github.com"}/${repo}/actions/runs/${runId}` : null;
  const { title, body } = issueText(r.stdout ?? "", runUrl);
  if (values["dry-run"]) {
    console.log(`price-alarm: the gate exited 2; with no --dry-run this files the issue below\n\ntitle: ${title}\n\n${body}`);
    return 0;
  }
  if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) { console.error(`price-alarm: GITHUB_REPOSITORY is ${JSON.stringify(repo ?? null)}; set it to owner/name (a workflow run sets it)`); return 1; }
  if (!token) { console.error("price-alarm: GITHUB_TOKEN is not set; pass it as env from the workflow (github.token)"); return 1; }
  // Only the workflow's own issues are asked for, so one page holds the one that has this title.
  const open = await api("GET", `/repos/${repo}/issues?state=open&creator=${encodeURIComponent(ISSUE_AUTHOR)}&per_page=100`, token);
  const existing = open.find((i) => !i.pull_request && i.title === title && i.user?.login === ISSUE_AUTHOR);
  if (existing) {
    await api("POST", `/repos/${repo}/issues/${existing.number}/comments`, token, { body });
    console.log(`price-alarm: the table is still stale; commented on issue ${existing.number}`);
  } else {
    const made = await api("POST", `/repos/${repo}/issues`, token, { title, body });
    console.log(`price-alarm: the table is stale; opened issue ${made.number}`);
  }
  return 0;
}

if (isMainModule(import.meta.url)) {
  main().then((code) => { process.exitCode = code; }, (e) => { console.error(`price-alarm: ${e.message}`); process.exitCode = 1; });
}
