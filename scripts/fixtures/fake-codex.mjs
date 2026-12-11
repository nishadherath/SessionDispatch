// A stand-in for `codex exec --json` used by scripts/eval-run.test.mjs. Reads the prompt on stdin, writes the record the prompt names,
// prints JSON Lines shaped like the events of codex-cli 0.154.0 (thread.started, item.completed, turn.completed) and writes the
// last message to the -o file. FAKE_CODEX_MODE: "ok" (default), "error" (a turn.failed event, exit 1), "compaction" (a compaction item).
import fs from "node:fs";

let prompt = "";
for await (const chunk of process.stdin) prompt += chunk;
const mode = process.env.FAKE_CODEX_MODE ?? "ok";
const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
const out = (e) => console.log(JSON.stringify(e));
out({ type: "thread.started", thread_id: "fixture-thread" });
if (mode === "error") { out({ type: "turn.failed", error: { message: "fixture failure" } }); process.exit(1); }
const record = prompt.match(/to the file (\S+record\.md)/)?.[1];
if (record) fs.writeFileSync(record, "Session dispatch not run: fixture.\n");
if (arg("-o")) fs.writeFileSync(arg("-o"), "done\n");
out({ type: "item.completed", item: { id: "i1", type: "command_execution", command: "node scripts/dispatch.mjs", exit_code: 0 } });
if (mode === "compaction") out({ type: "item.completed", item: { id: "i2", type: "context_compaction" } });
out({ type: "item.completed", item: { id: "i3", type: "agent_message", text: "done" } });
out({ type: "turn.completed", usage: { input_tokens: 21000, cached_input_tokens: 20000, output_tokens: 500, reasoning_output_tokens: 300 } });
out({ type: "fixture.info", cwd: process.cwd(), args: process.argv.slice(2), env_names: Object.keys(process.env) });
