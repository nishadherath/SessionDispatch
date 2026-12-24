#!/usr/bin/env node
// The Claude Code hook of the session-dispatch skill. It reads one JSON
// object from stdin and prints at most one JSON object. A session is armed by
// /session-dispatch or by a Skill call with this skill, and only a typed
// `/session-dispatch off` of the operator disarms it by hand. In an armed
// session a start (Agent, Task, Workflow, start_session) passes only when it
// names a piece of a plan that plan-check.mjs accepts, as that plan states it,
// once. Every rule that reads a plan's validity belongs to plan-check.mjs.
// A path from a prompt is not opened when it names another computer (a network share that the
// session's own folder is not on). The state folder is used only when it is a folder, not a
// link, and, on POSIX, this user's.
// A fault inside the hook lets the call pass with a warning.
// SESSION_DISPATCH_HOOK=off switches it off. Known limit: a start is recorded
// before the tool runs, so a start that the harness then refuses needs
// restarts + 1 in the plan. Standard library only, Node 20 or later.
// Installed by `node scripts/install.mjs --hook claude`.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = "session-dispatch";
const STATE_DIR = "session-dispatch-hook";
const MAX_AGE_MS = 7 * 86_400_000;
const SESSION_ID = /^[A-Za-z0-9_-]+$/;
const PIECE_ID = /^[A-Za-z0-9_-]+$/;
const READ_ONLY_AGENTS = new Set(["Explore", "Plan", "claude-code-guide", "web-fetch", "statusline-setup", "claude-security:explore"]);
const START_SESSION = /(^|__)start_session$/;
const SHOWN_FAULTS = 5;
const MAX_LINE_CHARS = 1000;
/** A failed or stopped piece with this many restarts, or any piece with the second number, waits for the operator. */
const OPERATOR_AT_FAILED_RESTARTS = 2;
const OPERATOR_AT_RESTARTS = 3;
const LINE_SHAPE = "Dispatch: <path of the plan> piece <id>";
const UID = typeof process.getuid === "function" ? process.getuid() : null;
const slashes = (p) => p.split("\\").join("/");
const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The folder of the skill this hook belongs to: the parent of scripts/. */
const SKILL_DIR = path.dirname(HERE);
const CHECKER = slashes(path.join(HERE, "plan-check.mjs"));
const TEMPLATE = slashes(path.join(SKILL_DIR, "templates", "dispatch-plan.json"));

// Node resolves links for the main module and two spellings can name one file,
// so compare resolved paths.
const resolved = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };

const isThisSkill = (name) => typeof name === "string" && (name === SKILL || name.endsWith(`:${SKILL}`));
const isWorkflow = (tool) => tool === "Workflow";
const isAgent = (tool) => tool === "Agent" || tool === "Task";
const isStart = (tool) => isAgent(tool) || isWorkflow(tool) || START_SESSION.test(tool ?? "");

function classify(input) {
  if (input.hook_event_name === "UserPromptExpansion") {
    if (!isThisSkill(input.command_name)) return "ignore";
    // The whole text is the word: "off the record, plan this" is a task.
    return String(input.command_args ?? "").trim().toLowerCase() === "off" ? "disarm" : "arm";
  }
  if (input.hook_event_name !== "PreToolUse") return "ignore";
  // A Skill call never disarms, whatever its arguments: the model makes it.
  if (input.tool_name === "Skill") return isThisSkill(input.tool_input?.skill) ? "arm" : "ignore";
  return isStart(input.tool_name) ? "start" : "ignore";
}

const notice = (text) => ({ systemMessage: `session-dispatch hook: ${text}` });
const warning = (error) => notice(`not applied to this call, which goes ahead (${error?.message ?? error})`);
const deny = (reason) => ({
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: `session-dispatch: start refused. ${reason}`,
  },
});

// readPlan reports a plan it cannot read as an Error. These three kinds mean
// that the code is wrong, not the plan, so they fail open.
const isDefect = (e) => e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError;

const startable = (checker, plan) => checker.readyPieces(plan).join(", ") || "none";

// --- the lines of a prompt or a script -------------------------------------
// Read in code, line by line: a pattern with two open runs of spaces takes
// minutes on one long line.

const COMMENT_LEADS = ["//", "/*", "*"];
const QUOTES = new Set(["`", '"', "'"]);

/** `value` without the backticks and quotes round it. */
function unquoted(value) {
  let start = 0;
  let end = value.length;
  while (start < end && QUOTES.has(value[start])) start += 1;
  while (end > start && QUOTES.has(value[end - 1])) end -= 1;
  return value.slice(start, end);
}

/** Each line that starts with `label:`, after a comment lead in a script: { length, value }. */
function* labelled(text, label, inScript = false) {
  for (const raw of text.split("\n")) {
    let line = raw.trim();
    const lead = inScript && COMMENT_LEADS.find((c) => line.startsWith(c));
    if (lead) line = line.slice(lead.length).trim();
    if (line.startsWith(`${label}:`)) yield { length: raw.replace("\r", "").length, value: line.slice(label.length + 1) };
  }
}

/** The first Dispatch line: { written, id }, { length } when it is too long, or null. */
function dispatchLine(text, inScript) {
  for (const { length, value } of labelled(text, "Dispatch", inScript)) {
    if (length > MAX_LINE_CHARS) return { length };
    const rest = value.replaceAll("\t", " ");
    if (!rest.startsWith(" ")) continue;
    const at = rest.lastIndexOf(" piece ");
    if (at < 0) continue;
    const written = unquoted(rest.slice(0, at).trim());
    const id = unquoted(rest.slice(at + " piece ".length).trim());
    if (written && PIECE_ID.test(id)) return { written, id };
  }
  return null;
}

/** The non-empty values of the lines `label: value`. */
const valuesOf = (text, label) => [...labelled(text, label)].map((l) => unquoted(l.value.trim())).filter(Boolean);

// --- the judgement ----------------------------------------------------------

const TWO_SLASHES = /^[\\/]{2}/;

// On Windows a path that starts with two slashes names another computer, and the first file call
// on it can offer that computer the user's sign-in, before the harness has judged the call. Only
// the share that the session's own folder is on is in use already. `file` is a resolved path.
function foreignShare(target, cwd) {
  // \\?\C:\x is the long spelling of a path on this computer.
  const local = (p) => p.replace(/^[\\/]{2}\?[\\/](?=[A-Za-z]:)/, "");
  const file = local(target), own = local(path.resolve(cwd));
  if (!TWO_SLASHES.test(file)) return false;
  const root = (p) => path.parse(p).root.toLowerCase();
  // Any other \\?\ and \\.\ is not a share: their root does not tell one computer from another.
  return /^[\\/]{2}[?.]/.test(file) || !TWO_SLASHES.test(own) || root(file) !== root(own);
}
const NOT_OPENED = "is on a network path that this session does not work on, so it is not opened";

// The text that must hold the line: the prompt, or a workflow's script.
function startText(input, cwd) {
  const tool = input.tool_input ?? {};
  if (!isWorkflow(input.tool_name)) return { text: String(tool.prompt ?? "") };
  if (typeof tool.script === "string") return { text: tool.script };
  if (typeof tool.scriptPath !== "string") return { text: "" };
  const script = path.resolve(cwd, tool.scriptPath);
  if (foreignShare(script, cwd)) return { fault: `the workflow script ${slashes(script)} ${NOT_OPENED}. Give a script on this computer that holds this line: // ${LINE_SHAPE}` };
  try {
    return { text: fs.readFileSync(script, "utf8") };
  } catch (e) {
    return { fault: `the workflow script ${slashes(script)} cannot be read (${e.code ?? e.message}). Give a script that holds this line: // ${LINE_SHAPE}` };
  }
}

// A workflow called by name alone: its script is not in the call, so no line can be added.
function namedWorkflow(input) {
  const { name, script, scriptPath } = input.tool_input ?? {};
  return isWorkflow(input.tool_name) && typeof name === "string" && name !== "" && script == null && scriptPath == null ? name : null;
}

// The skill's folder holds examples, never a plan to run. A development
// checkout (it has .git) keeps real plans under docs/, so only the shipped
// examples are refused there.
function inSkillFolder(file) {
  const roots = fs.existsSync(path.join(SKILL_DIR, ".git")) ? ["templates", "examples"].map((d) => path.join(SKILL_DIR, d)) : [SKILL_DIR];
  return roots.some((root) => {
    const rel = path.relative(resolved(root), resolved(file));
    return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${path.sep}`);
  });
}

/** The top folder of the checkout that holds this path (the one with `.git`), or null. */
function checkoutTop(start) {
  for (let dir = resolved(start); ; dir = path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, ".git"))) return dir;
    if (dir === path.dirname(dir)) return null;
  }
}

// A Worktree line counts only when it names a folder in a checkout that is not the
// dispatcher's own: "your own", a path still to be made, or a folder of this
// checkout proves nothing. A worktree can lie inside the checkout it belongs to
// (.claude/worktrees), so the tops are compared and not the paths.
function namesWorktree(text, cwd) {
  const own = checkoutTop(cwd);
  return valuesOf(text, "Worktree").some((p) => {
    if (!path.isAbsolute(p) || foreignShare(path.resolve(p), cwd) || !fs.existsSync(p)) return false;
    const top = checkoutTop(p);
    return top !== null && (own === null || path.relative(own, top) !== "");
  });
}

// Why this start's model, effort and worktree differ from the piece: all at once.
function callFaults(input, piece, repository, cwd) {
  const { model, effort, subagent_type: type, context, isolation, use_worktree: useWorktree, prompt } = input.tool_input ?? {};
  const session = START_SESSION.test(input.tool_name);
  // A fork ignores `model` and carries the dispatcher's whole context.
  if (type === "fork" || context === "fork") {
    const instead = session ? 'Leave context out, or set context: "fresh"' : "Use another subagent_type, such as general-purpose";
    return [`piece ${piece.id} runs on ${piece.class} (${piece.model}), and a fork always runs on this session's own model with its whole context. ${instead}, with model: "${session ? piece.model : piece.class}"`];
  }
  const text = String(prompt ?? "");
  const faults = [];
  const given = String(model ?? "").toLowerCase().replace(/\[1m\]$/, "");
  if (given !== piece.class && given !== String(piece.model).toLowerCase()) {
    // The Agent tool takes an alias; a session takes a full model id.
    const wanted = session ? piece.model : piece.class;
    faults.push(`piece ${piece.id} runs on ${piece.class} (${piece.model}) and the call ${model ? `names model "${model}"` : "names no model"}. Set this in the call: model: "${wanted}"`);
  }
  const efforts = [...(effort ? [String(effort)] : []), ...valuesOf(text, "Effort")];
  const other = efforts.find((e) => e.toLowerCase() !== piece.effort);
  if (!efforts.length) faults.push(`piece ${piece.id} runs at effort ${piece.effort} and the start states no effort. Set effort: "${piece.effort}" in the call, or add this line to the prompt: Effort: ${piece.effort}`);
  else if (other !== undefined) faults.push(`piece ${piece.id} runs at effort ${piece.effort} and the start gives "${other.slice(0, 40)}". Set effort: "${piece.effort}" in the call and in each "Effort:" line`);
  const ownWorktree = session ? useWorktree === true : isolation === "worktree";
  if (repository && piece.writes.length && !ownWorktree && !namesWorktree(text, cwd)) {
    const add = session ? "Set use_worktree: true" : 'Set isolation: "worktree" in the call';
    faults.push(`piece ${piece.id} writes in a repository and this start gives it no worktree of its own; two writers in one checkout share one HEAD. ${add}, or add this line to the prompt: Worktree: <absolute path of a worktree that exists and is not this checkout>`);
  }
  return faults;
}

// Rule 3: the line names a piece that may start now with this call. Returns
// { fault: <what to correct> }, { missing: true }, or { plan: <absolute path> }
// with the piece's id and restarts when the call starts one piece.
function judgeLine(input, checker, cwd) {
  const { text, fault } = startText(input, cwd);
  if (fault) return { fault };
  const workflow = isWorkflow(input.tool_name);
  const line = dispatchLine(text, workflow);
  if (!line) return { missing: true };
  if (line.length) return { fault: `the Dispatch line has ${line.length} characters and the limit is ${MAX_LINE_CHARS} characters. Use this line, on its own: ${LINE_SHAPE}` };
  const { written, id } = line;
  // Forward slashes resolve on Windows and elsewhere.
  const file = path.resolve(cwd, slashes(written));
  const shown = slashes(file);
  if (foreignShare(file, cwd)) return { fault: `the plan ${shown} ${NOT_OPENED}. Write the plan in the project, then use this line: ${LINE_SHAPE}` };
  if (inSkillFolder(file)) return { fault: `the plan ${shown} is inside the skill's own folder, which holds examples. Write the plan of this task in the project (docs/dispatch/YYYY-MM-DD-<slug>.plan.json), then name it in the line` };
  let plan;
  try { plan = checker.readPlan(file); } catch (e) {
    if (isDefect(e)) throw e;
    return { fault: `the plan ${shown} cannot be read: ${e.message}. Write the plan or correct the path, then use this line: ${LINE_SHAPE}` };
  }
  const { errors } = checker.checkPlan(plan, { table: checker.newestTable() });
  if (errors.length) {
    const more = errors.length > SHOWN_FAULTS ? ` (and ${errors.length - SHOWN_FAULTS} more)` : "";
    return { fault: `the plan ${shown} has ${errors.length} fault(s): ${errors.slice(0, SHOWN_FAULTS).join(" | ")}${more}. Correct the plan until node "${CHECKER}" "${shown}" exits 0, then start again with the same line` };
  }
  if (workflow) return { plan: file };

  const piece = plan.pieces.find((p) => p.id === id);
  if (!piece) return { fault: `the plan ${shown} has no piece "${id}". Its pieces: ${plan.pieces.map((p) => p.id).join(", ")}. Use this line: Dispatch: ${written} piece <one of them>` };
  if (piece.state === "done") return { fault: `piece ${id} of ${shown} is already done. Pieces that can start now: ${startable(checker, plan)}. Use this line: Dispatch: ${written} piece <id of one of them>` };
  const stateOf = (need) => plan.pieces.find((p) => p.id === need)?.state;
  const open = piece.needs.filter((need) => stateOf(need) !== "done");
  if (open.length) return { fault: `piece ${id} cannot start: it needs ${open.map((n) => `${n} (state ${stateOf(n)})`).join(", ")}. Start it after each is done and merged and the plan says "done". Pieces that can start now: ${startable(checker, plan)}` };
  const failed = piece.state === "failed" || piece.state === "stopped";
  const spent = piece.restarts >= OPERATOR_AT_RESTARTS || (failed && piece.restarts >= OPERATOR_AT_FAILED_RESTARTS);
  if (spent && !checker.namesApproval(piece.approval)) return { fault: `piece ${id} has restarts ${piece.restarts} and state ${piece.state}: after the second failed restart the operator decides. Ask the operator, and write their answer in the piece's approval in the plan` };
  const faults = callFaults(input, piece, plan.repository === true, cwd);
  return faults.length ? { fault: faults.join(". ") } : { plan: file, id, restarts: piece.restarts };
}

// The operator's exit is named for the operator: the model has no way to use it.
const EXIT = "When the operator asked for this start in another way, the operator can type /session-dispatch off";

function noLine(input, checker, lastPlan) {
  const what = isWorkflow(input.tool_name)
    ? `This session is armed and the workflow script names no plan. Add this line to the script: // ${LINE_SHAPE}`
    : `This session is armed and the prompt names no piece of a plan. Add this line, on its own, to the prompt: ${LINE_SHAPE}`;
  let plan = null;
  if (lastPlan) {
    try { plan = checker.readPlan(lastPlan); } catch { /* the plan of the last start is gone: say how to make one */ }
  }
  // The file can have changed since the start that named it. Its ids go into what the model reads,
  // so they are repeated only when the plan has no fault.
  let ready = null;
  if (plan) {
    try {
      if (!checker.checkPlan(plan, { table: checker.newestTable() }).errors.length) ready = startable(checker, plan);
    } catch (e) {
      if (isDefect(e)) throw e;
    }
  }
  let where = `Write the plan first (docs/dispatch/YYYY-MM-DD-<slug>.plan.json) and check it with: node "${CHECKER}" <plan>`;
  if (ready !== null) where = `The plan this session used last is ${slashes(lastPlan)}; pieces that can start now: ${ready}`;
  else if (plan) where = `The plan this session used last is ${slashes(lastPlan)} and it has faults now. Correct it until node "${CHECKER}" "${slashes(lastPlan)}" exits 0`;
  return `${what}. ${where}. The shape of a plan: ${TEMPLATE}. ${EXIT}`;
}

function allDone(checker, file) {
  try {
    const { pieces } = checker.readPlan(file);
    // A damaged plan is not a finished one.
    return Array.isArray(pieces) && pieces.length > 0 && pieces.every((p) => p?.state === "done");
  } catch (e) {
    if (isDefect(e)) throw e;
    return false;
  }
}

async function loadedChecker(loadChecker) {
  const checker = await loadChecker();
  const lacking = ["readPlan", "checkPlan", "readyPieces", "newestTable", "namesApproval"].filter((n) => typeof checker?.[n] !== "function");
  if (lacking.length) throw new Error(`plan-check.mjs does not export ${lacking.join(", ")}`);
  return checker;
}

/**
 * The decision for one hook event: null (print nothing, the call goes ahead)
 * or the object to print. `store` holds whether this session is armed, the
 * plan it used last and each start (see fileStore); `loadChecker` resolves to
 * the exports of plan-check.mjs and is called only when a plan must be judged.
 */
export async function decide(input, { env, store, loadChecker }) {
  if (String(env.SESSION_DISPATCH_HOOK ?? "").trim().toLowerCase() === "off") return null;
  try {
    const kind = classify(input);
    if (kind === "ignore") return null;
    if (kind === "arm" || kind === "disarm") {
      // A sub-agent neither arms nor disarms the session it runs in.
      if (input.agent_id) return null;
      if (kind === "disarm") store.switchOff();
      // After the operator's "off", only the operator's own command arms again.
      else if (input.hook_event_name === "UserPromptExpansion" || !store.isOff()) store.arm();
      return null;
    }
    const armed = store.load();
    if (!armed || input.agent_id) return null;
    const tool = input.tool_input ?? {};
    if (isAgent(input.tool_name) && READ_ONLY_AGENTS.has(tool.subagent_type)) return null;
    // A card with no brief starts nothing that was not already checked.
    if (START_SESSION.test(input.tool_name) && !tool.prompt && tool.context !== "fork" && (tool.initiation === "offer" || tool.proposal_id)) return null;
    const name = namedWorkflow(input);
    if (name !== null) return notice(`the workflow "${name.slice(0, 80)}" was called by name, so its script is not in the call and no plan line can be asked for; it goes ahead`);

    const checker = await loadedChecker(loadChecker);
    const cwd = input.cwd || process.cwd();
    let verdict = judgeLine(input, checker, cwd);
    if (verdict.plan) {
      const earlier = verdict.id === undefined ? null : store.claim(verdict.plan, verdict.id, verdict.restarts);
      if (earlier === null) {
        store.remember(verdict.plan);
        return null;
      }
      verdict = { fault: `piece ${verdict.id} of ${slashes(verdict.plan)} is already started at restarts ${earlier}, and the plan says ${verdict.restarts}. Do not start a second one while the first can still write. When the first one failed or was stopped, add 1 to the piece's restarts in the plan, then start again` };
    }
    if (armed.plan && allDone(checker, armed.plan)) {
      store.disarm();
      return null;
    }
    return deny(verdict.missing ? noLine(input, checker, armed.plan) : verdict.fault);
  } catch (e) {
    return warning(e);
  }
}

// The record of a start is for one piece of one plan, whatever spelling named the plan.
function pieceKey(plan, id) {
  const file = resolved(plan);
  const same = process.platform === "win32" ? file.toLowerCase() : file;
  return crypto.createHash("sha256").update(`${same}\n${id}`).digest("hex").slice(0, 16);
}

// A read can fail for a moment while another process renames over the file (Windows).
const TRANSIENT = new Set(["EPERM", "EACCES", "EBUSY"]);
const READ_ATTEMPTS = 5;

/** The hook's folder in the temp folder. Linux users share that folder, so each has a folder of its own. */
export const stateDir = (tmp) => path.join(tmp, UID === null ? STATE_DIR : `${STATE_DIR}-${UID}`);

// Whether the state folder is there. Another writer can make it first: as a link, to send a write
// elsewhere, or as its own folder, to give orders to the hook. Such a folder is a fault.
function isOwnFolder(dir) {
  let stat;
  try { stat = fs.lstatSync(dir); } catch (e) {
    if (e.code === "ENOENT") return false;
    throw e;
  }
  let fault = null;
  if (!stat.isDirectory()) fault = "is a link or a file";
  else if (UID !== null && stat.uid !== UID) fault = "belongs to another user";
  if (fault) throw new Error(`the state folder ${slashes(dir)} ${fault}, so it is not used; remove it`);
  if (UID !== null && (stat.mode & 0o077) !== 0) fs.chmodSync(dir, 0o700);
  return true;
}

/**
 * The armed state of one session in the temp folder: <session>.json holds the
 * plan used last, or `off` after the operator ended the rules, and one empty marker <session>.<piece key>.<restarts>.started
 * records each start. A marker is created with the exclusive flag, so starts
 * that run at the same time cannot overwrite each other's record.
 */
export function fileStore(tmp, sessionId) {
  const dir = stateDir(tmp);
  const makeFolder = () => { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); isOwnFolder(dir); };
  const safe = typeof sessionId === "string" && SESSION_ID.test(sessionId);
  const file = safe ? path.join(dir, `${sessionId}.json`) : null;
  const write = (state) => {
    const part = `${file}.tmp-${process.pid}`;
    try {
      fs.writeFileSync(part, JSON.stringify(state));
      fs.renameSync(part, file);
    } finally {
      fs.rmSync(part, { force: true });
    }
  };
  /** The state file as written: null when there is none, {} when it is damaged. */
  const read = () => {
    if (!file || !isOwnFolder(dir)) return null;
    let text;
    for (let attempt = 1; text === undefined; attempt += 1) {
      try { text = fs.readFileSync(file, "utf8"); } catch (e) {
        if (e.code === "ENOENT") return null;
        if (attempt >= READ_ATTEMPTS || !TRANSIENT.has(e.code)) throw e;
      }
    }
    try { return JSON.parse(text) ?? {}; } catch { return {}; }
  };
  const isOff = () => read()?.off === true;
  const load = () => {
    const state = read();
    return state === null || state.off === true ? null : { plan: typeof state.plan === "string" ? state.plan : null };
  };
  const removeOld = () => {
    for (const name of fs.readdirSync(dir)) {
      if (!/(\.json(\.tmp-\d+)?|\.started)$/.test(name)) continue;
      const old = path.join(dir, name);
      try {
        if (Date.now() - fs.statSync(old).mtimeMs > MAX_AGE_MS) fs.rmSync(old, { force: true });
      } catch { /* another session removed it first */ }
    }
  };
  const disarm = () => {
    if (!file || !isOwnFolder(dir)) return;
    fs.rmSync(file, { force: true });
    let names = [];
    try { names = fs.readdirSync(dir); } catch (e) { if (e.code !== "ENOENT") throw e; }
    for (const name of names) {
      if (name.startsWith(`${sessionId}.`) && name.endsWith(".started")) fs.rmSync(path.join(dir, name), { force: true });
    }
  };
  return {
    load,
    isOff,
    disarm,
    /** The operator's "off": it stays until the operator's own command arms the session again. */
    switchOff() {
      if (!file) return;
      disarm();
      makeFolder();
      write({ off: true });
    },
    /** Arming again forgets the last plan and keeps the record of starts. */
    arm() {
      if (!file) throw new Error("the session id is missing or has a character other than letters, digits, - and _, so the session is not armed");
      makeFolder();
      removeOld();
      write({ plan: null });
    },
    remember(plan) {
      const state = load();
      if (!state || state.plan === plan) return;
      // Starts that run together write the same plan; losing one rename loses nothing.
      try { write({ plan }); } catch { /* the start is valid whether or not it is recorded */ }
    },
    /** Records this start and returns null, or returns the restarts of an earlier start that is not lower. */
    claim(plan, id, restarts) {
      const prefix = `${sessionId}.${pieceKey(plan, id)}.`;
      const earlier = fs.readdirSync(dir)
        .filter((n) => n.startsWith(prefix) && n.endsWith(".started"))
        .map((n) => Number(n.slice(prefix.length, -".started".length)));
      const highest = Math.max(-1, ...earlier);
      if (highest >= restarts) return highest;
      try { fs.writeFileSync(path.join(dir, `${prefix}${restarts}.started`), "", { flag: "wx" }); } catch (e) {
        if (e.code !== "EEXIST") throw e;
        return restarts;
      }
      return null;
    },
  };
}

async function main() {
  process.stdin.setEncoding("utf8");
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  let output;
  try {
    const input = JSON.parse(text.replace(/^\uFEFF/, ""));
    if (input === null || typeof input !== "object" || Array.isArray(input)) throw new Error("stdin is not a JSON object");
    output = await decide(input, { env: process.env, store: fileStore(os.tmpdir(), input.session_id), loadChecker: () => import("./plan-check.mjs") });
  } catch (e) {
    output = warning(e);
  }
  if (output) process.stdout.write(`${JSON.stringify(output)}\n`);
}

// A home folder behind a junction would otherwise make the hook do nothing.
if (process.argv[1] && resolved(process.argv[1]) === resolved(fileURLToPath(import.meta.url))) await main();
