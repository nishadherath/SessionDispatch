// The Claude Code hook (scripts/dispatch-hook.mjs). The rules are called in
// process through `decide`, with a store held in memory; the process tests
// run the file with JSON on stdin and the temp folder pointed elsewhere. The
// repository's checker is used when it is present. A tree without it gets a
// stand-in with the same exports, beside a copy of the hook.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { pathToFileURL } from "node:url";
import { ROOT, rm, tmpDir } from "./fixtures/helpers.mjs";

const HOOK = path.join(ROOT, "scripts", "dispatch-hook.mjs");
const REAL_CHECKER = path.join(ROOT, "scripts", "plan-check.mjs");
const { decide } = await import(pathToFileURL(HOOK));

const STAND_IN = `
import fs from "node:fs";
export function readPlan(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { throw new Error("cannot read " + file + ": " + e.message); }
}
export function checkPlan(plan) {
  return { errors: plan.pieces.filter((p) => !p.oracle).map((p) => "piece " + p.id + ": the oracle is empty; name the check that shows it works"), notes: [] };
}
export function readyPieces(plan) {
  const done = new Set(plan.pieces.filter((p) => p.state === "done").map((p) => p.id));
  return plan.pieces.filter((p) => p.state === "todo" && p.needs.every((n) => done.has(n))).map((p) => p.id);
}
export function newestTable() { return {}; }
`;

const scratch = [];
after(() => scratch.forEach(rm));
const temp = (label) => { const d = tmpDir(label); scratch.push(d); return d; };

// A folder with a copy of the hook and, beside it, the given checker text.
function staged(checkerText) {
  const dir = temp("hook-staged");
  fs.copyFileSync(HOOK, path.join(dir, "dispatch-hook.mjs"));
  if (checkerText !== null) fs.writeFileSync(path.join(dir, "plan-check.mjs"), checkerText);
  return path.join(dir, "dispatch-hook.mjs");
}
const WORKING_HOOK = fs.existsSync(REAL_CHECKER) ? HOOK : staged(STAND_IN);
const checker = await import(pathToFileURL(path.join(path.dirname(WORKING_HOOK), "plan-check.mjs")));

// The newest price table gives the model ids, so a new table does not break the fixtures.
const table = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", fs.readdirSync(path.join(ROOT, "pricing")).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().pop()), "utf8"));
const modelOf = (cls) => Object.entries(table.families.anthropic.models).find(([, m]) => m.class === cls)[0];
const SONNET = modelOf("sonnet");

const piece = (id, over = {}) => ({
  id, title: `piece ${id}`, row: 2, class: "sonnet", model: SONNET, effort: "medium", covers: ["R1"], needs: [],
  writes: [`src/${id.toLowerCase()}/**`], uses: [], oracle: `node --test src/${id}.test.mjs`,
  savepoints: ["the failing test", "the oracle passes"], branch: `claude/stage-x-${id.toLowerCase()}`, turns: 30,
  outward: [], approval: null, reason: null, state: "todo", restarts: 0, ...over,
});
const makePlan = (states = {}, over = {}) => ({
  schema: 1, task: "a test task", created: "2026-12-22", repository: true, integration_branch: "claude/stage-x",
  panel: ["testing", "release", "security"].map((field) => ({ field, risk: "the largest risk", split: "the best cut", proof: "the test" })),
  requirements: [{ id: "R1", text: "what the operator asked for" }],
  pieces: [
    piece("P1", { state: states.P1 ?? "done" }),
    piece("P2", { state: states.P2 ?? "todo" }),
    piece("P3", { needs: ["P1", "P2"], state: states.P3 ?? "todo" }),
  ],
  reports: { interval_minutes: 15, timer: true }, ...over,
});
function writePlan(dir, plan, name = "docs/dispatch/2026-12-22-x.plan.json") {
  const file = path.join(dir, ...name.split("/"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(plan, null, 2));
  return file;
}
const slashes = (p) => p.split("\\").join("/");

function memoryStore() {
  let state = null;
  return {
    load: () => state,
    arm: () => { state = { plan: null }; },
    remember: (plan) => { state = { plan }; },
    disarm: () => { state = null; },
  };
}
function session({ armed = true, env = {}, loadChecker = async () => checker, plan = makePlan(), name } = {}) {
  const cwd = temp("hook-repo");
  const file = writePlan(cwd, plan, name);
  const rel = slashes(path.relative(cwd, file));
  const store = memoryStore();
  if (armed) store.arm();
  let loads = 0;
  const deps = { env, store, loadChecker: async () => { loads += 1; return loadChecker(); } };
  const call = (tool_name, tool_input, extra = {}) =>
    decide({ session_id: "s1", cwd, hook_event_name: "PreToolUse", tool_name, tool_input, ...extra }, deps);
  const agent = (prompt, input = {}, extra = {}) => call("Agent", { prompt, subagent_type: "general-purpose", model: "sonnet", ...input }, extra);
  return { cwd, file, rel, store, deps, call, agent, loads: () => loads };
}
const line = (planPath, id = "P2") => `Do the work.\nDispatch: ${planPath} piece ${id}\nReport at the end.`;
const reasonOf = (out) => {
  assert.equal(out?.hookSpecificOutput?.hookEventName, "PreToolUse", JSON.stringify(out));
  assert.equal(out.hookSpecificOutput.permissionDecision, "deny");
  const reason = out.hookSpecificOutput.permissionDecisionReason;
  assert.doesNotMatch(reason, /SESSION_DISPATCH_HOOK/, "the refusal does not tell the model how to switch the hook off");
  return reason;
};
const assertWarning = (out) => {
  assert.equal(out?.hookSpecificOutput, undefined, JSON.stringify(out));
  assert.match(out.systemMessage, /session-dispatch hook/);
};

test("a session that is not armed passes each start and never loads the checker", async () => {
  const s = session({ armed: false });
  assert.equal(await s.agent("no plan line here"), null);
  assert.equal(await s.call("Workflow", { script: "phase('x')" }), null);
  assert.equal(await s.call("mcp__ccd_session__start_session", { prompt: "go", initiation: "user_asked" }), null);
  assert.equal(s.loads(), 0);
});

test("a typed /session-dispatch arms the session, another command does not", async () => {
  for (const [command_name, armed] of [["session-dispatch", true], ["a-plugin:session-dispatch", true], ["code-review", false], ["session-dispatch-notes", false]]) {
    const s = session({ armed: false });
    assert.equal(await decide({ session_id: "s1", hook_event_name: "UserPromptExpansion", command_name }, s.deps), null);
    assert.equal(Boolean(s.store.load()), armed, command_name);
  }
});

test("a Skill call with this skill arms the session, another skill does not", async () => {
  for (const [skill, armed] of [["session-dispatch", true], ["a-plugin:session-dispatch", true], ["dataviz", false]]) {
    const s = session({ armed: false });
    assert.equal(await s.call("Skill", { skill }), null);
    assert.equal(Boolean(s.store.load()), armed, skill);
  }
});

test("a Skill call inside a sub-agent does not wipe the dispatcher's plan", async () => {
  const s = session();
  s.store.remember("kept.plan.json");
  assert.equal(await s.call("Skill", { skill: "session-dispatch" }, { agent_id: "a1" }), null);
  assert.equal(s.store.load().plan, "kept.plan.json");
});

test("agent types that only read pass without a line", async () => {
  const s = session();
  for (const subagent_type of ["Explore", "Plan", "claude-code-guide", "web-fetch", "statusline-setup"]) {
    assert.equal(await s.call("Agent", { prompt: "look", subagent_type }), null, subagent_type);
  }
  assert.equal(s.loads(), 0);
  reasonOf(await s.call("Agent", { prompt: "look", subagent_type: "general-purpose" }));
});

test("a start from inside a sub-agent passes", async () => {
  const s = session();
  assert.equal(await s.agent("a helper", {}, { agent_id: "a1", agent_type: "general-purpose" }), null);
});

test("an armed start without the line is refused with the line to add", async () => {
  const s = session();
  for (const tool of ["Agent", "Task"]) {
    const reason = reasonOf(await s.call(tool, { prompt: "do it", model: "sonnet" }));
    assert.match(reason, /Dispatch: <path of the plan> piece <id>/);
  }
  const card = reasonOf(await s.call("mcp__ccd_session__start_session", { prompt: "do it", initiation: "user_asked", model: SONNET }));
  assert.match(card, /Dispatch: <path of the plan> piece <id>/);
});

test("a valid line passes: relative, absolute, with spaces, with backslashes and in backticks", async () => {
  const s = session({ name: "docs/my plans/2026-12-22 x.plan.json" });
  const forms = [s.rel, s.file, slashes(s.file), s.rel.split("/").join("\\"), `\`${s.rel}\``, `"${s.file}"`];
  for (const form of forms) assert.equal(await s.agent(line(form)), null, form);
  assert.equal(path.resolve(s.store.load().plan), path.resolve(s.file));
  assert.equal(await s.agent(`Dispatch: ${s.rel} piece \`P2\`\r\n`), null);
});

test("a plan that cannot be read is refused with its resolved path", async () => {
  const s = session();
  const reason = reasonOf(await s.agent(line("docs/dispatch/none.plan.json")));
  assert.ok(reason.includes(slashes(path.join(s.cwd, "docs", "dispatch", "none.plan.json"))), reason);
  assert.match(reason, /cannot be read/);
  assert.match(reason, /Dispatch: <path of the plan> piece <id>/);
});

test("a plan that fails the checker is refused with the fault and the command", async () => {
  const plan = makePlan();
  plan.pieces[1].oracle = "";
  const s = session({ plan });
  const reason = reasonOf(await s.agent(line(s.rel)));
  assert.match(reason, /oracle/);
  assert.match(reason, /plan-check\.mjs/);
});

test("a piece that the plan lacks, or that is done, is refused", async () => {
  const s = session();
  const unknown = reasonOf(await s.agent(line(s.rel, "P9")));
  assert.match(unknown, /no piece "P9"/);
  assert.match(unknown, /P1, P2, P3/);
  const done = reasonOf(await s.agent(line(s.rel, "P1")));
  assert.match(done, /P1 .*already done/);
  assert.match(done, /can start now: P2/);
});

test("a piece whose needs are not done is refused and names them", async () => {
  const s = session();
  const reason = reasonOf(await s.agent(line(s.rel, "P3")));
  assert.match(reason, /P3 cannot start/);
  assert.match(reason, /P2 \(state todo\)/);
  assert.doesNotMatch(reason, /P1 \(/);
});

test("the model agrees as an alias or as the full id, and as nothing else", async () => {
  const s = session();
  for (const model of ["sonnet", SONNET, "SONNET", `${SONNET}[1m]`]) assert.equal(await s.agent(line(s.rel), { model }), null, model);
  for (const model of ["opus", modelOf("opus")]) {
    const reason = reasonOf(await s.agent(line(s.rel), { model }));
    assert.ok(reason.includes(`names model "${model}"`), reason);
    assert.match(reason, /model: "sonnet"/);
  }
  const none = reasonOf(await s.call("Agent", { prompt: line(s.rel) }));
  assert.match(none, /names no model/);
  assert.match(none, /model: "sonnet"/);
});

test("the effort may be left out and must agree when it is given", async () => {
  const s = session();
  assert.equal(await s.agent(line(s.rel)), null);
  assert.equal(await s.agent(line(s.rel), { effort: "medium" }), null);
  const reason = reasonOf(await s.agent(line(s.rel), { effort: "high" }));
  assert.match(reason, /effort: "medium"/);
});

test("a fault in the model and in the effort is reported at one time", async () => {
  const s = session();
  const reason = reasonOf(await s.agent(line(s.rel), { model: "opus", effort: "max" }));
  assert.match(reason, /model: "sonnet"/);
  assert.match(reason, /effort: "medium"/);
});

test("a start_session call passes with a card only, and is checked when it has a prompt", async () => {
  const s = session();
  const tool = "mcp__ccd_session__start_session";
  assert.equal(await s.call(tool, { title: "t", initiation: "offer" }), null);
  assert.equal(await s.call(tool, { proposal_id: "task_1" }), null);
  assert.equal(await s.call(tool, { title: "t", initiation: "user_asked", prompt: line(s.rel), model: SONNET }), null);
  const reason = reasonOf(await s.call(tool, { title: "t", initiation: "user_asked", prompt: line(s.rel) }));
  assert.ok(reason.includes(`model: "${SONNET}"`), reason);
  reasonOf(await s.call(tool, { title: "t", initiation: "own_initiative", prompt: "no line" }));
  // A brief is judged even when it comes with an offer or a proposal id.
  reasonOf(await s.call(tool, { proposal_id: "task_1", prompt: "no line", model: SONNET }));
  reasonOf(await s.call(tool, { title: "t", initiation: "offer", prompt: "no line" }));
});

test("a Workflow script needs the line, and only the plan is checked", async () => {
  const s = session();
  const reason = reasonOf(await s.call("Workflow", { script: "phase('x')\n" }));
  assert.match(reason, /\/\/ Dispatch: <path of the plan> piece <id>/);
  assert.equal(await s.call("Workflow", { script: `export const meta = {}\n// Dispatch: ${s.rel} piece P1\n` }), null);
  fs.writeFileSync(path.join(s.cwd, "flow.js"), `// Dispatch: ${s.rel} piece P3\n`);
  assert.equal(await s.call("Workflow", { scriptPath: "flow.js" }), null);
  reasonOf(await s.call("Workflow", { name: "saved-workflow" }));
  reasonOf(await s.call("Workflow", { scriptPath: "missing.js" }));
  const bad = makePlan();
  bad.pieces[0].oracle = "";
  writePlan(s.cwd, bad, "bad.plan.json");
  assert.match(reasonOf(await s.call("Workflow", { script: "// Dispatch: bad.plan.json piece P2\n" })), /oracle/);
});

test("when each piece of the last plan is done the next start passes and the session is disarmed", async () => {
  const s = session();
  assert.equal(await s.agent(line(s.rel)), null);
  reasonOf(await s.agent("no line while pieces are open"));
  writePlan(s.cwd, makePlan({ P1: "done", P2: "done", P3: "done" }));
  assert.equal(await s.agent("no line after the plan is done"), null);
  assert.equal(s.store.load(), null);
});

test("a refusal after a passed start names the plan and the pieces that can start", async () => {
  const s = session();
  assert.equal(await s.agent(line(s.rel)), null);
  const reason = reasonOf(await s.agent("no line"));
  assert.ok(reason.includes(slashes(s.file)), reason);
  assert.match(reason, /can start now: P2/);
});

test("arming again forgets the last plan, so a finished plan does not disarm the new run", async () => {
  const s = session();
  assert.equal(await s.agent(line(s.rel)), null);
  writePlan(s.cwd, makePlan({ P1: "done", P2: "done", P3: "done" }));
  assert.equal(await s.call("Skill", { skill: "session-dispatch" }), null);
  reasonOf(await s.agent("the next task, no line"));
});

test("a checker that throws or cannot load lets the call pass with a warning", async () => {
  const broken = [
    async () => ({ ...checker, readPlan: checker.readPlan, checkPlan: () => { throw new Error("boom"); }, readyPieces: checker.readyPieces, newestTable: checker.newestTable }),
    async () => ({ readPlan: () => { throw new TypeError("x is not a function"); }, checkPlan: checker.checkPlan, readyPieces: checker.readyPieces, newestTable: checker.newestTable }),
    async () => ({ readPlan: checker.readPlan, checkPlan: checker.checkPlan, readyPieces: checker.readyPieces, newestTable: () => { throw new Error("no price table"); } }),
    async () => ({}),
    async () => { throw new Error("Cannot find module"); },
  ];
  for (const loadChecker of broken) {
    const s = session({ loadChecker });
    assertWarning(await s.agent(line(s.rel)));
    assert.ok(s.store.load(), "a fault does not disarm");
  }
});

test("SESSION_DISPATCH_HOOK=off switches the hook off", async () => {
  const s = session({ env: { SESSION_DISPATCH_HOOK: "off" } });
  assert.equal(await s.agent("no line"), null);
  const t = session({ armed: false, env: { SESSION_DISPATCH_HOOK: "off" } });
  assert.equal(await t.call("Skill", { skill: "session-dispatch" }), null);
  assert.equal(t.store.load(), null);
});

test("an event or a tool that the hook does not act on passes", async () => {
  const s = session();
  assert.equal(await s.call("Bash", { command: "ls" }), null);
  assert.equal(await decide({ session_id: "s1", hook_event_name: "Stop" }, s.deps), null);
  assert.equal(s.loads(), 0);
});

// --- the process ----------------------------------------------------------

function world(hook = WORKING_HOOK) {
  const tmp = temp("hook-tmp");
  const cwd = temp("hook-repo");
  const file = writePlan(cwd, makePlan());
  const send = (input, env = {}) => {
    const r = spawnSync(process.execPath, [hook], {
      encoding: "utf8", input: typeof input === "string" ? input : JSON.stringify(input),
      env: { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp, SESSION_DISPATCH_HOOK: "", ...env },
    });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
    return r.stdout.trim() ? JSON.parse(r.stdout) : null;
  };
  const stateDir = path.join(tmp, "session-dispatch-hook");
  const arm = (id = "abc-123_X") => send({ session_id: id, cwd, hook_event_name: "UserPromptExpansion", command_name: "session-dispatch" });
  const agent = (prompt, id = "abc-123_X") => send({ session_id: id, cwd, hook_event_name: "PreToolUse", tool_name: "Agent", tool_input: { prompt, model: "sonnet" } });
  return { tmp, cwd, file, rel: slashes(path.relative(cwd, file)), send, stateDir, arm, agent };
}

test("process: arm, refuse without a line, pass with a valid line", () => {
  const w = world();
  assert.equal(w.agent("no line"), null, "not armed yet");
  assert.equal(w.arm(), null);
  assert.ok(fs.existsSync(path.join(w.stateDir, "abc-123_X.json")));
  reasonOf(w.agent("no line"));
  assert.equal(w.agent(line(w.rel)), null);
  assert.equal(w.agent("no line", "another-session"), null);
});

test("process: arming again forgets the plan of the run before", () => {
  const w = world();
  w.arm();
  assert.equal(w.agent(line(w.rel)), null);
  writePlan(w.cwd, makePlan({ P1: "done", P2: "done", P3: "done" }));
  w.arm();
  reasonOf(w.agent("the next task, no line"));
});

test("process: a session that is not armed returns before the checker is imported", () => {
  const w = world(staged(null));
  assert.equal(w.agent("no line"), null);
});

test("process: a missing, unparsable or throwing checker fails open with a warning", () => {
  const checkers = [
    null,
    "export const = ;",
    "export function readPlan() { return { pieces: [] }; }\nexport function checkPlan() { throw new Error('boom'); }\nexport function readyPieces() { return []; }\nexport function newestTable() { return {}; }\n",
  ];
  for (const text of checkers) {
    const w = world(staged(text));
    assert.equal(w.arm(), null);
    assertWarning(w.agent(line(w.rel)));
  }
});

test("process: stdin that is not a JSON object passes with a warning", () => {
  const w = world();
  for (const text of ["{ not json", "", "[1,2]", "null"]) assertWarning(w.send(text));
  assert.equal(w.send("\uFEFF" + JSON.stringify({ session_id: "s", hook_event_name: "Stop" })), null);
});

test("process: a session id that is not safe makes no file", () => {
  const w = world();
  for (const id of ["../../escape", "a/b", "a.b", "", undefined]) {
    assertWarning(w.send({ session_id: id, hook_event_name: "UserPromptExpansion", command_name: "session-dispatch" }));
    assert.equal(w.send({ session_id: id, hook_event_name: "PreToolUse", tool_name: "Agent", tool_input: { prompt: "x" } }), null);
  }
  assert.deepEqual(fs.readdirSync(w.tmp), []);
});

test("process: arming removes files older than 7 days and keeps newer ones", () => {
  const w = world();
  fs.mkdirSync(w.stateDir, { recursive: true });
  const age = (name, days) => {
    const file = path.join(w.stateDir, name);
    fs.writeFileSync(file, "{}");
    const then = new Date(Date.now() - days * 86_400_000);
    fs.utimesSync(file, then, then);
    return file;
  };
  const old = age("old.json", 8);
  const stray = age("old.json.tmp-123", 8);
  const recent = age("recent.json", 6);
  const other = age("keep.txt", 30);
  w.arm();
  assert.deepEqual([old, stray, recent, other].map((f) => fs.existsSync(f)), [false, false, true, true]);
});

test("process: SESSION_DISPATCH_HOOK=off prints nothing", () => {
  const w = world();
  w.arm();
  assert.equal(w.send({ session_id: "abc-123_X", cwd: w.cwd, hook_event_name: "PreToolUse", tool_name: "Agent", tool_input: { prompt: "x" } }, { SESSION_DISPATCH_HOOK: "off" }), null);
});

test("a fork is refused, because it runs on the dispatcher's model whatever the call names", async () => {
  const s = session();
  const reason = reasonOf(await s.agent(line(s.rel), { subagent_type: "fork" }));
  assert.match(reason, /P2 .*fork/);
  assert.match(reason, /general-purpose/);
  assert.equal(await s.agent(line(s.rel)), null, "the same call on a general-purpose agent passes");
});
