#!/usr/bin/env node
// The Claude Code hook of the session-dispatch skill. It reads one JSON
// object from stdin and prints at most one JSON decision. A session is armed
// by /session-dispatch or by a Skill call with this skill; in an armed
// session a start (Agent, Task, Workflow, start_session) passes only when it
// names a piece of a plan that plan-check.mjs accepts. Every rule that reads
// a plan belongs to plan-check.mjs. A fault inside the hook lets the call
// pass with a warning. SESSION_DISPATCH_HOOK=off switches it off.
// Standard library only, Node 20 or later. Installed by
// `node scripts/install.mjs --hook claude`.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = "session-dispatch";
const STATE_DIR = "session-dispatch-hook";
const MAX_AGE_MS = 7 * 86_400_000;
const SESSION_ID = /^[A-Za-z0-9_-]+$/;
const READ_ONLY_AGENTS = new Set(["Explore", "Plan", "claude-code-guide", "web-fetch", "statusline-setup"]);
const START_SESSION = /(^|__)start_session$/;
const SHOWN_FAULTS = 5;
const LINE_SHAPE = "Dispatch: <path of the plan> piece <id>";
const CHECKER = path.join(path.dirname(fileURLToPath(import.meta.url)), "plan-check.mjs").split("\\").join("/");

// The line, on its own, in a prompt. A workflow script may hold it in a comment.
const dispatchLine = (lead) => new RegExp(`^[ \\t]*${lead}Dispatch:[ \\t]+(.+?)[ \\t]+piece[ \\t]+\`?([A-Za-z0-9_-]+)\`?[ \\t]*\\r?$`, "m");
const PROMPT_LINE = dispatchLine("");
const SCRIPT_LINE = dispatchLine("(?:(?://|/\\*|\\*)[ \\t]*)?");

const slashes = (p) => p.split("\\").join("/");
const isThisSkill = (name) => typeof name === "string" && (name === SKILL || name.endsWith(`:${SKILL}`));
const isWorkflow = (tool) => tool === "Workflow";
const isStart = (tool) => tool === "Agent" || tool === "Task" || isWorkflow(tool) || START_SESSION.test(tool ?? "");

function classify(input) {
  if (input.hook_event_name === "UserPromptExpansion") return isThisSkill(input.command_name) ? "arm" : "ignore";
  if (input.hook_event_name !== "PreToolUse") return "ignore";
  if (input.tool_name === "Skill") return isThisSkill(input.tool_input?.skill) ? "arm" : "ignore";
  return isStart(input.tool_name) ? "start" : "ignore";
}

const warning = (error) => ({ systemMessage: `session-dispatch hook: not applied to this call, which goes ahead (${error?.message ?? error})` });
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

// The text that must hold the line: the prompt, or a workflow's script.
function startText(input, cwd) {
  const tool = input.tool_input ?? {};
  if (!isWorkflow(input.tool_name)) return { text: String(tool.prompt ?? "") };
  if (typeof tool.script === "string") return { text: tool.script };
  if (typeof tool.scriptPath !== "string") return { text: "" };
  try {
    return { text: fs.readFileSync(path.resolve(cwd, tool.scriptPath), "utf8") };
  } catch (e) {
    return { fault: `the workflow script ${slashes(path.resolve(cwd, tool.scriptPath))} cannot be read (${e.code ?? e.message}). Give a script that holds this line: // ${LINE_SHAPE}` };
  }
}

// The faults of the call against its piece: model and effort, both at once.
function callFaults(input, piece) {
  const { model, effort, subagent_type: type } = input.tool_input ?? {};
  // A fork ignores `model` and carries the dispatcher's whole context.
  if (type === "fork") return [`piece ${piece.id} runs on ${piece.class} (${piece.model}), and a fork always runs on this session's own model with its whole context. Use another subagent_type, such as general-purpose, with model: "${piece.class}"`];
  const faults = [];
  const given = String(model ?? "").toLowerCase().replace(/\[1m\]$/, "");
  if (given !== piece.class && given !== String(piece.model).toLowerCase()) {
    // The Agent tool takes an alias; a session takes a full model id.
    const wanted = START_SESSION.test(input.tool_name) ? piece.model : piece.class;
    faults.push(`piece ${piece.id} runs on ${piece.class} (${piece.model}) and the call ${model ? `names model "${model}"` : "names no model"}. Set this in the call: model: "${wanted}"`);
  }
  if (effort && effort !== piece.effort) faults.push(`piece ${piece.id} runs at effort ${piece.effort} and the call gives "${effort}". Set effort: "${piece.effort}", or leave effort out`);
  return faults;
}

// Rule 3: the line names a piece that may start now with this call.
// Returns { plan: <absolute path> } or { fault: <what to correct> }.
function judgeLine(input, checker, cwd) {
  const { text, fault } = startText(input, cwd);
  if (fault) return { fault };
  const workflow = isWorkflow(input.tool_name);
  const match = text.match(workflow ? SCRIPT_LINE : PROMPT_LINE);
  if (!match) return { missing: true };
  const written = match[1].replace(/^[`"']+|[`"']+$/g, "");
  // Forward slashes resolve on Windows and elsewhere.
  const file = path.resolve(cwd, slashes(written));
  const shown = slashes(file);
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

  const id = match[2];
  const piece = plan.pieces.find((p) => p.id === id);
  if (!piece) return { fault: `the plan ${shown} has no piece "${id}". Its pieces: ${plan.pieces.map((p) => p.id).join(", ")}. Use this line: Dispatch: ${written} piece <one of them>` };
  if (piece.state === "done") return { fault: `piece ${id} of ${shown} is already done. Pieces that can start now: ${startable(checker, plan)}. Use this line: Dispatch: ${written} piece <id of one of them>` };
  const stateOf = (need) => plan.pieces.find((p) => p.id === need)?.state;
  const open = piece.needs.filter((need) => stateOf(need) !== "done");
  if (open.length) return { fault: `piece ${id} cannot start: it needs ${open.map((n) => `${n} (state ${stateOf(n)})`).join(", ")}. Start it after each is done and merged and the plan says "done". Pieces that can start now: ${startable(checker, plan)}` };
  const faults = callFaults(input, piece);
  return faults.length ? { fault: faults.join(". ") } : { plan: file };
}

function noLine(input, checker, lastPlan) {
  const workflow = isWorkflow(input.tool_name);
  const what = workflow
    ? `This session is armed and the workflow script names no plan. Add this line to the script: // ${LINE_SHAPE}`
    : `This session is armed and the prompt names no piece of a plan. Add this line, on its own, to the prompt: ${LINE_SHAPE}`;
  let plan = null;
  if (lastPlan) {
    try { plan = checker.readPlan(lastPlan); } catch { /* the plan of the last start is gone: say how to make one */ }
  }
  return plan
    ? `${what}. The plan this session used last is ${slashes(lastPlan)}; pieces that can start now: ${startable(checker, plan)}`
    : `${what}. Write the plan first (docs/dispatch/YYYY-MM-DD-<slug>.plan.json) and check it with: node "${CHECKER}" <plan>`;
}

function allDone(checker, file) {
  try {
    const { pieces } = checker.readPlan(file);
    return pieces.length > 0 && pieces.every((p) => p.state === "done");
  } catch (e) {
    if (isDefect(e)) throw e;
    return false;
  }
}

async function loadedChecker(loadChecker) {
  const checker = await loadChecker();
  const lacking = ["readPlan", "checkPlan", "readyPieces", "newestTable"].filter((n) => typeof checker?.[n] !== "function");
  if (lacking.length) throw new Error(`plan-check.mjs does not export ${lacking.join(", ")}`);
  return checker;
}

/**
 * The decision for one hook event: null (print nothing, the call goes ahead)
 * or the object to print. `store` holds whether this session is armed and the
 * plan it used last; `loadChecker` resolves to the exports of plan-check.mjs
 * and is called only when a plan must be judged.
 */
export async function decide(input, { env, store, loadChecker }) {
  if (String(env.SESSION_DISPATCH_HOOK ?? "").trim().toLowerCase() === "off") return null;
  try {
    const kind = classify(input);
    if (kind === "ignore") return null;
    if (kind === "arm") {
      // A piece that runs the skill must not wipe what its dispatcher recorded.
      if (!input.agent_id || !store.load()) store.arm();
      return null;
    }
    const armed = store.load();
    if (!armed || input.agent_id) return null;
    const tool = input.tool_input ?? {};
    if (READ_ONLY_AGENTS.has(tool.subagent_type)) return null;
    // A card with no brief starts nothing that was not already checked.
    if (START_SESSION.test(input.tool_name) && !tool.prompt && (tool.initiation === "offer" || tool.proposal_id)) return null;

    const checker = await loadedChecker(loadChecker);
    const cwd = input.cwd || process.cwd();
    const verdict = judgeLine(input, checker, cwd);
    if (verdict.plan) {
      store.remember(verdict.plan);
      return null;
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

// One small file for each armed session, in the temp folder.
function fileStore(tmp, sessionId) {
  const dir = path.join(tmp, STATE_DIR);
  const file = typeof sessionId === "string" && SESSION_ID.test(sessionId) ? path.join(dir, `${sessionId}.json`) : null;
  const write = (state) => {
    const part = `${file}.tmp-${process.pid}`;
    try {
      fs.writeFileSync(part, JSON.stringify(state));
      fs.renameSync(part, file);
    } finally {
      fs.rmSync(part, { force: true });
    }
  };
  const load = () => {
    if (!file) return null;
    let text;
    try { text = fs.readFileSync(file, "utf8"); } catch (e) {
      if (e.code === "ENOENT") return null;
      throw e;
    }
    try {
      const { plan } = JSON.parse(text);
      return { plan: typeof plan === "string" ? plan : null };
    } catch {
      return { plan: null };
    }
  };
  const removeOld = () => {
    for (const name of fs.readdirSync(dir)) {
      if (!/\.json(\.tmp-\d+)?$/.test(name)) continue;
      const old = path.join(dir, name);
      try {
        if (Date.now() - fs.statSync(old).mtimeMs > MAX_AGE_MS) fs.rmSync(old, { force: true });
      } catch { /* another session removed it first */ }
    }
  };
  return {
    load,
    arm() {
      if (!file) throw new Error("the session id is missing or has a character other than letters, digits, - and _, so the session is not armed");
      fs.mkdirSync(dir, { recursive: true });
      removeOld();
      write({ plan: null });
    },
    remember(plan) {
      if (load()?.plan === plan) return;
      // Starts that run together write the same plan; losing one rename loses nothing.
      try { write({ plan }); } catch { /* the start is valid whether or not it is recorded */ }
    },
    disarm() { fs.rmSync(file, { force: true }); },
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

// Node resolves links for the main module, so compare resolved paths: a home
// folder behind a junction would otherwise make the hook do nothing.
const resolved = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
if (process.argv[1] && resolved(process.argv[1]) === resolved(fileURLToPath(import.meta.url))) await main();
