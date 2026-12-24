#!/usr/bin/env node
// The one owner of the dispatch plan's rules (sections 3 to 5 of
// docs/design-2026-12-22-standing-orders.md): what makes a plan valid, which pieces can start, and
// what each piece's last save point says. The gate and the hook import these rules.
//
// Not here: writing a plan (only the dispatcher does), starting a piece, the price table's own
// rules (scripts/price-table.mjs), or choosing a model.
//
// Non-obvious: every text from a plan or a commit message is data; control and invisible
// characters are removed before it is printed, and each fault is cut at MAX_FAULT_CHARS. A path
// of more than MAX_NAME_CHARS is refused before it is read as a pattern, because the time to
// compare two patterns grows with the square of their length, and the hook has a time limit. When two write paths cannot be told apart they are reported as overlapping:
// a piece that owns a name owns what is below it, unless the name is a pattern such as "*.md".
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CLASS_RANK, findModel } from "./dispatch-core.mjs";
import { clean, localToday, newestTableFile, staleFamilies, validDate } from "./price-table.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const KEYS = {
  plan: ["schema", "task", "created", "repository", "integration_branch", "panel", "requirements", "pieces", "reports"],
  panel: ["field", "risk", "split", "proof"],
  requirement: ["id", "text"],
  piece: ["id", "title", "row", "class", "model", "effort", "covers", "needs", "writes", "uses", "oracle", "savepoints", "branch", "output", "turns", "outward", "approval", "reason", "state", "restarts"],
  reports: ["interval_minutes", "timer"],
};
/** The class of each row of the matrix in SKILL.md step 3.1; row 4, acceptance, takes any class. */
const ROW_CLASS = { 1: "haiku", 2: "sonnet", 3: "opus", 4: null, 5: "fable", 6: "sonnet" };
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const STATES = ["todo", "running", "done", "failed", "stopped"];
const PANEL_MIN = 3, PANEL_MAX = 5;
const ONE_SAVEPOINT_MAX_TURNS = 20;
const MIN_REPORT_MINUTES = 5;
/** A failed or stopped piece with this many restarts waits for the operator. */
const OPERATOR_AT_RESTARTS = 2;
const DEFAULT_STALL_MINUTES = 30;
const MAX_BRACE_ALTERNATIVES = 64;
const MAX_CYCLES_REPORTED = 5;
const MAX_SHOWN_CHARS = 120;
/** The longest id, `writes` or `uses` entry and output folder of a piece. */
const MAX_NAME_CHARS = 300;
const MAX_FAULT_CHARS = 1000;
/** Texts that name nothing, in approval or oracle. */
const NAMES_NOTHING = /^(?:none|no|n\/a|-|tbd)[.!]*$/i;

const cut = (text, at) => (text.length > at ? `${text.slice(0, at)}...` : text);
function show(value) {
  const s = value === undefined ? "nothing" : JSON.stringify(value);
  return s.length > MAX_SHOWN_CHARS ? `${s.slice(0, MAX_SHOWN_CHARS)}...` : s;
}

const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const isText = (v) => typeof v === "string" && v.trim() !== "";
const tooLong = (v) => typeof v === "string" && v.length > MAX_NAME_CHARS;
const TOO_LONG = `has more than ${MAX_NAME_CHARS} characters; shorten it`;
const isTextList = (v) => Array.isArray(v) && v.every(isText);
const listOf = (v) => (Array.isArray(v) ? v : []);
/** Whether an approval says who approves: a text, and not one that names nothing. */
export const namesApproval = (value) => isText(value) && !NAMES_NOTHING.test(value.trim());

/** The pieces that are objects with a text id, the first of each id. */
function listPieces(plan) {
  const byId = new Map();
  for (const p of listOf(plan?.pieces)) if (isObject(p) && isText(p.id) && !byId.has(p.id)) byId.set(p.id, p);
  return [...byId.values()];
}

/** For each id, the ids it needs that are other pieces of the plan. */
function needsOf(pieces) {
  const ids = new Set(pieces.map((p) => p.id));
  return new Map(pieces.map((p) => [p.id, [...new Set(listOf(p.needs))].filter((n) => ids.has(n) && n !== p.id)]));
}

/**
 * The plan's pieces layered by their needs, as arrays of ids in plan order: each piece stands in the
 * first wave after all it needs. A piece on a cycle, or behind one, is in no wave.
 */
export function waves(plan) {
  const pieces = listPieces(plan), needs = needsOf(pieces), placed = new Set(), out = [];
  let left = pieces.map((p) => p.id);
  while (left.length) {
    const wave = left.filter((id) => needs.get(id).every((n) => placed.has(n)));
    if (!wave.length) break;
    for (const id of wave) placed.add(id);
    out.push(wave);
    left = left.filter((id) => !placed.has(id));
  }
  return out;
}

/**
 * The ids that can start now, in plan order: every need is done, and the piece is todo, or failed or
 * stopped with fewer than 2 restarts. It does not judge the plan; check that first.
 */
export function readyPieces(plan) {
  const pieces = listPieces(plan);
  const done = new Set(pieces.filter((p) => p.state === "done").map((p) => p.id));
  const startable = (p) => p.state === "todo" || ((p.state === "failed" || p.state === "stopped") && p.restarts < OPERATOR_AT_RESTARTS);
  return pieces.filter((p) => startable(p) && Array.isArray(p.needs) && p.needs.every((n) => done.has(n))).map((p) => p.id);
}

/** The chain of pieces with the most turns, in the order the pieces run: { turns, pieces }. */
function longestChain(plan) {
  const byId = new Map(listPieces(plan).map((p) => [p.id, p])), needs = needsOf([...byId.values()]);
  const best = new Map();
  let top = { turns: 0, pieces: [] };
  for (const id of waves(plan).flat()) {
    let before = { turns: 0, pieces: [] };
    for (const n of needs.get(id)) if (best.get(n).turns > before.turns) before = best.get(n);
    const turns = byId.get(id).turns;
    const chain = { turns: before.turns + (Number.isInteger(turns) && turns > 0 ? turns : 0), pieces: [...before.pieces, id] };
    best.set(id, chain);
    if (chain.turns > top.turns) top = chain;
  }
  return top;
}

// Path overlap. A pattern is split at "/" and compared segment by segment: "*" and "?" stay in one
// segment, "**" covers any number of them, and case and a name's trailing dots and spaces are ignored
// (Windows).

/** What Windows drops from the end of a name; the look-behind keeps a long run of spaces cheap. */
const TRAILING = /(?<![. ])[. ]+$/;
/** An innermost extended glob such as "@(a|b)". */
const EXTENDED_GLOB = /[@+?*!]\([^()]*\)/;
/** A wildcard name with a fixed extension, such as "*.md", names files. */
const FILE_PATTERN = /[*?].*\.[a-z0-9_-]+$/;

/** Everything below the folder that holds the text at this index. */
const everythingBelow = (text, at) => `${text.slice(0, text.lastIndexOf("/", at) + 1)}**`;

/** `{a,b}` written out; what cannot be written out becomes "everything below the folder". */
function expandBraces(text) {
  const everything = (t) => everythingBelow(t, t.indexOf("{"));
  const done = [], todo = [text];
  while (todo.length) {
    if (done.length + todo.length > MAX_BRACE_ALTERNATIVES) return [everything(text)];
    const t = todo.pop(), open = t.indexOf("{");
    if (open < 0) { done.push(t); continue; }
    let depth = 0, close = -1;
    const commas = [];
    for (let i = open; i < t.length && close < 0; i += 1) {
      if (t[i] === "{") depth += 1;
      else if (t[i] === "}") { depth -= 1; if (depth === 0) close = i; }
      else if (t[i] === "," && depth === 1) commas.push(i);
    }
    if (close < 0 || commas.length === 0) { done.push(everything(t)); continue; }
    const cuts = [open, ...commas, close];
    for (let k = 1; k < cuts.length; k += 1) todo.push(t.slice(0, open) + t.slice(cuts[k - 1] + 1, cuts[k]) + t.slice(close + 1));
  }
  return done;
}

/** Each extended glob written as "*", which is wider; one that holds a "/" covers everything below the folder. */
function widenGroups(text) {
  let t = text;
  for (let m = EXTENDED_GLOB.exec(t); m; m = EXTENDED_GLOB.exec(t)) {
    if (m[0].includes("/")) return everythingBelow(t, m.index);
    t = `${t.slice(0, m.index)}*${t.slice(m.index + m[0].length)}`;
  }
  return t;
}

// A segment is read as tokens: "*", "?", or the characters that may stand in one place.

const BRACKETS = /\[([^\]]+)\]/;
const WILDCARD = /[*?]/;

const hasRange = (body) => [...body].some((c, i, all) => c === "-" && i > 0 && i < all.length - 1 && all[i - 1] <= all[i + 1]);

/** Whether a bracket group is one that only a glob writes: a negation, digits, or characters listed in rising order. */
const globOnly = (body) => /^[!^]|^\d+$/.test(body) || hasRange(body) || [...body].every((c, i, all) => i === 0 || all[i - 1] < c);

/**
 * "**", or one segment with the readings it may have. "[id]" is a literal name to web frameworks and
 * a class of characters to a glob, so it has both; routeName marks a segment no glob would write.
 */
function readSegment(text) {
  if (text.includes("**")) return "**";
  const parts = text.split(BRACKETS), bodies = parts.filter((_, n) => n % 2 === 1);
  const readings = [[...text]];
  if (bodies.length) {
    // A range or a negation is read as any character: too wide, never too narrow.
    readings.push(parts.flatMap((part, n) => (n % 2 === 0 ? [...part] : [/^[!^]/.test(part) || hasRange(part) ? "?" : part])));
  }
  return { text, readings, written: !WILDCARD.test(text), plain: !bodies.length && !WILDCARD.test(text), routeName: bodies.length > 0 && !WILDCARD.test(text) && !bodies.some(globOnly) };
}

/** The alternatives of one path or glob: { segments, folder }, where folder says there may be files below its last name. */
function parsePattern(text) {
  return expandBraces(text.toLowerCase()).map(widenGroups).map((t) => {
    const names = t.split("/").map((s) => (s === ".." ? s : s.replace(TRAILING, ""))).filter(Boolean);
    const last = names[names.length - 1];
    return { segments: names.map(readSegment), folder: t.endsWith("/") || last === undefined || !FILE_PATTERN.test(last) };
  });
}

const tokensMeet = (s, t) => s === "?" || t === "?" || [...s].some((c) => t.includes(c));

/** Whether one name can match both token lists. */
function tokensOverlap(a, b) {
  const seen = new Set(), stack = [[0, 0]];
  while (stack.length) {
    const [i, j] = stack.pop();
    const key = i * (b.length + 1) + j;
    if (seen.has(key)) continue;
    seen.add(key);
    if (i === a.length && j === b.length) return true;
    if (a[i] === "*") { stack.push([i + 1, j]); if (j < b.length) stack.push([i, j + 1]); }
    if (b[j] === "*") { stack.push([i, j + 1]); if (i < a.length) stack.push([i + 1, j]); }
    if (i < a.length && j < b.length && a[i] !== "*" && b[j] !== "*" && tokensMeet(a[i], b[j])) stack.push([i + 1, j + 1]);
  }
  return false;
}

/** Whether one name can match both segments. Two plain names, or two route names, are compared as written. */
function segmentsMeet(a, b) {
  if ((a.plain && b.plain) || (a.routeName && b.routeName)) return a.text === b.text;
  return a.readings.some((x) => b.readings.some((y) => tokensOverlap(x, y)));
}

/**
 * Whether one file can be under both patterns. A pattern that names files can still be a folder where
 * the other one writes out a name it matches and goes on below it ("*.js" and "chart.js/a.ts").
 */
function pathsMeet(x, y) {
  const a = x.segments, b = y.segments, seen = new Set(), stack = [[0, 0]];
  while (stack.length) {
    const [i, j] = stack.pop();
    const key = i * (b.length + 1) + j;
    if (seen.has(key)) continue;
    seen.add(key);
    if (i === a.length && (j === b.length || x.folder)) return true;
    if (j === b.length && y.folder) return true;
    if (a[i] === "**") { stack.push([i + 1, j]); if (j < b.length) stack.push([i, j + 1]); }
    if (b[j] === "**") { stack.push([i, j + 1]); if (i < a.length) stack.push([i + 1, j]); }
    if (a[i] === "**" || b[j] === "**" || i === a.length || j === b.length || !segmentsMeet(a[i], b[j])) continue;
    if ((i + 1 === a.length && j + 1 < b.length && b[j].written) || (j + 1 === b.length && i + 1 < a.length && a[i].written)) return true;
    stack.push([i + 1, j + 1]);
  }
  return false;
}

const meet = (one, other) => one.alternatives.some((x) => other.alternatives.some((y) => pathsMeet(x, y)));
const parsed = (raw) => ({ raw, alternatives: parsePattern(raw.trim()) });

/** Why a `writes` entry is not a relative path or glob, or null. */
function pathFault(p) {
  if (!isText(p)) return "must be a non-empty path or glob";
  if (tooLong(p)) return TOO_LONG;
  if (p.includes("\\")) return "uses \\; write it with /";
  if (p.startsWith("/") || /^[a-z]:/i.test(p)) return "is absolute; give it relative to the repository";
  if (p.split("/").includes("..")) return 'holds ".."; name the path without it';
  if (p.split("/").some((s) => s !== "" && s !== "." && s.replace(TRAILING, "") === "")) return "holds a name of only dots and spaces, which Windows drops; name the path without it";
  if (p.startsWith("!")) return "excludes a path; list only what the piece writes";
  return null;
}

/** git's own rules for a branch name, so that a name in a plan is never read as an option or a range. */
function badBranch(name) {
  return !isText(name) || /[\s\u0000-\u001f\u007f~^:?*[\\]/.test(name) || /^[-/]|[/.]$|\.\.|\/\/|@\{/.test(name)
    || name === "@" || name.split("/").some((s) => s.startsWith(".") || s.endsWith(".lock"));
}

function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next.push(Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length];
}

function unknownKeys(object, known, where, fail) {
  for (const key of Object.keys(object)) {
    if (known.includes(key)) continue;
    const near = known.reduce((best, k) => (editDistance(key, k) < editDistance(key, best) ? k : best));
    fail(where, key.slice(0, MAX_SHOWN_CHARS), `is not a key of the plan; did you mean "${near}"? Rename or remove it`);
  }
}

/** The cycles of the needs graph, each as ids from a piece back to itself. */
function findCycles(needs) {
  const colour = new Map(), found = [];
  for (const start of needs.keys()) {
    if (colour.has(start)) continue;
    const stack = [[start, 0]];
    colour.set(start, "open");
    while (stack.length) {
      const top = stack[stack.length - 1];
      const next = needs.get(top[0])[top[1]];
      if (next === undefined) { colour.set(top[0], "closed"); stack.pop(); continue; }
      top[1] += 1;
      if (!colour.has(next)) { colour.set(next, "open"); stack.push([next, 0]); }
      else if (colour.get(next) === "open") found.push([...stack.slice(stack.findIndex((f) => f[0] === next)).map((f) => f[0]), next]);
    }
  }
  return found;
}

/** For each id, every id it depends on, directly or through others. */
function ancestors(needs) {
  return new Map([...needs.keys()].map((id) => {
    const seen = new Set(), queue = [...needs.get(id)];
    while (queue.length) {
      const n = queue.pop();
      if (seen.has(n)) continue;
      seen.add(n);
      queue.push(...needs.get(n));
    }
    return [id, seen];
  }));
}

function checkHeader(plan, fail) {
  unknownKeys(plan, KEYS.plan, "plan", fail);
  if (plan.schema !== 1) fail("plan", "schema", `must be 1, found ${show(plan.schema)}`);
  if (!isText(plan.task)) fail("plan", "task", `must be one line of text, found ${show(plan.task)}`);
  if (!validDate(plan.created)) fail("plan", "created", `must be a YYYY-MM-DD date, found ${show(plan.created)}`);
  if (typeof plan.repository !== "boolean") fail("plan", "repository", `must be true or false, found ${show(plan.repository)}`);
  if (plan.repository === true && badBranch(plan.integration_branch)) fail("plan", "integration_branch", `must name the branch the dispatcher merges into, found ${show(plan.integration_branch)}`);
}

function checkPanel(panel, fail) {
  if (!Array.isArray(panel) || panel.length < PANEL_MIN || panel.length > PANEL_MAX) {
    fail("plan", "panel", `must hold ${PANEL_MIN} to ${PANEL_MAX} entries, found ${Array.isArray(panel) ? panel.length : show(panel)}`);
  }
  const fields = new Set();
  listOf(panel).forEach((entry, n) => {
    const where = `panel entry ${n + 1}`;
    if (!isObject(entry)) return fail(where, "entry", `must be an object with ${KEYS.panel.join(", ")}, found ${show(entry)}`);
    unknownKeys(entry, KEYS.panel, where, fail);
    for (const key of KEYS.panel) if (!isText(entry[key])) fail(where, key, `must be a text, found ${show(entry[key])}`);
    if (!isText(entry.field)) return;
    const field = entry.field.trim().toLowerCase();
    if (fields.has(field)) fail(where, "field", `${show(entry.field)} stands twice; give each entry its own field`);
    fields.add(field);
  });
}

/** Returns the requirement ids. */
function checkRequirements(requirements, fail) {
  if (!Array.isArray(requirements) || requirements.length === 0) fail("plan", "requirements", "must hold at least 1 requirement");
  const ids = new Set();
  listOf(requirements).forEach((r, n) => {
    if (!isObject(r)) return fail(`requirement ${n + 1}`, "entry", `must be an object with id and text, found ${show(r)}`);
    const where = isText(r.id) ? `requirement ${r.id}` : `requirement ${n + 1}`;
    unknownKeys(r, KEYS.requirement, where, fail);
    if (!isText(r.id)) fail(where, "id", `must be a text, found ${show(r.id)}`);
    else if (ids.has(r.id)) fail(where, "id", "stands twice; give each requirement its own id");
    else ids.add(r.id);
    if (!isText(r.text)) fail(where, "text", `must say what the operator asked for, found ${show(r.text)}`);
  });
  return ids;
}

function checkClass(p, where, fail) {
  const rowKnown = Object.hasOwn(ROW_CLASS, String(p.row)) && Number.isInteger(p.row);
  if (!rowKnown) fail(where, "row", `must be 1 to 6, a row of the matrix (SKILL.md step 3.1), found ${show(p.row)}`);
  if (!Object.hasOwn(CLASS_RANK, String(p.class))) return fail(where, "class", `must be ${Object.keys(CLASS_RANK).join(", ")}, found ${show(p.class)}`);
  const floor = rowKnown ? ROW_CLASS[p.row] : null;
  if (floor === null) return;
  if (CLASS_RANK[p.class] < CLASS_RANK[floor]) fail(where, "class", `${p.class} is below matrix row ${p.row} (${floor}); raise the class`);
  else if (CLASS_RANK[p.class] > CLASS_RANK[floor] && !isText(p.reason)) fail(where, "reason", `class ${p.class} is above matrix row ${p.row} (${floor}); say why in reason, or lower the class`);
}

function checkPiece(p, where, { plan, requirementIds, ids }, fail) {
  unknownKeys(p, KEYS.piece, where, fail);
  if (!isText(p.title)) fail(where, "title", `must be a short name, found ${show(p.title)}`);
  checkClass(p, where, fail);
  if (!isText(p.model)) fail(where, "model", `must be a model id of the price table, found ${show(p.model)}`);
  if (!EFFORTS.includes(p.effort)) fail(where, "effort", `must be ${EFFORTS.join(", ")}, found ${show(p.effort)}`);
  if (!isTextList(p.covers) || p.covers.length === 0) fail(where, "covers", `must list at least 1 requirement id, found ${show(p.covers)}`);
  else for (const id of p.covers) if (!requirementIds.has(id)) fail(where, "covers", `${show(id)} is not a requirement id; use one of ${[...requirementIds].join(", ")}`);
  if (!isTextList(p.needs)) fail(where, "needs", `must be a list of piece ids ([] for none), found ${show(p.needs)}`);
  else for (const n of p.needs) {
    if (n === p.id) fail(where, "needs", `names itself (a cycle: ${n} -> ${n}); remove it`);
    else if (!ids.has(n)) fail(where, "needs", `${show(n)} is not the id of a piece`);
  }
  if (!Array.isArray(p.writes)) fail(where, "writes", `must be a list of paths or globs ([] for none), found ${show(p.writes)}`);
  else for (const w of p.writes) if (pathFault(w)) fail(where, "writes", `${show(w)} ${pathFault(w)}`);
  if (plan.repository === true && p.effort === "low" && listOf(p.writes).length) fail(where, "effort", '"low" is not allowed for a piece that writes to a repository (SKILL.md step 3.1); use "medium" or higher');
  if (!isTextList(p.uses)) fail(where, "uses", `must be a list of names ([] for none), found ${show(p.uses)}`);
  else for (const u of p.uses) if (tooLong(u)) fail(where, "uses", `${show(u)} ${TOO_LONG}`);
  if (!isText(p.oracle) || NAMES_NOTHING.test(p.oracle.trim())) fail(where, "oracle", `must name the command or artefact that proves the piece done, found ${show(p.oracle)}`);
  if (!Number.isInteger(p.turns) || p.turns < 1) fail(where, "turns", `must be a whole number, 1 or more, found ${show(p.turns)}`);
  if (!isTextList(p.savepoints) || p.savepoints.length === 0) fail(where, "savepoints", `must list at least 1 save point, found ${show(p.savepoints)}`);
  else if (p.savepoints.length < 2 && p.turns > ONE_SAVEPOINT_MAX_TURNS) fail(where, "savepoints", `needs at least 2 save points when turns is more than ${ONE_SAVEPOINT_MAX_TURNS} (turns is ${show(p.turns)})`);
  if (!isTextList(p.outward)) fail(where, "outward", `must be a list of outward-facing steps ([] for none), found ${show(p.outward)}`);
  for (const key of ["approval", "reason"]) if (p[key] !== undefined && p[key] !== null && !isText(p[key])) fail(where, key, `must be a text or null, found ${show(p[key])}`);
  if (listOf(p.outward).length && !namesApproval(p.approval)) fail(where, "approval", `must name the human step, because outward is not empty, found ${show(p.approval)}; say who approves what, and when`);
  if (!STATES.includes(p.state)) fail(where, "state", `must be ${STATES.join(", ")}, found ${show(p.state)}`);
  if (!Number.isInteger(p.restarts) || p.restarts < 0) fail(where, "restarts", `must be a whole number, 0 or more, found ${show(p.restarts)}`);
}

// The price table's say on each piece. A plan with every piece done is a record of what ran, so a
// newer table that no longer lists a model does not make it invalid.
function checkModels(named, table, today, fail, note) {
  const record = named.every(([p]) => p.state === "done");
  const say = record ? note : fail;
  const families = new Set();
  for (const [p, where] of named) {
    if (!isText(p.model)) continue;
    const model = findModel(table, p.model);
    if (!model) { say(where, "model", `${show(p.model)} is not in the price table of ${table.table_date}; use an id the table lists`); continue; }
    families.add(model.family);
    if (Object.hasOwn(CLASS_RANK, String(p.class)) && model.class !== p.class) say(where, "model", `${show(p.model)} is class ${show(model.class)} in the price table, not ${p.class}; correct the model or the class`);
  }
  for (const s of staleFamilies(table, today)) {
    if (families.has(s.family)) note("price table", s.family, `fetched ${s.fetched}, ${s.ageDays} days before ${today}, past max_age_days ${table.max_age_days}; refresh it (SKILL.md step 1.4)`);
  }
}

/** Git stores a branch as a file below refs/heads, so no branch name can also be the folder of another. */
const nested = (a, b) => a.startsWith(`${b}/`) || b.startsWith(`${a}/`);

const outputFolder = (output) => parsed(path.posix.normalize(output.replaceAll("\\", "/")));

// One writer for each branch or output folder, in every plan, whatever runs together.
function checkPlaces(plan, named, fail) {
  const branches = new Map(), outputs = [];
  const integration = String(plan.integration_branch).toLowerCase();
  for (const [p, where] of named) {
    const writes = listOf(p.writes).length > 0;
    if (plan.repository === true) {
      if (p.branch === undefined || p.branch === null) { if (writes) fail(where, "branch", "a piece that writes needs its own branch"); continue; }
      if (badBranch(p.branch)) { fail(where, "branch", `${show(p.branch)} is not a branch name git accepts`); continue; }
      const key = p.branch.toLowerCase();
      const outer = [...branches.keys()].find((other) => nested(key, other));
      const clash = (what) => fail(where, "branch", `${show(p.branch)} and ${what} cannot both exist, because Git holds no branch below another's name; rename this piece's branch, for example with - in place of /`);
      if (key === integration) fail(where, "branch", `${show(p.branch)} is the integration branch, which only the dispatcher writes; give the piece its own`);
      else if (nested(key, integration)) clash(`the integration branch ${show(plan.integration_branch)}`);
      else if (branches.has(key)) fail(where, "branch", `${show(p.branch)} is the same as the branch of piece ${branches.get(key)}; give each piece its own`);
      else if (outer !== undefined) clash(`the branch of piece ${branches.get(outer)}`);
      else branches.set(key, p.id);
    } else if (plan.repository === false) {
      if (!isText(p.output)) {
        if (writes) fail(where, "output", "a piece that writes needs its own output folder");
        else if (p.output !== undefined && p.output !== null) fail(where, "output", `must be a folder, or null for a piece that writes nothing, found ${show(p.output)}`);
        continue;
      }
      if (tooLong(p.output)) { fail(where, "output", `${show(p.output)} ${TOO_LONG}`); continue; }
      const folder = outputFolder(p.output);
      const other = outputs.find((o) => meet(o.folder, folder));
      if (other) fail(where, "output", `${show(p.output)} is, holds or is inside the output folder of piece ${other.id}; give each piece its own`);
      outputs.push({ id: p.id, folder });
    }
  }
}

// Two pieces that can run at the same time may not write one path or hold one thing. A done piece
// runs beside nothing.
function checkTogether(plan, named, needs, fail) {
  const before = ancestors(needs);
  const sets = named.map(([p, where]) => ({
    id: p.id,
    where,
    done: p.state === "done",
    output: plan.repository === false && isText(p.output) && !tooLong(p.output) ? outputFolder(p.output) : null,
    writes: listOf(p.writes).filter((w) => !pathFault(w)).map(parsed),
    uses: listOf(p.uses).filter((u) => isText(u) && !tooLong(u)).map(parsed),
  }));
  for (let i = 0; i < sets.length; i += 1) {
    for (let j = i + 1; j < sets.length; j += 1) {
      const a = sets[i], b = sets[j];
      if (a.done || b.done || before.get(a.id)?.has(b.id) || before.get(b.id)?.has(a.id)) continue;
      for (const [one, other] of [[a, b], [b, a]]) {
        const inside = other.output && one.writes.find((w) => meet(w, other.output));
        if (inside) fail(one.where, "writes", `${show(inside.raw)} reaches into the output folder ${show(other.output.raw)} of piece ${other.id}, and neither needs the other; write outside it, or add one to the needs of the other`);
      }
      for (const field of ["writes", "uses"]) {
        for (const x of a[field]) {
          const y = b[field].find((other) => meet(x, other));
          if (!y) continue;
          fail(a.where, field, `${show(x.raw)} overlaps ${show(y.raw)} of piece ${b.id}, and neither needs the other; narrow one, or add one to the needs of the other`);
          break;
        }
      }
    }
  }
}

/**
 * Judges a parsed plan against a price table: { errors, notes }, two arrays of one-line texts. An
 * error names the place and the field. A note does not make the plan invalid (a stale price family,
 * a piece that waits for the operator, a model a finished plan no longer finds).
 */
export function checkPlan(plan, { table = newestTable(), today = localToday() } = {}) {
  const errors = [], notes = [];
  const line = (where, field, message) => cut(clean(`${where}: ${field}: ${message}`), MAX_FAULT_CHARS);
  const fail = (where, field, message) => errors.push(line(where, field, message));
  const note = (where, field, message) => notes.push(line(where, field, message));
  if (!isObject(plan)) return { errors: ["plan: file: must hold one JSON object"], notes };

  checkHeader(plan, fail);
  checkPanel(plan.panel, fail);
  const requirementIds = checkRequirements(plan.requirements, fail);
  if (!isObject(plan.reports)) fail("plan", "reports", `must be an object with interval_minutes and timer, found ${show(plan.reports)}`);
  else {
    unknownKeys(plan.reports, KEYS.reports, "reports", fail);
    const { interval_minutes: minutes, timer } = plan.reports;
    if (!Number.isFinite(minutes) || minutes < MIN_REPORT_MINUTES) fail("reports", "interval_minutes", `must be ${MIN_REPORT_MINUTES} or more, found ${show(minutes)}`);
    if (typeof timer !== "boolean") fail("reports", "timer", `must be true or false, found ${show(timer)}`);
  }

  if (!Array.isArray(plan.pieces) || plan.pieces.length === 0) fail("plan", "pieces", "must hold at least 1 piece");
  const ids = new Set(listPieces(plan).map((p) => p.id));
  const named = [], seenIds = new Set();
  listOf(plan.pieces).forEach((p, n) => {
    if (!isObject(p)) return fail(`pieces[${n + 1}]`, "piece", `must be an object, found ${show(p)}`);
    const good = typeof p.id === "string" && /^[A-Za-z0-9_-]+$/.test(p.id) && !tooLong(p.id);
    const where = good ? `piece ${p.id}` : `pieces[${n + 1}]`;
    if (!good) fail(where, "id", tooLong(p.id) ? `${show(p.id)} ${TOO_LONG}` : `must be letters, digits, - and _, found ${show(p.id)}`);
    else if (seenIds.has(p.id.toLowerCase())) fail(where, "id", "is the same as the id of another piece (case is ignored); give each its own");
    else seenIds.add(p.id.toLowerCase());
    checkPiece(p, where, { plan, requirementIds, ids }, fail);
    if (isText(p.id)) named.push([p, where]);
  });

  const needs = needsOf(listPieces(plan));
  for (const cycle of findCycles(needs).slice(0, MAX_CYCLES_REPORTED)) fail(`piece ${cycle[0]}`, "needs", `cycle: ${cycle.join(" -> ")} (read each -> as "needs"); remove one of these needs`);

  const done = new Set(listPieces(plan).filter((p) => p.state === "done").map((p) => p.id));
  const covered = new Set();
  for (const [p, where] of named) {
    for (const id of listOf(p.covers)) covered.add(id);
    if (p.state !== "todo" && STATES.includes(p.state)) {
      const open = listOf(p.needs).filter((n) => !done.has(n));
      if (open.length) fail(where, "state", `is ${p.state}, but ${open.join(", ")} in needs ${open.length === 1 ? "is" : "are"} not done; set it to todo, or correct the state of what it needs`);
    }
    if ((p.state === "failed" || p.state === "stopped") && p.restarts >= OPERATOR_AT_RESTARTS) note(where, "restarts", `is ${show(p.restarts)} and the state is ${p.state}; the operator decides before it starts again`);
    for (const w of listOf(p.writes)) if (isText(w) && !w.includes("/") && /[*?]/.test(w) && w !== "**") note(where, "writes", `${show(w)} reaches the top folder only; write ${show(`**/${w}`)} for every folder`);
  }
  for (const id of requirementIds) if (!covered.has(id)) fail(`requirement ${id}`, "covers", "no piece covers it; add it to the covers of a piece");

  checkModels(named, table, today, fail, note);
  const unique = named.filter(([p], i) => named.findIndex(([q]) => q.id === p.id) === i);
  checkPlaces(plan, unique, fail);
  checkTogether(plan, unique, needs, fail);
  return { errors, notes };
}

/** The parsed plan. Throws an Error that names the file when it cannot be read or is not one JSON object. */
export function readPlan(file) {
  let text, plan;
  try { text = fs.readFileSync(file, "utf8"); } catch (e) { throw new Error(cut(clean(`cannot read the plan ${file} (${e.code ?? e.message}); give the path of a plan file`), MAX_FAULT_CHARS)); }
  try { plan = JSON.parse(text.replace(/^\uFEFF/, "")); } catch (e) { throw new Error(cut(clean(`the plan ${file} is not valid JSON (${e.message}); correct the file`), MAX_FAULT_CHARS)); }
  if (!isObject(plan)) throw new Error(clean(`the plan ${file} must hold one JSON object, found ${show(plan)}`));
  return plan;
}

function readTable(file) {
  let table;
  try { table = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "")); } catch (e) { throw new Error(clean(`cannot read the price table ${file} (${e.message})`)); }
  if (!isObject(table) || !isObject(table.families)) throw new Error(clean(`the price table ${file} has no families object`));
  return table;
}

/** The parsed newest pricing/<date>.json beside scripts/ (the repository's or an installed copy's). */
export function newestTable() {
  const dir = path.join(ROOT, "pricing");
  const file = newestTableFile(dir);
  if (file === null) throw new Error(`no pricing/YYYY-MM-DD.json in ${dir}; install the skill again or give --table <file>`);
  return readTable(file);
}

// On Windows a bare program name is looked for in the working folder before PATH, so a git.exe in a
// cloned project would run in place of Git. Git is started by its full path, from PATH alone; an
// entry that is not absolute names a place relative to the working folder and is left out.
function gitProgram() {
  if (process.platform !== "win32") return "git";
  for (const entry of (process.env.PATH ?? "").split(path.delimiter)) {
    const dir = entry.replaceAll('"', "");
    if (!path.isAbsolute(dir)) continue;
    const file = ["git.exe", "git.com"].map((name) => path.join(dir, name)).find((f) => fs.existsSync(f));
    if (file) return file;
  }
  throw new Error("git.exe is in no folder of PATH; install Git or add its folder to PATH");
}

const git = (cwd, args) => execFileSync(gitProgram(), ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024, windowsHide: true });

function repositoryOf(planFile) {
  const tried = [path.dirname(path.resolve(planFile)), process.cwd()];
  let why = "";
  for (const dir of tried) {
    try { git(dir, ["rev-parse", "--git-dir"]); return dir; } catch (e) { why = String(e.stderr || e.message).trim(); }
  }
  throw new Error(clean(`Git cannot be read in ${tried.join(" or ")}: ${why}`));
}

/** The three save-point trailers of a commit message (section 4 of the design), or null. */
function trailersOf(message) {
  const found = {};
  for (const line of message.split(/\r?\n/)) {
    const m = line.match(/^Dispatch-(Piece|State|Next):[ \t]*(.*)$/);
    if (m) found[m[1].toLowerCase()] = clean(m[2]).trim();
  }
  return Object.keys(found).length ? found : null;
}

// One entry for each piece: { id, state, branch, branch_found, age_minutes, trailers, stalled }.
// age_minutes counts from the piece's last save point; where its branch holds none, from the last
// time the branch moved, so that a branch just made from an old commit does not look stalled.
function readProgress(plan, planFile, stallMinutes, now = Date.now()) {
  const inRepository = plan.repository === true;
  const dir = inRepository ? repositoryOf(planFile) : null;
  const heads = new Map();
  if (inRepository) {
    const parts = git(dir, ["for-each-ref", "--format=%(refname)%00%(committerdate:unix)%00%(contents)%00", "refs/heads"]).split("\0");
    for (let i = 0; i + 2 < parts.length; i += 3) {
      const ref = parts[i].replace(/^\r?\n/, "");
      heads.set(ref.slice("refs/heads/".length).toLowerCase(), { ref, time: Number(parts[i + 1]), message: parts[i + 2] });
    }
  }
  return listPieces(plan).map((p) => {
    const branch = inRepository && isText(p.branch) ? p.branch : null;
    const head = branch === null ? undefined : heads.get(branch.toLowerCase());
    const entry = { id: clean(p.id), state: clean(p.state), branch: branch === null ? null : clean(branch), branch_found: Boolean(head), age_minutes: null, trailers: null, stalled: false };
    if (head) {
      const trailers = trailersOf(head.message);
      let since = head.time;
      if (trailers?.piece === p.id) entry.trailers = trailers;
      else {
        const moved = git(dir, ["log", "-g", "-1", "--no-show-signature", "--date=unix", "--format=%gd", head.ref, "--"]).match(/@\{(\d+)\}/);
        if (moved) since = Math.max(since, Number(moved[1]));
      }
      entry.age_minutes = Math.max(0, Math.floor((now / 1000 - since) / 60));
    }
    entry.stalled = p.state === "running" && branch !== null && (!head || entry.age_minutes > stallMinutes);
    return entry;
  });
}

function progressLine(e, inRepository) {
  const parts = [];
  if (!inRepository) parts.push("no repository; read the status file in its output folder");
  else if (e.branch === null) parts.push("no branch");
  else if (!e.branch_found) parts.push(`${e.branch}: no branch yet`);
  else if (!e.trailers) parts.push(`${e.branch}: no save point by this piece, branch moved ${e.age_minutes} min ago`);
  else {
    const { piece, state, next } = e.trailers;
    parts.push(`${e.branch}: last commit ${e.age_minutes} min ago`, `Dispatch-Piece: ${piece}`, `Dispatch-State: ${state ?? "none"}`, `Dispatch-Next: ${next ?? "none"}`);
  }
  if (e.stalled) parts.push("STALLED?");
  return `${e.id} ${e.state}: ${parts.join("; ")}`;
}

const USAGE = `Usage: node scripts/plan-check.mjs <plan.json> [--json] [--ready] [--progress]
                                   [--stall-minutes <n>] [--today YYYY-MM-DD] [--table <file>]

Checks a dispatch plan (schema 1) before a piece starts.

  (no option)           each fault and note, then the waves, the widest wave, the longest
                        chain by turns and the pieces that can start now
  --ready               only the ids that can start now, one on each line
  --progress            one line for each piece: its state and, in a repository, the age and
                        Dispatch trailers of the last commit on its branch
  --stall-minutes <n>   with --progress: mark a running piece STALLED? after n minutes with no
                        commit on its branch (default ${DEFAULT_STALL_MINUTES})
  --json                the same facts as one JSON object
  --today YYYY-MM-DD    the day a table's age is judged against (default: the local day)
  --table <file>        a price table (default: the newest pricing/<date>.json beside scripts/)
  --help                this text

Exit codes: 0 valid; 1 usage; 2 faults in the plan; 3 the plan, the table or Git cannot be read.`;

class Usage extends Error {}

function parseArgs(argv) {
  const flags = new Set(), values = {}, files = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (["--json", "--ready", "--progress", "--help", "-h"].includes(a)) flags.add(a);
    else if (["--today", "--table", "--stall-minutes"].includes(a)) {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) throw new Usage(`${a} needs a value`);
      values[a] = argv[++i];
    } else if (a.startsWith("-")) throw new Usage(`unknown option ${a}`);
    else files.push(a);
  }
  if (flags.has("--help") || flags.has("-h")) return { help: true };
  if (files.length !== 1) throw new Usage(`give one plan file, found ${files.length}`);
  if (flags.has("--ready") && flags.has("--progress")) throw new Usage("--ready and --progress are separate reports; give one");
  if (values["--today"] !== undefined && !validDate(values["--today"])) throw new Usage(`--today must be YYYY-MM-DD, found ${values["--today"]}`);
  if (values["--stall-minutes"] !== undefined && !/^\d+$/.test(values["--stall-minutes"])) throw new Usage(`--stall-minutes must be a whole number, found ${values["--stall-minutes"]}`);
  return { flags, values, file: files[0] };
}

function main(argv) {
  let args;
  try { args = parseArgs(argv); } catch (e) {
    if (!(e instanceof Usage)) throw e;
    console.error(clean(`plan-check: ${e.message}`));
    console.error(USAGE);
    return 1;
  }
  if (args.help) { console.log(USAGE); return 0; }
  const { flags, values, file } = args;
  const json = flags.has("--json");
  try {
    const plan = readPlan(file);
    const table = values["--table"] === undefined ? newestTable() : readTable(values["--table"]);
    const { errors, notes } = checkPlan(plan, { table, today: values["--today"] ?? localToday() });
    const status = errors.length ? 2 : 0;
    const faults = [...errors, ...notes.map((n) => `note: ${n}`)];
    // No piece of a plan with a fault is offered for a start.
    const ready = errors.length ? [] : readyPieces(plan).map(clean);

    if (flags.has("--ready")) {
      if (json) console.log(JSON.stringify({ ready, errors, notes }));
      else {
        for (const f of faults) console.error(f);
        for (const id of ready) console.log(id);
      }
      return status;
    }
    if (flags.has("--progress")) {
      const progress = readProgress(plan, file, Number(values["--stall-minutes"] ?? DEFAULT_STALL_MINUTES));
      if (json) console.log(JSON.stringify({ progress, errors, notes }));
      else for (const l of [...progress.map((e) => progressLine(e, plan.repository === true)), ...faults]) console.log(l);
      return status;
    }
    const layers = waves(plan).map((w) => w.map(clean));
    const widest = Math.max(0, ...layers.map((w) => w.length));
    const chain = longestChain(plan);
    const longest = { turns: chain.turns, pieces: chain.pieces.map(clean) };
    if (json) console.log(JSON.stringify({ errors, notes, waves: layers, widest, longest_chain: longest, ready }));
    else {
      for (const f of faults) console.log(f);
      console.log(`waves: ${layers.map((w, i) => `${i + 1}: ${w.join(" ")}`).join(" | ") || "none"}`);
      console.log(`widest wave: ${widest} piece${widest === 1 ? "" : "s"}`);
      console.log(`longest chain: ${longest.turns} turns (${longest.pieces.join(" -> ") || "none"})`);
      console.log(errors.length ? `can start now: none until the ${errors.length} fault(s) above are corrected` : `can start now: ${ready.join(" ") || "none"}`);
    }
    return status;
  } catch (e) {
    console.error(clean(`plan-check: ${e.message}`));
    return 3;
  }
}

// realpath on both sides: a junction or a lower-case drive letter must not turn the checker into a
// silent exit 0.
function isMainScript() {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(fileURLToPath(import.meta.url)); } catch { return false; }
}

if (isMainScript()) process.exitCode = main(process.argv.slice(2));
