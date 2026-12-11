// The evaluation runner's CLI path (eval/run.mjs `run --runner cli`) against a stand-in
// for `claude -p` (scripts/fixtures/fake-claude.mjs): the arguments each run gets, the
// sandbox it runs in, the usage.json it writes, and what it skips or reports as failed.
// No real subject is started; Stage S4's dry run did that once, by hand.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { FIXTURES, ROOT, rm, tmpDir } from "./fixtures/helpers.mjs";
import { CLI_TOOLS, cliArgs, collect, prepare, runCli, usageFromCli } from "../eval/run.mjs";

const pricing = JSON.parse(fs.readFileSync(path.join(ROOT, "pricing", "2026-10-29.json"), "utf8"));
const fake = [process.execPath, path.join(FIXTURES, "fake-claude.mjs")];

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
  assert.match(calc[calc.indexOf("--allowedTools") + 1], /Bash\(node \*dispatch\.mjs\*\)/);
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
    let res = await runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, concurrency: 2, onRun: (r) => seen.push(r.run) });
    assert.deepEqual([res.ran, res.skipped, res.failed.length], [2, 0, 0]);
    assert.equal(seen.length, 2);
    for (const r of out.runs) {
      const u = JSON.parse(fs.readFileSync(path.join(dir(r), "usage.json"), "utf8"));
      assert.equal(u.model, r.subject === "haiku" ? "claude-haiku-5-5" : "claude-sonnet-5-5");
      assert.deepEqual([u.total_tokens, u.num_turns, u.duration_ms], [21510, 4, 2500]);
      const raw = JSON.parse(fs.readFileSync(path.join(dir(r), "cli-result.json"), "utf8"));
      assert.equal(fs.realpathSync(raw.cwd), fs.realpathSync(r.sandbox), "the subject runs from its sandbox");
      assert.ok(raw.args.includes("--disable-slash-commands"));
    }
    assert.deepEqual(collect({ date: "2026-11-05", runsRoot }), { collected: 2, missing: [] });
    res = await runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake });
    assert.deepEqual([res.ran, res.skipped], [0, 2]);
    res = await runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, force: true, only: ["03-break-even-continue.haiku.hand"] });
    assert.deepEqual([res.ran, res.skipped], [1, 0]);
    await assert.rejects(runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, only: ["99"] }), /names no prepared run/);
    await assert.rejects(runCli({ date: "2026-12-31", runsRoot, repoRoot: ROOT, command: fake }), /not found/);
  } finally { rm(work); }
});

test("a run whose CLI prints no JSON is reported as failed and leaves no usage.json", async () => {
  const work = tmpDir("eval-cli-fail");
  const before = process.env.FAKE_CLAUDE_MODE;
  try {
    const { runsRoot, out, dir } = setup(work);
    process.env.FAKE_CLAUDE_MODE = "error";
    const res = await runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake });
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
    await runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, autocompact: { haiku: 1000000 } });
    for (const r of out.runs) {
      const raw = JSON.parse(fs.readFileSync(path.join(dir(r), "cli-result.json"), "utf8"));
      assert.equal(raw.args.includes("--autocompact"), r.subject === "haiku", r.run);
    }
    await assert.rejects(runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, force: true, autocompact: { opus: 500000 } }), /names subject "opus"/);
    await assert.rejects(runCli({ date: "2026-11-05", runsRoot, repoRoot: ROOT, command: fake, force: true, autocompact: { haiku: 5 } }), /--autocompact for haiku/);
  } finally { rm(work); }
});

// A model of the CLI's rule: a compound command is allowed when each of its parts matches an allowed pattern, * matching any text.
function allowed(command, grant) {
  const patterns = grant.split(",").filter((p) => p.startsWith("Bash(")).map((p) => new RegExp(`^${p.slice(5, -1).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`));
  return command.split("&&").map((part) => part.trim()).every((part) => patterns.some((re) => re.test(part)));
}

test("F5: the calculator grant matches the command forms the Haiku subjects wrote, and nothing else of a shell", () => {
  const { allowed: grant } = CLI_TOOLS.calculator;
  const sandbox = "C:/Users/x/AppData/Local/Temp/sd-eval/2026-11-01/01-a.haiku.calculator/skill";
  for (const ok of [
    "node scripts/dispatch.mjs --current claude-fable-5-2 --T 40",
    `cd "${sandbox}" && node scripts/dispatch.mjs --current claude-fable-5-2 --T 40`,
    `node "${sandbox}/scripts/dispatch.mjs" --current claude-opus-5-5 --T 40`,
  ]) assert.equal(allowed(ok, grant), true, ok);
  for (const no of ["rm -rf /", "node -e \"1\"", `cd "${sandbox}" && rm -rf .`, "cat record.md", "powershell -NoProfile -Command ls"]) assert.equal(allowed(no, grant), false, no);
  assert.equal(grant.split(",").filter((p) => !/^(Read|Write|Bash\()/.test(p)).length, 0, "no pattern holds a comma, the flag's separator");
});
