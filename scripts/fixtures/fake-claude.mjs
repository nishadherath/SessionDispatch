// A stand-in for `claude -p --output-format json` used by scripts/eval-run.test.mjs.
// Reads the prompt on stdin, writes the record the prompt names, prints one JSON line
// shaped like the CLI's result. FAKE_CLAUDE_MODE: "ok" (default), "error" (no JSON), "haiku" (unknown-basis cost),
// and the harness faults of Stage N2b, each only while --max-turns is the runner's default of 40 (the second attempt doubles it):
// "turns-once" (stops at the turn limit), "compaction-once" (a compaction entry in usage.iterations), "hang-once" (outlives the time limit),
// and "compaction-always" (the second attempt has one too).
import fs from "node:fs";

let prompt = "";
for await (const chunk of process.stdin) prompt += chunk;
const mode = process.env.FAKE_CLAUDE_MODE ?? "ok";
const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
if (mode === "error") { console.error("boom"); process.exit(3); }
const firstAttempt = Number(arg("--max-turns")) <= 40;
if (mode === "hang-once" && firstAttempt) await new Promise((r) => setTimeout(r, 10000));
const record = prompt.match(/to the file (\S+record\.md)/)?.[1];
if (record) fs.writeFileSync(record, "Session dispatch not run: fixture.\n");
const model = arg("--model");
const turnLimited = mode === "turns-once" && firstAttempt;
const compacted = (mode === "compaction-once" && firstAttempt) || mode === "compaction-always";
console.log(JSON.stringify({
  type: "result", subtype: turnLimited ? "error_max_turns" : "success", is_error: turnLimited, num_turns: 4, duration_ms: 2500, stop_reason: "end_turn", terminal_reason: turnLimited ? "max_turns" : "completed",
  total_cost_usd: mode === "haiku" ? 9 : 0.5, result: "done", cwd: process.cwd(), args: process.argv.slice(2), env_names: Object.keys(process.env),
  usage: { input_tokens: 10, cache_creation_input_tokens: 1000, cache_read_input_tokens: 20000, output_tokens: 500, iterations: [...(compacted ? [{ type: "compaction" }] : []), { type: "message" }] },
  modelUsage: { [model]: { costUSD: 0.5, costBasis: mode === "haiku" ? "unknown" : "list" } },
}));
