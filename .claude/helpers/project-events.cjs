#!/usr/bin/env node
// Claude Code event hooks of this project (Stage Q2), wired in .claude/settings.json:
//   SessionStart (compact), PostModelSwitch, PreCompact: add a short reminder.
//   PreToolUse (Bash, PowerShell): before a `git commit` in this repository, require TZ=UTC
//   (AGENTS.md non-negotiable 9) and run that tree's scripts/check.mjs; deny on exit 1.
// The commit check is a safety net, not a security boundary: it reads the command text, so a git
// alias or a commit inside a script file passes it. It never answers "allow", because that would
// skip the permission prompt. It writes nothing, and it always exits 0: when it cannot do its job
// it says so and the action goes ahead.
"use strict";
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = process.env.CLAUDE_PROJECT_DIR || path.resolve(__dirname, "..", "..");
const GATE_MS = 100000; // below the 120 s hook timeout in settings.json

// Words that may stand in front of a command without changing which command it is.
const PREFIXES = new Set(["then", "do", "else", "elif", "if", "while", "until", "!", "time", "command", "exec", "nohup", "env", "winpty"]);

// Project text goes into the model's context: no control or invisible characters, at most 200.
const clean = (value) => [...String(value).replace(/\s+/g, " ").replace(/[\p{C}\p{Default_Ignorable_Code_Point}]/gu, "")].slice(0, 200).join("");

// Text that is data, not commands: bash heredoc bodies and PowerShell here-strings.
function dropData(text, ps) {
  if (ps) return text.replace(/@(['"])[ \t]*\r?\n[\s\S]*?\r?\n\1@/g, "''");
  const kept = [];
  const ends = [];
  for (const line of text.split("\n")) {
    if (ends.length) {
      if (line.trim() === ends[0]) ends.shift();
      continue;
    }
    kept.push(line);
    for (const m of line.matchAll(/(?<!<)<<(?!<)-?\s*\\?(['"]?)(?!\d)([^\s'"<>|&;()]+)\1/g)) ends.push(m[2]);
  }
  return kept.join("\n");
}

// Splits a command line into simple commands (arrays of words) and the marks "(" and ")".
function split(text, ps) {
  const escape = ps ? "`" : "\\";
  const parts = [];
  let words = [];
  let word = null;
  let quote = null;
  const endWord = () => { if (word !== null) words.push(word); word = null; };
  const endCommand = () => { endWord(); if (words.length) parts.push(words); words = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === escape && quote === '"' && i + 1 < text.length) {
        const next = text[++i];
        if (next !== "\n") word += ps || '"\\$`'.includes(next) ? next : c + next;
      } else word += c;
    } else if (c === "'" || c === '"') { quote = c; word ??= ""; }
    else if (c === escape) {
      const next = text[++i] ?? "";
      if (next !== "\n" && next !== "\r") word = (word ?? "") + next;
    } else if (c === "#" && word === null) {
      while (i + 1 < text.length && text[i + 1] !== "\n") i++;
    } else if (ps && c === "<" && text[i + 1] === "#") {
      const end = text.indexOf("#>", i + 2);
      i = end < 0 ? text.length : end + 1;
      endWord();
    } else if (c === " " || c === "\t" || c === "\r") endWord();
    else if (c === "$" && text[i + 1] === "{") {
      const end = text.indexOf("}", i);
      const stop = end < 0 ? text.length - 1 : end;
      word = (word ?? "") + text.slice(i, stop + 1);
      i = stop;
    } else if (c === "(" || c === ")") { endCommand(); parts.push(c); }
    else if (";\n|&{}".includes(c)) endCommand();
    else word = (word ?? "") + c;
  }
  endCommand();
  return parts;
}

// The directory `target` names, seen from `base`; null when the text alone cannot tell.
function resolveDir(base, target) {
  if (target === "$(git rev-parse --show-toplevel)") return base; // same tree
  if (target === undefined || target === "-" || /[$%`*?]/.test(target)) return null;
  let t = target;
  if (t === "~" || /^~[\\/]/.test(t)) t = os.homedir() + t.slice(1);
  if (process.platform === "win32") t = t.replace(/^\/([A-Za-z])(?=\/|$)/, "$1:/"); // Git Bash drive
  if (path.isAbsolute(t)) return path.resolve(t);
  return base === null ? null : path.resolve(base, t);
}

// Every `git commit` in the command, with the directory it runs in and the TZ it runs with.
function findCommits(command, ps, state, depth = 0) {
  const found = [];
  const scopes = [];
  const dirs = [];
  let shellTz; // a bash variable that is set but not exported
  const parts = split(dropData(command, ps), ps);
  // PowerShell parentheses and braces do not scope the environment or the location; bash "(" does.
  for (const part of parts) {
    if (part === "(") { if (!ps) scopes.push({ ...state }); continue; }
    if (part === ")") { if (!ps && scopes.length) state = scopes.pop(); continue; }
    const words = [...part];
    const inline = {};
    for (;;) {
      const assign = ps ? null : /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(words[0] ?? "");
      if (assign) { inline[assign[1]] = assign[2]; words.shift(); }
      else if (PREFIXES.has(words[0])) {
        words.shift();
        while (words[0]?.startsWith("-")) words.shift();
      } else break;
    }
    if (words.length === 0) {
      if ("TZ" in inline) {
        shellTz = inline.TZ;
        if (state.tz !== undefined) state.tz = inline.TZ;
      }
      continue;
    }
    const name = words[0].split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/, "");
    const args = words.slice(1);

    const psTz = ps ? /^\$\{?env:TZ\}?\s*=\s*([\s\S]*)$/i.exec(words.join(" ")) : null;
    if (psTz) state.tz = psTz[1];
    else if (ps && ["remove-item", "ri", "rm", "del"].includes(name) && args.some((a) => /^env:\\?TZ$/i.test(a))) state.tz = undefined;
    else if (name === "export" || ((name === "declare" || name === "typeset") && args.includes("-x"))) {
      for (const a of args) {
        if (a.startsWith("TZ=")) state.tz = args.includes("-n") ? undefined : a.slice(3);
        else if (a === "TZ") state.tz = args.includes("-n") ? undefined : (shellTz ?? state.tz);
      }
    } else if (name === "unset" && args.includes("TZ")) { state.tz = undefined; shellTz = undefined; }
    else if (["cd", "chdir", "pushd", "set-location", "sl", "push-location"].includes(name)) {
      if (name === "pushd" || name === "push-location") dirs.push(state.dir);
      state.dir = resolveDir(state.dir, args.find((a) => !a.startsWith("-") || a === "-"));
    } else if (name === "popd" || name === "pop-location") state.dir = dirs.length ? dirs.pop() : null;
    else if (["bash", "sh", "pwsh", "powershell"].includes(name) && depth < 2) {
      const at = args.findIndex((a) => /^-(l?c|command)$/i.test(a));
      if (at >= 0 && args[at + 1] !== undefined) {
        const inner = name === "pwsh" || name === "powershell";
        found.push(...findCommits(args[at + 1], inner, { dir: state.dir, tz: inline.TZ ?? state.tz }, depth + 1));
      }
    } else if (name === "git") {
      let dir = state.dir;
      let workTree;
      let i = 0;
      for (; i < args.length && args[i].startsWith("-"); i++) {
        const option = args[i];
        if (option === "-C") dir = resolveDir(dir, args[++i]);
        else if (option === "--work-tree") workTree = args[++i];
        else if (option.startsWith("--work-tree=")) workTree = option.slice("--work-tree=".length);
        else if (["-c", "--git-dir", "--namespace", "--config-env"].includes(option)) i++;
      }
      if (args[i] !== "commit" || args.slice(i + 1).some((a) => a === "--dry-run" || a === "--help" || a === "-h")) continue;
      found.push({ dir: workTree === undefined ? dir : resolveDir(dir, workTree), tz: inline.TZ ?? state.tz });
    }
  }
  return found;
}

// The working tree that holds `dir` and the repository it belongs to; null outside a work tree.
function treeOf(dir) {
  const r = spawnSync("git", ["-C", dir, "rev-parse", "--show-toplevel", "--git-common-dir"], { encoding: "utf8", timeout: 10000 });
  if (r.error) throw r.error;
  if (r.status !== 0) return null;
  const [top, common] = r.stdout.split(/\r?\n/);
  const real = fs.realpathSync.native(path.resolve(dir, common));
  return { top: path.resolve(top), repo: process.platform === "win32" ? real.toLowerCase() : real };
}

const tzAdvice = (ps) => ps
  ? "In the same command, set $env:TZ = 'UTC' before git commit."
  : "Run it as: TZ=UTC git commit ... (or export TZ=UTC earlier in the same command).";

// The gate of one tree: null when it passes, else { deny } or { note }.
function gate(top) {
  const script = path.join(top, "scripts", "check.mjs");
  const where = clean(top);
  if (!fs.existsSync(script)) return { note: `${where} has no scripts/check.mjs, so node scripts/check.mjs did not run before this commit.` };
  const r = spawnSync(process.execPath, [script], { cwd: top, encoding: "utf8", timeout: GATE_MS, maxBuffer: 16 * 1024 * 1024 });
  if (r.status === 0 || r.status === 2) return null; // 2: only the price table is stale
  if (r.status === 1) {
    // Gate findings quote project files: each line is cleaned, cut and marked as quoted.
    const tail = `${r.stdout}${r.stderr}`.trim().split(/\r?\n/).slice(-20).map((l) => `> ${clean(l)}`).join("\n");
    return { deny: `The gate failed in ${where} (node scripts/check.mjs exit 1). Fix the findings, run node scripts/check.mjs there until it exits 0 or 2, then commit again.\n${tail}` };
  }
  return { note: `node scripts/check.mjs in ${where} did not finish as a gate (${r.error?.code ?? r.signal ?? `exit ${r.status}`}). The commit goes ahead unchecked: run it by hand.` };
}

function preToolUse(input) {
  const command = input.tool_input?.command;
  if ((input.tool_name !== "Bash" && input.tool_name !== "PowerShell") || typeof command !== "string" || !command.includes("commit")) return null;
  const ps = input.tool_name === "PowerShell";
  const cwd = typeof input.cwd === "string" ? input.cwd : ROOT;
  const commits = findCommits(command, ps, { dir: cwd, tz: process.env.TZ });
  if (commits.length === 0) return null;
  const project = treeOf(ROOT);
  const deny = (why) => ({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: why } });
  const noTz = `This repository's commits must run with TZ=UTC (AGENTS.md non-negotiable 9). ${tzAdvice(ps)}`;
  const noTree = `This check cannot tell which repository this git commit is for: the command text does not name a folder that exists. A commit in this project needs TZ=UTC (AGENTS.md non-negotiable 9); in another repository it does no harm. ${tzAdvice(ps)}`;
  const notes = [];
  const gates = new Map();
  for (const { dir, tz } of commits) {
    if (dir === null || !fs.existsSync(dir)) {
      if (tz !== "UTC") return deny(noTree);
      notes.push("The tree of this git commit cannot be named from the command text, so the gate did not run. Run node scripts/check.mjs in that tree yourself.");
      continue;
    }
    const tree = treeOf(dir);
    // Another repository is not ours to judge, and its scripts are not ours to run.
    if (!tree || !project || tree.repo !== project.repo) continue;
    if (tz !== "UTC") return deny(noTz);
    if (!gates.has(tree.top)) gates.set(tree.top, gate(tree.top));
    const result = gates.get(tree.top);
    if (result?.deny) return deny(result.deny);
    if (result?.note) notes.push(result.note);
  }
  if (notes.length === 0) return null;
  const note = `[project-events] ${[...new Set(notes)].join(" ")}`;
  return { systemMessage: note, hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: note } };
}

const context = (hookEventName, additionalContext) => ({ hookSpecificOutput: { hookEventName, additionalContext } });

function preCompact() {
  let newest = "";
  try {
    const names = fs.readdirSync(path.join(ROOT, "docs", "handoffs")).filter((n) => /^\d{4}-\d{2}-\d{2}-[\w.-]+\.md$/.test(n)).sort();
    if (names.length) newest = ` (newest on file: docs/handoffs/${clean(names[names.length - 1])})`;
  } catch { /* no handoff folder: the line stands without a path */ }
  return `In the summary, keep these exactly: the path of the active handoff${newest}; the name of the current stage; the open decisions, each with what it waits for; the last gate result (command, exit code, counts).`;
}

// What to print for one event: an object, plain text, or null for nothing.
function answer(input) {
  switch (input?.hook_event_name) {
    case "SessionStart":
      return input.source === "compact"
        ? context("SessionStart", "[project-events] The context was compacted. The session-dispatch skill must run before the next stage.")
        : null;
    case "PostModelSwitch": {
      const { from_model: from, to_model: to, source } = input;
      // A resumed session restores its model: nobody switched.
      if (typeof from !== "string" || typeof to !== "string" || from === to || source === "resume") return null;
      const id = (s) => s.replace(/[^\w.:\[\]-]/g, "").slice(0, 80);
      return context("PostModelSwitch", `[project-events] The model changed from ${id(from)} to ${id(to)}. The first request on the new model pays one cache miss. The session-dispatch skill runs before a stage of more than ten turns.`);
    }
    case "PreCompact":
      return preCompact();
    case "PreToolUse":
      return preToolUse(input);
    default:
      return null;
  }
}

let input;
try {
  input = JSON.parse(fs.readFileSync(0, "utf8"));
  const out = answer(input);
  if (out !== null) process.stdout.write(typeof out === "string" ? out : JSON.stringify(out));
} catch (e) {
  const note = `[project-events] The hook helper failed (${clean(e.message)}). The action goes ahead unchecked; if it is a git commit, run node scripts/check.mjs by hand.`;
  const out = { systemMessage: note };
  if (input?.hook_event_name === "PreToolUse") out.hookSpecificOutput = { hookEventName: "PreToolUse", additionalContext: note };
  process.stdout.write(JSON.stringify(out));
}
