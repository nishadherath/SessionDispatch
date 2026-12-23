import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('portable checker validates tables and rejects invalid, future and stale figures', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-price-check-'));
  assert.equal(path.dirname(fs.realpathSync(temp)), fs.realpathSync(os.tmpdir()));
  try {
    const scripts = path.join(temp, 'scripts'), pricing = path.join(temp, 'pricing');
    fs.mkdirSync(scripts); fs.mkdirSync(pricing);
    const original = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-pricing.mjs');
    fs.copyFileSync(original, path.join(scripts, 'check-pricing.mjs'));
    fs.copyFileSync(path.join(path.dirname(original), 'price-table.mjs'), path.join(scripts, 'price-table.mjs'));
    const file = path.join(pricing, '2026-11-04.json');
    const table = { table_date:'2026-11-04', max_age_days:14, currency:'USD', unit:'per million tokens', families:{ test:{ source:'https://example.com', fetched:'2026-11-04', models:{ model:{ class:'opus', input:2, output:10, cache_read:0.1, cache_write:2.5, long_context:{ threshold_tokens:100, input:4, output:15, cache_read:0.2, cache_write:5 } }, unknown:{ class:null, input:null, output:null, cache_read:null, cache_write:null } } } } };
    const run = value => { fs.writeFileSync(file, JSON.stringify(value)); return spawnSync(process.execPath, [path.join(scripts, 'check-pricing.mjs'), '--today', '2026-11-04'], { encoding:'utf8' }); };
    assert.equal(run(table).status, 0);
    for (const mutate of [
      t => { t.families.test.models.model.input = -1; },
      t => { delete t.families.test.models.model.output; },
      t => { t.families.test.models.model.long_context.threshold_tokens = 0; },
      t => { t.families.test.fetched = '2026-11-05'; },
      t => { t.table_date = '2026-02-30'; },
      t => { t.families.test.models.model.cache_write_1h = -1; },
    ]) {
      const bad = structuredClone(table); mutate(bad);
      assert.equal(run(bad).status, 1);
    }
    // A priced family fetched more than max_age_days (14) before today is stale and nothing
    // else is wrong: exit 2, from the family's fetched date (table_date is today's).
    const stale = structuredClone(table); stale.families.test.fetched = '2026-10-01';
    assert.equal(run(stale).status, 2);
  } finally { fs.rmSync(temp, { recursive:true, force:true }); }
});

// A9 (acceptance 2026-12-12): step 2 of docs/tasks/price-refresh.md asked a model to count days.
// `--age` prints the number, so the task compares two numbers.
test('--age prints the age in days of the oldest priced family first, and exits 0 for a valid table, stale or not', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-price-age-'));
  try {
    const scripts = path.join(temp, 'scripts'), pricing = path.join(temp, 'pricing');
    fs.mkdirSync(scripts); fs.mkdirSync(pricing);
    const here = path.dirname(fileURLToPath(import.meta.url));
    for (const n of ['check-pricing.mjs', 'price-table.mjs']) fs.copyFileSync(path.join(here, n), path.join(scripts, n));
    const file = path.join(pricing, '2026-12-06.json');
    const model = { class:'opus', input:2, output:10, cache_read:0.1, cache_write:2.5 };
    const nulls = { class:null, input:null, output:null, cache_read:null, cache_write:null };
    const table = { table_date:'2026-12-06', max_age_days:14, currency:'USD', unit:'per million tokens', families:{
      newer:{ source:'https://example.com/a', fetched:'2026-12-06', models:{ a:model } },
      older:{ source:'https://example.com/b', fetched:'2026-12-02', models:{ b:model } },
      unpriced:{ source:'https://example.com/c', fetched:'2026-01-01', models:{ c:nulls } },
    } };
    const age = (today, extra = []) => { fs.writeFileSync(file, JSON.stringify(table)); return spawnSync(process.execPath, [path.join(scripts, 'check-pricing.mjs'), '--age', '--today', today, ...extra], { encoding:'utf8' }); };
    // 2026-12-02 to 2026-12-12 is 10 days; the unpriced family (fetched in January) has nothing to age.
    let r = age('2026-12-12');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim().split('\n').length, 1);
    assert.match(r.stdout, /^10 days: the oldest priced family is older, fetched 2026-12-02 \(today 2026-12-12, max_age_days 14\)$/m);
    assert.equal(age('2026-12-08').stdout.split(' ')[0], '6'); // under 7: the task ends with no refresh needed
    assert.equal(age('2026-12-09').stdout.split(' ')[0], '7'); // 7: the task goes on
    assert.match(age('2026-12-13').stdout, /^11 days: /);
    // A table past its limit is still reported with its age (the gate and the validator judge it, not --age).
    assert.equal(age('2027-01-30').status, 0);
    // P4-3: a table that the gate refuses gives no age line. Each of these gave one, with exit 0:
    // a fetched date in the future ("-7 days"), a priced family with no fetched date (not counted), a raised limit.
    const good = structuredClone(table.families);
    for (const [mutate, fault] of [
      [(t) => { t.families.older.fetched = '2026-12-19'; t.families.newer.fetched = '2026-12-19'; }, /families\.older\.fetched 2026-12-19 is in the future/],
      [(t) => { t.families.older.fetched = null; }, /families\.older: b holds a numeric figure but fetched is null/],
      [(t) => { t.max_age_days = 30; }, /max_age_days must be at most 14/],
    ]) {
      mutate(table);
      r = age('2026-12-12');
      assert.equal(r.status, 1, r.stdout);
      assert.equal(r.stdout, '');
      assert.match(r.stderr, fault);
      table.families = structuredClone(good); table.max_age_days = 14;
    }
    // No family holds a figure: no age, and the task goes on to step 3.
    for (const [name, f] of Object.entries(table.families)) f.models = { [`x-${name}`]:nulls };
    r = age('2026-12-12');
    assert.equal(r.status, 0);
    assert.match(r.stdout, /^none: no family holds a figure/);
    // An unreadable table is a fault.
    fs.writeFileSync(file, '{ not json');
    r = spawnSync(process.execPath, [path.join(scripts, 'check-pricing.mjs'), '--age', '--today', '2026-12-12'], { encoding:'utf8' });
    assert.equal(r.status, 1);
    // Without --age the output is unchanged: the validator, not the report.
    fs.writeFileSync(file, JSON.stringify({ ...table, families:{ newer:{ source:'https://example.com/a', fetched:'2026-12-06', models:{ a:model } } } }));
    r = spawnSync(process.execPath, [path.join(scripts, 'check-pricing.mjs'), '--today', '2026-12-12'], { encoding:'utf8' });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /Price table valid/);
  } finally { fs.rmSync(temp, { recursive:true, force:true }); }
});

test('V3E-8: the validator prints no control code and no added line from a table', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-price-clean-'));
  try {
    const file = path.join(temp, '2026-12-06.json');
    const model = { class:'opus', input:2, output:10, cache_read:0.1, cache_write:2.5 };
    const table = { table_date:'2026-12-06', max_age_days:14, currency:'USD', unit:'per million tokens', families:{
      'x\u001b[2J\nPrice table valid: all':{ source:'https://example.com/a', fetched:'2026-12-06', models:{ ['m\u202e\nok']:{ ...model, input:null } } },
    } };
    fs.writeFileSync(file, JSON.stringify(table));
    const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-pricing.mjs');
    const r = spawnSync(process.execPath, [script, '--table', file, '--today', '2026-12-12'], { encoding:'utf8' });
    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stdout + r.stderr, /[\u001b\u202e]/);
    assert.doesNotMatch(r.stdout + r.stderr, /^Price table valid/m);
    fs.writeFileSync(file, '{"a\u001b[31m');
    const bad = spawnSync(process.execPath, [script, '--table', file], { encoding:'utf8' });
    assert.equal(bad.status, 1);
    assert.doesNotMatch(bad.stdout + bad.stderr, /\u001b/);
  } finally { fs.rmSync(temp, { recursive:true, force:true }); }
});
