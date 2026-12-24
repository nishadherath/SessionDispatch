// The evaluation runner's CLI path (eval/run.mjs `run --runner cli`) against a stand-in
// for `claude -p` (scripts/fixtures/fake-claude.mjs): the arguments each run gets, the
// sandbox it runs in, the usage.json it writes, and what it skips or reports as failed.
// No real subject is started; Stage S4's dry run did that once, by hand.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { modelForClass } from "./dispatch-core.mjs";
import { newestTableFile } from "./price-table.mjs";
import { FIXTURES, ROOT, rm, run, tmpDir } from "./fixtures/helpers.mjs";
import { CLI_TOOLS, EFFORT_STEPS, childEnv, cliArgs, codexArgs, collect, limitsOf, prepare, runCli, score, shellText, usageFromCli, usageFromCodex, withheldNames } from "../eval/run.mjs";

const pricing = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", "2026-10-29.json"), "utf8"));
// The model the runner picks for a class, looked up in the newest table so that a price refresh does not break these tests.
const NEWEST = JSON.parse(fs.readFileSync(newestTableFile(path.join(ROOT, "pricing")), "utf8"));
const modelOf = (cls) => modelForClass(NEWEST, "anthropic", cls).id;
const fake = [process.execPath, path.join(FIXTURES, "fake-claude.mjs")];
const fakeCodex = [process.execPath, path.join(FIXTURES, "fake-codex.mjs")];
// The variables that steer the stand-ins. A subject's environment holds permitted names only, so a test names them.
const PASS = ["FAKE_CLAUDE_MODE", "FAKE_CODEX_MODE"];
// The stand-ins print the arguments, the folder and the variable names they got. A run keeps only the reduced result (V3E-14), so a test that reads those asks for all of it.
const ALL = { rawResult: true };

function setup(work, { subjects = ["sonnet"], arms = ["hand"], only = ["03"] } = {}) {
  const runsRoot = path.join(work, "runs");
  const out = prepare({ date: "2026-11-05", subjects, arms, only, runsRoot, sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT });
  return { runsRoot, out, dir: (r) => path.join(runsRoot, "2026-11-05", r.run) };
}

test("cliArgs isolates the subject from the user's skills and settings and grants tools by arm", () => {
  const hand = cliArgs({ model: "claude-sonnet-5-5", arm: "hand" });
  assert.deepEqual(hand.slice(0, 5), ["-p", "--model", "claude-sonnet-5-5", "--output-format", "json"]);
  for (const flag of ["--disable-slash-commands", "--no-session-persistence"]) assert.ok(hand.includes(flag), flag);
  assert.equal(hand[hand.indexOf("--setting-sources") + 1], "project");
  assert.equal(hand[hand.indexOf("--tools") + 1], "Read,Write");
  assert.doesNotMatch(hand.join(" "), /Bash|max-budget/);
  const calc = cliArgs({ model: "claude-sonnet-5-5", arm: "calculator", maxBudgetUsd: 3 });
  assert.equal(calc[calc.indexOf("--tools") + 1], "Read,Write,Bash");
  assert.match(calc[calc.indexOf("--allowedTools") + 1], /Bash\(node scripts\/dispatch\.mjs \*\)/);
  assert.equal(calc[calc.indexOf("--max-budget-usd") + 1], "3");
  assert.throws(() => cliArgs({ model: "m", arm: "both" }), /arm/);
});

test("prepare puts the model notes in each sandbox, so a subject on a model with a note can read it (scenario 25)", () => {
  const work = tmpDir("eval-models");
  try {
    const { out } = setup(work, { only: ["25"] });
    assert.equal(out.runs.length, 1);
    const note = path.join(out.runs[0].sandbox, "skill", "models", "claude-fable-5-2.md");
    assert.equal(fs.readFileSync(note, "utf8"), fs.readFileSync(path.join(ROOT, "models", "claude-fable-5-2.md"), "utf8"));
  } finally { rm(work); }
});

test("usageFromCli sums the measured tokens and prices them from the table, not from the CLI's own cost", () => {
  const result = { num_turns: 4, duration_ms: 2500, total_cost_usd: 9, is_error: false, terminal_reason: "completed", usage: { input_tokens: 10, cache_creation_input_tokens: 1000, cache_read_input_tokens: 20000, output_tokens: 500 }, modelUsage: { "claude-haiku-5-5": { costBasis: "unknown" } } };
  const u = usageFromCli(result, pricing);
  assert.deepEqual([u.model, u.total_tokens, u.input_tokens, u.output_tokens, u.cache_read_input_tokens, u.usd_cli, u.cost_basis], ["claude-haiku-5-5", 21510, 1010, 500, 20000, 9, "unknown"]);
  // 10 x 0.1 + 1000 x 0.125 + 20000 x 0.01 + 500 x 0.5, per million tokens.
  assert.equal(u.usd_priced, 0.0006);
  assert.equal(usageFromCli({ ...result, modelUsage: { "claude-nope-1": {} } }, pricing).usd_priced, null);
  assert.equal(usageFromCli({ ...result, is_error: true, terminal_reason: "budget_exhausted" }, pricing).is_error, true);
});

test("run --runner cli runs each prepared run from its sandbox, writes usage.json, and skips a run that has one", async () => {
  const work = tmpDir("eval-cli");
  try {
    const { runsRoot, out, dir } = setup(work, { subjects: ["haiku", "sonnet"] });
    const seen = [];
    let res = await runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, concurrency: 2, onRun: (r) => seen.push(r.run) });
    assert.deepEqual([res.ran, res.skipped, res.failed.length], [2, 0, 0]);
    assert.equal(seen.length, 2);
    for (const r of out.runs) {
      const u = JSON.parse(fs.readFileSync(path.join(dir(r), "usage.json"), "utf8"));
      assert.equal(u.model, modelOf(r.subject));
      assert.deepEqual([u.total_tokens, u.num_turns, u.duration_ms], [21510, 4, 2500]);
      const raw = JSON.parse(fs.readFileSync(path.join(dir(r), "cli-result.json"), "utf8"));
      assert.equal(fs.realpathSync(raw.cwd), fs.realpathSync(r.sandbox), "the subject runs from its sandbox");
      assert.ok(raw.args.includes("--disable-slash-commands"));
    }
    assert.deepEqual(collect({ date: "2026-11-05", runsRoot }), { collected: 2, missing: [] });
    res = await runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake });
    assert.deepEqual([res.ran, res.skipped], [0, 2]);
    res = await runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, force: true, only: ["03-break-even-continue.haiku.hand"] });
    assert.deepEqual([res.ran, res.skipped], [1, 0]);
    await assert.rejects(runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, only: ["99"] }), /names no prepared run/);
    await assert.rejects(runCli({ date: "2026-12-31", runsRoot, repoRoot: ROOT, command: fake }), /not found/);
  } finally { rm(work); }
});

test("a run whose CLI prints no JSON is reported as failed and leaves no usage.json", async () => {
  const work = tmpDir("eval-cli-fail");
  const before = process.env.FAKE_CLAUDE_MODE;
  try {
    const { runsRoot, out, dir } = setup(work);
    process.env.FAKE_CLAUDE_MODE = "error";
    const res = await runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, passEnv: PASS });
    assert.equal(res.failed.length, 1);
    assert.match(res.failed[0].error, /exit 3, no JSON/);
    assert.equal(fs.existsSync(path.join(dir(out.runs[0]), "usage.json")), false);
    assert.match(fs.readFileSync(path.join(dir(out.runs[0]), "cli-stderr.txt"), "utf8"), /boom/);
  } finally { if (before === undefined) delete process.env.FAKE_CLAUDE_MODE; else process.env.FAKE_CLAUDE_MODE = before; rm(work); }
});

// Stage M6, F10-4: one manifest records one text under test, and the model notes the sandbox ships are part of it.
test("F10-4: a second prepare on the same date after a change to a model note is refused", () => {
  const work = tmpDir("eval-models-guard");
  try {
    const base = { date: "2026-11-05", only: ["03"], subjects: ["sonnet"], arms: ["hand"], runsRoot: path.join(work, "runs"), sandboxRoot: path.join(work, "sandbox"), repoRoot: ROOT };
    const variant = path.join(work, "variant");
    for (const e of ["SKILL.md", "templates", "examples", "models", "scripts"]) fs.cpSync(path.join(ROOT, e), path.join(variant, e), { recursive: true });
    const manifestFile = path.join(work, "runs", "2026-11-05", "manifest.json");
    prepare({ ...base, skillRoot: variant });
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    assert.match(manifest.models_sha256, /^[0-9a-f]{64}$/);
    // The same notes: a second call under the same date merges.
    prepare({ ...base, arms: ["calculator"], skillRoot: variant });
    // A changed note: refused, and the manifest is untouched.
    const note = path.join(variant, "models", "claude-fable-5-2.md");
    fs.appendFileSync(note, "\nA changed line.\n");
    assert.throws(() => prepare({ ...base, arms: ["calculator"], skillRoot: variant, force: true }), /different models_sha256/);
    const shipped = manifest.runs[0].sandbox.replace(/hand$/, "calculator");
    assert.doesNotMatch(fs.readFileSync(path.join(shipped, "skill", "models", "claude-fable-5-2.md"), "utf8"), /A changed line/, "V3J-11: a refused prepare leaves each sandbox with the text that the manifest records");
    assert.equal(JSON.parse(fs.readFileSync(manifestFile, "utf8")).runs.length, 2);
    // A manifest from before the field existed cannot vouch for the notes.
    const old = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    delete old.models_sha256;
    fs.writeFileSync(manifestFile, JSON.stringify(old));
    fs.cpSync(path.join(ROOT, "models"), path.join(variant, "models"), { recursive: true });
    assert.throws(() => prepare({ ...base, arms: ["calculator"], skillRoot: variant, force: true }), /records no models_sha256/);
  } finally { rm(work); }
});

// Stage M6, F8-5: the runner prices the 1-hour writes the CLI reports at the 1-hour figure.
const hourTable = { families: { f: { models: { "m-one": { class: "sonnet", input: 1, output: 5, cache_read: 0.1, cache_write: 1.25, cache_write_1h: 2 }, "m-two": { class: "sonnet", input: 1, output: 5, cache_read: 0.1, cache_write: 1.25 } } } } };
const cliResult = (model, cache_creation) => ({ num_turns: 2, usage: { input_tokens: 100, cache_creation_input_tokens: 1000000, cache_read_input_tokens: 0, output_tokens: 0, ...(cache_creation ? { cache_creation } : {}) }, modelUsage: { [model]: {} } });

test("F8-5: usageFromCli prices 1-hour writes at cache_write_1h, the rest at cache_write, and guesses nothing", () => {
  // 1,000,000 written tokens: all at 5 minutes is 1.25 USD, all at 1 hour is 2 USD, a 600,000 / 400,000 split is 1.25 x 0.4 + 2 x 0.6 = 1.70.
  const at = (model, cc) => usageFromCli(cliResult(model, cc), hourTable);
  assert.equal(at("m-one", undefined).usd_priced, 1.2501);
  assert.equal(at("m-one", { ephemeral_1h_input_tokens: 1000000, ephemeral_5m_input_tokens: 0 }).usd_priced, 2.0001);
  const mixed = at("m-one", { ephemeral_1h_input_tokens: 600000, ephemeral_5m_input_tokens: 400000 });
  assert.equal(mixed.usd_priced, 1.7001);
  assert.deepEqual([mixed.cache_creation_1h_input_tokens, mixed.cache_creation_5m_input_tokens], [600000, 400000]);
  // A row with no 1-hour figure and 1-hour tokens in the run: no price, and the basis says why.
  const none = at("m-two", { ephemeral_1h_input_tokens: 1000, ephemeral_5m_input_tokens: 999000 });
  assert.equal(none.usd_priced, null);
  assert.match(none.price_basis, /no cache_write_1h/);
  // The same row with no 1-hour tokens is priced as before.
  assert.equal(at("m-two", { ephemeral_1h_input_tokens: 0, ephemeral_5m_input_tokens: 1000000 }).usd_priced, 1.2501);
});

test("F8-5: the recorded F10 runs price to the 3.13 USD the ledger gives, not the 2.15 of the 5-minute figure", () => {
  const dir = path.join(ROOT, "eval", "runs", "2026-11-12");
  const table = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", "2026-11-10.json"), "utf8"));
  let fixed = 0, old = 0;
  for (const run of fs.readdirSync(dir).filter((n) => fs.existsSync(path.join(dir, n, "cli-result.json")))) {
    const result = JSON.parse(fs.readFileSync(path.join(dir, run, "cli-result.json"), "utf8"));
    fixed += usageFromCli(result, table).usd_priced;
    const flat = { ...result, usage: { ...result.usage, cache_creation: undefined } };
    old += usageFromCli(flat, table).usd_priced;
  }
  assert.equal(Math.round(fixed * 100) / 100, 3.13);
  assert.equal(Math.round(old * 100) / 100, 2.15);
});

// Stage M6, F5: the two harness faults of the Haiku cell.
test("F5: --autocompact is passed per subject, only when named, and refused outside the CLI's range", async () => {
  assert.equal(cliArgs({ model: "m", arm: "hand" }).includes("--autocompact"), false, "unnamed: the CLI's own window");
  const args = cliArgs({ model: "m", arm: "hand", autocompact: 1000000 });
  assert.equal(args[args.indexOf("--autocompact") + 1], "1000000");
  assert.equal(cliArgs({ model: "m", arm: "hand", autocompact: "auto" }).at(-1), "auto");
  for (const bad of [99999, 1000001, 150000.5, "big"]) assert.throws(() => cliArgs({ model: "m", arm: "hand", autocompact: bad }), /--autocompact/);
  const work = tmpDir("eval-autocompact");
  try {
    const { runsRoot, out, dir } = setup(work, { subjects: ["haiku", "sonnet"] });
    await runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, autocompact: { haiku: 1000000 } });
    for (const r of out.runs) {
      const raw = JSON.parse(fs.readFileSync(path.join(dir(r), "cli-result.json"), "utf8"));
      assert.equal(raw.args.includes("--autocompact"), r.subject === "haiku", r.run);
    }
    await assert.rejects(runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, force: true, autocompact: { gpt: 500000 } }), /names subject "gpt"/);
    await assert.rejects(runCli({ ...ALL, date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, force: true, autocompact: { haiku: 5 } }), /--autocompact for haiku/);
  } finally { rm(work); }
});

// A model of the CLI's rule: a compound command is allowed when each of its parts matches an allowed pattern, * matching any text.
function allowed(command, grant) {
  const patterns = grant.split(",").filter((p) => p.startsWith("Bash(")).map((p) => new RegExp(`^${p.slice(5, -1).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`));
  return command.split("&&").map((part) => part.trim()).every((part) => patterns.some((re) => re.test(part)));
}
const grantFor = (skillDir) => { const args = cliArgs({ model: "m", arm: "calculator", sandbox: skillDir.replace(/\/skill$/, "") }); return args[args.indexOf("--allowedTools") + 1]; };

test("F5: the calculator grant matches the command forms the Haiku subjects wrote, and nothing else of a shell", () => {
  const sandbox = "C:/Users/x/AppData/Local/Temp/sd-eval/2026-11-01/01-a.haiku.calculator/skill";
  const grant = grantFor(sandbox);
  for (const ok of [
    "node scripts/dispatch.mjs --current claude-fable-5-2 --T 40",
    `cd "${sandbox}" && node scripts/dispatch.mjs --current claude-fable-5-2 --T 40`,
    `node "${sandbox}/scripts/dispatch.mjs" --current claude-opus-5-5 --T 40`,
  ]) assert.equal(allowed(ok, grant), true, ok);
  for (const no of ["rm -rf /", "node -e \"1\"", `cd "${sandbox}" && rm -rf .`, "cat record.md", "powershell -NoProfile -Command ls"]) assert.equal(allowed(no, grant), false, no);
  assert.equal(grant.split(",").filter((p) => !/^(Read\(|Edit\(|Bash\()/.test(p)).length, 0, "no pattern holds a comma, the flag's separator");
});

test("F3: the calculator grant permits plan-check.mjs in the same forms as dispatch.mjs", () => {
  const sandbox = "C:/Users/x/AppData/Local/Temp/sd-eval/2026-12-22/32-a.sonnet.calculator/skill";
  const grant = grantFor(sandbox);
  for (const ok of [
    "node scripts/plan-check.mjs ../plan.json",
    `cd "${sandbox}" && node scripts/plan-check.mjs ../plan.json`,
    `node "${sandbox}/scripts/plan-check.mjs" "${sandbox}/../plan.json"`,
  ]) assert.equal(allowed(ok, grant), true, ok);
  for (const no of ["node scripts/price-table.mjs", `cd "${sandbox}" && rm plan-check.mjs`, "rm scripts/plan-check.mjs"]) assert.equal(allowed(no, grant), false, no);
});

// ---- Stage N2b (change C8): four classes, an effort, a second harness, no key ----

const DATE = "2026-11-05";
const prep = (work, o = {}) => prepare({ date: DATE, only: ["03"], subjects: ["sonnet"], arms: ["hand"], runsRoot: path.join(work, "runs"), sandboxRoot: path.join(work, "sandbox"), skillRoot: ROOT, repoRoot: ROOT, ...o });
const rawOf = (work, run, file = "cli-result.json") => JSON.parse(fs.readFileSync(path.join(work, "runs", DATE, run, file), "utf8"));
const flag = (args, k) => args[args.indexOf(k) + 1];
// A copy of the table in force whose sonnet row carries an effort.map (the field Stage N2a adds), as a repository root for runCli.
function mappedRoot(work) {
  const dir = path.join(work, "root", "pricing"), name = fs.readdirSync(path.join(ROOT, "pricing")).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().pop();
  fs.mkdirSync(dir, { recursive: true });
  const table = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", name), "utf8"));
  table.families.anthropic.models[modelOf("sonnet")].effort = { levels: ["low", "medium", "high"], default: "medium", map: { low: "low", medium: "medium", high: "high", xhigh: "high", max: "high" } };
  fs.writeFileSync(path.join(dir, name), JSON.stringify(table));
  return path.join(work, "root");
}

test("C8: each of the four classes is a subject, and a fable subject at high effort is prepared, named and run with its effort", async () => {
  const work = tmpDir("eval-n2b-classes");
  try {
    const out = prep(work, { subjects: ["haiku", "sonnet", "opus", "fable"], efforts: ["high"] });
    assert.deepEqual(out.runs.map((r) => r.run), ["haiku", "sonnet", "opus", "fable"].map((s) => `03-break-even-continue.${s}-high.hand`));
    const fable = out.runs.find((r) => r.subject === "fable");
    assert.deepEqual([fable.family, fable.harness, fable.effort], ["anthropic", "claude", "high"], "the entry holds the cell");
    const res = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake });
    assert.deepEqual([res.ran, res.failed.length], [4, 0]);
    const ids = Object.fromEntries(["haiku", "sonnet", "opus", "fable"].map((c) => [c, modelOf(c)]));
    for (const r of out.runs) {
      const raw = rawOf(work, r.run), usage = rawOf(work, r.run, "usage.json");
      assert.equal(flag(raw.args, "--model"), ids[r.subject]);
      assert.equal(flag(raw.args, "--effort"), "high");
      assert.deepEqual([usage.harness, usage.effort, usage.effort_level, usage.model], ["claude", "high", "high", ids[r.subject]]);
    }
    assert.throws(() => prep(work, { subjects: ["gpt"] }), /subject "gpt"/);
  } finally { rm(work); }
});

test("C8: a run made without --efforts keeps the id and the arguments it had before N2b", async () => {
  const work = tmpDir("eval-n2b-compat");
  try {
    const out = prep(work);
    assert.deepEqual(out.runs.map((r) => r.run), ["03-break-even-continue.sonnet.hand"]);
    assert.equal(out.runs[0].effort, null);
    await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake });
    const raw = rawOf(work, out.runs[0].run), usage = rawOf(work, out.runs[0].run, "usage.json");
    assert.equal(raw.args.includes("--effort"), false, "no effort named: the CLI's own default");
    assert.deepEqual([usage.effort, usage.effort_level], [null, null]);
  } finally { rm(work); }
});

test("C8: the level passed is the row's effort.map for the step, else the step as written; above high the time limit doubles", async () => {
  const work = tmpDir("eval-n2b-map");
  try {
    const out = prep(work, { efforts: ["low", "high", "xhigh", "max"] });
    const root = mappedRoot(work);
    const dry = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: root, command: fake, dryRun: true, timeoutMin: 20 });
    const by = Object.fromEntries(dry.plan.map((p) => [p.effort, p]));
    assert.deepEqual(["low", "high", "xhigh", "max"].map((e) => by[e].level), ["low", "high", "high", "high"], "xhigh and max map to high for this row");
    assert.deepEqual(["low", "high", "xhigh", "max"].map((e) => by[e].timeoutMin), [20, 20, 40, 40]);
    // A table row without the field passes the step as written.
    const plain = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true });
    assert.deepEqual(plain.plan.map((p) => p.level), ["low", "high", "xhigh", "max"]);
    await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: root, command: fake });
    const xhigh = out.runs.find((r) => r.effort === "xhigh");
    assert.equal(flag(rawOf(work, xhigh.run).args, "--effort"), "high");
    const usage = rawOf(work, xhigh.run, "usage.json");
    assert.deepEqual([usage.effort, usage.effort_level], ["xhigh", "high"], "usage.json keeps the step and the level");
  } finally { rm(work); }
});

test("C8: --efforts takes only the five steps, once each; a harness and a family are checked", () => {
  const work = tmpDir("eval-n2b-bad");
  try {
    assert.deepEqual(EFFORT_STEPS, ["low", "medium", "high", "xhigh", "max"]);
    assert.throws(() => prep(work, { efforts: ["ultra"] }), /effort "ultra"/);
    assert.throws(() => prep(work, { efforts: ["high", "high"] }), /twice/);
    assert.throws(() => prep(work, { efforts: [] }), /at least one/);
    assert.throws(() => prep(work, { harness: "agy" }), /D28/);
    assert.throws(() => prep(work, { family: "Open AI" }), /--family/);
    const ids = prep(work, { efforts: ["low", "high"] }).runs.map((r) => r.run);
    assert.deepEqual(ids, ["03-break-even-continue.sonnet-low.hand", "03-break-even-continue.sonnet-high.hand"]);
  } finally { rm(work); }
});

test("C8: the claude and codex arguments carry the model, the level, the isolation and the grant", () => {
  const claude = cliArgs({ model: "claude-opus-5-5", arm: "calculator", effort: "xhigh" });
  assert.equal(flag(claude, "--effort"), "xhigh");
  assert.equal(cliArgs({ model: "m", arm: "hand" }).includes("--effort"), false);
  assert.throws(() => cliArgs({ model: "m", arm: "hand", effort: "high --x" }), /not a level name/);
  const args = codexArgs({ model: "gpt-6.1-terra", arm: "calculator", effort: "medium", sandbox: "/box", lastMessageFile: "/run/last.txt" });
  assert.deepEqual(args.slice(0, 3), ["exec", "--json", "--ephemeral"]);
  assert.equal(flag(args, "-m"), "gpt-6.1-terra");
  assert.equal(flag(args, "-C"), "/box");
  assert.equal(flag(args, "-s"), "workspace-write", "the subject writes record.md and runs node scripts/dispatch.mjs inside its sandbox");
  assert.ok(args.includes('model_reasoning_effort="medium"'));
  assert.ok(args.includes('approval_policy="never"'));
  for (const f of ["--skip-git-repo-check", "--ignore-user-config", "--ignore-rules"]) assert.ok(args.includes(f), f);
  assert.equal(args.at(-1), "-", "the prompt comes on stdin");
  assert.equal(args.includes("danger-full-access") || args.some((a) => /bypass/.test(a)), false, "no sandbox bypass is ever passed");
  assert.equal(codexArgs({ model: "m", arm: "hand", sandbox: "/b", lastMessageFile: "/l" }).some((a) => /model_reasoning_effort/.test(a)), false);
  const win = codexArgs({ model: "m", arm: "calculator", sandbox: "C:\\b", lastMessageFile: "C:\\l", platform: "win32" });
  assert.equal(win[win.indexOf('windows.sandbox="unelevated"') - 1], "-c", "N3 fix X4: on Windows the adapter names the sandbox, because --ignore-user-config drops the user's setting");
  assert.equal(codexArgs({ model: "m", arm: "calculator", sandbox: "/b", lastMessageFile: "/l", platform: "linux" }).some((a) => /windows\.sandbox/.test(a)), false);
  assert.equal(win.some((a) => /elevated"$/.test(a) && !/unelevated"$/.test(a)), false, "the elevated sandbox user cannot start node from the operator's profile");
});

test("C8: a codex run is started from its sandbox, its events become usage.json priced from the table, and the model is the family's row", async () => {
  const work = tmpDir("eval-n2b-codex");
  try {
    const out = prep(work, { harness: "codex", efforts: ["medium"] });
    assert.deepEqual([out.runs[0].run, out.runs[0].family, out.runs[0].harness], ["03-break-even-continue.sonnet-openai-medium.hand", "openai", "codex"]);
    const res = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: { codex: fakeCodex } });
    assert.deepEqual([res.ran, res.failed.length], [1, 0]);
    const run = out.runs[0].run, events = rawOf(work, run).events, info = events.find((e) => e.type === "fixture.info");
    assert.equal(fs.realpathSync(info.cwd), fs.realpathSync(out.runs[0].sandbox));
    assert.equal(flag(info.args, "-m"), "gpt-6.1-terra");
    assert.ok(info.args.includes('model_reasoning_effort="medium"'));
    assert.equal(fs.readFileSync(path.join(work, "runs", DATE, run, "codex-last-message.txt"), "utf8"), "done\n");
    const u = rawOf(work, run, "usage.json");
    // 21,000 input of which 20,000 cached; 500 output. Priced: 1,000 x 1 + 20,000 x 0.05 + 500 x 5 per million = 0.0045.
    assert.deepEqual([u.harness, u.effort, u.effort_level, u.model, u.total_tokens, u.input_tokens, u.cache_read_input_tokens, u.output_tokens, u.tool_uses, u.usd_priced, u.usd_cli, u.is_error],
      ["codex", "medium", "medium", "gpt-6.1-terra", 21500, 1000, 20000, 500, 1, 0.0045, null, false]);
    assert.equal(collect({ date: DATE, runsRoot: path.join(work, "runs") }).collected, 1);
    // A failed turn is a failed run and keeps the events.
    process.env.FAKE_CODEX_MODE = "error";
    const bad = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: { codex: fakeCodex }, force: true, passEnv: PASS });
    assert.match(bad.failed[0].error, /fixture failure/);
  } finally { delete process.env.FAKE_CODEX_MODE; rm(work); }
});

test("C8: a class with no row of its own in the family is refused, not run as the class above", async () => {
  const work = tmpDir("eval-n2b-family");
  try {
    // From the table of 2026-12-13 (decision D29) kimi has opus and sonnet rows, and no haiku or fable row.
    // A fable subject has no row at or above its class; a haiku subject has only the sonnet row above it.
    const fable = prep(work, { family: "kimi", subjects: ["fable"] }).runs.map((r) => r.run);
    await assert.rejects(runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true, only: fable }), /no model id for subject class fable in family kimi/);
    const haiku = prep(work, { family: "kimi", subjects: ["haiku"] }).runs.map((r) => r.run);
    await assert.rejects(runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true, only: haiku }), /family kimi has no haiku row in the table in force \(the next class up is /);
    // The same manifest now holds a google run too; name it, since the kimi runs still have no model to plan.
    const only = prep(work, { harness: "codex", family: "google" }).runs.map((r) => r.run);
    const dry = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true, only });
    // From the table in force, not a name here: a refresh can put a newer model first in its class.
    assert.equal(dry.plan[0].model, modelForClass(NEWEST, "google", "sonnet").id);
    await assert.rejects(runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true, only, autocompact: { sonnet: 1000000 } }), /only the claude adapter sets a window/);
  } finally { rm(work); }
});

test("C8: no API key reaches a subject: the child environment drops every key variable and the source reads none", async () => {
  const keys = { ANTHROPIC_API_KEY: "k1", ANTHROPIC_AUTH_TOKEN: "k2", OPENAI_API_KEY: "k3", CODEX_API_KEY: "k4", OPENAI_BASE_URL: "http://x", MY_SERVICE_TOKEN: "k5", AWS_SECRET_ACCESS_KEY: "k6", CLAUDE_CODE_USE_BEDROCK: "1", CLAUDE_CODE_OAUTH_TOKEN: "k7", gemini_api_key: "k8" };
  const keep = { CODEX_HOME: "C:/codex-home", CLAUDE_CONFIG_DIR: "C:/claude", HOMEPATH: "x" };
  const env = { ...keep, ...keys, PATH: "p" };
  assert.deepEqual(Object.keys(childEnv(env)).sort(), [...Object.keys(keep), "PATH"].sort());
  assert.deepEqual(withheldNames(env), Object.keys(keys).sort());
  const work = tmpDir("eval-n2b-env");
  const before = Object.fromEntries(Object.keys(keys).map((k) => [k, process.env[k]]));
  try {
    Object.assign(process.env, keys);
    const claude = prep(work);
    const codex = prep(work, { harness: "codex" });
    await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: { claude: fake, codex: fakeCodex } });
    const names = [...rawOf(work, claude.runs[0].run).env_names, ...rawOf(work, codex.runs[0].run).events.find((e) => e.type === "fixture.info").env_names];
    for (const k of Object.keys(keys)) assert.equal(names.some((n) => n.toLowerCase() === k.toLowerCase()), false, `${k} reached the child`);
    assert.ok(names.some((n) => /^path$/i.test(n)), "the rest of the environment still passes");
    const dry = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true, force: true });
    assert.ok(Object.keys(keys).every((k) => dry.withheld.includes(k)), "the dry run names what it withholds");
    assert.equal(JSON.stringify(dry).includes("k3"), false, "and no value");
  } finally { for (const k of Object.keys(keys)) { if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]; } rm(work); }
  // Static: no code of the runner or the scorer reads an environment variable by name, and none builds a header or a URL for a model API.
  for (const f of ["run.mjs", "score.mjs"]) {
    const src = fs.readFileSync(path.join(ROOT, "eval", f), "utf8");
    assert.equal(/process\.env\.[A-Za-z_]*(KEY|TOKEN|SECRET|AUTH)/i.test(src) || /process\.env\[/.test(src), false, `${f} reads a key variable`);
    assert.equal(/api\.(anthropic|openai)\.com|x-api-key|Authorization|fetch\(|node:https?\b/.test(src), false, `${f} has a direct transport`);
  }
});

test("C8: a run cut short by the harness is marked harness-limited in its manifest entry and run once more with the limits doubled", async () => {
  const work = tmpDir("eval-n2b-limited");
  const runsRoot = path.join(work, "runs");
  try {
    const out = prep(work, { subjects: ["sonnet"], arms: ["hand", "calculator"], efforts: ["high"] });
    const [hand, calc] = out.runs.map((r) => r.run);
    process.env.FAKE_CLAUDE_MODE = "turns-once";
    const seen = [];
    const res = await runCli({ ...ALL, date: DATE, runsRoot, repoRoot: ROOT, command: fake, passEnv: PASS, only: [hand], onRun: (r) => seen.push(r) });
    assert.deepEqual([res.ran, res.failed.length, res.limited], [1, 0, [hand]]);
    const entry = (r) => JSON.parse(fs.readFileSync(path.join(runsRoot, DATE, "manifest.json"), "utf8")).runs.find((x) => x.run === r);
    assert.deepEqual(entry(hand).harness_limited.reasons, ["turn limit"]);
    assert.deepEqual([entry(hand).harness_limited.first_limits.maxTurns, entry(hand).harness_limited.retry_limits.maxTurns], [40, 80]);
    assert.deepEqual(entry(hand).harness_limited.retry_reasons, []);
    assert.equal(entry(calc).harness_limited, undefined, "a run that was not cut short has no mark");
    assert.equal(flag(rawOf(work, hand).args, "--max-turns"), "80", "the retry's files are the run's own");
    assert.equal(flag(rawOf(work, hand, "cli-result.attempt1.json").args, "--max-turns"), "40", "the first attempt is kept beside it");
    assert.equal(rawOf(work, hand, "cli-result.attempt1.json").subtype, "error_max_turns");
    assert.equal(seen[0].ok, true);
    assert.deepEqual(seen[0].limited, ["turn limit"]);
    // A compaction on both attempts: marked, run twice, and the mark says the second was cut short as well.
    process.env.FAKE_CLAUDE_MODE = "compaction-always";
    const again = await runCli({ ...ALL, date: DATE, runsRoot, repoRoot: ROOT, command: fake, passEnv: PASS, only: [calc] });
    assert.deepEqual(again.limited, [calc]);
    assert.deepEqual([entry(calc).harness_limited.reasons, entry(calc).harness_limited.retry_reasons], [["compaction"], ["compaction"]]);
    // The time limit, with a timer that the test fires itself: the first attempt's limit passes at once and the second's never, so the
    // result does not depend on how fast the machine starts a process (a real timer of 3.6 seconds failed on a loaded one, 2026-12-12).
    process.env.FAKE_CLAUDE_MODE = "hang-once";
    const asked = [];
    const startTimer = (fire, ms) => { asked.push(ms); if (asked.length === 1) fire(); return () => {}; };
    const slow = await runCli({ ...ALL, date: DATE, runsRoot, repoRoot: ROOT, command: fake, passEnv: PASS, only: [hand], force: true, timeoutMin: 0.1, startTimer });
    assert.deepEqual(asked, [6000, 12000], "each attempt asks for its own limit");
    assert.deepEqual(slow.limited, [hand]);
    assert.deepEqual(entry(hand).harness_limited.reasons, ["time limit"]);
    assert.equal(entry(hand).harness_limited.retry_limits.timeoutMin, 0.2);
    assert.equal(slow.failed.length, 0);
  } finally { delete process.env.FAKE_CLAUDE_MODE; rm(work); }
});

test("C8: the marks are read from the harness's own words: turn limit, compaction, time limit; codex by its compaction item", () => {
  assert.deepEqual(limitsOf("claude", { subtype: "error_max_turns", terminal_reason: "max_turns", usage: {} }, false), ["turn limit"]);
  assert.deepEqual(limitsOf("claude", { subtype: "success", terminal_reason: "completed", usage: { iterations: [{ type: "compaction" }, { type: "message" }] } }, false), ["compaction"]);
  assert.deepEqual(limitsOf("claude", { subtype: "success", terminal_reason: "completed", usage: { iterations: [{ type: "message" }] } }, false), [], "the recorded Haiku runs show no compaction entry");
  assert.deepEqual(limitsOf("claude", null, true), ["time limit"]);
  assert.deepEqual(limitsOf("codex", [{ type: "item.completed", item: { type: "context_compaction" } }], false), ["compaction"]);
  assert.deepEqual(limitsOf("codex", [{ type: "turn.completed" }], false), []);
});

test("C8: usageFromCodex counts the cached tokens inside the input and refuses a price it cannot make", () => {
  const events = [{ type: "item.completed", item: { type: "command_execution" } }, { type: "item.completed", item: { type: "agent_message" } }, { type: "turn.completed", usage: { input_tokens: 1000000, cached_input_tokens: 600000, output_tokens: 100000, reasoning_output_tokens: 50000 } }];
  const table = { families: { f: { models: { m: { class: "sonnet", input: 2, output: 10, cache_read: 0.5, cache_write: 2.5 }, bare: { class: "sonnet", input: 2, output: 10 } } } } };
  const u = usageFromCodex(events, table, { requested: "m", wallMs: 5000, effort: "high", level: "high" });
  // 400,000 uncached x 2 + 600,000 cached x 0.5 + 100,000 output x 10, per million: 0.8 + 0.3 + 1.0.
  assert.deepEqual([u.total_tokens, u.input_tokens, u.cache_read_input_tokens, u.reasoning_output_tokens, u.usd_priced, u.tool_uses, u.duration_ms], [1100000, 400000, 600000, 50000, 2.1, 1, 5000]);
  assert.equal(usageFromCodex(events, table, { requested: "bare" }).usd_priced, null);
  assert.equal(usageFromCodex(events, table, { requested: "unknown" }).usd_priced, null);
  assert.equal(usageFromCodex([{ type: "turn.failed" }], table, { requested: "m", exitCode: 1 }).is_error, true);
  assert.equal(usageFromCodex(events, table, { requested: "m", exitCode: 1 }).is_error, true);
});

test("C8: a day that holds several cells is scored: one summary row for each, a limited run in no rate, the cap scaled above high", () => {
  const work = tmpDir("eval-n3-cells");
  try {
    // A copy of what score reads, with a model note of this test's own whose xhigh row gives a factor of 3 (the notes of the repository give 2 or none).
    const repo = path.join(work, "repo");
    for (const e of ["pricing", "templates", "examples", "models"]) fs.cpSync(path.join(ROOT, e), path.join(repo, e), { recursive: true });
    fs.cpSync(path.join(ROOT, "eval"), path.join(repo, "eval"), { recursive: true, filter: (s) => !/eval[\\/]runs[\\/]/.test(s) });
    fs.writeFileSync(path.join(repo, "models", "synthetic-3x.md"), "# Model note: synthetic-3x\n\n| Effort and task | O per turn | T | n | Source |\n|---|---|---|---|---|\n| `xhigh`, build | 1,000 | 3 times the plan estimate | 1 | fixture |\n");
    const o = { repoRoot: repo };
    const high = prep(work, { ...o, efforts: ["high"] }).runs[0], xhigh = prep(work, { ...o, efforts: ["xhigh"] }).runs[0];
    const [cut, gone] = prep(work, { ...o, harness: "codex", efforts: ["medium"], repeat: 2 }).runs;
    const day = path.join(work, "runs", DATE), manifest = path.join(day, "manifest.json");
    const m = JSON.parse(fs.readFileSync(manifest, "utf8"));
    for (const r of m.runs) if ([cut.run, gone.run].includes(r.run)) r.harness_limited = { reasons: ["compaction"], first_limits: {}, retry_limits: {}, retry_reasons: [] };
    fs.writeFileSync(manifest, JSON.stringify(m));
    // Each run but `gone` leaves a record (a fixture the scorer calls unscorable, which still gets its decision cost) and a usage.json of its own minutes.
    const usage = { [high.run]: ["claude-sonnet-5-5", 15], [xhigh.run]: ["synthetic-3x", 25], [cut.run]: ["gpt-fixture", 15] };
    for (const [run, [model, minutes]] of Object.entries(usage)) {
      fs.writeFileSync(path.join(day, run, "record.txt"), "Session dispatch not run: fixture.\n");
      fs.writeFileSync(path.join(day, run, "usage.json"), JSON.stringify({ model, duration_ms: minutes * 60000 }));
    }
    const resultsFile = path.join(work, "r.md");
    const res = score({ date: DATE, runsRoot: path.join(work, "runs"), repoRoot: repo, resultsFile });
    assert.deepEqual([res.scored, res.skipped], [3, [gone.run]]);
    const md = fs.readFileSync(resultsFile, "utf8").split("\n");
    // One summary row for each of the three cells; the model id of each is in the header, so two cells of one class show their own.
    const rowOf = (harness, effort) => md.find((l) => l.startsWith(`| sonnet | hand | ${harness} | ${harness === "codex" ? "openai" : "anthropic"} | ${effort} | `));
    assert.match(rowOf("claude", "high"), /^\| sonnet \| hand \| claude \| anthropic \| high \| 1 \(1 unscorable\) \| 0 \| /);
    assert.match(rowOf("claude", "xhigh"), /^\| sonnet \| hand \| claude \| anthropic \| xhigh \| 1 \(1 unscorable\) \| 0 \| /);
    // The limited run with a record and the one with none are in Runs and Limited, and the cell has no run in any rate.
    assert.match(rowOf("codex", "medium"), /^\| sonnet \| hand \| codex \| openai \| medium \| 2 \(0 unscorable\) \| 2 \| 0\/0 \|/);
    const cells = md.find((l) => l.startsWith("- Cells: "));
    for (const want of ["sonnet/claude/anthropic/high/hand (claude-sonnet-5-5)", "sonnet/claude/anthropic/xhigh/hand (synthetic-3x)", "sonnet/codex/openai/medium/hand (gpt-fixture)"]) assert.ok(cells.includes(want), `${want} in ${cells}`);
    assert.ok(md.includes("- Runs: 4; unscorable: 3; harness-limited (counted apart, in no rate): 2"), md.find((l) => l.startsWith("- Runs: ")));
    // The cap: 15 minutes at high is over the cap of 10; 25 minutes at xhigh is under the 30 that the model note's factor of 3 gives (the default 2 would give 20).
    const decide = (r) => JSON.parse(fs.readFileSync(path.join(day, r.run, "score.json"), "utf8")).decide;
    assert.deepEqual([decide(high).cap_minutes, decide(high).over_cap], [10, true]);
    assert.deepEqual([decide(xhigh).cap_minutes, decide(xhigh).over_cap], [30, false]);
    assert.equal(JSON.parse(fs.readFileSync(path.join(day, cut.run, "score.json"), "utf8")).harness_limited.reasons[0], "compaction");
  } finally { rm(work); }
});

test("C8: the dry run prints one complete command for each harness and starts no model", () => {
  const work = tmpDir("eval-n2b-dry");
  try {
    // A copy of what the runner reads, so the runs it prepares land in the temp folder, not in eval/runs.
    for (const e of ["scripts", "pricing", "templates", "examples", "models", "SKILL.md"]) fs.cpSync(path.join(ROOT, e), path.join(work, e), { recursive: true });
    fs.cpSync(path.join(ROOT, "eval"), path.join(work, "eval"), { recursive: true, filter: (s) => !/eval[\\/]runs[\\/]/.test(s) });
    const go = (...a) => run(path.join(work, "eval", "run.mjs"), a, { cwd: work });
    const p1 = go("prepare", "--date", "2026-12-12", "--only", "03", "--subjects", "fable", "--arms", "calculator", "--efforts", "xhigh");
    const p2 = go("prepare", "--date", "2026-12-13", "--only", "03", "--subjects", "sonnet", "--arms", "calculator", "--efforts", "medium", "--harness", "codex");
    assert.equal(p1.status, 0, p1.out); assert.equal(p2.status, 0, p2.out);
    // Neither run starts a model: the first names a program that does not exist, and the dry run still succeeds.
    const d1 = go("run", "--date", "2026-12-12", "--runner", "cli", "--dry-run", "--command", "claude=C:/none/claude.exe");
    const d2 = go("run", "--date", "2026-12-13", "--runner", "cli", "--dry-run");
    assert.equal(d1.status, 0, d1.out); assert.equal(d2.status, 0, d2.out);
    assert.match(d1.stdout, /03-break-even-continue\.fable-xhigh\.calculator\tclaude\tmodel claude-fable-5-2\teffort xhigh\ttimeout 40 min/);
    assert.match(d1.stdout, /C:\/none\/claude\.exe -p --model claude-fable-5-2 --output-format json --max-turns 40 .*--effort xhigh/);
    assert.match(d2.stdout, /03-break-even-continue\.sonnet-openai-medium\.calculator\tcodex\tmodel gpt-6\.1-terra\teffort medium/);
    // The last-message path, as the runner spells and quotes it: Node resolves a linked temp folder (macOS), and shellText quotes a Windows 8.3 name (the ~ of RUNNER~1).
    const lastMessage = path.join(fs.realpathSync(work), "eval", "runs", "2026-12-13", "03-break-even-continue.sonnet-openai-medium.calculator", "codex-last-message.txt");
    assert.match(d2.stdout, /\n {2}codex exec --json --ephemeral .* -m gpt-6\.1-terra -c 'model_reasoning_effort="medium"' -s workspace-write -c 'approval_policy="never"' -o /);
    assert.ok(d2.stdout.includes(` -c 'approval_policy="never"' -o ${shellText([lastMessage])} -\n`), `the command must end with the last-message path ${lastMessage}:\n${d2.stdout}`);
    assert.match(d2.stdout, /dry run: 1 command\(s\) planned, none started/);
    assert.equal(fs.existsSync(path.join(work, "eval", "runs", "2026-12-12", "03-break-even-continue.fable-xhigh.calculator", "usage.json")), false);
    assert.equal(shellText(["-c", 'a="b c"', "x"]), `-c 'a="b c"' x`);
  } finally { rm(work); }
});

// ---- Stage V3, piece A: the runner findings P2-2 to P2-6 of docs/acceptance-2026-12-13-stage-n2.md ----

const entryOf = (work, run) => JSON.parse(fs.readFileSync(path.join(work, "runs", DATE, "manifest.json"), "utf8")).runs.find((x) => x.run === run);

// A stand-in of this file's own: the first attempt (40 turns) writes a part record and a file of its own and stops at the turn limit;
// the second says on stderr what it found, writes nothing and prints no JSON.
function twoFailures(work) {
  const file = path.join(work, "two-failures.mjs");
  fs.writeFileSync(file, `import fs from "node:fs";
let prompt = "";
for await (const chunk of process.stdin) prompt += chunk;
const record = prompt.match(/to the file (\\S+record\\.md)/)[1];
if (Number(process.argv[process.argv.indexOf("--max-turns") + 1]) > 40) {
  process.stderr.write(JSON.stringify({ record: fs.existsSync(record), extra: fs.existsSync("skill/plan.json"), skill: fs.existsSync("skill/SKILL.md") }));
  process.exit(3);
}
fs.writeFileSync(record, "part record of the first attempt\\n");
fs.writeFileSync("skill/plan.json", "{}");
console.log(JSON.stringify({ type: "result", subtype: "error_max_turns", terminal_reason: "max_turns", is_error: true, num_turns: 40, usage: { input_tokens: 1, output_tokens: 1 }, modelUsage: {} }));
`);
  return [process.execPath, file];
}

test("P2-2: the second attempt starts in a clean sandbox; when it fails too the mark says so and no first part record is collected", async () => {
  const work = tmpDir("eval-v3-retry");
  try {
    const run = prep(work).runs[0];
    const res = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: twoFailures(work) });
    assert.deepEqual([res.ran, res.failed.length, res.limited], [1, 1, [run.run]]);
    const runDir = path.join(work, "runs", DATE, run.run);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(runDir, "cli-stderr.txt"), "utf8")), { record: false, extra: false, skill: true }, "nothing of the first attempt is left, and the skill is");
    assert.match(entryOf(work, run.run).harness_limited.retry_error, /exit 3, no JSON/);
    assert.deepEqual(collect({ date: DATE, runsRoot: path.join(work, "runs") }), { collected: 0, missing: [run.run] });
    assert.equal(fs.readFileSync(path.join(runDir, "record.attempt1.txt"), "utf8"), "part record of the first attempt\n", "the part record is kept apart");
  } finally { rm(work); }
});

test("P2-3: a second prepare never removes a finished run's record that was not collected", () => {
  const work = tmpDir("eval-v3-prepare");
  try {
    const [first, second] = prep(work, { arms: ["hand", "calculator"] }).runs;
    const marker = path.join(first.sandbox, "marker.txt");
    fs.writeFileSync(marker, "x");
    fs.writeFileSync(second.record, "finished, not collected\n");
    assert.throws(() => prep(work, { arms: ["hand", "calculator"] }), /record that was not collected.*collect/s);
    assert.equal(fs.readFileSync(second.record, "utf8"), "finished, not collected\n");
    assert.equal(fs.existsSync(marker), true, "a refused call changes no sandbox");
    // Forced: the sandbox is made again and the record is kept beside the run, and a second one does not replace it.
    const runDir = path.join(work, "runs", DATE, second.run);
    prep(work, { arms: ["calculator"], force: true });
    assert.equal(fs.existsSync(second.record), false);
    assert.equal(fs.readFileSync(path.join(runDir, "record.uncollected.txt"), "utf8"), "finished, not collected\n");
    fs.writeFileSync(second.record, "a later one\n");
    prep(work, { arms: ["calculator"], force: true });
    assert.equal(fs.readFileSync(path.join(runDir, "record.uncollected.txt"), "utf8"), "finished, not collected\n");
    assert.equal(fs.readFileSync(path.join(runDir, "record.uncollected.2.txt"), "utf8"), "a later one\n");
    // A collected record is no loss: the message that names --force stands as before.
    fs.writeFileSync(second.record, "collected\n");
    collect({ date: DATE, runsRoot: path.join(work, "runs") });
    assert.throws(() => prep(work, { arms: ["calculator"] }), /already holds a record; pass --force/);
  } finally { rm(work); }
});

test("P2-4: the child gets the permitted names only, on Windows and on POSIX, and the dry run prints names", async () => {
  const needed = ["PATH", "Path", "HOME", "USER", "USERPROFILE", "USERNAME", "HOMEDRIVE", "HOMEPATH", "APPDATA", "LOCALAPPDATA", "ProgramData", "ProgramFiles", "ProgramFiles(x86)", "TEMP", "TMP", "TMPDIR", "SystemRoot", "SystemDrive", "windir", "ComSpec", "PATHEXT", "SHELL", "TERM", "LANG", "LC_ALL", "XDG_CONFIG_HOME", "CODEX_HOME", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_GIT_BASH_PATH"];
  // The gaps the finding names, the five withheld patterns that no test held, and a name nobody thought of.
  const never = ["AZURE_OPENAI_KEY", "GEMINI_KEY", "AWS_ACCESS_KEY_ID", "HTTPS_PROXY", "http_proxy", "NODE_OPTIONS", "ANTHROPIC_BASE_URL", "CLAUDE_EFFORT", "CLAUDE_CODE_SESSION_ID", "DB_PASSWORD", "X_BEARER", "GIT_CREDENTIAL_HELPER", "GH_ACCESS_TOKEN", "GH_REFRESH_TOKEN", "SOMETHING_NEW"];
  const env = Object.fromEntries([...needed, ...never].map((k) => [k, "v-secret"]));
  assert.deepEqual(Object.keys(childEnv(env)).sort(), [...needed].sort());
  assert.deepEqual(withheldNames(env), [...never].sort());
  assert.deepEqual(Object.keys(childEnv(env, ["SOMETHING_NEW"])).filter((k) => !needed.includes(k)), ["SOMETHING_NEW"]);
  const work = tmpDir("eval-v3-env");
  process.env.SD_PRIVATE_NOTE = "v-secret";
  try {
    prep(work);
    const dry = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, dryRun: true });
    assert.ok(dry.withheld.includes("SD_PRIVATE_NOTE"));
    assert.ok(dry.passed.some((n) => /^path$/i.test(n)) && !dry.passed.includes("SD_PRIVATE_NOTE"));
    assert.equal(JSON.stringify(dry).includes("v-secret"), false);
  } finally { delete process.env.SD_PRIVATE_NOTE; rm(work); }
});

test("P2-5: the second attempt doubles the budget and the window, the window up to its top, and all of the first attempt is kept", async () => {
  const work = tmpDir("eval-v3-doubled");
  try {
    const [sonnet, haiku] = prep(work, { subjects: ["sonnet", "haiku"] }).runs;
    process.env.FAKE_CLAUDE_MODE = "turns-once";
    await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, passEnv: PASS, maxBudgetUsd: 1.5, autocompact: { sonnet: 200000, haiku: 600000 } });
    for (const [r, first, retry] of [[sonnet, 200000, 400000], [haiku, 600000, 1000000]]) {
      const before = rawOf(work, r.run, "cli-result.attempt1.json").args, after = rawOf(work, r.run).args;
      assert.deepEqual([flag(before, "--max-budget-usd"), flag(after, "--max-budget-usd")], ["1.5", "3"], r.run);
      assert.deepEqual([flag(before, "--autocompact"), flag(after, "--autocompact")], [String(first), String(retry)], r.run);
      const limited = entryOf(work, r.run).harness_limited;
      assert.deepEqual([limited.retry_limits.maxBudgetUsd, limited.retry_limits.autocompact, limited.retry_error], [3, retry, null]);
      for (const f of ["cli-result.attempt1.json", "cli-stderr.attempt1.txt", "usage.attempt1.json", "record.attempt1.txt"]) assert.ok(fs.existsSync(path.join(work, "runs", DATE, r.run, f)), `${r.run} ${f}`);
    }
  } finally { delete process.env.FAKE_CLAUDE_MODE; rm(work); }
});

test("P2-5: codex gets exactly its flags; a cached count above the input is clamped; turn.failed with exit 0 is a failure", () => {
  const off = ["plugins", "apps", "computer_use", "browser_use", "browser_use_external", "in_app_browser", "hooks"];
  assert.deepEqual(codexArgs({ model: "m", arm: "hand", sandbox: "/b", lastMessageFile: "/l", platform: "linux" }),
    ["exec", "--json", "--ephemeral", "--skip-git-repo-check", "--ignore-user-config", "--ignore-rules", ...off.flatMap((f) => ["--disable", f]), "-C", "/b", "-m", "m", "-s", "workspace-write", "-c", 'approval_policy="never"', "-o", "/l", "-"]);
  const table = { families: { f: { models: { m: { class: "sonnet", input: 2, output: 10, cache_read: 0.5, cache_write: 2.5 } } } } };
  const done = (input_tokens, cached_input_tokens) => ({ type: "turn.completed", usage: { input_tokens, cached_input_tokens, output_tokens: 0 } });
  const u = usageFromCodex([done(1000, 5000)], table, { requested: "m" });
  assert.deepEqual([u.input_tokens, u.cache_read_input_tokens, u.total_tokens, u.usd_priced], [0, 1000, 1000, 0.0005]);
  const failed = usageFromCodex([{ type: "turn.failed" }, done(1000, 0)], table, { requested: "m", exitCode: 0 });
  assert.deepEqual([failed.is_error, failed.terminal_reason], [true, "turn_failed"]);
});

// A row with a long-context tier at 100,000 tokens, five times the standard rates, as claude-haiku-5-5 has.
const tierTable = { families: { f: { models: { m: { class: "haiku", input: 0.1, output: 0.5, cache_read: 0.01, cache_write: 0.125, cache_write_1h: 0.2, long_context: { threshold_tokens: 100000, input: 0.5, output: 2.5, cache_read: 0.05, cache_write: 0.625, cache_write_1h: 1 } } } } } };
const request = (input_tokens, cache_read_input_tokens, output_tokens) => ({ type: "message", input_tokens, cache_read_input_tokens, cache_creation_input_tokens: 0, output_tokens });
const claudeResult = (usage, num_turns = 2) => ({ num_turns, usage, modelUsage: { m: {} } });

test("P2-6: totals past the threshold give a lower and an upper bound and no single cost", () => {
  // 1,000,000 cache reads and 20,000 output: 0.01 + 0.01 = 0.02 at the standard rates, 0.05 + 0.05 = 0.1 at the tier.
  const u = usageFromCli(claudeResult({ input_tokens: 0, cache_read_input_tokens: 1000000, output_tokens: 20000, iterations: [request(0, 90000, 200)] }, 20), tierTable);
  assert.deepEqual([u.usd_priced, u.usd_low, u.usd_high, u.long_context_possible], [null, 0.02, 0.1, true]);
  assert.match(u.price_basis, /bound/);
  // Under the threshold in all, no request can have passed it: one exact figure.
  const small = usageFromCli(claudeResult({ input_tokens: 0, cache_read_input_tokens: 90000, output_tokens: 0 }), tierTable);
  assert.deepEqual([small.usd_priced, small.usd_low, small.usd_high, small.long_context_possible], [0.0009, null, null, false]);
});

test("P2-6: where the requests are all there, each is priced at its own tier", () => {
  // 80,000 read and 1,000 out at the standard rates (0.0008 + 0.0005); 120,000 read and 1,000 out at the tier (0.006 + 0.0025).
  const u = usageFromCli(claudeResult({ input_tokens: 0, cache_read_input_tokens: 200000, output_tokens: 2000, iterations: [request(0, 80000, 1000), request(0, 120000, 1000)] }), tierTable);
  assert.deepEqual([u.usd_priced, u.usd_low, u.usd_high, u.long_context_possible], [0.0098, null, null, false]);
  assert.match(u.price_basis, /each request/);
});

test("P2-6: a codex turn past the threshold has bounds too, and one with no turn.completed has unknown tokens", () => {
  const events = [{ type: "turn.completed", usage: { input_tokens: 1000000, cached_input_tokens: 1000000, output_tokens: 20000 } }];
  const u = usageFromCodex(events, tierTable, { requested: "m" });
  assert.deepEqual([u.usd_priced, u.usd_low, u.usd_high, u.long_context_possible], [null, 0.02, 0.1, true]);
  const stopped = usageFromCodex([{ type: "item.completed", item: { type: "command_execution" } }], tierTable, { requested: "m", exitCode: 1 });
  assert.deepEqual([stopped.total_tokens, stopped.input_tokens, stopped.output_tokens, stopped.usd_priced, stopped.is_error], [null, null, null, null, true]);
});

test("P2-6 and P2-2: an attempt that the time limit stopped records that its tokens are unknown, and the mark says the retry failed", async () => {
  const work = tmpDir("eval-v3-stopped");
  try {
    const run = prep(work).runs[0];
    process.env.FAKE_CLAUDE_MODE = "hang-once";
    // With --max-turns 10 both attempts are at or under 40, so both hang for 10 seconds, and the real timer ends each long before that.
    const res = await runCli({ ...ALL, date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: fake, passEnv: PASS, maxTurns: 10, timeoutMin: 0.001 });
    assert.equal(res.failed.length, 1);
    const limited = entryOf(work, run.run).harness_limited;
    assert.deepEqual([limited.reasons, limited.retry_reasons, limited.tokens_unknown], [["time limit"], ["time limit"], [1, 2]]);
    assert.match(limited.retry_error, /timed out/);
    for (const n of [1, 2]) {
      const u = rawOf(work, run.run, `usage.attempt${n}.json`);
      assert.deepEqual([u.tokens, u.total_tokens, u.usd_priced], ["unknown", null, null]);
    }
    assert.equal(fs.existsSync(path.join(work, "runs", DATE, run.run, "usage.json")), false, "so a later run starts it again");
  } finally { delete process.env.FAKE_CLAUDE_MODE; rm(work); }
});

// ---- Stage V3, piece A: the runner findings of the security review, docs/security-review-2026-12-24.md ----

test("V3E-1: the file grants stop at the sandbox and the shell grants name the two scripts and no other program", () => {
  // Built with the platform's own separator, as prepare builds the path that the prompt shows.
  const sandbox = path.join(path.parse(ROOT).root, "tmp", "sd-eval", "2026-12-24", "a.sonnet.calculator");
  const skill = path.join(sandbox, "skill"), fwd = skill.replaceAll("\\", "/");
  for (const arm of ["hand", "calculator"]) {
    const args = cliArgs({ model: "m", arm, sandbox }), rules = args[args.indexOf("--allowedTools") + 1].split(",");
    // A rule that begins with "/" is anchored at the primary working directory, which is the sandbox (the permission documentation).
    assert.deepEqual(rules.filter((r) => !r.startsWith("Bash(")), ["Read(/**)", "Edit(/**/*.md)", "Edit(/**/*.json)"], `${arm}: no file rule for a whole tool, and no script can be written or changed`);
    assert.equal(rules.some((r) => /^Bash\((?:cd|node) [^)]*\*[^)]*(?:dispatch|plan-check)/.test(r)), false, "no wildcard stands before a script's name");
  }
  const grant = grantFor(fwd);
  const own = cliArgs({ model: "m", arm: "calculator", sandbox }), real = own[own.indexOf("--allowedTools") + 1];
  for (const ok of [
    "node scripts/dispatch.mjs --T 40", "node skill/scripts/dispatch.mjs --T 40", "node ./scripts/plan-check.mjs ../plan.json",
    `node "${path.join(skill, "scripts", "dispatch.mjs")}" --T 40`, `node "${fwd}/scripts/dispatch.mjs" --T 40`, `node "${skill}/scripts/plan-check.mjs" plan.json`,
    `cd "${skill}/scripts" && node dispatch.mjs --T 40`, "cd skill/scripts && node plan-check.mjs ../../plan.json", `cd "${sandbox}" && node skill/scripts/dispatch.mjs --T 40`,
    `cd "${skill}" && node scripts/dispatch.mjs --T 40`, `cd "${fwd}" && node scripts/dispatch.mjs --T 40`, "cd skill && node scripts/dispatch.mjs --T 40",
  ]) assert.equal(allowed(ok, real), true, ok);
  for (const no of [
    'node -e "1" scripts/dispatch.mjs', "node other.mjs dispatch.mjs", "node x/dispatch.mjs --T 1", "node --require ./a.js scripts/dispatch.mjs", "node ../scripts/dispatch.mjs --T 1",
    `node "${fwd}/../../other/scripts/dispatch.mjs" --T 1`, "cd /etc && node scripts/dispatch.mjs --T 1", `cd "${fwd}/.." && node scripts/dispatch.mjs --T 1`, "node scripts/price-table.mjs x",
    "cd skill/../../x && node dispatch.mjs --T 1", "cd skill/scripts/.. && node dispatch.mjs", "cd skill && node price-table.mjs", "cd skill /etc && node scripts/dispatch.mjs --T 1",
  ]) assert.equal(allowed(no, real), false, no);
  assert.ok(grant.includes("Bash(node scripts/dispatch.mjs *)"));
  assert.deepEqual(real.split(",").filter((r) => /^Bash\(cd .*\*/.test(r)), [], "no wildcard after cd: it would admit any folder");
  // Git Bash writes a drive as /c/, so a subject on Windows gives the path that way too.
  const posix = cliArgs({ model: "m", arm: "calculator", sandbox: "C:/tmp/sd/a" }), rules = posix[posix.indexOf("--allowedTools") + 1];
  assert.equal(allowed("node /c/tmp/sd/a/skill/scripts/dispatch.mjs --T 40", rules), true);
});

test("V3J-8: a run that crashed is started again in a clean sandbox, and its part record is not collected as the next one's", async () => {
  const work = tmpDir("eval-v3j-crash");
  try {
    const run = prep(work).runs[0], runDir = path.join(work, "runs", DATE, run.run), runsRoot = path.join(work, "runs");
    const file = path.join(work, "crash.mjs");
    fs.writeFileSync(file, `import fs from "node:fs";
for await (const chunk of process.stdin) void chunk;
process.stderr.write(JSON.stringify({ record: fs.existsSync("record.md"), extra: fs.existsSync("skill/plan.json"), skill: fs.existsSync("skill/SKILL.md") }));
if (process.env.FAKE_CLAUDE_MODE === "write") { fs.writeFileSync("record.md", "part record\\n"); fs.writeFileSync("skill/plan.json", "{}"); }
process.exit(3);
`);
    const go = () => runCli({ date: DATE, runsRoot, repoRoot: ROOT, command: [process.execPath, file], passEnv: PASS });
    const clean = { record: false, extra: false, skill: true };
    process.env.FAKE_CLAUDE_MODE = "write";
    try { assert.equal((await go()).failed.length, 1); } finally { delete process.env.FAKE_CLAUDE_MODE; }
    assert.equal(fs.readFileSync(path.join(runDir, "record.unfinished.txt"), "utf8"), "part record\n");
    assert.deepEqual(collect({ date: DATE, runsRoot }).missing, [run.run]);
    // The runner itself can end before it cleans: a record that is there at the start is kept apart too.
    fs.writeFileSync(run.record, "left by a stopped runner\n");
    assert.equal((await go()).failed.length, 1);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(runDir, "cli-stderr.txt"), "utf8")), clean);
    assert.equal(fs.readFileSync(path.join(runDir, "record.unfinished.2.txt"), "utf8"), "left by a stopped runner\n");
    assert.deepEqual(collect({ date: DATE, runsRoot }).missing, [run.run]);
  } finally { rm(work); }
});

test("V3J-12: a run that was prepared and never started is in no rate, and the report names it", async () => {
  const work = tmpDir("eval-v3j-idle");
  try {
    const runsRoot = path.join(work, "runs"), resultsFile = path.join(work, "results.md");
    const [a, b, c] = prep(work, { only: ["03", "04", "09"] }).runs;
    await runCli({ date: DATE, runsRoot, repoRoot: ROOT, command: fake, only: [a.run, c.run] });
    fs.rmSync(c.record, { force: true });
    collect({ date: DATE, runsRoot });
    const res = score({ date: DATE, runsRoot, repoRoot: ROOT, resultsFile });
    assert.deepEqual([res.scored, res.skipped], [1, [b.run, c.run]]);
    assert.match(fs.readFileSync(resultsFile, "utf8"), new RegExp(`never started, in no rate: ${b.run.replaceAll(".", "\\.")}(?!,)`));
    assert.deepEqual([b, c].map((r) => fs.existsSync(path.join(runsRoot, DATE, r.run, "score.json"))), [false, true], "a run that started and left no record is a miss");
  } finally { rm(work); }
});

test("V3J-13: a refused tool is kept by its name only, and a long error text is cut", async () => {
  const work = tmpDir("eval-v3j-kept");
  try {
    const run = prep(work).runs[0], file = path.join(work, "denied.mjs");
    fs.writeFileSync(file, `for await (const chunk of process.stdin) void chunk;
process.stderr.write("x".repeat(9000) + "the reason");
console.log(JSON.stringify({ type: "result", subtype: "success", is_error: false, num_turns: 1, usage: { input_tokens: 1, output_tokens: 1 }, modelUsage: {}, permission_denials: [{ tool_name: "Bash", tool_use_id: "id-1", tool_input: { command: "type private.txt" } }] }));
`);
    await runCli({ date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: [process.execPath, file] });
    assert.deepEqual(rawOf(work, run.run).permission_denials, [{ tool_name: "Bash" }]);
    const err = fs.readFileSync(path.join(work, "runs", DATE, run.run, "cli-stderr.txt"), "utf8");
    assert.ok(err.length < 4100 && err.startsWith("[cut:") && err.endsWith("the reason"), `${err.length} characters`);
  } finally { rm(work); }
});

test("V3J-13: a sandbox folder behind a link is named by its real path, where the harness anchors its rules", (t) => {
  const work = fs.realpathSync(tmpDir("eval-v3j-link"));
  try {
    fs.mkdirSync(path.join(work, "real"));
    try { fs.symlinkSync(path.join(work, "real"), path.join(work, "link"), "junction"); } catch (e) { if (e.code !== "EPERM") throw e; t.skip("no right to make a link here"); return; }
    const run = prep(work, { sandboxRoot: path.join(work, "link") }).runs[0];
    assert.equal(run.sandbox, path.join(work, "real", DATE, run.run));
  } finally { rm(work); }
});

test("V3E-3: a program in the sandbox does not run in place of the harness", async () => {
  const work = tmpDir("eval-v3-cwd");
  try {
    const run = prep(work).runs[0];
    fs.copyFileSync(process.execPath, path.join(run.sandbox, process.platform === "win32" ? "sdprobe.exe" : "sdprobe"));
    // A process of its own, started without the variable that this shell may already carry.
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== "NODEFAULTCURRENTDIRECTORYINEXEPATH"));
    const code = `const { runCli } = await import(${JSON.stringify(pathToFileURL(path.join(ROOT, "eval", "run.mjs")).href)});
const res = await runCli({ date: ${JSON.stringify(DATE)}, runsRoot: ${JSON.stringify(path.join(work, "runs"))}, command: ["sdprobe"] });
console.log(JSON.stringify(res.failed));`;
    const out = spawnSync(process.execPath, ["--input-type=module", "-e", code], { env, encoding: "utf8" });
    assert.match(out.stdout, /could not start sdprobe/, out.stderr);
  } finally { rm(work); }
});

test("V3E-12: the names the review found passing are withheld", () => {
  const names = ["GITHUB_PAT", "DATABASE_URL", "SIGNING_KEY", "SSH_PRIVATE_KEY", "KEY_PASSPHRASE", "SMTP_PASS", "SENTRY_DSN", "AZURE_STORAGE_CONNECTION_STRING", "SSH_AUTH_SOCK", "NODE_OPTIONS"];
  assert.deepEqual(childEnv(Object.fromEntries(names.map((k) => [k, "test-value"]))), {});
});

test("V3E-13: collect takes a normal file under 1 MB and nothing else as a record", (t) => {
  const work = tmpDir("eval-v3-collect");
  try {
    const [big, folder, link, good] = prep(work, { only: ["03", "04"], arms: ["hand", "calculator"] }).runs;
    const outside = path.join(work, "outside");
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, "secret.txt"), "not for the repository\n");
    fs.writeFileSync(big.record, Buffer.alloc(1024 * 1024, "a"));
    fs.symlinkSync(outside, folder.record, "junction");
    let linked = true;
    try { fs.symlinkSync(path.join(outside, "secret.txt"), link.record, "file"); } catch (e) { if (e.code !== "EPERM") throw e; linked = false; t.diagnostic("no right to make a file link here; that case is not run"); }
    fs.writeFileSync(good.record, Buffer.alloc(1024 * 1024 - 1, "a"));
    const res = collect({ date: DATE, runsRoot: path.join(work, "runs") });
    const refused = [big, folder, ...(linked ? [link] : [])].map((r) => r.run);
    assert.deepEqual([res.collected, res.refused], [1, refused]);
    assert.deepEqual(res.missing, [big, folder, link].map((r) => r.run));
    for (const r of [big, folder, link]) assert.equal(fs.existsSync(path.join(work, "runs", DATE, r.run, "record.txt")), false, r.run);
    // The other copies from a sandbox into the repository keep the same rule.
    prep(work, { only: ["03", "04"], arms: ["hand", "calculator"], force: true });
    assert.deepEqual(fs.readdirSync(path.join(work, "runs", DATE, big.run)).filter((f) => f.startsWith("record")), [], "a forced prepare copies no record over the limit");
  } finally { rm(work); }
});

test("V3E-14: the result files keep the fields the scorer and the reports use and no other", async () => {
  const work = tmpDir("eval-v3-raw");
  try {
    const claude = prep(work).runs[0], codex = prep(work, { harness: "codex" }).runs[0];
    await runCli({ date: DATE, runsRoot: path.join(work, "runs"), repoRoot: ROOT, command: { claude: fake, codex: fakeCodex } });
    const raw = rawOf(work, claude.run);
    assert.deepEqual(Object.keys(raw).sort(), ["duration_ms", "is_error", "modelUsage", "num_turns", "stop_reason", "subtype", "terminal_reason", "total_cost_usd", "type", "usage"]);
    assert.deepEqual(Object.keys(raw.usage).sort(), ["cache_creation_input_tokens", "cache_read_input_tokens", "input_tokens", "iterations", "output_tokens"]);
    const table = JSON.parse(fs.readFileSync(newestTableFile(path.join(ROOT, "pricing")), "utf8"));
    assert.equal(usageFromCli(raw, table).usd_priced, rawOf(work, claude.run, "usage.json").usd_priced, "the kept fields price the run as before");
    const events = rawOf(work, codex.run);
    assert.deepEqual(Object.keys(events).sort(), ["events", "exit_code", "harness"]);
    assert.doesNotMatch(JSON.stringify(events), /dispatch\.mjs|fixture-thread|env_names|cwd/, "no command, id, path or name of the machine");
    assert.equal(usageFromCodex(events.events, table, { requested: "gpt-6.1-terra" }).tool_uses, 1);
  } finally { rm(work); }
});
