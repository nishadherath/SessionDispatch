#!/usr/bin/env node
// Starts a price-table refresh: copies the newest pricing/<date>.json to
// today's date with table_date updated and every figure unchanged, then
// lists the nulls so the operator (or a model with the operator's yes)
// knows what to fill from each family's source page. Refuses to overwrite
// today's file. Standard library only, Node 20 or later.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { clean } from "./price-table.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(ROOT, "pricing");
const names = fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
if (names.length === 0) { console.error(`pricing-new: no table in ${dir} to copy from`); process.exit(1); }
// Date convention: the operator's local calendar day, the same clock the
// handoff filenames and the live status use. Not toISOString, which is UTC
// and can name a table for a different day than the local one.
const now = new Date();
const two = (n) => String(n).padStart(2, "0");
const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
const target = path.join(dir, `${today}.json`);
if (fs.existsSync(target)) { console.error(`pricing-new: ${target} exists; edit it rather than starting again`); process.exit(1); }

const source = path.join(dir, names[names.length - 1]);
const table = JSON.parse(fs.readFileSync(source, "utf8"));
table.table_date = today;
fs.writeFileSync(target, JSON.stringify(table, null, 2) + "\n");
console.log(`pricing-new: ${path.relative(ROOT, source)} -> ${path.relative(ROOT, target)} (figures unchanged)`);

let nulls = 0;
for (const [fam, f] of Object.entries(table.families ?? {})) {
  const missing = [];
  for (const [id, m] of Object.entries(f.models ?? {})) {
    // A family that carries the effort fields lists the rows whose levels are unknown (effort null);
    // the fields themselves are copied with the rest of the table (the levels are re-read from effort_source).
    const keys = ["class", "input", "output", "cache_read", "cache_write", "cache_write_1h"].filter((k) => m[k] === null);
    if (m.effort === null && Object.hasOwn(f, "effort_source")) keys.push("effort");
    if (keys.length) missing.push(`${id} (${keys.join(", ")})`);
  }
  if (Object.keys(f.models ?? {}).length === 0) missing.push("no models listed");
  if (missing.length) { nulls += missing.length; console.log(clean(`  ${fam}: fill from ${f.source}: ${missing.join("; ")}`)); }
}
console.log(`pricing-new: ${nulls} item(s) to fill; set each family's "fetched" to the day you read its page (and "effort_fetched" where you re-read its levels from effort_source), then run node scripts/check-pricing.mjs`);
