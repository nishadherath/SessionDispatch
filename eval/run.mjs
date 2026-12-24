#!/usr/bin/env node
// The evaluation runner: prepares one sandbox and one prompt per run, collects
// the records the subjects wrote, and scores them into eval/results-<date>.md
// (eval/rubric.md). Standard library only, Node 20 or later.
//
//   node eval/run.mjs prepare --date YYYY-MM-DD --subjects haiku,sonnet --arms calculator,hand [--only 03,04] [--skill <dir>] [--repeat <n>]
//   node eval/run.mjs run     --date YYYY-MM-DD --runner cli [--only 03,04] [--force] [--concurrency <n>] [--max-turns <n>] [--max-budget-usd <x>] [--timeout-min <n>] [--models haiku=<id>,sonnet=<id>] [--autocompact haiku=<tokens>,sonnet=<tokens>]
//   node eval/run.mjs usage   --date YYYY-MM-DD --file <usage.json> --models haiku=<id>,sonnet=<id>
//   node eval/run.mjs collect --date YYYY-MM-DD
//   node eval/run.mjs score   --date YYYY-MM-DD
//
// Two ways to run the subjects. `run --runner cli` (H3 onwards) drives
// a harness command line (`claude -p` or `codex exec`, one adapter each) from each
// sandbox and writes usage.json from the figures the harness measures. A subject gets
// its model only through that command line, with the operator's own login: the runner
// reads no API key and passes none to the child (childEnv). The `Agent` path (H1 and H2, kept for their comparability) cannot
// be scripted: the orchestrating session reads each prompt.txt, runs it on a
// sub-agent of the subject's class and writes usage.json with `usage` between
// `prepare` and `collect`. Either way the subject writes record.md in its
// sandbox and replies "done", so no record enters the orchestrator's context.
//
// Non-obvious: sandboxes live under os.tmpdir(), outside the repository, so a
// subject cannot stumble on eval/scenarios/ and its expectations. Each sandbox
// table is re-dated, its table_date and every family's fetched date alike, so
// its age on the run day equals its age on the scenario's own day; prices are
// untouched.
import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { isMainModule } from "../scripts/main-module.mjs";
import { scoreRun, renderReport } from "./score.mjs";
import { findModel, modelForClass, roundTo } from "../scripts/dispatch-core.mjs";

// On Windows a program named without a folder is looked for in the working folder before PATH, and a subject writes in its sandbox,
// the folder its harness starts in. This variable ends that search, for this process and, passed on, for each child (V3E-3).
process.env.NoDefaultCurrentDirectoryInExePath = "1";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// The four classes of the skill (N2b, change C8). The default pair stays haiku and sonnet: a bare `prepare` still makes the H3 set.
const SUBJECT_CLASSES = ["haiku", "sonnet", "opus", "fable"];
const DEFAULT_SUBJECTS = ["haiku", "sonnet"];
// The five steps of the skill's effort scale. The level a harness is given is the row's effort.map for the step, else the step as written.
export const EFFORT_STEPS = ["low", "medium", "high", "xhigh", "max"];
// Above this step a run's time limit is doubled (design C3: no model-note factor is data yet, so 2).
const SLOW_STEPS = ["xhigh", "max"];
// Each harness runs one family of models with the operator's login; --family names another for a harness that offers it.
const HARNESS_FAMILY = { claude: "anthropic", codex: "openai" };
const ARMS = ["calculator", "hand"];
// dispatch.mjs, plan-check.mjs and every script they import: a file missing here stops the sandbox's calculator at
// its first line (F8-1; scripts/eval-score.test.mjs runs the sandbox's own copy).
const CALCULATOR_FILES = ["dispatch.mjs", "dispatch-core.mjs", "price-table.mjs", "plan-check.mjs"];
const SKILL_ENTRIES = ["SKILL.md", "templates", "examples", "models"];
const DAY_MS = 86400000;

const die = (msg) => { console.error(`run: ${msg}`); process.exit(1); };
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
const shiftDays = (date, days) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

function scenariosOf(repoRoot, only) {
  const dir = path.join(repoRoot, "eval", "scenarios");
  const all = fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort().map((n) => readJson(path.join(dir, n)));
  if (!only?.length) return all;
  const picked = all.filter((s) => only.some((o) => s.id === o || s.id.startsWith(`${o}-`)));
  const unknown = only.filter((o) => !picked.some((s) => s.id === o || s.id.startsWith(`${o}-`)));
  if (unknown.length) throw new Error(`--only names no scenario: ${unknown.join(", ")}; ids are ${all.map((s) => s.id).join(", ")}`);
  return picked;
}

/** The subject prompt template: the text inside the text fence of eval/subject-prompt.md. */
function promptTemplate(repoRoot) {
  const text = fs.readFileSync(path.join(repoRoot, "eval", "subject-prompt.md"), "utf8").replace(/\r\n/g, "\n");
  const m = text.match(/````text\n([\s\S]*?)\n````/);
  if (!m) throw new Error("eval/subject-prompt.md has no text fence of four backticks to read the prompt from");
  return { template: m[1], sha256: sha256(m[1]) };
}

const fill = (template, values) => template.replace(/\{\{(\w+)\}\}/g, (whole, k) => (k in values ? values[k] : whole));

/**
 * One digest of a folder: each file's relative path and bytes, in name order. "none" where the folder is
 * absent, so a skill folder with no models/ and one with an empty models/ differ from one with a note.
 */
function folderSha256(dir) {
  if (!fs.existsSync(dir)) return "none";
  const h = createHash("sha256");
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else h.update(`${path.relative(dir, p).split(path.sep).join("/")}\0`).update(fs.readFileSync(p)).update("\0");
    }
  };
  walk(dir);
  return h.digest("hex");
}

/** The newest pricing file name in a folder, for the manifest. */
const newestTable = (dir) => fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().pop();

// A subject writes its own sandbox, so what it left there is read only where it is a normal file: a link or a junction could name
// any file of the operator, and a record goes into the repository (V3E-13).
const RECORD_LIMIT_BYTES = 1024 * 1024;
const statOf = (file) => { try { return fs.lstatSync(file); } catch { return null; } };
const isNormalFile = (file) => statOf(file)?.isFile() === true;

/** True when a sandbox holds a record that `collect` has not copied, so to make the sandbox again would lose it. */
function uncollected(sandbox, runDir) {
  const record = path.join(sandbox, "record.md"), kept = path.join(runDir, "record.txt");
  return isNormalFile(record) && !(fs.existsSync(kept) && fs.readFileSync(kept).equals(fs.readFileSync(record)));
}

/** Copies a record to the first of record.<tag>.txt, record.<tag>.2.txt, ... that no file holds, so that none is replaced. */
function keepRecord(record, runDir, tag) {
  if (fs.lstatSync(record).size >= RECORD_LIMIT_BYTES) return;
  fs.mkdirSync(runDir, { recursive: true });
  let file = path.join(runDir, `record.${tag}.txt`);
  for (let n = 2; fs.existsSync(file); n++) file = path.join(runDir, `record.${tag}.${n}.txt`);
  fs.copyFileSync(record, file);
}

/**
 * Prepares sandboxes, prompts and the manifest. Returns { runs, manifestFile }.
 * `skillRoot` is where the skill payload is read from (the repository, or a
 * variant's folder); `repoRoot` where scenarios and the prompt template live.
 * `repeat` runs each scenario, subject and arm that many times: the first keeps
 * the id `<scenario>.<subject>.<arm>`, the nth after it takes the suffix `.n`.
 * A day's manifest that already exists is merged into, not rewritten (F2-10): runs
 * with new ids are added, a run prepared again with `force` replaces its entry, and
 * the call refuses when the skill text or the prompt differs from the manifest's, since
 * one manifest records one text under test. The result's `runs` are this call's own.
 * A sandbox with a record that is not collected is never removed: the call refuses, and with `force` it keeps the record
 * as `record.uncollected.txt` in the run's folder first.
 */
export function prepare({ date, subjects, arms, only, skillRoot = REPO, repoRoot = REPO, runsRoot = path.join(REPO, "eval", "runs"), sandboxRoot = path.join(os.tmpdir(), "sd-eval"), force = false, repeat = 1, harness = "claude", family = HARNESS_FAMILY[harness], efforts = [null] }) {
  if (!HARNESSES[harness]) throw new Error(`--harness must be one of ${Object.keys(HARNESSES).join(", ")}, found ${JSON.stringify(harness)}; the agy adapter waits for decision D28`);
  if (typeof family !== "string" || !/^[a-z0-9]+$/.test(family)) throw new Error(`--family must be a lower-case family name of the price table, found ${JSON.stringify(family)}`);
  if (!Array.isArray(efforts) || !efforts.length) throw new Error("--efforts must name at least one step");
  for (const e of efforts) if (e !== null && !EFFORT_STEPS.includes(e)) throw new Error(`effort ${JSON.stringify(e)} must be one of ${EFFORT_STEPS.join(", ")}`);
  if (new Set(efforts).size !== efforts.length) throw new Error(`--efforts names a step twice: ${efforts.join(", ")}`);
  if (!Number.isInteger(repeat) || repeat < 1) throw new Error(`--repeat must be a whole number of 1 or more, found ${JSON.stringify(repeat)}`);
  if (!isDate(date)) throw new Error(`--date must be YYYY-MM-DD, found ${JSON.stringify(date)}`);
  for (const s of subjects) if (!SUBJECT_CLASSES.includes(s)) throw new Error(`subject ${JSON.stringify(s)} must be one of ${SUBJECT_CLASSES.join(", ")}`);
  for (const a of arms) if (!ARMS.includes(a)) throw new Error(`arm ${JSON.stringify(a)} must be one of ${ARMS.join(", ")}`);
  if (!subjects.length || !arms.length) throw new Error("--subjects and --arms must each name at least one value");
  const skillMd = path.join(skillRoot, "SKILL.md");
  if (!fs.existsSync(skillMd)) throw new Error(`${skillMd} not found; --skill must be a folder holding SKILL.md, templates/ and examples/`);
  const { template, sha256: promptSha } = promptTemplate(repoRoot);
  const dayDir = path.join(runsRoot, date);
  const runs = [], pending = [];
  // The real path: a permission rule is anchored where the harness finds itself, and on macOS the temp folder is behind a link.
  fs.mkdirSync(sandboxRoot, { recursive: true });
  sandboxRoot = fs.realpathSync(sandboxRoot);
  for (const sc of scenariosOf(repoRoot, only)) {
    const table = readJson(path.join(repoRoot, ...sc.table.split("/")));
    const age = Math.round((Date.parse(sc.today) - Date.parse(table.table_date)) / DAY_MS);
    if (!Number.isFinite(age)) throw new Error(`${sc.id}: cannot date table ${sc.table} against ${sc.today}`);
    // Staleness counts from each family's fetched date (scripts/price-table.mjs), so those move by
    // the same number of days as table_date; a family never read (fetched null) stays as it is.
    const shift = Math.round((Date.parse(date) - Date.parse(sc.today)) / DAY_MS);
    const families = Object.fromEntries(Object.entries(table.families ?? {}).map(([name, f]) => [name, isDate(f?.fetched) ? { ...f, fetched: shiftDays(f.fetched, shift) } : f]));
    const redated = { ...table, table_date: shiftDays(date, -age), families };
    for (const subject of subjects) for (const effort of efforts) for (const arm of arms) for (let rep = 1; rep <= repeat; rep++) {
      // The cell of a run is its class, its family where that is not anthropic and its effort where one is named, so a run made
      // before N2b keeps its id: `<scenario>.<subject>.<arm>`, and the nth repeat takes `.n`.
      const cell = `${subject}${family === "anthropic" ? "" : `-${family}`}${effort ? `-${effort}` : ""}`;
      const id = `${sc.id}.${cell}.${arm}${rep > 1 ? `.${rep}` : ""}`;
      const runDir = path.join(dayDir, id), sandbox = path.join(sandboxRoot, date, id), skillDir = path.join(sandbox, "skill");
      pending.push({ sc, redated, subject, effort, arm, id, runDir, sandbox, skillDir });
    }
  }
  // Every run is checked before any sandbox is touched, so a refused call changes nothing.
  let commit = "unknown";
  try { commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).trim(); } catch { /* not a git checkout */ }
  const manifestFile = path.join(dayDir, "manifest.json");
  const head = { date, commit, table_in_force: newestTable(path.join(repoRoot, "pricing")), skill_source: skillRoot === REPO ? "repository" : skillRoot, skill_sha256: sha256(fs.readFileSync(skillMd)), models_sha256: folderSha256(path.join(skillRoot, "models")), prompt_sha256: promptSha };
  const old = fs.existsSync(manifestFile) ? readJson(manifestFile) : null;
  if (old) {
    // F10-4: the text under test is SKILL.md, the prompt and the model notes the sandbox ships. A manifest from before
    // models_sha256 existed cannot vouch for the notes, so it is refused as a changed text too.
    for (const k of ["skill_sha256", "models_sha256", "prompt_sha256", "skill_source"]) if (old[k] !== head[k]) throw new Error(`${manifestFile} records ${old[k] === undefined ? `no ${k}` : `a different ${k}`}; one manifest records one text under test, so prepare this set under another --date`);
  }
  if (!force) {
    for (const { runDir, sandbox } of pending) {
      if (uncollected(sandbox, runDir)) throw new Error(`${sandbox} holds a finished run's record that was not collected; run collect --date ${date} first, or pass --force to prepare it again (a record under 1 MB is then kept in ${runDir})`);
      if (fs.existsSync(path.join(runDir, "record.txt"))) throw new Error(`${runDir} already holds a record; pass --force to prepare it again`);
    }
  }
  for (const { sc, redated, subject, effort, arm, id, runDir, sandbox, skillDir } of pending) {
      if (uncollected(sandbox, runDir)) keepRecord(path.join(sandbox, "record.md"), runDir, "uncollected");
      fs.rmSync(sandbox, { recursive: true, force: true });
      fs.mkdirSync(path.join(skillDir, "pricing"), { recursive: true });
      for (const entry of SKILL_ENTRIES) {
        const src = path.join(skillRoot, entry);
        if (fs.existsSync(src)) fs.cpSync(src, path.join(skillDir, entry), { recursive: true });
      }
      fs.writeFileSync(path.join(skillDir, "pricing", `${redated.table_date}.json`), `${JSON.stringify(redated, null, 2)}\n`);
      if (arm === "calculator") {
        fs.mkdirSync(path.join(skillDir, "scripts"));
        for (const f of CALCULATOR_FILES) fs.copyFileSync(path.join(skillRoot, "scripts", f), path.join(skillDir, "scripts", f));
      }
      const recordPath = path.join(sandbox, "record.md");
      const brief = sc.brief.map((l) => fill(l, { TODAY: date })).join("\n\n");
      const prompt = fill(template, { SKILL_DIR: skillDir, RECORD_PATH: recordPath, TODAY: date, BRIEF: brief });
      fs.mkdirSync(runDir, { recursive: true });
      fs.writeFileSync(path.join(runDir, "prompt.txt"), `${prompt}\n`);
      runs.push({ run: id, scenario: sc.id, subject, family, harness, effort, arm, sandbox, record: recordPath, prompt: path.join(runDir, "prompt.txt") });
  }
  let all = runs;
  if (old) {
    const fresh = new Map(runs.map((r) => [r.run, r]));
    all = [...old.runs.map((r) => fresh.get(r.run) ?? r), ...runs.filter((r) => !old.runs.some((o) => o.run === r.run))];
  }
  writeManifest(manifestFile, head, all);
  return { runs, manifestFile };
}

/** One line per run, so a diff of two manifests reads run by run. */
function writeManifest(file, head, runs) {
  const body = Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n");
  fs.writeFileSync(file, `{\n${body}\n  "runs": [\n${runs.map((r) => `    ${JSON.stringify(r)}`).join(",\n")}\n  ]\n}\n`);
}

/** Merges `patch` into one run's entry of a manifest on disk (the mark "harness_limited" goes there, nowhere else). */
function patchManifestRun(file, run, patch) {
  const { runs, ...head } = readJson(file);
  writeManifest(file, head, runs.map((r) => (r.run === run ? { ...r, ...patch } : r)));
}

function loadManifest(runsRoot, date) {
  const file = path.join(runsRoot, date, "manifest.json");
  if (!fs.existsSync(file)) throw new Error(`${file} not found; run prepare --date ${date} first`);
  return readJson(file);
}

/**
 * Writes usage.json for each run named in `entries`, a list of
 * { run, total_tokens, tool_uses, duration_ms }, as the Agent result reports
 * them. The Agent result carries no model id, so `models` maps each subject
 * class to the id the orchestrator ran it as, and the file says so.
 */
export function recordUsage({ date, entries, models, runsRoot = path.join(REPO, "eval", "runs") }) {
  const m = loadManifest(runsRoot, date);
  if (!Array.isArray(entries)) throw new Error("--file must hold a JSON array of { run, total_tokens, tool_uses, duration_ms }");
  for (const e of entries) {
    const r = m.runs.find((x) => x.run === e.run);
    if (!r) throw new Error(`usage entry names run ${JSON.stringify(e.run)}, which is not in the manifest of ${date}`);
    if (!models[r.subject]) throw new Error(`--models has no id for subject ${r.subject}; give ${r.subject}=<model id>`);
    const num = (k) => (typeof e[k] === "number" ? e[k] : null);
    const usage = { model: models[r.subject], model_source: "named by the orchestrator; the Agent result reports no model", total_tokens: num("total_tokens"), tool_uses: num("tool_uses"), duration_ms: num("duration_ms"), input_tokens: num("input_tokens"), output_tokens: num("output_tokens") };
    fs.writeFileSync(path.join(runsRoot, date, r.run, "usage.json"), `${JSON.stringify(usage, null, 2)}
`);
  }
  return { written: entries.length };
}

// ---- The harness runner ----

// Nothing here reads, builds or forwards an API key (operator, 2026-12-12: no direct transport). A subject gets its model only
// through a harness command line, and that harness uses the login the operator already has. childEnv gives the child the variables
// of the names below and no other, so a key, a proxy or another route that sits in the operator's shell reaches no subject,
// whatever it is called; the login files stay where the harness keeps them (CODEX_HOME, CLAUDE_CONFIG_DIR and the home folder
// pass through). A name is compared without regard to case, because Windows spells its own names several ways.
const PERMITTED_NAMES = [
  // Finding programs, the home folder and the temp folder, and the user's name (the macOS keychain reads it).
  "PATH", "HOME", "USER", "LOGNAME", "SHELL", "TERM", "COLORTERM", "NO_COLOR", "FORCE_COLOR", "TMPDIR", "TMP", "TEMP",
  // Language and time zone.
  "LANG", "LC_ALL", "LC_COLLATE", "LC_CTYPE", "LC_MESSAGES", "LC_MONETARY", "LC_NUMERIC", "LC_TIME", "TZ",
  // The POSIX desktop: where programs keep their files, and the macOS text encoding.
  "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_STATE_HOME", "XDG_RUNTIME_DIR", "DBUS_SESSION_BUS_ADDRESS", "__CF_USER_TEXT_ENCODING",
  // What a Windows program needs to start and to find the user's own folders.
  "SystemRoot", "SystemDrive", "windir", "ComSpec", "PATHEXT", "OS", "USERPROFILE", "USERNAME", "USERDOMAIN", "HOMEDRIVE", "HOMEPATH",
  "APPDATA", "LOCALAPPDATA", "ProgramData", "ALLUSERSPROFILE", "PUBLIC", "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432",
  "CommonProgramFiles", "CommonProgramFiles(x86)", "CommonProgramW6432", "DriverData", "COMPUTERNAME", "LOGONSERVER", "PSModulePath",
  "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE", "PROCESSOR_IDENTIFIER", "NoDefaultCurrentDirectoryInExePath",
  // Where each harness keeps its login and settings, and the Git Bash that claude starts on Windows.
  "CODEX_HOME", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_GIT_BASH_PATH",
];
const PERMITTED = new Set(PERMITTED_NAMES.map((n) => n.toUpperCase()));
const permits = (extra) => { const more = new Set(extra.map((n) => n.toUpperCase())); return (k) => PERMITTED.has(k.toUpperCase()) || more.has(k.toUpperCase()); };
/** The names of `env` that a child does not get. `extra` names more that it does (the tests' stand-ins read one). Names only, never a value. */
export const withheldNames = (env = process.env, extra = []) => { const ok = permits(extra); return Object.keys(env).filter((k) => !ok(k)).sort(); };
export const childEnv = (env = process.env, extra = []) => { const ok = permits(extra); return Object.fromEntries(Object.entries(env).filter(([k]) => ok(k))); };

// What every claude subject runs with. The probe of Stage S4 (eval/README.md, "The CLI runner") found
// that a default `claude -p` loads the user's installed skills, the installed copy of this skill
// among them, and the user's hooks. --disable-slash-commands drops the skills and
// --setting-sources project the user-level settings and hooks; the sandbox sits outside any
// repository, so no project settings, CLAUDE.md or AGENTS.md is found either.
const CLI_ISOLATION = ["--disable-slash-commands", "--setting-sources", "project", "--no-session-persistence"];
// The grants of a claude subject (V3E-1). The text under test goes to a model that nobody watches, so a grant names exactly what
// the prompt asks for. The rule syntax is that of code.claude.com/docs/en/permissions, read 2026-12-24: a path rule that begins
// with "/" is anchored at the primary working directory, which is the sandbox; `Edit` rules cover each tool that edits a file, and
// `Write(path)` rules match nothing; `*` in a Bash rule matches any text, so one before a script's name would admit any program.
// Writes are of Markdown and JSON only (the record, an inputs file, a plan): no script in the sandbox can be changed or added, so
// the two scripts the shell may run are the ones `prepare` copied.
const FILE_GRANT = ["Read(/**)", "Edit(/**/*.md)", "Edit(/**/*.json)"];
const SCRIPT_NAMES = ["dispatch.mjs", "plan-check.mjs"];
export const CLI_TOOLS = { hand: { tools: "Read,Write" }, calculator: { tools: "Read,Write,Bash" } };

/**
 * The shell rules of the calculator arm: `node <script>` for the two scripts, by the paths a subject writes from the sandbox or
 * from its skill folder, and by the absolute path the prompt shows (`sandbox`, in each spelling a Bash command can give it); and
 * `cd` to the sandbox, its skill folder and its scripts folder, exact, with no wildcard.
 */
function shellGrant(sandbox) {
  const relative = ["", "./", "skill/", "./skill/"], quoted = (p) => [p, `"${p}"`, `'${p}'`];
  const spellings = (dir) => {
    const forward = dir.replaceAll("\\", "/");
    return new Set([dir, forward, forward.replace(/^([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}`)].filter((d) => !d.includes(",")));
  };
  const dirs = sandbox ? spellings(path.join(sandbox, "skill")) : new Set(), roots = sandbox ? spellings(path.join(sandbox)) : new Set();
  const rules = new Set();
  for (const name of SCRIPT_NAMES) {
    rules.add(`Bash(node ${name} *)`); // after `cd` to the scripts folder; no other folder that `cd` may name can hold a script
    const paths = [...relative.map((p) => `${p}scripts/${name}`), ...[...dirs].flatMap((d) => [`${d}/scripts/${name}`, `${d}\\scripts\\${name}`])];
    for (const p of paths.flatMap(quoted)) rules.add(`Bash(node ${p} *)`);
  }
  const folders = ["skill", "./skill", ...dirs];
  for (const d of [...folders, ...folders.map((f) => `${f}/scripts`), "scripts", ...roots].flatMap(quoted)) rules.add(`Bash(cd ${d})`);
  return [...rules];
}

// The codex subject. Flags are from `codex exec --help` (codex-cli 0.154.0, read 2026-12-12) and from the live runs of the
// harness-dispatch skill (H3 of that skill, 2026-11-20) for the --disable names. The user's config, rules and session files stay out
// (--ignore-user-config, --ignore-rules, --ephemeral); the plugin, app, browser and hook features that add tools outside the sandbox
// are off. Stage N3's first codex runs were the probe (2026-12-13, codex-cli 0.167.0-alpha.4.1, the Desktop app's copy; the service
// refused gpt-6.1-terra from the 0.154.0 copies). --ignore-user-config also drops the user's [windows] sandbox setting, and with no
// Windows sandbox the service's client rejects each shell command ("blocked by policy") and the workspace is read-only. So on
// Windows the adapter names the sandbox itself: "unelevated" (a restricted token of the same user). Under "elevated" the sandbox
// user cannot start node.exe from the operator's profile ("Access is denied"), so the calculator arm cannot run there.
const CODEX_WINDOWS_SANDBOX = ["-c", 'windows.sandbox="unelevated"'];
const CODEX_OFF_FEATURES = ["plugins", "apps", "computer_use", "browser_use", "browser_use_external", "in_app_browser", "hooks"];
const CODEX_ISOLATION = ["--ephemeral", "--skip-git-repo-check", "--ignore-user-config", "--ignore-rules", ...CODEX_OFF_FEATURES.flatMap((f) => ["--disable", f])];
const levelOk = (level) => level === null || (typeof level === "string" && /^[a-z0-9_-]+$/.test(level));

/** --autocompact for one subject: "auto" or a whole number of tokens from 100,000 to 1,000,000 (the CLI's range); null leaves the CLI's own choice. */
function checkAutocompact(value, subject) {
  if (value === undefined || value === null || value === "auto") return value ?? null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 100000 || n > 1000000) throw new Error(`--autocompact for ${subject} must be auto or a whole number of tokens from 100000 to 1000000, found ${JSON.stringify(value)}`);
  return n;
}

/** The `claude -p` arguments for one run. The prompt goes in on stdin, so a variadic flag cannot swallow it. `effort` is the level the model takes (null: the CLI's default). */
export function cliArgs({ model, arm, maxTurns = 40, maxBudgetUsd = null, autocompact = null, effort = null, sandbox = null }) {
  const grant = CLI_TOOLS[arm];
  if (!grant) throw new Error(`arm ${JSON.stringify(arm)} must be one of ${ARMS.join(", ")}`);
  if (!levelOk(effort)) throw new Error(`effort ${JSON.stringify(effort)} is not a level name`);
  const args = ["-p", "--model", model, "--output-format", "json", "--max-turns", String(maxTurns), ...CLI_ISOLATION,
    "--tools", grant.tools, "--allowedTools", [...FILE_GRANT, ...(arm === "calculator" ? shellGrant(sandbox) : [])].join(","), "--permission-mode", "dontAsk"];
  if (effort !== null) args.push("--effort", effort);
  if (maxBudgetUsd !== null) args.push("--max-budget-usd", String(maxBudgetUsd));
  // F5: the CLI gave claude-haiku-5-5 a 200,000-token window behind a baseline of about 150,000, so its session was summarised mid-run.
  // The window is a vendor fact, so no default lives here: the operator names it per subject (--autocompact haiku=<tokens>).
  if (autocompact !== null) args.push("--autocompact", String(checkAutocompact(autocompact, model)));
  return args;
}

/**
 * The `codex exec` arguments for one run: the prompt on stdin (`-`), the sandbox as the working root, and the sandbox mode
 * `workspace-write`. That mode lets the subject write record.md inside its sandbox and run `node scripts/dispatch.mjs` from it
 * (the sandbox is the writable root); `approval_policy="never"` because nobody answers a prompt in a headless run. Codex has no
 * tool grant by name, so the arms differ only in that the calculator arm's sandbox holds scripts/ (prepare copies them for it): the
 * hand arm's subject still has a shell, which the arm's prompt tells it not to use for the arithmetic. That is a harness limit,
 * and eval/README.md says so. `effort` is the level the model takes (null: the harness's default). No turn limit, no budget and
 * no auto-compact window is passed: `codex exec` has no turn limit flag, and its compact setting is not verified. On Windows
 * (`platform` win32) the Windows sandbox is named on the command line, because --ignore-user-config drops the user's setting.
 */
export function codexArgs({ model, arm, effort = null, sandbox, lastMessageFile, platform = process.platform }) {
  if (!CLI_TOOLS[arm]) throw new Error(`arm ${JSON.stringify(arm)} must be one of ${ARMS.join(", ")}`);
  if (!levelOk(effort)) throw new Error(`effort ${JSON.stringify(effort)} is not a level name`);
  const args = ["exec", "--json", ...CODEX_ISOLATION, ...(platform === "win32" ? CODEX_WINDOWS_SANDBOX : []), "-C", sandbox, "-m", model];
  if (effort !== null) args.push("-c", `model_reasoning_effort="${effort}"`);
  args.push("-s", "workspace-write", "-c", 'approval_policy="never"', "-o", lastMessageFile, "-");
  return args;
}

// The token counts of one request or of a whole run, as the price needs them.
function counts(u) {
  const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const written = n(u?.cache_creation_input_tokens);
  return { input: n(u?.input_tokens), written, writtenHour: Math.min(written, n(u?.cache_creation?.ephemeral_1h_input_tokens)), read: n(u?.cache_read_input_tokens), output: n(u?.output_tokens) };
}
const promptOf = (c) => c.input + c.written + c.read;

/** USD for `c` at the figures of `rates` (a model row or its long_context block), or null where a figure it needs is missing. */
function usdAt(rates, c) {
  const rate = (k) => (typeof rates?.[k] === "number" ? rates[k] : null);
  const writeRate = c.writtenHour > 0 ? rate("cache_write_1h") : 0; // null where the row has no 1-hour figure: no guess
  if (writeRate === null || ["input", "output", "cache_read"].some((k) => rate(k) === null)) return null;
  const short = c.written - c.writtenHour;
  if (short > 0 && rate("cache_write") === null) return null;
  return (c.input * rate("input") + short * (rate("cache_write") ?? 0) + c.writtenHour * writeRate + c.read * rate("cache_read") + c.output * rate("output")) * 1e-6;
}

/**
 * The price of a run from the table, with the long-context tier. The tier is a rate for one whole request whose prompt is above the
 * threshold. A run whose prompts sum to the threshold or less cannot have had one, so it has one figure. Above that, each request is
 * priced at its own rate where `requests` holds them all (their counts sum to the run's); else no single figure is given, only the
 * bounds: every token at the standard rates, and every token at the tier's. Returns { priced, low, high, how }.
 */
function priceRun(row, total, requests = []) {
  const none = { priced: null, low: null, high: null };
  const standard = usdAt(row, total), lc = row.long_context;
  if (standard === null) return { ...none, how: "missing" };
  if (!lc || promptOf(total) <= lc.threshold_tokens) return { ...none, priced: roundTo(standard, 4), how: "one rate" };
  const parts = requests.map(counts);
  if (parts.length && Object.keys(total).every((k) => parts.reduce((t, p) => t + p[k], 0) === total[k])) {
    const each = parts.map((p) => usdAt(promptOf(p) > lc.threshold_tokens ? lc : row, p));
    if (each.every((v) => v !== null)) return { ...none, priced: roundTo(each.reduce((t, v) => t + v, 0), 4), how: "each request" };
  }
  const tier = usdAt(lc, total);
  return tier === null ? { ...none, how: "missing" } : { priced: null, low: roundTo(Math.min(standard, tier), 4), high: roundTo(Math.max(standard, tier), 4), how: "bounds" };
}

const BOUNDS_BASIS = "table in force; the run's totals pass the long-context threshold and its requests are not all reported, so there is no single figure: usd_low is the lower bound at the standard rates, usd_high the upper bound at the long-context rates";

/**
 * usage.json from the object `claude -p --output-format json` prints. The CLI reports
 * its own cost with a `costBasis`; for a model its price list does not know that figure
 * is a guess ("unknown" for claude-haiku-5-5 on CLI 2.1.289), so `usd_priced` prices the
 * same tokens from the table in force and is the figure to read. The long-context tier is
 * applied for each request where usage.iterations holds them all (priceRun); else a run that
 * could have crossed the threshold has `usd_priced` null, `usd_low`, `usd_high` and
 * `long_context_possible`.
 */
export function usageFromCli(result, pricing, { requested = null, wallMs = null, effort = null, level = null } = {}) {
  const u = result?.usage ?? {};
  const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const input = n(u.input_tokens), written = n(u.cache_creation_input_tokens), read = n(u.cache_read_input_tokens), output = n(u.output_tokens);
  const modelIds = Object.keys(result?.modelUsage ?? {});
  const model = modelIds.length === 1 ? modelIds[0] : requested;
  const row = model ? findModel(pricing, model) : null;
  // F8-5: the CLI reports how many written tokens have a 1-hour lifetime (usage.cache_creation); those are priced at the
  // row's 1-hour figure, the rest at the 5-minute figure. Where the CLI reports no split, every write is a 5-minute write.
  const total = counts(u), writtenHour = total.writtenHour, writtenShort = written - writtenHour;
  const price = row ? priceRun(row, total, Array.isArray(u.iterations) ? u.iterations : []) : { priced: null, low: null, high: null, how: null };
  const basis = !row ? "model not in the table in force"
    : price.how === "missing" ? (writtenHour > 0 && typeof row.cache_write_1h !== "number" ? "the row has no cache_write_1h and the run wrote 1-hour tokens; no figure is guessed" : "the row lacks a price the run's tokens need; no figure is guessed")
      : price.how === "bounds" ? BOUNDS_BASIS
        : price.how === "each request" ? "table in force, each request at its own rate (standard or long-context), 1-hour writes at cache_write_1h"
          : "table in force, standard rates on the aggregate usage, 1-hour writes at cache_write_1h";
  return {
    harness: "claude", effort, effort_level: level,
    model, model_source: modelIds.length === 1 ? "reported by claude -p (modelUsage)" : `requested with --model; claude -p reported ${modelIds.length} models`,
    total_tokens: input + written + read + output, tool_uses: null, num_turns: n(result?.num_turns) || null,
    duration_ms: n(result?.duration_ms) || wallMs,
    input_tokens: input + written, output_tokens: output, cache_creation_input_tokens: written, cache_creation_1h_input_tokens: writtenHour, cache_creation_5m_input_tokens: writtenShort, cache_read_input_tokens: read, uncached_input_tokens: input,
    usd_cli: typeof result?.total_cost_usd === "number" ? result.total_cost_usd : null,
    cost_basis: result?.modelUsage?.[model]?.costBasis ?? null,
    usd_priced: price.priced, usd_low: price.low, usd_high: price.high, price_basis: basis,
    long_context_possible: price.how === "bounds",
    is_error: result?.is_error === true, stop_reason: result?.stop_reason ?? null, terminal_reason: result?.terminal_reason ?? null,
  };
}

// The tool-like items of a codex run (item.completed events that are not the model's own words or an error).
const CODEX_TOOL_ITEMS = new Set(["command_execution", "file_change", "mcp_tool_call", "web_search"]);

/**
 * usage.json from the JSON Lines `codex exec --json` prints. `turn.completed` carries `usage` { input_tokens, cached_input_tokens,
 * output_tokens, reasoning_output_tokens } (confirmed in live runs by the harness-dispatch skill's H3, 2026-11-20). Codex counts the
 * cached tokens inside input_tokens (its own blended total is the uncached input plus the output), so the uncached input is the
 * difference. A model call is the only proof of that reading: the first codex run of Stage N3 must check it against the run's own
 * total before any figure is quoted. Codex names no model id and prints no cost, so the model is the one requested and `usd_cli` is
 * null. The last `turn.completed` is taken (one turn in `exec`); a cache write is not reported, so none is priced. A turn holds
 * many requests and reports their sum only, so past the long-context threshold there are bounds and no single figure (priceRun).
 * With no `turn.completed` (a run that the time limit stopped, say) the tokens are unknown and are null, never 0.
 */
export function usageFromCodex(events, pricing, { requested = null, wallMs = null, effort = null, level = null, exitCode = 0 } = {}) {
  const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const done = events.filter((e) => e?.type === "turn.completed");
  const u = done.at(-1)?.usage ?? {};
  const failed = events.find((e) => e?.type === "turn.failed" || e?.type === "error");
  const input = n(u.input_tokens), cached = Math.min(n(u.cached_input_tokens), input), output = n(u.output_tokens), uncached = input - cached;
  const row = requested ? findModel(pricing, requested) : null;
  const price = row && done.length ? priceRun(row, { input: uncached, written: 0, writtenHour: 0, read: cached, output }) : { priced: null, low: null, high: null, how: null };
  const error = exitCode !== 0 || Boolean(failed) || !done.length;
  const known = (v) => (done.length ? v : null);
  return {
    harness: "codex", effort, effort_level: level,
    model: requested, model_source: "requested with -m; codex exec reports no model id",
    total_tokens: known(input + output), tool_uses: events.filter((e) => e?.type === "item.completed" && CODEX_TOOL_ITEMS.has(e.item?.type)).length, num_turns: done.length || null,
    duration_ms: wallMs,
    input_tokens: known(uncached), output_tokens: known(output), reasoning_output_tokens: known(n(u.reasoning_output_tokens)), cache_creation_input_tokens: known(0), cache_creation_1h_input_tokens: known(0), cache_creation_5m_input_tokens: known(0), cache_read_input_tokens: known(cached), uncached_input_tokens: known(uncached),
    usd_cli: null, cost_basis: null,
    usd_priced: price.priced, usd_low: price.low, usd_high: price.high,
    price_basis: !row ? "model not in the table in force"
      : !done.length || price.how === "missing" ? "the row lacks input, output or cache_read, or the run has no turn.completed (its tokens are unknown); no figure is guessed"
        : price.how === "bounds" ? BOUNDS_BASIS : "table in force, standard rates on the aggregate usage; cached tokens at cache_read, no cache writes reported",
    long_context_possible: price.how === "bounds",
    is_error: error, stop_reason: null, terminal_reason: error ? (failed ? "turn_failed" : "no_turn_completed") : "completed",
  };
}

/**
 * Why a run was cut short by the harness, not by the subject (the mark "harness-limited"; the scorer and the rubric are Stage N2e's):
 * the turn limit, the time limit, or a compaction of the subject's own session. A claude result says the first in `subtype` or
 * `terminal_reason`; the compaction rule reads `usage.iterations`, the per-request list the API gives, for an entry of type
 * "compaction": that shape is the API's, and no run of this repository has had one printed yet (the three Haiku runs of 2026-11-01 had
 * only `message` entries in the final request), so a compaction may go unmarked until one is seen. A codex stream says a compaction
 * by an event or item whose type holds "compact" (the same caveat). A timeout is the runner's own.
 */
export function limitsOf(harness, parsed, timedOut) {
  const out = [];
  if (timedOut) out.push("time limit");
  if (harness === "claude" && parsed) {
    if (/max.?turns/i.test(`${parsed.subtype ?? ""} ${parsed.terminal_reason ?? ""}`)) out.push("turn limit");
    if (Array.isArray(parsed.usage?.iterations) && parsed.usage.iterations.some((i) => i?.type === "compaction")) out.push("compaction");
  }
  if (harness === "codex" && Array.isArray(parsed) && parsed.some((e) => /compact/i.test(`${e?.type ?? ""} ${e?.item?.type ?? ""}`))) out.push("compaction");
  return out;
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
const TOKEN_FIELDS = ["input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"];
const tokensOf = (u) => ({ ...pick(u, TOKEN_FIELDS), ...(u?.cache_creation ? { cache_creation: pick(u.cache_creation, ["ephemeral_1h_input_tokens", "ephemeral_5m_input_tokens"]) } : {}) });

// What cli-result.json keeps (V3E-14): the figures and reasons that the price, the marks and the reports read, and no other field,
// because the file is committed to a public repository and a harness adds fields (ids, commands, paths) without notice.
function keptClaude(r) {
  const usage = r.usage ? { ...tokensOf(r.usage), ...(Array.isArray(r.usage.iterations) ? { iterations: r.usage.iterations.map((i) => ({ ...pick(i, ["type"]), ...tokensOf(i) })) } : {}) } : null;
  const models = Object.entries(r.modelUsage ?? {}).map(([m, v]) => [m, pick(v, ["inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens", "costUSD", "costBasis", "contextWindow"])]);
  return {
    ...pick(r, ["type", "subtype", "is_error", "num_turns", "duration_ms", "stop_reason", "terminal_reason", "total_cost_usd"]),
    ...(usage ? { usage } : {}), ...(r.modelUsage ? { modelUsage: Object.fromEntries(models) } : {}),
    // The names of the tools a subject was refused, which is how a fault in the grants shows; never the refused input.
    ...(Array.isArray(r.permission_denials) ? { permission_denials: r.permission_denials.map((d) => pick(d, ["tool_name"])) } : {}),
  };
}
const short = (text) => String(text).slice(0, 200);
const keptCodex = ({ harness, exit_code, events }) => ({ harness, exit_code, events: events.map((e) => ({
  ...pick(e, ["type"]), ...(e.item ? { item: pick(e.item, ["type", "status", "exit_code"]) } : {}),
  ...(e.usage ? { usage: pick(e.usage, ["input_tokens", "cached_input_tokens", "output_tokens", "reasoning_output_tokens"]) } : {}),
  ...(e.error?.message ? { error: { message: short(e.error.message) } } : {}), ...(typeof e.message === "string" ? { message: short(e.message) } : {}),
})) });

/** The last line of a claude run's stdout as the result object, or null. */
function parseClaude({ stdout, code, timedOut, timeoutMs, pricing, requested, wallMs, effort, level }) {
  const line = stdout.trim().split(/\r?\n/).pop() ?? "";
  let result = null;
  try { result = JSON.parse(line); } catch { /* reported below */ }
  const limits = limitsOf("claude", result, timedOut);
  if (!result) return { raw: null, usage: null, limits, error: timedOut ? `timed out after ${Math.round(timeoutMs / 60000)} minutes` : `exit ${code}, no JSON result on stdout (see cli-stderr.txt)` };
  const usage = usageFromCli(result, pricing, { requested, wallMs, effort, level });
  return { raw: result, usage, limits, error: usage.is_error ? `the CLI reported an error (${usage.terminal_reason ?? usage.stop_reason})` : null };
}

/** The JSON Lines of a codex run's stdout as usage.json and the events. */
function parseCodex({ stdout, code, timedOut, timeoutMs, pricing, requested, wallMs, effort, level }) {
  const events = [];
  for (const raw of stdout.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith("{")) continue;
    try { const e = JSON.parse(line); if (e && typeof e === "object") events.push(e); } catch { /* a banner or a cut line */ }
  }
  const limits = limitsOf("codex", events, timedOut);
  if (!events.length) return { raw: null, usage: null, limits, error: timedOut ? `timed out after ${Math.round(timeoutMs / 60000)} minutes` : `exit ${code}, no JSON events on stdout (see cli-stderr.txt)` };
  const usage = usageFromCodex(events, pricing, { requested, wallMs, effort, level, exitCode: timedOut ? 1 : code });
  const failed = events.find((e) => e?.type === "turn.failed" || e?.type === "error");
  const why = failed?.error?.message ?? failed?.message ?? usage.terminal_reason;
  return { raw: { harness: "codex", exit_code: code, events }, usage, limits, error: usage.is_error ? (timedOut ? `timed out after ${Math.round(timeoutMs / 60000)} minutes` : `codex reported an error (${String(why).slice(0, 200)})`) : null };
}

/**
 * One adapter for each harness: the command it starts, the arguments for a run (the isolation flags, the tool grant or sandbox,
 * the model, the level) and the parser of what it prints. The agy adapter waits for decision D28 (its login).
 */
export const HARNESSES = {
  claude: { binary: "claude", args: (o) => cliArgs(o), parse: parseClaude, keep: keptClaude },
  codex: { binary: "codex", args: (o) => codexArgs(o), parse: parseCodex, keep: keptCodex },
};

/** The arguments as one line a person can paste: bare where safe, else in single quotes (PowerShell and POSIX shells read both). */
export const shellText = (words) => words.map((w) => (/^[A-Za-z0-9_./:=@%+,\\-]+$/.test(w) ? w : `'${w.replace(/'/g, "''")}'`)).join(" ");

/** The limits of a second attempt: the turn limit, the time limit and the budget doubled, and a numbered auto-compact window doubled up to the CLI's top. */
const doubled = (l) => ({ ...l, maxTurns: l.maxTurns * 2, timeoutMin: l.timeoutMin * 2, maxBudgetUsd: l.maxBudgetUsd === null ? null : l.maxBudgetUsd * 2, autocompact: typeof l.autocompact === "number" ? Math.min(l.autocompact * 2, 1000000) : l.autocompact });

/**
 * What one run needs to start: its harness, family, model id, the level the model takes for the run's effort step (the row's
 * effort.map, else the step as written), and its limits. A model id comes from `--models` for the class, else from the price table in
 * force: the family's row for the class, refused when it is a row of another class (the table's fallback to the next class up would
 * label a run with the wrong class).
 */
function planRun(r, { pricing, models, autocompact, maxTurns, maxBudgetUsd, timeoutMin }) {
  const harness = r.harness ?? "claude", family = r.family ?? HARNESS_FAMILY[harness] ?? "anthropic", effort = r.effort ?? null;
  if (!HARNESSES[harness]) throw new Error(`${r.run}: harness ${JSON.stringify(harness)} has no adapter; use ${Object.keys(HARNESSES).join(" or ")}`);
  let model = models[r.subject];
  if (!model) {
    const row = modelForClass(pricing, family, r.subject);
    if (!row) throw new Error(`no model id for subject class ${r.subject} in family ${family}: the table in force has no ${r.subject} row; pass --models ${r.subject}=<id>`);
    if (row.class !== r.subject) throw new Error(`family ${family} has no ${r.subject} row in the table in force (the next class up is ${row.id}); pass --models ${r.subject}=<id> to run that one as ${r.subject}`);
    model = row.id;
  }
  const level = effort === null ? null : (findModel(pricing, model)?.effort?.map?.[effort] ?? effort);
  const ac = autocompact[r.subject] ?? null;
  if (ac !== null && harness !== "claude") throw new Error(`--autocompact names ${r.subject}, a ${harness} subject; only the claude adapter sets a window`);
  const limits = { maxTurns, maxBudgetUsd, timeoutMin: timeoutMin * (SLOW_STEPS.includes(effort) ? 2 : 1), autocompact: ac };
  return { r, harness, family, effort, model, level, limits };
}

/** The time limit of one attempt: calls `fire` after `ms` and returns the cancel. A test passes its own, so that no result hangs on the machine's speed. */
const wallTimer = (fire, ms) => { const t = setTimeout(fire, ms); return () => clearTimeout(t); };

/**
 * Runs one prepared run through its harness. Resolves { run, ok, usage, error, limits }. `command` is [binary, ...leading args].
 * `attempt` names the file that says the tokens are unknown, where the time limit stopped a harness that had printed nothing.
 */
function runOneCli({ plan, runDir, command, limits, pricing, attempt, passEnv, startTimer, rawResult }) {
  const { r, harness, model, effort, level } = plan;
  const prompt = fs.readFileSync(r.prompt, "utf8");
  const started = Date.now();
  const timeoutMs = limits.timeoutMin * 60000;
  const args = HARNESSES[harness].args({ model, arm: r.arm, effort: level, maxTurns: limits.maxTurns, maxBudgetUsd: limits.maxBudgetUsd, autocompact: limits.autocompact, sandbox: r.sandbox, lastMessageFile: path.join(runDir, "codex-last-message.txt") });
  return new Promise((resolve) => {
    const child = spawn(command[0], [...command.slice(1), ...args], { cwd: r.sandbox, env: childEnv(process.env, passEnv), stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    let out = "", err = "", timedOut = false;
    const cancel = startTimer(() => { timedOut = true; child.kill(); }, timeoutMs);
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("error", (e) => { cancel(); resolve({ run: r.run, ok: false, error: `could not start ${command[0]}: ${e.message}`, limits: [] }); });
    child.on("close", (code) => {
      cancel();
      fs.writeFileSync(path.join(runDir, "cli-stderr.txt"), err.length > STDERR_KEPT ? `[cut: the last ${STDERR_KEPT} characters]\n${err.slice(-STDERR_KEPT)}` : err);
      const p = HARNESSES[harness].parse({ stdout: out, code, timedOut, timeoutMs, pricing, requested: model, wallMs: Date.now() - started, effort, level });
      if (p.raw) fs.writeFileSync(path.join(runDir, "cli-result.json"), `${JSON.stringify(rawResult ? p.raw : HARNESSES[harness].keep(p.raw), null, 2)}\n`);
      if (p.usage) fs.writeFileSync(path.join(runDir, "usage.json"), `${JSON.stringify(p.usage, null, 2)}\n`);
      // A stopped attempt still cost tokens. Where none were reported, a file beside the run says so; it is not usage.json,
      // so a later `run` starts the run again.
      const unknown = timedOut && (p.usage?.total_tokens ?? null) === null;
      if (unknown) fs.writeFileSync(path.join(runDir, `usage.attempt${attempt}.json`), `${JSON.stringify(unknownUsage(plan, Date.now() - started), null, 2)}\n`);
      resolve({ run: r.run, ok: p.usage ? !p.error : false, usage: p.usage ?? undefined, error: p.error, limits: p.limits, unknown });
    });
    child.stdin.on("error", () => { /* the child ended before it read the prompt; its exit is reported above */ });
    child.stdin.end(prompt);
  });
}

const STDERR_KEPT = 4000; // enough for a reason; the file goes into the repository

/** What usage.attempt<n>.json says of an attempt that the time limit stopped before its harness reported any usage. */
const unknownUsage = ({ harness, model, effort, level }, wallMs) => ({
  harness, effort, effort_level: level, model, tokens: "unknown",
  total_tokens: null, input_tokens: null, output_tokens: null, cache_creation_input_tokens: null, cache_read_input_tokens: null, usd_priced: null,
  price_basis: "unknown: the time limit stopped the attempt before the harness reported its usage", duration_ms: wallMs, is_error: true, terminal_reason: "time_limit",
});

/** Keeps the files of a first attempt beside the second's, named `.attempt1`. The record is copied here; the sandbox is cleaned next. */
function keepFirstAttempt(runDir, record) {
  for (const [from, to] of [["cli-result.json", "cli-result.attempt1.json"], ["cli-stderr.txt", "cli-stderr.attempt1.txt"], ["usage.json", "usage.attempt1.json"]]) {
    if (fs.existsSync(path.join(runDir, from))) fs.renameSync(path.join(runDir, from), path.join(runDir, to));
  }
  if (isNormalFile(record)) keepRecord(record, runDir, "attempt1");
}

/** Puts a sandbox back as `copy` holds it: what the first attempt wrote or changed is gone, and so is any record. */
function restoreSandbox(r, copy) {
  const remove = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }; // Windows can hold a folder a moment after its process ends
  fs.rmSync(r.record, remove);
  fs.rmSync(r.sandbox, remove);
  fs.cpSync(copy, r.sandbox, { recursive: true });
}

/**
 * One run: the first attempt, and after a harness limit a second in a clean sandbox with the limits doubled. An attempt that
 * ends with no usage at all leaves a clean sandbox too, and its part record as `record.unfinished.txt`.
 */
async function runWithRetry({ plan, runDir, manifestFile, limited, ...one }) {
  const { r } = plan;
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "sd-eval-clean-"));
  try {
    // A record from before this run is of an attempt that did not end well: it is kept apart, never collected as this run's.
    if (uncollected(r.sandbox, runDir)) keepRecord(r.record, runDir, "unfinished");
    fs.rmSync(r.record, { recursive: true, force: true });
    fs.cpSync(r.sandbox, copy, { recursive: true });
    const first = await runOneCli({ plan, runDir, limits: plan.limits, attempt: 1, ...one });
    if (!first.limits?.length) {
      // No usage.json: a later `run` starts this run again, so it must find the sandbox as `prepare` made it.
      if (!first.usage) {
        if (isNormalFile(r.record)) keepRecord(r.record, runDir, "unfinished");
        restoreSandbox(r, copy);
      }
      return first;
    }
    const retryLimits = doubled(plan.limits);
    keepFirstAttempt(runDir, r.record);
    let second;
    try {
      restoreSandbox(r, copy);
      second = await runOneCli({ plan, runDir, limits: retryLimits, attempt: 2, ...one });
    } catch (e) {
      second = { run: r.run, ok: false, error: `the sandbox could not be made clean, so no second attempt ran: ${e.message}`, limits: [] };
    }
    const tokensUnknown = [first, second].flatMap((a, i) => (a.unknown ? [i + 1] : []));
    patchManifestRun(manifestFile, r.run, { harness_limited: { reasons: first.limits, first_limits: plan.limits, retry_limits: retryLimits, retry_reasons: second.limits ?? [], retry_error: second.ok ? null : second.error, ...(tokensUnknown.length ? { tokens_unknown: tokensUnknown } : {}) } });
    limited.push(r.run);
    return { ...second, limited: first.limits };
  } finally {
    fs.rmSync(copy, { recursive: true, force: true });
  }
}

/**
 * Runs the prepared runs of `date` through each run's harness from its sandbox, `concurrency` at a time, and writes usage.json
 * (measured tokens and cost) and cli-result.json (the fields of keptClaude or keptCodex) beside each prompt. A run whose usage.json exists is skipped unless `force`.
 * A run cut short by the harness (limitsOf) is marked "harness-limited" in its manifest entry and run once more, in a clean
 * sandbox, with the limits doubled; its first attempt's files stay as `.attempt1`. `dryRun` plans every command and starts
 * nothing. `passEnv` names variables a child gets beyond childEnv's list, `startTimer` replaces the time limit's clock and
 * `rawResult` keeps the harness's whole result in cli-result.json: all three are for the tests. Returns { ran, skipped, failed, limited }, and { plan, passed, withheld } for a dry run.
 */
export async function runCli({ date, only, force = false, concurrency = 2, maxTurns = 40, maxBudgetUsd = null, timeoutMin = 20, models = {}, autocompact = {}, command = null, dryRun = false, runsRoot = path.join(REPO, "eval", "runs"), repoRoot = REPO, onRun = () => {}, passEnv = [], startTimer = wallTimer, rawResult = false }) {
  const m = loadManifest(runsRoot, date);
  const pricing = readJson(path.join(repoRoot, "pricing", newestTable(path.join(repoRoot, "pricing"))));
  for (const [subject, v] of Object.entries(autocompact)) if (!SUBJECT_CLASSES.includes(subject)) throw new Error(`--autocompact names subject ${JSON.stringify(subject)}; use ${SUBJECT_CLASSES.join(", ")}`); else checkAutocompact(v, subject);
  const commandFor = (harness) => (Array.isArray(command) ? command : command?.[harness] ?? [HARNESSES[harness].binary]);
  const chosen = m.runs.filter((r) => !only?.length || only.some((o) => r.run === o || r.scenario === o || r.scenario.startsWith(`${o}-`)));
  if (only?.length && !chosen.length) throw new Error(`--only names no prepared run in ${date}: ${only.join(", ")}`);
  const todo = chosen.filter((r) => force || !fs.existsSync(path.join(runsRoot, date, r.run, "usage.json")));
  const skipped = chosen.length - todo.length, failed = [], limited = [];
  const plans = todo.map((r) => planRun(r, { pricing, models, autocompact, maxTurns, maxBudgetUsd, timeoutMin }));
  if (dryRun) {
    const lines = plans.map((p) => {
      const runDir = path.join(runsRoot, date, p.r.run);
      const args = HARNESSES[p.harness].args({ model: p.model, arm: p.r.arm, effort: p.level, maxTurns: p.limits.maxTurns, maxBudgetUsd: p.limits.maxBudgetUsd, autocompact: p.limits.autocompact, sandbox: p.r.sandbox, lastMessageFile: path.join(runDir, "codex-last-message.txt") });
      return { run: p.r.run, harness: p.harness, family: p.family, model: p.model, effort: p.effort, level: p.level, cwd: p.r.sandbox, stdin: p.r.prompt, timeoutMin: p.limits.timeoutMin, command: [...commandFor(p.harness), ...args] };
    });
    return { ran: 0, skipped, failed, limited, plan: lines, passed: Object.keys(childEnv(process.env, passEnv)).sort(), withheld: withheldNames(process.env, passEnv) };
  }
  let next = 0, ran = 0;
  const worker = async () => {
    while (next < plans.length) {
      const plan = plans[next++];
      const runDir = path.join(runsRoot, date, plan.r.run), cmd = commandFor(plan.harness);
      const res = await runWithRetry({ plan, runDir, manifestFile: path.join(runsRoot, date, "manifest.json"), limited, command: cmd, pricing, passEnv, startTimer, rawResult });
      ran += 1;
      if (!res.ok) failed.push({ run: res.run, error: res.error });
      onRun(res);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, plans.length)) }, worker));
  return { ran, skipped, failed, limited };
}

/**
 * Copies each sandbox's record.md to record.txt, where it is a normal file under 1 MB. Returns { collected, missing (the runs
 * with no record taken) } and, where a record.md was there and not taken, `refused` with those runs, which `missing` lists too.
 */
export function collect({ date, runsRoot = path.join(REPO, "eval", "runs") }) {
  const m = loadManifest(runsRoot, date), missing = [], refused = [];
  for (const r of m.runs) {
    const found = statOf(r.record);
    if (!found) { missing.push(r.run); continue; }
    if (!found.isFile() || found.size >= RECORD_LIMIT_BYTES) { missing.push(r.run); refused.push(r.run); continue; }
    fs.copyFileSync(r.record, path.join(runsRoot, date, r.run, "record.txt"));
  }
  return { collected: m.runs.length - missing.length, missing, ...(refused.length ? { refused } : {}) };
}

/**
 * Scores every run of the day, writes score.json per run and the results file. A run with no record counts as a miss (rubric
 * section 2), except a harness-limited one and one that was never started, which are in no rate. Returns { scored (runs with a record), skipped (without), resultsFile }.
 */
export function score({ date, runsRoot = path.join(REPO, "eval", "runs"), repoRoot = REPO, resultsFile = path.join(repoRoot, "eval", `results-${date}.md`) }) {
  const m = loadManifest(runsRoot, date);
  const pricingName = newestTable(path.join(repoRoot, "pricing"));
  const pricing = readJson(path.join(repoRoot, "pricing", pricingName));
  const scores = [], subjectModels = {}, skipped = [], unrecorded = [], notStarted = [];
  // The scorer groups by cell (class, harness, family, effort, arm), so a day may hold several cells. A run made before Stage N2b has no
  // harness, family or effort in its manifest entry and takes the scorer's defaults (claude, anthropic, no effort named).
  const cellOf = (r) => ({ harness: r.harness ?? "claude", family: r.family ?? "anthropic", effort: r.effort ?? null });
  const cellId = (r) => `${r.subject}/${cellOf(r).harness}/${cellOf(r).family}/${cellOf(r).effort ?? "default"}/${r.arm}`;
  for (const r of m.runs) {
    const dir = path.join(runsRoot, date, r.run);
    const recordFile = path.join(dir, "record.txt"), record = fs.existsSync(recordFile) ? fs.readFileSync(recordFile, "utf8") : null;
    if (record === null) {
      skipped.push(r.run);
      // Prepared and never started: the folder holds the prompt and nothing of a run. It says nothing about the subject.
      if (!r.harness_limited && !["usage.json", "cli-result.json", "cli-stderr.txt"].some((f) => fs.existsSync(path.join(dir, f)))) { notStarted.push(r.run); continue; }
      // A harness-limited run that left no record still counts in Runs and Limited, and is in no rate (rubric section 8).
      if (r.harness_limited) { unrecorded.push({ subject: r.subject, arm: r.arm, ...cellOf(r) }); continue; }
    }
    const sc = readJson(path.join(repoRoot, "eval", "scenarios", `${r.scenario}.json`));
    const table = readJson(path.join(repoRoot, ...sc.table.split("/")));
    const usageFile = path.join(dir, "usage.json");
    const usage = fs.existsSync(usageFile) ? readJson(usageFile) : null;
    // The header names the model of each cell, not of each class: two cells of one class (sonnet at medium and at xhigh) show their own ids.
    if (typeof usage?.model === "string") subjectModels[cellId(r)] = usage.model;
    // The model note sets the factor of the decision cap above high (score.mjs capFactor); no note, or no usage.json, gives the scorer's default.
    const noteFile = typeof usage?.model === "string" && /^[A-Za-z0-9._-]+$/.test(usage.model) ? path.join(repoRoot, "models", `${usage.model}.md`) : null;
    const modelNote = noteFile && fs.existsSync(noteFile) ? fs.readFileSync(noteFile, "utf8") : null;
    const result = scoreRun({ scenario: sc, table, record, usage, pricing, subject: r.subject, arm: r.arm, cell: cellOf(r), harnessLimited: r.harness_limited ?? null, modelNote });
    fs.writeFileSync(path.join(dir, "score.json"), `${JSON.stringify(result, null, 2)}\n`);
    scores.push(result);
  }
  const recorded = m.runs.length - skipped.length;
  if (!recorded) throw new Error(`no run under ${path.join(runsRoot, date)} has a record.txt; run collect first`);
  const earlier = fs.readdirSync(path.join(repoRoot, "eval")).filter((n) => /^results-\d{4}-\d{2}-\d{2}\.md$/.test(n) && n !== path.basename(resultsFile)).sort().pop();
  const earlierSha = earlier ? fs.readFileSync(path.join(repoRoot, "eval", earlier), "utf8").match(/Subject prompt SHA-256: ([0-9a-f]{64})/)?.[1] : null;
  const promptNote = `Subject prompt SHA-256: ${m.prompt_sha256}; ${earlier ? (earlierSha === m.prompt_sha256 ? `unchanged since ${earlier}` : `changed since ${earlier}`) : "no earlier results file"}. Skill source: ${m.skill_source}, SKILL.md SHA-256 ${m.skill_sha256}${notStarted.length ? `. Prepared and never started, in no rate: ${notStarted.join(", ")}` : ""}`;
  const text = renderReport({ header: { date, commit: m.commit, tableName: `pricing/${pricingName}`, subjectModels, promptNote, unrecorded }, scores });
  fs.writeFileSync(resultsFile, text);
  return { scored: recorded, skipped, resultsFile };
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  let v;
  try {
    v = parseArgs({ args: rest, strict: true, options: { date: { type: "string" }, subjects: { type: "string" }, arms: { type: "string" }, only: { type: "string" }, skill: { type: "string" }, force: { type: "boolean" }, file: { type: "string" }, models: { type: "string" }, repeat: { type: "string" }, runner: { type: "string" }, concurrency: { type: "string" }, "max-turns": { type: "string" }, "max-budget-usd": { type: "string" }, "timeout-min": { type: "string" }, autocompact: { type: "string" }, harness: { type: "string" }, family: { type: "string" }, efforts: { type: "string" }, command: { type: "string" }, "dry-run": { type: "boolean" } } }).values;
  } catch (e) { die(`${e.message}; usage: prepare|run|usage|collect|score --date YYYY-MM-DD [--subjects haiku,sonnet] [--arms calculator,hand] [--only 03,04] [--skill <dir>] [--repeat <n>] [--harness claude|codex] [--family <name>] [--efforts low,high] [--force] [--dry-run]`); }
  const date = v.date ?? die("--date YYYY-MM-DD is required");
  const list = (s) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : undefined);
  try {
    if (cmd === "prepare") {
      const { runs, manifestFile } = prepare({ date, subjects: list(v.subjects) ?? DEFAULT_SUBJECTS, arms: list(v.arms) ?? ARMS, only: list(v.only), skillRoot: v.skill ? path.resolve(v.skill) : REPO, force: v.force, repeat: v.repeat === undefined ? 1 : Number(v.repeat), harness: v.harness ?? "claude", family: v.family, efforts: list(v.efforts) ?? [null] });
      for (const r of runs) console.log(`${r.run}\t${r.subject}\t${r.prompt}`);
      console.log(`prepared ${runs.length} run(s); manifest ${manifestFile} now lists ${readJson(manifestFile).runs.length}`);
    } else if (cmd === "run") {
      if (v.runner !== "cli") die("run needs --runner cli; the Agent path is driven by the orchestrating session (prompt.txt, then `usage`), not by this script");
      const num = (x, d) => (x === undefined ? d : Number(x));
      const models = v.models ? Object.fromEntries(list(v.models).map((p) => p.split("="))) : {};
      const autocompact = v.autocompact ? Object.fromEntries(list(v.autocompact).map((p) => p.split("="))) : {};
      // --command claude=<path>,codex=<path>: the program to start for a harness (the codex program of the Desktop app, say). Give an .exe on Windows.
      const command = v.command ? Object.fromEntries(list(v.command).map((p) => { const [h, ...rest] = p.split("="); if (!HARNESSES[h] || !rest.length) die(`--command takes harness=<path> with a harness of ${Object.keys(HARNESSES).join(", ")}, found ${JSON.stringify(p)}`); return [h, [rest.join("=")]]; })) : null;
      const tag = (res) => (res.limited?.length ? `	harness-limited (${res.limited.join(", ")}); run again with the limits doubled` : "");
      runCli({ date, only: list(v.only), force: v.force, concurrency: num(v.concurrency, 2), maxTurns: num(v["max-turns"], 40), maxBudgetUsd: v["max-budget-usd"] === undefined ? null : Number(v["max-budget-usd"]), timeoutMin: num(v["timeout-min"], 20), models, autocompact, command, dryRun: v["dry-run"],
        onRun: (res) => console.log(res.ok ? `${res.run}	ok	${res.usage.total_tokens} tokens	${res.usage.usd_priced ?? (res.usage.usd_low === null ? "n/a" : `between ${res.usage.usd_low} and ${res.usage.usd_high}`)} USD priced	${res.usage.usd_cli ?? "n/a"} USD by the CLI (${res.usage.cost_basis ?? "n/a"})${tag(res)}` : `${res.run}	FAILED	${res.error}${tag(res)}`) })
        .then(({ ran, skipped, failed, limited, plan, passed, withheld }) => {
          if (plan) {
            console.log(`dry run: ${plan.length} command(s) planned, none started, ${skipped} skipped with a usage.json. Each runs from its cwd with the prompt file on stdin.`);
            for (const p of plan) console.log(`${p.run}\t${p.harness}\tmodel ${p.model}\teffort ${p.effort ?? "default"}${p.level && p.level !== p.effort ? ` as ${p.level}` : ""}\ttimeout ${p.timeoutMin} min\n  cwd   ${p.cwd}\n  stdin ${p.stdin}\n  ${shellText(p.command)}`);
            console.log(`environment: the child gets these variables of this shell and no other: ${passed.join(", ")}; withheld: ${withheld.length ? withheld.join(", ") : "none"}; names only, no value is read out`);
            return;
          }
          console.log(`ran ${ran} run(s), skipped ${skipped} with a usage.json; ${failed.length} failed; ${limited.length} harness-limited and run again`); if (failed.length) process.exit(1);
        }).catch((e) => die(e.message));
    } else if (cmd === "usage") {
      if (!v.file || !v.models) die("usage needs --file <json array> and --models haiku=<id>,sonnet=<id>");
      const models = Object.fromEntries(list(v.models).map((p) => p.split("=")));
      console.log(`wrote usage.json for ${recordUsage({ date, entries: readJson(v.file), models }).written} run(s)`);
    } else if (cmd === "collect") {
      const { collected, missing, refused } = collect({ date });
      console.log(`collected ${collected} record(s)`);
      if (refused) console.error(`run: record.md not taken, because it is not a normal file under 1 MB: ${refused.join(", ")}; look at it in the run's sandbox`);
      if (missing.length) { console.error(`run: no record.md for: ${missing.join(", ")}`); process.exit(1); }
    } else if (cmd === "score") {
      const { scored, skipped, resultsFile } = score({ date });
      console.log(`scored ${scored} run(s); wrote ${resultsFile}${skipped.length ? `; no record for ${skipped.join(", ")} (each a miss, unless harness-limited)` : ""}`);
    } else die(`unknown command ${JSON.stringify(cmd)}; use prepare, run, usage, collect or score`);
  } catch (e) { die(e.message); }
}

if (isMainModule(import.meta.url)) main();
