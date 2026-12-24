// The installer (scripts/install.mjs) run as a child process with the home
// folder pointed at a temporary directory: dry run writes nothing, the
// payload carries the runnable scripts, --check finds files that are
// behind, --seed copies the protocol kit and refuses to overwrite, --hook
// and --unhook change only this hook's entries in the settings.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { stateDir } from "./dispatch-hook.mjs";
import { FIXTURES, homeEnv, ROOT, rm, run, tmpDir } from "./fixtures/helpers.mjs";

const INSTALL = path.join(ROOT, "scripts", "install.mjs");
const SKILL_DIR = (home) => path.join(home, ".claude", "skills", "session-dispatch");

function withDirs(label, fn) {
  const home = tmpDir(`${label}-home`);
  const repo = tmpDir(`${label}-repo`);
  try { fn(home, repo); } finally { rm(home); rm(repo); }
}
const install = (home, args) => run(INSTALL, args, { env: homeEnv(home) });
const listAll = (dir) => fs.readdirSync(dir, { recursive: true });

// Protocol section 9, file by file.
const SEED_FILES = [
  "AGENTS.md",
  "docs/operator-protocol.md",
  "docs/handoffs/README.md",
  ".claude/helpers/operator-protocol.cjs",
  ".claude/settings.json",
  ...["fable", "haiku", "opus", "sonnet"].map((c) => `ENGINEERING_PERSONA.${c}.md`),
  ...fs.readdirSync(path.join(ROOT, "ENGINEERING_PERSONA_LANGUAGES")).sort().map((n) => `ENGINEERING_PERSONA_LANGUAGES/${n}`),
  "docs/status.md",
  "docs/operator-preferences.json",
];

test("dry run writes nothing for every harness", () => {
  withDirs("dry", (home) => {
    const r = install(home, ["--harness", "all", "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /dry run, nothing written/);
    assert.deepEqual(fs.readdirSync(home), []);
  });
});

test("the payload carries the runnable scripts and not the gate, the installer or tests", () => {
  withDirs("payload", (home) => {
    const r = install(home, []);
    assert.equal(r.status, 0, r.out);
    const files = listAll(SKILL_DIR(home)).map((f) => f.split(path.sep).join("/"));
    assert.ok(files.includes("SKILL.md"));
    assert.ok(files.includes("scripts/pricing-new.mjs"), "the installed copy must be able to run its own refresh");
    assert.ok(files.includes("scripts/check-pricing.mjs"));
    assert.ok(files.includes("scripts/pricing-pull.mjs"), "the installed copy must be able to pull the newest table");
    assert.ok(files.includes("scripts/price-table.mjs"), "the pull command imports the table rules from its sibling");
    assert.ok(!files.includes("scripts/check.mjs"));
    assert.ok(!files.includes("scripts/install.mjs"));
    assert.ok(!files.some((f) => f.endsWith(".test.mjs") || f.startsWith("scripts/fixtures")));
  });
});

test("an installed copy runs its own pull command and writes the newer table into its own pricing/", () => {
  withDirs("pull", (home, source) => {
    assert.equal(install(home, []).status, 0);
    const pricing = path.join(SKILL_DIR(home), "pricing");
    const before = fs.readdirSync(pricing).sort();
    // A folder that stands for the public repository, holding one table newer than any shipped one.
    fs.writeFileSync(path.join(source, "2026-12-30.json"), fs.readFileSync(path.join(FIXTURES, "pricing-fresh.json"), "utf8").replaceAll("@TODAY@", "2026-12-30"));
    const script = path.join(SKILL_DIR(home), "scripts", "pricing-pull.mjs");
    const dry = run(script, ["--from", source, "--today", "2026-12-30", "--dry-run", "--accept-host", "example.test"]);
    assert.equal(dry.status, 0, dry.out);
    assert.deepEqual(fs.readdirSync(pricing).sort(), before);
    // The fixture's page host is not one of the installed tables', so the copy stops until it is named.
    assert.equal(run(script, ["--from", source, "--today", "2026-12-30"]).status, 7);
    const real = run(script, ["--from", source, "--today", "2026-12-30", "--accept-host", "example.test"]);
    assert.equal(real.status, 0, real.out);
    assert.deepEqual(fs.readdirSync(pricing).sort(), [...before, "2026-12-30.json"].sort());
    // The repository's own folder is untouched: the pull wrote into the installed copy only.
    assert.equal(fs.existsSync(path.join(ROOT, "pricing", "2026-12-30.json")), false);
    // A second pull finds nothing newer.
    assert.equal(run(script, ["--from", source, "--today", "2026-12-30"]).status, 3);
  });
});

test("the payload carries models/, and --check names a missing model note and lists an installed-only one", () => {
  withDirs("models", (home) => {
    assert.equal(install(home, []).status, 0);
    const note = path.join(SKILL_DIR(home), "models", "claude-fable-5-2.md");
    assert.equal(fs.readFileSync(note, "utf8"), fs.readFileSync(path.join(ROOT, "models", "claude-fable-5-2.md"), "utf8"));
    fs.rmSync(note);
    // A note that only the installed copy holds stays in force for its model (SKILL.md step 1.4.6),
    // so --check must show it (Stage F10: the paired check seeded this omission and no test failed).
    fs.writeFileSync(path.join(SKILL_DIR(home), "models", "claude-fable-9-9.md"), "a note the repository does not hold\n");
    const r = install(home, ["--check"]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /missing models\/claude-fable-5-2\.md/);
    assert.match(r.stdout, /extra {3}models\/claude-fable-9-9\.md/);
  });
});

test("--user is the explicit form of the default", () => {
  withDirs("user", (home) => {
    const a = install(home, ["--user", "--dry-run"]);
    const b = install(home, ["--dry-run"]);
    assert.equal(a.status, 0, a.out);
    assert.equal(a.stdout, b.stdout);
    assert.ok(a.stdout.includes(SKILL_DIR(home)), a.stdout);
  });
});

test("an unknown argument is refused with the accepted list", () => {
  withDirs("unknown", (home) => {
    const r = install(home, ["--usr"]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /unknown argument "--usr"; accepted:/);
    assert.deepEqual(fs.readdirSync(home), []);
  });
});

test("--check passes on a fresh install, names a changed and a missing file, and ignores extras", () => {
  withDirs("check", (home) => {
    assert.equal(install(home, []).status, 0);
    let r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /checked 1 installed copy, 0 file\(s\) behind/);

    // Same size, different bytes: only the hash can see it.
    const skill = path.join(SKILL_DIR(home), "SKILL.md");
    const original = fs.readFileSync(skill, "utf8");
    fs.writeFileSync(skill, original.replace("session-dispatch", "session-dispatcX"));
    assert.equal(fs.statSync(skill).size, Buffer.byteLength(original));
    fs.rmSync(path.join(SKILL_DIR(home), "templates", "handoff.md"));
    fs.writeFileSync(path.join(SKILL_DIR(home), "pricing", "2019-01-01.json"), "{}\n");
    r = install(home, ["--check"]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /behind {2}SKILL\.md \(repository \d+ bytes sha256 [0-9a-f]{12}, installed \d+ bytes sha256 [0-9a-f]{12}\)/);
    assert.match(r.stdout, /missing templates\/handoff\.md/);
    assert.match(r.stdout, /extra {3}pricing\/2019-01-01\.json/);
    assert.match(r.stdout, /2 of \d+ file\(s\) behind/);

    // --check is read only: with --dry-run the result is the same and nothing is written.
    const before = fs.readFileSync(path.join(SKILL_DIR(home), "SKILL.md"), "utf8");
    r = install(home, ["--check", "--dry-run"]);
    assert.equal(r.status, 1);
    assert.equal(fs.readFileSync(path.join(SKILL_DIR(home), "SKILL.md"), "utf8"), before);
  });
});

test("--check with nothing installed says so; naming an absent harness fails", () => {
  withDirs("check-none", (home) => {
    let r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /checked 0 installed copies, 0 file\(s\) behind \(nothing is installed/);
    r = install(home, ["--check", "--harness", "codex"]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /is not installed; run node scripts\/install\.mjs --harness codex/);
  });
});

test("--check covers a project copy", () => {
  withDirs("check-project", (home, repo) => {
    assert.equal(install(home, ["--project", repo]).status, 0);
    assert.equal(install(home, ["--check", "--project", repo]).status, 0);
    fs.appendFileSync(path.join(repo, ".claude", "skills", "session-dispatch", "SKILL.md"), "x");
    const r = install(home, ["--check", "--project", repo]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stdout, /behind {2}SKILL\.md/);
  });
});

test("--seed dry run lists every file of protocol section 9 and writes nothing", () => {
  withDirs("seed-dry", (home, repo) => {
    const r = install(home, ["--seed", repo, "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    for (const rel of SEED_FILES) assert.ok(r.stdout.includes(` ${rel}\n`), `dry run does not list ${rel}`);
    assert.match(r.stdout, new RegExp(`${SEED_FILES.length} of ${SEED_FILES.length} file\\(s\\) would be written`));
    assert.deepEqual(fs.readdirSync(repo), []);
  });
});

test("--seed produces a tree whose hook prints the reminder lines, with the skeletons reset", () => {
  withDirs("seed", (home, repo) => {
    const r = install(home, ["--seed", repo]);
    assert.equal(r.status, 0, r.out);
    for (const rel of SEED_FILES) assert.ok(fs.existsSync(path.join(repo, ...rel.split("/"))), `${rel} not written`);

    const hook = run(path.join(repo, ".claude", "helpers", "operator-protocol.cjs"), [], { cwd: repo, env: { CLAUDE_PROJECT_DIR: repo } });
    assert.equal(hook.status, 0, hook.out);
    assert.match(hook.stdout, /\[operator-protocol\] docs\/operator-protocol\.md is in force/);
    assert.match(hook.stdout, /No handoff on file yet/);
    assert.match(hook.stdout, /Unanswered operator question \(ste100:/);
    assert.match(hook.stdout, /Unanswered operator question \(autonomy:/);

    const prefs = JSON.parse(fs.readFileSync(path.join(repo, "docs", "operator-preferences.json"), "utf8"));
    for (const q of Object.values(prefs.questions)) assert.deepEqual([q.answer, q.asked, q.recorded, q.note], [null, null, null, null]);
    const status = fs.readFileSync(path.join(repo, "docs", "status.md"), "utf8");
    for (const h of ["## Done", "## In progress", "## To do", "## Decisions waiting"]) assert.ok(status.includes(`\n${h}\n`), h);
    assert.ok(!status.includes("Stage O1"), "status must not carry this project's rows");
    assert.deepEqual(fs.readdirSync(path.join(repo, "docs", "handoffs")), ["README.md"]);

    const agents = fs.readFileSync(path.join(repo, "AGENTS.md"), "utf8");
    assert.ok(agents.startsWith("Model class:"));
    assert.ok(agents.includes("## Operator protocol (always on)"));
    assert.ok(!agents.includes("## Daily commands"), "only the protocol section is seeded");
    const settings = JSON.parse(fs.readFileSync(path.join(repo, ".claude", "settings.json"), "utf8"));
    assert.ok(JSON.stringify(settings.hooks.SessionStart).includes("operator-protocol.cjs"));
  });
});

test("--seed is idempotent and refuses to overwrite a changed file unless --force", () => {
  withDirs("seed-force", (home, repo) => {
    assert.equal(install(home, ["--seed", repo]).status, 0);
    let r = install(home, ["--seed", repo]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /0 written, \d+ unchanged/);

    const proto = path.join(repo, "docs", "operator-protocol.md");
    fs.writeFileSync(proto, "local text\n");
    r = install(home, ["--seed", repo]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stderr, /already differ: docs\/operator-protocol\.md; nothing written/);
    assert.equal(fs.readFileSync(proto, "utf8"), "local text\n");

    r = install(home, ["--seed", repo, "--force"]);
    assert.equal(r.status, 0, r.out);
    assert.equal(fs.readFileSync(proto, "utf8"), fs.readFileSync(path.join(ROOT, "docs", "operator-protocol.md"), "utf8"));
  });
});

test("--seed merges into an existing AGENTS.md and settings.json only with --force", () => {
  withDirs("seed-merge", (home, repo) => {
    const agents = path.join(repo, "AGENTS.md");
    const settings = path.join(repo, ".claude", "settings.json");
    fs.mkdirSync(path.dirname(settings), { recursive: true });
    fs.writeFileSync(agents, "# My project\n\nOwn rules.\n");
    fs.writeFileSync(settings, JSON.stringify({ permissions: { allow: ["Bash(node:*)"] } }));

    let r = install(home, ["--seed", repo]);
    assert.equal(r.status, 1, r.out);
    assert.equal(fs.readFileSync(agents, "utf8"), "# My project\n\nOwn rules.\n");

    r = install(home, ["--seed", repo, "--force"]);
    assert.equal(r.status, 0, r.out);
    const merged = fs.readFileSync(agents, "utf8");
    assert.ok(merged.startsWith("Model class:"));
    assert.ok(merged.includes("# My project\n\nOwn rules."), "the project's own text survives");
    assert.ok(merged.includes("## Operator protocol (always on)"));
    const s = JSON.parse(fs.readFileSync(settings, "utf8"));
    assert.deepEqual(s.permissions, { allow: ["Bash(node:*)"] });
    assert.equal(s.hooks.SessionStart.length, 1);

    // A second forced run changes nothing further.
    r = install(home, ["--seed", repo, "--force"]);
    assert.equal(r.status, 0, r.out);
    assert.equal(fs.readFileSync(agents, "utf8"), merged);
    assert.equal(JSON.parse(fs.readFileSync(settings, "utf8")).hooks.SessionStart.length, 1);
  });
});

test("--seed refuses invalid settings.json even with --force, this repository, and mixed modes", () => {
  withDirs("seed-refuse", (home, repo) => {
    fs.mkdirSync(path.join(repo, ".claude"));
    fs.writeFileSync(path.join(repo, ".claude", "settings.json"), "{ not json");
    let r = install(home, ["--seed", repo, "--force"]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stderr, /not valid JSON/);
    assert.equal(fs.readFileSync(path.join(repo, ".claude", "settings.json"), "utf8"), "{ not json");

    r = install(home, ["--seed", ROOT, "--dry-run"]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /this repository/);

    r = install(home, ["--seed", repo, "--harness", "codex"]);
    assert.equal(r.status, 1);
    r = install(home, ["--force"]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--force applies to --seed only/);
  });
});

// --- --hook and --unhook -------------------------------------------------

const SETTINGS = (home) => path.join(home, ".claude", "settings.json");
const HOOK_FILE = (home) => path.join(SKILL_DIR(home), "scripts", "dispatch-hook.mjs");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const backups = (home) => fs.readdirSync(path.join(home, ".claude")).filter((n) => n.startsWith("settings.json.bak-")).sort();
const script = (home) => HOOK_FILE(home).split("\\").join("/");
// Exec form: no shell reads the path, so a "$" or a space in the home folder's name stays itself.
const handler = (home) => ({ type: "command", command: "node", args: [script(home)], timeout: 30, onFailure: "continue" });
// The form that the version before wrote.
const stringHandler = (home) => ({ type: "command", command: `node "${script(home)}"`, timeout: 30, onFailure: "continue" });
const HOOK_GROUPS = (home) => ({
  UserPromptExpansion: { matcher: "session-dispatch", hooks: [handler(home)] },
  PreToolUse: { matcher: "^(Skill|Agent|Task|Workflow)$|(^|__)start_session$", hooks: [handler(home)] },
});

// Other people's settings: each entry must survive --hook and --unhook.
const OTHER_SETTINGS = {
  permissions: { allow: ["Bash(node:*)"] },
  env: { A: "b" },
  hooks: {
    SessionStart: [{ hooks: [{ type: "command", command: "node \"C:/other/start.mjs\"" }] }],
    PreToolUse: [
      { matcher: "Bash", hooks: [{ type: "command", command: "guard.exe", args: ["-x"], timeout: 5 }] },
      { matcher: "Agent", hooks: [{ type: "prompt", prompt: "is this safe?" }] },
    ],
  },
};

function installed(home, settings) {
  assert.equal(install(home, []).status, 0);
  if (settings !== undefined) fs.writeFileSync(SETTINGS(home), typeof settings === "string" ? settings : JSON.stringify(settings, null, 4) + "\n");
}

test("--hook refuses when the installed hook file is not there", () => {
  withDirs("hook-absent", (home) => {
    const r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stderr, /dispatch-hook\.mjs is not there; run node scripts\/install\.mjs first/);
    assert.deepEqual(fs.readdirSync(home), []);
  });
});

test("--hook writes the two entries, and a second run changes nothing", () => {
  withDirs("hook-new", (home) => {
    installed(home);
    let r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 0, r.out);
    const groups = HOOK_GROUPS(home);
    assert.deepEqual(readJson(SETTINGS(home)), { hooks: { UserPromptExpansion: [groups.UserPromptExpansion], PreToolUse: [groups.PreToolUse] } });
    assert.ok(!script(home).includes("\\"));
    assert.deepEqual(backups(home), [], "there was no file to back up");

    const bytes = fs.readFileSync(SETTINGS(home), "utf8");
    r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /already installed; nothing written/);
    assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), bytes);
    assert.deepEqual(backups(home), []);
  });
});

test("--hook keeps each other entry, makes a dated backup, and --unhook removes only this hook", () => {
  withDirs("hook-merge", (home) => {
    installed(home, OTHER_SETTINGS);
    const before = fs.readFileSync(SETTINGS(home), "utf8");
    let r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 0, r.out);
    const groups = HOOK_GROUPS(home);
    const merged = readJson(SETTINGS(home));
    assert.deepEqual(merged, {
      ...OTHER_SETTINGS,
      hooks: {
        ...OTHER_SETTINGS.hooks,
        UserPromptExpansion: [groups.UserPromptExpansion],
        PreToolUse: [...OTHER_SETTINGS.hooks.PreToolUse, groups.PreToolUse],
      },
    });
    assert.match(fs.readFileSync(SETTINGS(home), "utf8"), /^\{\n {4}"permissions"/, "the file keeps its indent");
    assert.equal(backups(home).length, 1);
    assert.match(backups(home)[0], /^settings\.json\.bak-\d{4}-\d{2}-\d{2}$/);
    assert.equal(fs.readFileSync(path.join(home, ".claude", backups(home)[0]), "utf8"), before);

    r = install(home, ["--unhook", "claude"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(readJson(SETTINGS(home)), OTHER_SETTINGS);
    assert.equal(backups(home).length, 1, "one backup for each day");
    assert.equal(fs.readFileSync(path.join(home, ".claude", backups(home)[0]), "utf8"), before, "the first backup of the day holds the original");
    assert.match(r.stdout, /bak-\d{4}-\d{2}-\d{2}/, "the backup is named even when this run did not make it");

    const after = fs.readFileSync(SETTINGS(home), "utf8");
    r = install(home, ["--unhook", "claude"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /not installed; nothing written/);
    assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), after);
    assert.equal(backups(home).length, 1);
  });
});

test("an entry of the old string form is this hook's: --hook replaces it and --unhook removes it", () => {
  withDirs("hook-old-form", (home) => {
    const groups = HOOK_GROUPS(home);
    const old = { hooks: { UserPromptExpansion: [{ ...groups.UserPromptExpansion, hooks: [stringHandler(home)] }], PreToolUse: [{ ...groups.PreToolUse, hooks: [stringHandler(home)] }] } };
    installed(home, old);
    let r = install(home, ["--check"]);
    assert.match(r.stdout, /^hook \(claude\): installed with entries that differ/m);

    r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(readJson(SETTINGS(home)), { hooks: { UserPromptExpansion: [groups.UserPromptExpansion], PreToolUse: [groups.PreToolUse] } });

    fs.writeFileSync(SETTINGS(home), JSON.stringify(old));
    r = install(home, ["--unhook", "claude"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(readJson(SETTINGS(home)), {});
  });
});

// A preload that makes one file system call on the settings fail, as a full or locked disk would.
const FAILURES = {
  rename: `const real = fs.renameSync; fs.renameSync = (from, to) => { if (String(to).endsWith("settings.json")) fail("rename"); return real(from, to); };`,
  write: `const real = fs.writeFileSync; fs.writeFileSync = (file, data, ...rest) => { if (String(file).includes("settings.json.tmp-")) { real(file, String(data).slice(0, 5)); fail("write"); } return real(file, data, ...rest); };`,
  backup: `fs.copyFileSync = () => fail("copyfile");`,
};

test("a write that fails leaves the settings as they were, no temp file, and one line with no stack", () => {
  withDirs("hook-fail", (home, repo) => {
    installed(home, OTHER_SETTINGS);
    const before = fs.readFileSync(SETTINGS(home), "utf8");
    for (const [name, body] of Object.entries(FAILURES)) {
      const preload = path.join(repo, `${name}.cjs`);
      fs.writeFileSync(preload, `const fs = require("node:fs"); const fail = (op) => { const e = new Error("ENOSPC: no space left on device, " + op); e.code = "ENOSPC"; throw e; }; ${body}\n`);
      const r = spawnSync(process.execPath, ["--require", preload, INSTALL, "--hook", "claude"], { encoding: "utf8", env: { ...process.env, ...homeEnv(home) } });
      assert.equal(r.status, 1, `${name}: ${r.stdout}${r.stderr}`);
      assert.equal(r.stderr.trim().split("\n").length, 1, `${name}: ${r.stderr}`);
      assert.match(r.stderr, /^install: .*ENOSPC.*nothing changed/, name);
      assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), before, name);
      assert.deepEqual(fs.readdirSync(path.join(home, ".claude")).filter((n) => n.includes(".tmp-")), [], name);
    }
  });
});

test("--unhook keeps another handler in the same group, and --hook replaces an outdated entry", () => {
  withDirs("hook-shared", (home) => {
    const mine = { type: "command", command: "node \"D:\\old\\home\\.claude\\skills\\session-dispatch\\scripts\\dispatch-hook.mjs\"" };
    const theirs = { type: "command", command: "node theirs.mjs" };
    installed(home, { hooks: { PreToolUse: [{ matcher: "Agent", hooks: [theirs, mine] }] } });
    let r = install(home, ["--unhook", "claude"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(readJson(SETTINGS(home)), { hooks: { PreToolUse: [{ matcher: "Agent", hooks: [theirs] }] } });

    fs.writeFileSync(SETTINGS(home), JSON.stringify({ hooks: { PreToolUse: [{ matcher: "Agent", hooks: [mine] }] } }));
    r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 0, r.out);
    const groups = HOOK_GROUPS(home);
    assert.deepEqual(readJson(SETTINGS(home)), { hooks: { PreToolUse: [groups.PreToolUse], UserPromptExpansion: [groups.UserPromptExpansion] } });
  });
});

test("--hook and --unhook with --dry-run write nothing", () => {
  withDirs("hook-dry", (home) => {
    installed(home, OTHER_SETTINGS);
    const before = fs.readFileSync(SETTINGS(home), "utf8");
    let r = install(home, ["--hook", "claude", "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /dry run, nothing written/);
    assert.ok(r.stdout.includes("UserPromptExpansion") && r.stdout.includes("dispatch-hook.mjs"), r.stdout);
    assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), before);

    assert.equal(install(home, ["--hook", "claude"]).status, 0);
    const hooked = fs.readFileSync(SETTINGS(home), "utf8");
    r = install(home, ["--unhook", "claude", "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /dry run, nothing written/);
    assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), hooked);
    assert.equal(backups(home).length, 1);
  });
});

test("a settings file that is not valid JSON, or not of the expected shape, is refused and left as it is", () => {
  withDirs("hook-bad", (home) => {
    installed(home);
    for (const text of ["{ not json", "[1]", "{\"hooks\": []}", "{\"hooks\": {\"PreToolUse\": {}}}"]) {
      for (const flag of ["--hook", "--unhook"]) {
        fs.writeFileSync(SETTINGS(home), text);
        const r = install(home, [flag, "claude"]);
        assert.equal(r.status, 1, `${flag} ${text}: ${r.out}`);
        assert.match(r.stderr, /nothing written/);
        assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), text);
        assert.deepEqual(backups(home), []);
      }
    }
  });
});

test("a settings file with a byte order mark is read and keeps it", () => {
  withDirs("hook-bom", (home) => {
    installed(home, "\uFEFF{\r\n  \"env\": {}\r\n}\r\n");
    const r = install(home, ["--hook", "claude"]);
    assert.equal(r.status, 0, r.out);
    const text = fs.readFileSync(SETTINGS(home), "utf8");
    assert.ok(text.startsWith("\uFEFF{\r\n  \"env\""), JSON.stringify(text.slice(0, 20)));
    assert.ok(!/[^\r]\n/.test(text), "the line ends stay as they were");
  });
});

test("--hook refuses another harness and another mode", () => {
  withDirs("hook-modes", (home) => {
    for (const args of [["--hook", "codex"], ["--unhook", "all"], ["--hook"], ["--hook", "claude", "--check"], ["--hook", "claude", "--unhook", "claude"], ["--hook", "claude", "--harness", "claude"], ["--unhook", "claude", "--user"]]) {
      const r = install(home, args);
      assert.equal(r.status, 1, `${args.join(" ")}: ${r.out}`);
    }
    assert.deepEqual(fs.readdirSync(home), []);
  });
});

test("--check reports the hook's state and its exit code does not change", () => {
  withDirs("hook-check", (home) => {
    installed(home);
    let r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /^hook \(claude\): not installed/m);

    assert.equal(install(home, ["--hook", "claude"]).status, 0);
    r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /^hook \(claude\): installed in /m);

    fs.writeFileSync(SETTINGS(home), fs.readFileSync(SETTINGS(home), "utf8").replaceAll("/.claude/skills/", "/gone/skills/"));
    r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /^hook \(claude\): installed with a path that does not exist: .*gone\/skills\/session-dispatch\/scripts\/dispatch-hook\.mjs/m);

    // The same, for an entry of the old string form.
    fs.writeFileSync(SETTINGS(home), JSON.stringify({ hooks: { PreToolUse: [{ matcher: "Agent", hooks: [{ type: "command", command: "node \"C:/gone/skills/session-dispatch/scripts/dispatch-hook.mjs\"" }] }] } }));
    r = install(home, ["--check"]);
    assert.match(r.stdout, /^hook \(claude\): installed with a path that does not exist: C:\/gone\/skills\//m);

    fs.writeFileSync(SETTINGS(home), JSON.stringify({ hooks: { UserPromptExpansion: [HOOK_GROUPS(home).UserPromptExpansion] } }));
    r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /^hook \(claude\): installed in part/m);

    fs.writeFileSync(SETTINGS(home), "{ not json");
    r = install(home, ["--check"]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.stdout, /^hook \(claude\): unknown, .*not valid JSON/m);
  });
});

test("the installed hook runs: arm, then refuse a start with no line", () => {
  withDirs("hook-run", (home, repo) => {
    installed(home);
    assert.equal(install(home, ["--hook", "claude"]).status, 0);
    const env = { ...process.env, TEMP: repo, TMP: repo, TMPDIR: repo, SESSION_DISPATCH_HOOK: "" };
    // As the settings say: the program and its arguments, with no shell.
    const [{ command, args }] = readJson(SETTINGS(home)).hooks.PreToolUse[0].hooks;
    const send = (input) => spawnSync(command, args, { input: JSON.stringify({ session_id: "s1", cwd: repo, ...input }), encoding: "utf8", env });
    assert.equal(send({ hook_event_name: "UserPromptExpansion", command_name: "session-dispatch" }).stdout, "");
    assert.ok(fs.existsSync(path.join(stateDir(repo), "s1.json")));
    const r = send({ hook_event_name: "PreToolUse", tool_name: "Agent", tool_input: { prompt: "x" } });
    // A tree without the checker fails open with a warning.
    const out = JSON.parse(r.stdout);
    if (fs.existsSync(path.join(ROOT, "scripts", "plan-check.mjs"))) assert.equal(out.hookSpecificOutput.permissionDecision, "deny");
    else assert.match(out.systemMessage, /session-dispatch hook/);
  });
});

// --- the security review of 2026-12-24 (V3E) ------------------------------

test("V3E-2: a seeded project has no standing approval, and the copied protocol claims none", () => {
  withDirs("seed-approvals", (home, repo) => {
    assert.equal(install(home, ["--seed", repo]).status, 0);
    assert.deepEqual(readJson(path.join(repo, "docs", "operator-preferences.json")).approvals, {});
    assert.doesNotMatch(fs.readFileSync(path.join(repo, "docs", "operator-protocol.md"), "utf8"), /push_origin/);
  });
});

// A folder link: a junction on Windows, which needs no right that a symbolic link needs.
function linkDir(t, target, at) {
  try {
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(target, at, "junction");
    return true;
  } catch (e) {
    if (e.code !== "EPERM" && e.code !== "EACCES") throw e;
    t.skip(`links are refused here (${e.code})`);
    return false;
  }
}
const treeOf = (dir) => listAll(dir).map((f) => f.split(path.sep).join("/")).sort();

for (const [label, link] of [["the .claude folder", ".claude"], ["the skill folder", ".claude/skills/session-dispatch"], ["a folder below the skill folder", ".claude/skills/session-dispatch/scripts"]]) {
  test(`V3E-4: --project stops before the first write when ${label} is a link out of the project`, (t) => {
    withDirs("project-link", (home, repo) => {
      const outside = path.join(home, "outside");
      fs.mkdirSync(outside);
      fs.writeFileSync(path.join(outside, "SKILL.md"), "not ours\n");
      if (!linkDir(t, outside, path.join(repo, ...link.split("/")))) return;
      for (const extra of [[], ["--dry-run"], ["--harness", "all"]]) {
        const r = install(home, ["--project", repo, ...extra]);
        assert.equal(r.status, 1, r.out);
        assert.match(r.stderr, /is a link to .*outside.*nothing written/s);
        assert.ok(r.stderr.includes(path.join(repo, ...link.split("/"))), `the link is named: ${r.stderr}`);
        assert.deepEqual(treeOf(outside), ["SKILL.md"]);
        assert.equal(fs.readFileSync(path.join(outside, "SKILL.md"), "utf8"), "not ours\n");
        assert.deepEqual(fs.readdirSync(home), ["outside"], "no user copy either");
      }
    });
  });
}

test("V3E-4: --seed does not write through .claude into the user's settings", (t) => {
  withDirs("seed-link", (home, repo) => {
    const userClaude = path.join(home, ".claude");
    fs.mkdirSync(userClaude);
    const settings = JSON.stringify({ env: { TOKEN: "test-only" } });
    fs.writeFileSync(path.join(userClaude, "settings.json"), settings);
    if (!linkDir(t, userClaude, path.join(repo, ".claude"))) return;
    for (const extra of [[], ["--force"], ["--force", "--dry-run"]]) {
      const r = install(home, ["--seed", repo, ...extra]);
      assert.equal(r.status, 1, r.out);
      assert.match(r.stderr, /is a link to .*nothing written/s);
      assert.equal(fs.readFileSync(path.join(userClaude, "settings.json"), "utf8"), settings);
      assert.deepEqual(treeOf(userClaude), ["settings.json"]);
      assert.deepEqual(treeOf(repo).filter((f) => f !== ".claude" && !f.startsWith(".claude/")), [], "nothing else was written");
    }
  });
});

test("V3E-4: a link that leads nowhere is refused, and a link that stays inside the project is used", (t) => {
  withDirs("seed-link-ok", (home, repo) => {
    const inside = path.join(repo, "tools", "claude");
    fs.mkdirSync(inside, { recursive: true });
    if (!linkDir(t, inside, path.join(repo, ".claude"))) return;
    let r = install(home, ["--seed", repo]);
    assert.equal(r.status, 0, r.out);
    assert.ok(fs.existsSync(path.join(inside, "settings.json")));
    r = install(home, ["--project", repo]);
    assert.equal(r.status, 0, r.out);
    assert.ok(fs.existsSync(path.join(inside, "skills", "session-dispatch", "SKILL.md")));

    fs.rmSync(inside, { recursive: true });
    r = install(home, ["--project", repo]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.stderr, /is a link that leads nowhere.*nothing written/s);
  });
});

test("a file where a folder must be is refused before the first write, by --seed and by --project", () => {
  for (const [mode, name] of [["--seed", "docs"], ["--project", ".claude"]]) {
    withDirs("file-for-folder", (home, repo) => {
      fs.writeFileSync(path.join(repo, name), "mine\n");
      const r = install(home, [mode, repo]);
      assert.equal(r.status, 1, r.out);
      assert.match(r.stderr, /is not a folder.*nothing written/s, mode);
      assert.deepEqual(fs.readdirSync(repo), [name], mode);
    });
  }
});

const seededTexts = (repo) => Object.fromEntries(treeOf(repo).filter((f) => fs.statSync(path.join(repo, f)).isFile()).map((f) => [f, fs.readFileSync(path.join(repo, f), "utf8")]));
// A project with its own text in three files that --seed replaces or merges.
function ownProject(repo, settings) {
  fs.mkdirSync(path.join(repo, ".claude"), { recursive: true });
  fs.mkdirSync(path.join(repo, "docs"), { recursive: true });
  fs.writeFileSync(path.join(repo, "AGENTS.md"), "# Mine\n");
  fs.writeFileSync(path.join(repo, "docs", "operator-protocol.md"), "my protocol\n");
  fs.writeFileSync(path.join(repo, ".claude", "settings.json"), settings);
}

test("V3E-16: --seed --force writes nothing when the settings cannot be merged", () => {
  for (const settings of ['{"hooks":{"SessionStart":{}}}', '{"hooks":{"SessionStart":"x"}}', '{"hooks":[]}', "[1]", "null", "{ not json"]) {
    withDirs("seed-half", (home, repo) => {
      ownProject(repo, settings);
      const before = seededTexts(repo);
      for (const extra of [["--dry-run"], []]) {
        const r = install(home, ["--seed", repo, "--force", ...extra]);
        assert.equal(r.status, 1, `${settings}: ${r.out}`);
        assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr);
        assert.match(r.stderr, /nothing written/, settings);
        assert.deepEqual(seededTexts(repo), before, settings);
      }
    });
  }
});

test("V3E-16: settings with a byte order mark are merged and keep it, once", () => {
  withDirs("seed-bom", (home, repo) => {
    ownProject(repo, '\uFEFF{"env":{"A":"b"}}');
    const file = path.join(repo, ".claude", "settings.json");
    for (const round of [1, 2]) {
      const r = install(home, ["--seed", repo, "--force"]);
      assert.equal(r.status, 0, `${round}: ${r.out}`);
      const text = fs.readFileSync(file, "utf8");
      assert.ok(text.startsWith("\uFEFF{"), `round ${round}`);
      const s = JSON.parse(text.slice(1));
      assert.deepEqual(s.env, { A: "b" });
      assert.equal(s.hooks.SessionStart.length, 1, `round ${round}`);
    }
  });
});

test("V3E-16: --seed --force keeps a dated copy of each file that it replaces, and no copy is overwritten", () => {
  withDirs("seed-backup", (home, repo) => {
    ownProject(repo, '{"env":{}}');
    const before = seededTexts(repo);
    const copies = () => treeOf(repo).filter((f) => /\.bak-\d{4}-\d{2}-\d{2}(\.\d+)?$/.test(f));
    let r = install(home, ["--seed", repo, "--force", "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(copies(), []);
    r = install(home, ["--seed", repo, "--force"]);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(copies().map((f) => f.replace(/\.bak-.*/, "")), [".claude/settings.json", "AGENTS.md", "docs/operator-protocol.md"]);
    for (const copy of copies()) assert.equal(fs.readFileSync(path.join(repo, copy), "utf8"), before[copy.replace(/\.bak-.*/, "")], copy);
    assert.match(r.stdout, /docs\/operator-protocol\.md\.bak-/);
    const protocol = path.join(repo, "docs", "operator-protocol.md");
    fs.writeFileSync(protocol, "my second text\n");
    assert.equal(install(home, ["--seed", repo, "--force"]).status, 0);
    const kept = copies().filter((f) => f.startsWith("docs/operator-protocol.md")).map((f) => fs.readFileSync(path.join(repo, f), "utf8"));
    assert.deepEqual(kept.sort(), ["my protocol\n", "my second text\n"]);
  });
});

// A preload that records how the temporary file of the settings is made.
const RECORD = (log) => `const fs = require("node:fs"); const real = fs.writeFileSync;
fs.writeFileSync = (file, data, options) => {
  if (String(file).includes("settings.json.tmp-")) real(${JSON.stringify(log)}, JSON.stringify(options ?? null));
  return real(file, data, options);
};`;

test("V3E-18: the temporary file of the settings is made new, with the mode of the settings file", () => {
  withDirs("hook-mode", (home, repo) => {
    installed(home, OTHER_SETTINGS);
    fs.chmodSync(SETTINGS(home), 0o600);
    const mode = fs.statSync(SETTINGS(home)).mode & 0o777;
    const log = path.join(repo, "options.json");
    const preload = path.join(repo, "record.cjs");
    fs.writeFileSync(preload, RECORD(log));
    const r = spawnSync(process.execPath, ["--require", preload, INSTALL, "--hook", "claude"], { encoding: "utf8", env: { ...process.env, ...homeEnv(home) } });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
    assert.deepEqual(readJson(log), { flag: "wx", mode });
    if (process.platform !== "win32") assert.equal(fs.statSync(SETTINGS(home)).mode & 0o777, 0o600);
  });
});

test("V3E-18: a file that already has the temporary name is neither written through nor removed", () => {
  withDirs("hook-taken", (home, repo) => {
    installed(home, OTHER_SETTINGS);
    const before = fs.readFileSync(SETTINGS(home), "utf8");
    const preload = path.join(repo, "taken.cjs");
    fs.writeFileSync(preload, `require("node:fs").writeFileSync(${JSON.stringify(SETTINGS(home))} + ".tmp-" + process.pid, "not ours");`);
    const r = spawnSync(process.execPath, ["--require", preload, INSTALL, "--hook", "claude"], { encoding: "utf8", env: { ...process.env, ...homeEnv(home) } });
    assert.equal(r.status, 1, `${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /EEXIST.*nothing changed/);
    assert.equal(fs.readFileSync(SETTINGS(home), "utf8"), before);
    const left = fs.readdirSync(path.join(home, ".claude")).filter((n) => n.includes(".tmp-"));
    assert.equal(left.length, 1);
    assert.equal(fs.readFileSync(path.join(home, ".claude", left[0]), "utf8"), "not ours");
  });
});
