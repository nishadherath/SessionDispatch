// The one owner of the price-table rules: what makes a pricing/<date>.json valid, which of
// its families are stale on a given day, and which file is the table in force. The gate
// (scripts/check.mjs), the installed validator (scripts/check-pricing.mjs) and the callers
// that judge one model's age all import it, so a rule changes in one place.
//
// Not here: reading or printing anything, exit codes, the prices' arithmetic
// (scripts/dispatch-core.mjs), or choosing a model. Every function is pure except
// newestTableFile, which lists one folder. clean(), for any text from a file, lives here
// too: each script that prints such text imports this module already, and a copy of the
// calculator holds no other that all of them share.
//
// A table is data from outside (scripts/pricing-pull.mjs copies it from a public
// repository), so a key that no rule knows is a fault, and family names, model ids and level
// names are held to NAME.
//
// Reasoning levels (Stage N2a, change C1 of docs/design-2026-12-12-capability.md): a model row may
// carry `effort: { levels, default, map }` or null. validateTable checks its shape and its
// internal consistency; effortLevel reads one step of its map. The levels are vendor facts and
// live only in the table. effort_fetched has no maximum age, because a wrong level name makes the
// harness refuse the command; the price figures keep the max_age_days rule.
//
// max_age_days is a whole number from 1 to MAX_AGE_DAYS_LIMIT (14); a larger value is an error.
//
// Non-obvious: staleness counts from each family's own `fetched` date, never from
// `table_date`, which only names the file (it must equal the filename and not be after
// today). A family with no numeric figure has nothing to go stale, so an all-null family
// is never listed. Unpriced is not stale; a numeric figure beside a null `fetched` is an
// error, not a staleness. A staleness is returned apart from the errors so a caller can
// map "stale and nothing else" to its own exit code.
import fs from "node:fs";
import path from "node:path";

/** The four figures every row carries, USD per million tokens (null until filled). */
export const PRICE_KEYS = ["input", "output", "cache_read", "cache_write"];
const CLASSES = ["haiku", "sonnet", "opus", "fable"];
/** The five reasoning steps of the skill, least to most. A model's `effort.map` has one level for each. */
export const EFFORT_STEPS = ["low", "medium", "high", "xhigh", "max"];
/**
 * The most days a table may allow between a family's `fetched` date and today before its
 * figures are stale. It is the limit of the procedure (AGENTS.md non-negotiable 3), not a vendor
 * fact: a table may set a smaller `max_age_days`, never a larger one, so a refresh that raises it
 * to clear a stale exit is refused by the gate, the validator and the pull command alike.
 */
export const MAX_AGE_DAYS_LIMIT = 14;
const DAY_MS = 86400000;
const TABLE_NAME_RE = /^\d{4}-\d{2}-\d{2}\.json$/;

const two = (n) => String(n).padStart(2, "0");

export function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

// What a person cannot see, or what moves the cursor or starts a line: control and format
// characters, line and paragraph separators, and the characters that Unicode marks as ignored
// on screen (soft hyphen, tags, variation selectors). A model reads them all.
const UNPRINTABLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]+/gu;
/** A text from a file or a command, safe to print on one line. */
export const clean = (value) => String(value).replace(UNPRINTABLE, " ");

/** What a family name, a model id and a level name may be: one word, so it cannot add a line to what is printed. */
const NAME = /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/;
const KEYS = {
  table: ["table_date", "max_age_days", "currency", "unit", "notes", "families"],
  family: ["source", "fetched", "fetched_by", "effort_source", "effort_fetched", "effort_fetched_by", "models"],
  model: ["class", ...PRICE_KEYS, "cache_write_1h", "long_context", "effort", "note"],
  longContext: ["threshold_tokens", ...PRICE_KEYS, "cache_write_1h"],
  effort: ["levels", "default", "map"],
};

function unknownKeys(object, known, at, fail) {
  for (const key of Object.keys(object)) if (!known.includes(key)) fail(`${at}: unknown key ${show(key)}; the keys are ${known.join(", ")}`);
}

const show = (v) => (v === undefined ? "nothing" : JSON.stringify(v));
const isFigure = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const numeric = (v) => typeof v === "number";

/**
 * Today as YYYY-MM-DD in the local calendar, the convention the table filenames, the
 * handoff names and the status file share (not toISOString, which is UTC).
 */
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The absolute path of the newest YYYY-MM-DD.json in `dir` by name, or null when there is none. */
export function newestTableFile(dir) {
  let names;
  try { names = fs.readdirSync(dir); } catch { return null; }
  const table = names.filter((n) => TABLE_NAME_RE.test(n)).sort();
  return table.length ? path.resolve(dir, table[table.length - 1]) : null;
}

/** Whole days from the family's `fetched` date to `today`, or null when fetched is null or either date is invalid. */
export function familyAgeDays(table, family, today) {
  const fetched = table?.families?.[family]?.fetched;
  if (!validDate(fetched) || !validDate(today)) return null;
  return Math.round((Date.parse(today) - Date.parse(fetched)) / DAY_MS);
}

/** True when the row, or its long_context block, holds at least one numeric figure. */
function isPriced(model) {
  if (!model || typeof model !== "object") return false;
  const figures = (o) => Boolean(o) && typeof o === "object" && [...PRICE_KEYS, "cache_write_1h"].some((k) => numeric(o[k]));
  return figures(model) || figures(model.long_context);
}

const familyIsPriced = (info) => Object.values(info?.models ?? {}).some(isPriced);

// The days a table's figures may age. A value that validateTable refuses (above the limit, not a
// whole number, missing) counts as the limit: a fault in the field never turns the stale check off.
function maxAge(table) {
  const days = table?.max_age_days;
  return Number.isInteger(days) && days >= 1 && days <= MAX_AGE_DAYS_LIMIT ? days : MAX_AGE_DAYS_LIMIT;
}

/**
 * The families that hold a numeric figure and were fetched more than `max_age_days` before
 * `today`: [{ family, fetched, ageDays }]. Empty when `today` is not a date. A max_age_days that
 * validateTable refuses counts as MAX_AGE_DAYS_LIMIT.
 */
export function staleFamilies(table, today) {
  const limit = maxAge(table);
  const out = [];
  for (const [family, info] of Object.entries(table?.families ?? {})) {
    if (!familyIsPriced(info)) continue;
    const ageDays = familyAgeDays(table, family, today);
    if (ageDays !== null && ageDays > limit) out.push({ family, fetched: info.fetched, ageDays });
  }
  return out;
}

/**
 * The priced family with the greatest age on `today`: { family, fetched, ageDays }, or null when
 * no priced family has a valid fetched date (or `today` is not a date). Past the limit or not, it
 * is reported; a tie goes to the family listed first. The refresh task (docs/tasks/price-refresh.md,
 * step 2) reads it through `check-pricing.mjs --age`, so a model compares two numbers and counts none.
 */
export function oldestPricedFamily(table, today) {
  let oldest = null;
  for (const [family, info] of Object.entries(table?.families ?? {})) {
    if (!familyIsPriced(info)) continue;
    const ageDays = familyAgeDays(table, family, today);
    if (ageDays !== null && (oldest === null || ageDays > oldest.ageDays)) oldest = { family, fetched: info.fetched, ageDays };
  }
  return oldest;
}

/**
 * The level of the model that a step of the skill means: { level, usedUp }, or null when the row
 * has no effort data (a table from before the field, or effort null: levels unknown) or the step
 * is not one of EFFORT_STEPS. usedUp is true when the step below it maps to the same level, so a
 * raise to this step changes nothing on this model (the effort lever is used up). The lowest
 * step is never a raise.
 */
export function effortLevel(model, step) {
  const e = model?.effort;
  const at = EFFORT_STEPS.indexOf(step);
  if (!e || typeof e !== "object" || at < 0 || !e.map || typeof e.map !== "object") return null;
  const level = e.map[step];
  if (typeof level !== "string") return null;
  return { level, usedUp: at > 0 && e.map[EFFORT_STEPS[at - 1]] === level };
}

/**
 * The staleness of one model id (an exact id, in any family): { stale, family, fetched,
 * ageDays }, or null when the id is not listed. A model with no numeric figure, or whose
 * family has no fetched date, is not stale (ageDays null in the second case).
 */
export function modelStaleness(table, modelId, today) {
  for (const [family, info] of Object.entries(table?.families ?? {})) {
    if (!Object.hasOwn(info?.models ?? {}, modelId)) continue;
    const ageDays = familyAgeDays(table, family, today);
    const stale = isPriced(info.models[modelId]) && ageDays !== null && ageDays > maxAge(table);
    return { stale, family, fetched: info.fetched ?? null, ageDays };
  }
  return null;
}

/**
 * The rules of one `effort` object, each failure naming the field and the value found:
 * levels (non-empty, distinct names), default (null or one of them), and a map with each of the
 * five steps to a listed level that never goes down as the steps go up.
 */
function checkEffort(e, at, fail) {
  if (!e || typeof e !== "object" || Array.isArray(e)) { fail(`${at} must be an object or null, found ${show(e)}`); return; }
  unknownKeys(e, KEYS.effort, at, fail);
  const { levels } = e;
  if (!Array.isArray(levels) || levels.length === 0 || levels.some((l) => typeof l !== "string" || l === "") || new Set(levels).size !== levels.length) {
    fail(`${at}.levels must be a non-empty list of distinct level names, found ${show(levels)}`);
    return;
  }
  const odd = levels.find((l) => !NAME.test(l));
  if (odd !== undefined) { fail(`${at}.levels: a level name is one word of letters, digits, . _ : / and -, found ${show(odd)}`); return; }
  const listed = `levels (${levels.join(", ")})`;
  if (e.default !== null && !levels.includes(e.default)) fail(`${at}.default must be null or one of ${listed}, found ${show(e.default)}`);
  if (!e.map || typeof e.map !== "object" || Array.isArray(e.map)) { fail(`${at}.map must be an object, found ${show(e.map)}`); return; }
  unknownKeys(e.map, EFFORT_STEPS, `${at}.map`, fail);
  let top = null; // the step that holds the highest level seen so far
  for (const step of EFFORT_STEPS) {
    const v = e.map[step];
    if (v === undefined) { fail(`${at}.map.${step} is missing; the map needs ${EFFORT_STEPS.join(", ")}`); continue; }
    const idx = levels.indexOf(v);
    if (idx < 0) { fail(`${at}.map.${step} must be one of ${listed}, found ${show(v)}`); continue; }
    if (top && idx < top.idx) fail(`${at}.map goes down: ${step} is ${show(v)}, below ${top.step} ${show(top.value)}`);
    else top = { step, value: v, idx };
  }
}

/**
 * Every rule a price table must meet, applied to a parsed table. `fileName` is the table's
 * file name (for the table_date check), `today` is YYYY-MM-DD. Returns { errors, warnings,
 * stale }: errors are faults, warnings are nulls the operator has yet to fill, and stale
 * lists the priced families past max_age_days (not an error; the caller decides the exit).
 * Every message names the field, the value found and what is accepted.
 */
export function validateTable(table, { fileName, today }) {
  const errors = [], warnings = [];
  // Each message can quote a name from the table, so each is cleaned before a caller prints it.
  const fail = (m) => errors.push(clean(m));
  const warn = (m) => warnings.push(clean(m));
  if (!table || typeof table !== "object" || Array.isArray(table)) {
    return { errors: [`the table must be a JSON object, found ${show(table)}`], warnings, stale: [] };
  }
  unknownKeys(table, KEYS.table, "the table", fail);
  const todayOk = validDate(today);
  if (!todayOk) fail(`today must be a valid YYYY-MM-DD date, found ${show(today)}`);
  if (!validDate(table.table_date)) fail(`table_date must be a valid YYYY-MM-DD date, found ${show(table.table_date)}`);
  else {
    const fileDate = typeof fileName === "string" ? path.basename(fileName).replace(/\.json$/, "") : null;
    if (fileDate !== null && table.table_date !== fileDate) fail(`table_date ${table.table_date} must equal the filename date ${fileDate}`);
    if (todayOk && table.table_date > today) fail(`table_date ${table.table_date} is in the future (today is ${today}); a table is named for the day it is made`);
  }
  if (!Number.isInteger(table.max_age_days) || table.max_age_days < 1) fail(`max_age_days must be a positive integer, found ${show(table.max_age_days)}`);
  else if (table.max_age_days > MAX_AGE_DAYS_LIMIT) fail(`max_age_days must be at most ${MAX_AGE_DAYS_LIMIT} (MAX_AGE_DAYS_LIMIT, the limit of AGENTS.md rule 3; a copy may set a smaller value), found ${show(table.max_age_days)}`);
  if (table.currency !== "USD") fail(`currency must be "USD" (the skill's arithmetic assumes it), found ${show(table.currency)}`);
  if (table.unit !== "per million tokens") fail(`unit must be "per million tokens", found ${show(table.unit)}`);
  if (!table.families || typeof table.families !== "object" || Array.isArray(table.families)) {
    fail(`families must be an object keyed by family name, found ${show(table.families)}`);
    return { errors, warnings, stale: [] };
  }

  const ids = new Set();
  for (const [family, info] of Object.entries(table.families)) {
    const where = `families.${family}`;
    if (!NAME.test(family)) fail(`families: a family name is one word of letters, digits, . _ : / and -, found ${show(family)}`);
    if (!info || typeof info !== "object" || Array.isArray(info)) { fail(`${where} must be an object, found ${show(info)}`); continue; }
    unknownKeys(info, KEYS.family, where, fail);
    if (typeof info.source !== "string" || !/^https:\/\//.test(info.source)) fail(`${where}.source must be the vendor pricing page URL starting https://, found ${show(info.source)}`);
    if (!info.models || typeof info.models !== "object" || Array.isArray(info.models)) { fail(`${where}.models must be an object keyed by model id, found ${show(info.models)}`); continue; }
    const fetchedSet = info.fetched !== null && info.fetched !== undefined;
    if (info.fetched !== null && !validDate(info.fetched)) fail(`${where}.fetched must be null or a valid YYYY-MM-DD date, found ${show(info.fetched)}`);
    else if (fetchedSet && todayOk && info.fetched > today) fail(`${where}.fetched ${info.fetched} is in the future (today is ${today}); set it to the day the page was read`);
    const effortFields = Object.hasOwn(info, "effort_source") || Object.hasOwn(info, "effort_fetched");
    if (effortFields) {
      if (info.effort_source !== null && !(typeof info.effort_source === "string" && /^https:\/\//.test(info.effort_source))) fail(`${where}.effort_source must be null or a page URL starting https://, found ${show(info.effort_source)}`);
      // No future-date rule here: the levels may be read on a day after table_date, and a fixed
      // earlier day (a test's --today) must still accept a table that was completed later.
      if (info.effort_fetched !== null && !validDate(info.effort_fetched)) fail(`${where}.effort_fetched must be null or a valid YYYY-MM-DD date, found ${show(info.effort_fetched)}`);
    }
    let holdsEffort = false;
    const entries = Object.entries(info.models);
    if (!entries.length) warn(`${where}: no models listed`);
    for (const [id, m] of entries) {
      const at = `${where}.models.${id}`;
      if (!NAME.test(id)) fail(`${where}.models: a model id is one word of letters, digits, . _ : / and -, found ${show(id)}`);
      if (ids.has(id)) fail(`${at}: model id appears in more than one place; ids must be unique across families`);
      ids.add(id);
      if (!m || typeof m !== "object" || Array.isArray(m)) { fail(`${at} must be an object, found ${show(m)}`); continue; }
      unknownKeys(m, KEYS.model, at, fail);
      if (!(m.class === null || CLASSES.includes(m.class))) fail(`${at}.class must be ${CLASSES.join(", ")} or null, found ${show(m.class)}`);
      if (m.class === null) warn(`${at}.class is null`);
      const figureCheck = (obj, label) => {
        const keys = [...PRICE_KEYS, ...(Object.hasOwn(obj, "cache_write_1h") ? ["cache_write_1h"] : [])];
        for (const k of keys) {
          const v = obj[k];
          if (v === null) warn(`${label}.${k} is null`);
          else if (!isFigure(v)) fail(`${label}.${k} must be a non-negative number or null, found ${show(v)}`);
        }
        return keys.filter((k) => obj[k] === null).length;
      };
      const nulls = figureCheck(m, at);
      const considered = PRICE_KEYS.length + (Object.hasOwn(m, "cache_write_1h") ? 1 : 0);
      if (nulls > 0 && fetchedSet && nulls < considered) fail(`${at} has ${nulls} null price(s) although the family was fetched on ${info.fetched}; fill them or set fetched to null`);
      if (m.long_context !== undefined) {
        const lc = m.long_context;
        if (!lc || typeof lc !== "object" || Array.isArray(lc)) fail(`${at}.long_context must be an object, found ${show(lc)}`);
        else {
          unknownKeys(lc, KEYS.longContext, `${at}.long_context`, fail);
          if (!Number.isInteger(lc.threshold_tokens) || lc.threshold_tokens <= 0) fail(`${at}.long_context.threshold_tokens must be a positive integer, found ${show(lc.threshold_tokens)}`);
          const lcNulls = figureCheck(lc, `${at}.long_context`);
          if (lcNulls > 0 && fetchedSet) fail(`${at}.long_context has ${lcNulls} null price(s) although the family was fetched on ${info.fetched}; fill them or set fetched to null`);
        }
      }
      if (m.effort === undefined) { if (effortFields) fail(`${at}.effort must be an object or null, found nothing; a family that has effort_source and effort_fetched gives each row its levels or null`); }
      else if (m.effort !== null) { holdsEffort = true; checkEffort(m.effort, `${at}.effort`, fail); }
      if (isPriced(m) && info.fetched === null) fail(`${where}: ${id} holds a numeric figure but fetched is null; set fetched to the day the page was read`);
    }
    if (holdsEffort) {
      if (!validDate(info.effort_fetched)) fail(`${where}.effort_fetched must be a valid YYYY-MM-DD date because rows hold effort data, found ${show(info.effort_fetched)}`);
      if (!(typeof info.effort_source === "string" && /^https:\/\//.test(info.effort_source))) fail(`${where}.effort_source must be the page URL starting https:// because rows hold effort data, found ${show(info.effort_source)}`);
    }
  }
  return { errors, warnings, stale: todayOk ? staleFamilies(table, today) : [] };
}
