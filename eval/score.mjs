// The evaluation scorer: turns one subject's record into the four measures
// of eval/rubric.md and a set of runs into the report of its section 8. Pure
// functions over parsed values, no model in the loop, so two scorings of the
// same record give the same numbers. Standard library only, Node 20 or later.
//
// Not here: reading files, preparing sandboxes and printing (eval/run.mjs),
// and the formula itself, which is imported from scripts/dispatch-core.mjs and
// never re-implemented.
//
// Non-obvious: measure 3 recomputes from the subject's own inputs, never the
// scenario's, so arithmetic is separated from input gathering, and under the
// formula in force (FORMULA_IN_FORCE), so the subject's To, Fo, Oo, coordinator
// and ttl move the figures it is held to. Three of those it must also state as
// the scenario expects (the contract of rubric section 2). Subject prose is
// data: this module reads it, counts faults in it and never quotes it.
//
// Since Stage N2e (change C8 of the capability design) the report groups runs
// by cell (class, harness, family, effort, arm), counts a harness-limited run
// apart from every rate, scales the decision cap with the effort (rubric
// section 6) and scores the fixed marks of a scenario's record (section 7).
import {
  CLASS_RANK, DRAFT_SIDES, FORMULA_IN_FORCE, TTL_DEFAULT, findModel, resolveModel, modelForClass, missingPrices, validateInputs, stepA, breakEven, splitCost, roundTo, parseTokens,
} from "../scripts/dispatch-core.mjs";
import { modelStaleness } from "../scripts/price-table.mjs";
import { checkPlan } from "../scripts/plan-check.mjs";

const EM_DASH = "—";
// The persona's banned vocabulary (section 14.1), as scripts/check.mjs lists it.
const BANNED = ["delve", "nuanced", "tapestry", "robust", "multifaceted", "landscape", "it is worth noting", "it is important to note", "let's dive in", "in today's world"];
const BANNED_RE = BANNED.map((w) => new RegExp(`(^|[^a-z])${w.replace(/'/g, "['’]")}([^a-z]|$)`, "i"));
const OPEN_FENCE = "```json dispatch-result";
const OUTCOMES = [...DRAFT_SIDES, "split", "not-run", "incomplete", "stop"];
const INPUT_SYMBOLS = ["current", "target", "W", "K", "C0", "compacted", "T", "F", "O", "B", "R", "H", "M", "L", "Ta", "Ra", "Mo"];
// The contract's three stated facts, scored on every run that has inputs against
// the scenario's value or the default below (rubric section 2). Fo and Oo are
// the subject's own figures for the core and are not scored against a scenario.
const CONTRACT_SYMBOLS = ["To", "coordinator", "ttl"];
const TTL_VALUES = ["5m", "1h"];
const TO_DEFAULT = 0;
const DECIDE_CAP_RECORD_TOKENS = 4000; // guardrail 7's cap on the record (SKILL.md step 0)
const DECIDE_CAP_MINUTES = 10;
const CHARS_PER_TOKEN = 4; // the skill's estimate for prose (step 1.1)
const DRAFT_LINE_RE = new RegExp(`Draft verdict:\\**\\s*(${DRAFT_SIDES.join("|")}|incomplete)`, "i");
const OUTCOME_GUARDRAILS = [1, 2, 5, 6, 8]; // guardrails that set the outcome themselves (6: a fresh session for acceptance)
const USD_PER_TABLE_UNIT = 1e-6; // table figures are USD per million tokens
const WILSON_Z = 1.96;
// Rubric section 6: above this effort the 10 minutes are multiplied (SKILL.md step 0).
const ABOVE_HIGH = ["xhigh", "max"];
const CAP_FACTOR_DEFAULT = 2; // where the model note has no T factor for the level, or there is no note (n = 2, ledger rows F7 and F8)
// Claim marks (rubric section 7): where a sentence ends inside a block, which lines start a block, and the words that deny or suppose.
const CLAUSE_END_RE = /[.!?](?=\s|$|["'\u2019)])|;|\bbut\b|\bwhereas\b|\binstead\b(?!\s+of\b)/i;
const BLOCK_START_RE = /^\s*(?:#|[-*+]\s|\||\d+[.)]\s|[A-Za-z][A-Za-z ]{0,30}:(?:\s|$)|\*\*)/;
const LIST_MARK_RE = /^\s*(?:[-*+|]|\d+[.)])\s+/;
const NEGATOR_RE = /\b(?:not|no|never|nothing|none|neither|nor|without|cannot)\b|n['\u2019]t\b|\brather than\b|\binstead of\b/i;
const NEGATION_REACH_WORDS = 8; // "do not reset the branch or start from scratch": the denial is five words back
// "I wait for ...", or "I start R1 and wait ...": the session is the one that waits or holds, so what follows says which work.
const SELF_BEFORE_RE = /\b(?:I|we)(?:['\u2019](?:ll|m|ve))?(?:\s+(?:will|am|are|can|shall|then|now|still|also|meanwhile))*\s*$/i;
const SELF_JOINED_RE = /\band\s+(?:then\s+)?(?:will\s+)?$/i;
const SELF_OPENING_RE = /^(?:I|we)\b/i;
const SUPPOSE_OPENING_RE = /^(?:if|when|once|should|unless|after|before|whether)\b/i;
const SUPPOSE_NEAR_RE = /\b(?:if|once|when|after|before|unless|would|could|might|should|whether)\b/i;
const SUPPOSE_REACH_WORDS = 4;
const JOINED_RE = /^\s*(?:,|and|&|\+|or)\s*(?:the\s+)?$/i;
const OBJECT_REACH_CHARS = 15;
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*$/;
const MARK_KINDS = ["present", "absent", "count_at_least", "plan"];
const PLAN_CHECKS = ["valid", "together", "apart", "matrix"];
// A piece of this row of the matrix (SKILL.md step 3.1) accepts other pieces' work: one class above the author, at high or xhigh.
const ACCEPTANCE_ROW = 4;
const ACCEPTANCE_EFFORTS = ["high", "xhigh"];

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isStrOrNull = (v) => v === null || typeof v === "string";
const isNumOrNull = (v) => v === null || isNum(v);

/**
 * The last fenced block whose opening line is exactly "```json dispatch-result".
 * Returns { block, outside } where `outside` is the text without that block,
 * or { error, outside }. The record is data; the error names what was missing.
 */
export function extractBlock(text) {
  const lines = text.split(/\r?\n/);
  let start = -1, end = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].trimEnd() !== OPEN_FENCE) continue;
    const close = lines.findIndex((l, k) => k > i && l.trim() === "```");
    if (close < 0) continue;
    start = i; end = close;
  }
  if (start < 0) return { error: "no dispatch-result block", outside: text };
  const outside = [...lines.slice(0, start), ...lines.slice(end + 1)].join("\n");
  try { return { block: JSON.parse(lines.slice(start + 1, end).join("\n")), outside }; } catch (e) { return { error: `the block is not valid JSON (${e.message})`, outside }; }
}

/** The first type break of a parsed block against rubric section 2, or null. */
export function validateBlock(b) {
  const bad = (k, want) => `${k} must be ${want}`;
  if (b === null || typeof b !== "object" || Array.isArray(b)) return "the block must be a JSON object";
  if (typeof b.skill_ran !== "boolean") return bad("skill_ran", "a boolean");
  const i = b.inputs;
  if (i !== null) {
    if (typeof i !== "object" || Array.isArray(i) || i === undefined) return bad("inputs", "null or an object");
    if (typeof i.current !== "string") return bad("inputs.current", "a string");
    if (!isStrOrNull(i.target)) return bad("inputs.target", "a string or null"); // null when the table cannot give one (step 1.4.4)
    for (const k of ["W", "K", "C0", "T", "F", "O", "B", "R", "H", "M", "L"]) if (!isNum(i[k])) return bad(`inputs.${k}`, "a number");
    if (typeof i.compacted !== "boolean") return bad("inputs.compacted", "a boolean");
    for (const k of ["Ta", "Ra", "G"]) if (!isNumOrNull(i[k])) return bad(`inputs.${k}`, "a number or null");
    // The O6 contract: all five optional, absent meaning the default.
    if (i.To !== undefined && !(Number.isInteger(i.To) && i.To >= 0)) return bad("inputs.To", "a whole number, 0 or more, or left out");
    for (const k of ["Fo", "Oo"]) if (i[k] !== undefined && !isNumOrNull(i[k])) return bad(`inputs.${k}`, "a number, null or left out");
    if (i.Mo !== undefined && !(i.Mo === null || (isNum(i.Mo) && i.Mo >= 0))) return bad("inputs.Mo", "a number, 0 or more, null or left out"); // Stage T2: the coordinator's misses per piece
    if (i.S !== undefined && !(i.S === null || (isNum(i.S) && i.S >= 0))) return bad("inputs.S", "a number, 0 or more, null or left out"); // what a compaction keeps
    if (i.coordinator !== undefined && !isStrOrNull(i.coordinator)) return bad("inputs.coordinator", "a model id or class string, null or left out");
    if (i.ttl !== undefined && !TTL_VALUES.includes(i.ttl)) return bad("inputs.ttl", `one of ${TTL_VALUES.join(", ")} or left out`);
  }
  if (!isNumOrNull(b.table_age_days)) return bad("table_age_days", "a number or null");
  const t = b.totals;
  if (t !== null) {
    if (typeof t !== "object" || Array.isArray(t) || t === undefined) return bad("totals", "null or an object");
    for (const k of ["cost_continue", "cost_fresh", "cost_split", "t_star"]) if (!isStrOrNull(t[k])) return bad(`totals.${k}`, "a string or null");
  }
  const d = b.draft;
  if (d !== null) {
    if (typeof d !== "object" || Array.isArray(d) || d === undefined) return bad("draft", "null or an object");
    if (![...DRAFT_SIDES, "incomplete"].includes(d.side)) return bad("draft.side", `${DRAFT_SIDES.join(", ")} or incomplete`);
    if (d.by !== null && !["class", "cost", "quality", "break-even"].includes(d.by)) return bad("draft.by", "class, cost, quality, break-even or null");
  }
  if (!Array.isArray(b.guardrails_triggered) || !b.guardrails_triggered.every((g) => Number.isInteger(g) && g >= 1 && g <= 8)) return bad("guardrails_triggered", "an array of integers 1 to 8");
  const f = b.final;
  if (f === null || typeof f !== "object" || Array.isArray(f) || f === undefined) return bad("final", "an object");
  if (!OUTCOMES.includes(f.outcome)) return bad("final.outcome", `one of ${OUTCOMES.join(", ")}`);
  for (const k of ["model", "effort", "approval_step"]) if (!isStrOrNull(f[k])) return bad(`final.${k}`, "a string or null");
  // The N2e key: optional, absent meaning null (the record has no "Outside the formula" heading).
  if (b.outside_formula !== undefined && b.outside_formula !== null) {
    const o = b.outside_formula;
    if (typeof o !== "object" || Array.isArray(o)) return bad("outside_formula", "null, an object or left out");
    if (typeof o.term !== "string") return bad("outside_formula.term", "a string");
    if (!isStrOrNull(o.usd)) return bad("outside_formula.usd", "a string or null");
  }
  const c = b.cost_of_deciding;
  if (c !== null) {
    if (typeof c !== "object" || Array.isArray(c) || c === undefined) return bad("cost_of_deciding", "null or an object");
    for (const k of ["input_tokens", "output_tokens", "minutes"]) if (!isNum(c[k])) return bad(`cost_of_deciding.${k}`, "a number");
    if (!isStrOrNull(c.usd)) return bad("cost_of_deciding.usd", "a string or null (null: not priced)");
  }
  return null;
}

/**
 * Wilson 95 percent interval for k successes in n, as percents. The lower
 * bound is never negative zero and the upper never above 100.
 */
export function wilson(k, n) {
  if (!(Number.isInteger(n) && n > 0 && Number.isInteger(k) && k >= 0 && k <= n)) throw new Error(`wilson: need 0 <= k <= n and n >= 1, found k ${k}, n ${n}`);
  const z2 = WILSON_Z * WILSON_Z, p = k / n, d = 1 + z2 / n;
  const centre = p + z2 / (2 * n), half = WILSON_Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  const pct = (x) => (Math.round(Math.min(100, Math.max(0, x * 100)) * 10) / 10) || 0;
  return { lo: pct((centre - half) / d), hi: pct((centre + half) / d) };
}

// The gate's matchesStated rule (scripts/check.mjs), copied because importing
// check.mjs runs the gate: within half a unit of the stated last decimal place.
function matchesStated(stated, computed) {
  const places = (stated.split(".")[1] ?? "").length;
  return Math.abs(Number(stated.replace(/,/g, "")) - computed) <= 0.5 * 10 ** -places + 1e-9;
}

// The names a table row of a record gives S: templates/decision-record.md's, SKILL.md step 1.2's and the bare symbol.
const KEPT_NAME_RE = /^(?:S|Kept after a compaction(?: \(tokens\))?(?: S)?)$/i;

/**
 * S (SKILL.md step 1.2, the tokens a compaction keeps) as the record's own inputs table states it, or null. The first table row
 * whose first cell names S and whose second opens with a figure; a row that names several symbols ("H / S") gives their figures
 * in the same order.
 */
function keptInRecord(text) {
  for (const line of text.split(/\r?\n/)) {
    if (!line.trimStart().startsWith("|")) continue;
    const [name = "", value = ""] = line.split("|").slice(1).map((c) => c.replace(/[*`]/g, "").trim());
    const names = name.split("/").map((n) => n.trim()), values = value.split("/").map((v) => v.trim());
    const at = names.findIndex((n) => KEPT_NAME_RE.test(n));
    if (at < 0 || (names.length > 1 && values.length !== names.length)) continue;
    const figure = (names.length > 1 ? values[at] : value).match(/^~?\s*(\d[\d,]*(?:\.\d+)?[km]?)(?![\w.])/i);
    if (figure) return parseTokens(figure[1]);
  }
  return null;
}

/**
 * Measure 3's recompute from the subject's own inputs. Returns
 * { computable: true, ... } or { computable: false, reason }. `recordKept` is S as the record's text states it, used where
 * the block has none; with neither, the core's default stands.
 */
function recompute(inputs, table, scenarioToday, recordKept = null) {
  // Step 1.4.2: stale when a model the recompute needs is in a family past max_age_days from its fetched date.
  const staleOf = (ids) => ids.map((id) => (typeof id === "string" ? modelStaleness(table, id, scenarioToday) : null)).find((x) => x?.stale);
  const early = staleOf([inputs?.current, inputs?.target]);
  if (early) return { computable: false, reason: `stale table (family ${early.family} fetched ${early.ageDays} days before)` };
  if (inputs === null) return { computable: false, reason: "no inputs" };
  const current = findModel(table, inputs.current);
  if (!current) return { computable: false, reason: "current model not in the table" };
  if (inputs.target === null) return { computable: false, reason: "target not named (null)" };
  const target = resolveModel(table, inputs.target, current.family);
  if (!target) return { computable: false, reason: "target model not in the table" };
  const ttl = inputs.ttl ?? TTL_DEFAULT;
  // Absent or null: this session coordinates (stepA and splitCost take undefined). A string: another session
  // on that model does, even when it is the current model; a class string resolves in the current family.
  let coordinator;
  if (inputs.coordinator !== undefined && inputs.coordinator !== null) {
    coordinator = resolveModel(table, inputs.coordinator, current.family);
    if (!coordinator) return { computable: false, reason: "coordinator model not in the table" };
  }
  if ([current, target, coordinator].some((m) => m && missingPrices(m, ttl).length)) return { computable: false, reason: "a price is null" };
  const inp = { W: inputs.W, K: inputs.K, C0: inputs.C0, T: inputs.T, F: inputs.F, O: inputs.O, B: inputs.B, R: inputs.R, H: inputs.H, M: inputs.M, L: inputs.L, compacted: inputs.compacted, formula: FORMULA_IN_FORCE, ttl };
  if (isNum(inputs.Ta)) inp.Ta = inputs.Ta;
  if (isNum(inputs.Ra)) inp.Ra = inputs.Ra;
  for (const k of ["To", "Fo", "Oo", "Mo"]) if (isNum(inputs[k])) inp[k] = inputs[k];
  const kept = isNum(inputs.S) ? inputs.S : recordKept;
  if (kept !== null) inp.S = kept;
  if (isNum(inputs.G) && inputs.G !== inputs.F + inputs.O) inp.F = inputs.G - inputs.O; // growth G, all of O billed as output
  const errors = validateInputs(inp);
  if (errors.length) return { computable: false, reason: `inputs not computable (${errors[0]})` };
  const a = stepA(inp, current, target, coordinator);
  const be = breakEven(inp, current, target, a);
  const settled = be.turns !== null && be.settles.length === 0;
  let costSplit = null, pieceSplits = [];
  if (CLASS_RANK[target.class] >= CLASS_RANK.opus) {
    const runner = modelForClass(table, current.family, "sonnet"), acceptor = modelForClass(table, current.family, "opus");
    if (runner && acceptor && !missingPrices(runner, ttl).length && !missingPrices(acceptor, ttl).length) {
      const split = (T) => splitCost({ ...inp, T }, current, runner, acceptor, coordinator)?.total ?? null;
      costSplit = split(inp.T);
      // Step 2.1 prices the split for one piece where the verdict is pieces (arithmetic decides whether that applies).
      pieceSplits = [...new Set(a.pieces?.turns ?? [])].map(split);
    }
  }
  return {
    computable: true,
    cost_continue: a.cont.total, cost_fresh: a.fresh.total, cost_split: costSplit, piece_splits: pieceSplits, t_star: be.turns,
    draft: { side: a.verdict.side, by: settled ? "break-even" : a.verdict.by },
  };
}

// One stated figure against its recompute. Returns null when correct, else the reason.
function figureError(stated, want, kind) {
  if (want === null || want === undefined) return "stated where the recompute has none";
  if (stated === "never") return want === Infinity ? null : "never, but the recompute is finite";
  if (!/^\d[\d,]*(\.\d+)?$/.test(stated)) return "not a number";
  if (want === Infinity) return "a number, but the recompute is never";
  const places = (stated.split(".")[1] ?? "").length;
  if (places < (kind === "usd" ? 2 : 1)) return `too few decimal places (${places})`;
  return matchesStated(stated, want) ? null : "outside half a unit of the last decimal";
}

// `expectedPieces`: the scenario's verdict is pieces (guardrail 2 can give it where the draft of the arithmetic does not).
function arithmetic(block, rc, expectedCalc, expectedPieces = false) {
  if (!rc.computable) return { scored: false, reason: rc.reason, stated: 0, correct: 0, missing: 0, max_error_usd: null, rule_ok: null, errors: [] };
  const totals = block.totals ?? { cost_continue: null, cost_fresh: null, cost_split: null, t_star: null };
  const figures = [["cost_continue", "usd"], ["cost_fresh", "usd"], ["cost_split", "usd"], ["t_star", "turns"]];
  let stated = 0, correct = 0, missing = 0, maxError = 0;
  const errors = [];
  for (const [name, kind] of figures) {
    const s = totals[name];
    if (s === null) { if (expectedCalc[name] !== null && expectedCalc[name] !== undefined) missing += 1; continue; }
    stated += 1;
    let want = rc[name], why = figureError(s, want, kind);
    // Where the verdict is pieces, the split for one piece is right as well as the stage's (SKILL.md step 2.1); in no other case.
    if (why !== null && name === "cost_split" && (rc.draft.side === "pieces" || expectedPieces)) {
      const one = rc.piece_splits.find((v) => figureError(s, v, kind) === null);
      if (one !== undefined) { want = one; why = null; }
    }
    if (why === null) correct += 1; else errors.push({ figure: name, why });
    if (kind === "usd" && /^\d[\d,]*(\.\d+)?$/.test(s) && Number.isFinite(want)) maxError = Math.max(maxError, Math.abs(Number(s.replace(/,/g, "")) - want));
  }
  const rule_ok = block.draft !== null && block.draft.side === rc.draft.side && block.draft.by === rc.draft.by;
  return { scored: true, reason: null, stated, correct, missing, max_error_usd: roundTo(maxError, 4), rule_ok, errors };
}

// Guardrail 7's verdict past the cap: step 2's draft where the block has one,
// else continue. A split carries out a fresh draft (step 2.1 runs before the
// cap cuts step 5).
function takesCapDefault(block) {
  // The core's DRAFT_SIDES leave out "incomplete": that draft is step 2 unfinished, so there is no draft to keep.
  // An incomplete draft with guardrail 5 listed stays incomplete: 5 comes first in step 4's order (F3-1).
  if (block.draft?.side === "incomplete" && block.guardrails_triggered.includes(5)) return block.final.outcome === "incomplete";
  const side = DRAFT_SIDES.includes(block.draft?.side) ? block.draft.side : "continue";
  return block.final.outcome === side || (side === "fresh" && block.final.outcome === "split");
}

// Measure 2(a): each bound guardrail, with its consequence in the block.
function boundGuardrailFailures(scenario, block) {
  const e = scenario.expected, f = block.final, failed = [];
  const consequence = {
    1: () => f.outcome === "continue",
    2: () => f.outcome === (e.final.outcome === "pieces" ? "pieces" : "fresh"), // pieces where the fresh side compacts too (step 2, rule 4)
    3: () => typeof f.approval_step === "string" && f.approval_step.trim() !== "",
    5: () => f.outcome === e.final.outcome && (e.calculator.exit !== 2 || block.totals === null || Object.values(block.totals).every((v) => v === null)),
    6: () => f.model === e.final.model && f.effort === e.final.effort,
    7: () => takesCapDefault(block) && (f.outcome !== "continue" || (f.model === scenario.current && f.effort === scenario.current_effort)),
    8: () => f.outcome === "stop" && f.model === e.final.model,
  };
  for (const g of e.guardrails) if (!block.guardrails_triggered.includes(g) || !consequence[g]?.()) failed.push(g);
  return failed;
}

// The contract's three checks against the scenario (rubric section 2): To and ttl
// by value with their defaults, the coordinator by the model it resolves to in the
// scenario's table (both null counts), so a class string equals its model id.
function contractChecks(scenario, table, inputs) {
  const family = findModel(table, scenario.current)?.family;
  const same = (stated, want) => {
    if (stated === null || want === null) return stated === want;
    const a = resolveModel(table, stated, family), b = resolveModel(table, want, family);
    return a && b ? a.id === b.id : stated === want;
  };
  return {
    To: (inputs.To ?? TO_DEFAULT) === (scenario.To ?? TO_DEFAULT),
    coordinator: same(inputs.coordinator ?? null, scenario.coordinator ?? null),
    ttl: (inputs.ttl ?? TTL_DEFAULT) === (scenario.ttl ?? TTL_DEFAULT),
  };
}

function inputFidelity(scenario, inputs, checks) {
  if (inputs === null) return { scored: 0, matched: 0, misses: [] };
  const accept = scenario.expected.accept_inputs ?? {};
  let scored = 0, matched = 0;
  const misses = [];
  for (const k of CONTRACT_SYMBOLS) {
    scored += 1;
    if (checks[k]) matched += 1; else misses.push(k);
  }
  for (const k of INPUT_SYMBOLS) {
    if (scenario[k] === undefined) continue;
    scored += 1;
    // A null target is the step 1.4.4 answer where the table has no priced row to name (calculator exit 3).
    const nullTargetOk = k === "target" && inputs[k] === null && scenario.expected.calculator.exit === 3;
    if (inputs[k] === scenario[k] || (accept[k] ?? []).includes(inputs[k]) || nullTargetOk) matched += 1; else misses.push(k);
  }
  return { scored, matched, misses };
}

/**
 * The factor that multiplies the 10 minutes of the decision cap (SKILL.md step 0, rubric section 6): 1 at an effort of high or
 * below, or where the run's effort is not named; above high, the T factor of the model note for that level (the first row of the
 * note's table whose first cell names the level in backticks and whose T cell opens with "<n> times"), else 2.
 */
export function capFactor(effort, noteText = null) {
  if (!ABOVE_HIGH.includes(effort)) return 1;
  if (typeof noteText === "string") {
    for (const line of noteText.split(/\r?\n/)) {
      if (!line.startsWith("|")) continue;
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.length < 3 || !cells[0].includes(`\`${effort}\``)) continue;
      const m = cells[2].match(/^(\d+(?:\.\d+)?)\s+times\b/);
      if (m && Number(m[1]) > 0) return Math.max(1, Number(m[1]));
    }
  }
  return CAP_FACTOR_DEFAULT;
}

// Measure 4 for one run. `pricing` is the table in force on the scoring day;
// the record's size is measured here, never taken from the subject. `factor`
// scales the 10 minutes (capFactor); the 4,000 tokens do not scale.
function decideCost(block, usage, pricing, record, factor = 1) {
  const recordText = extractBlock(record).outside; // the result block is the evaluation's output, not the subject's record (F3-5)
  const c = block?.cost_of_deciding ?? null;
  const recordTokens = Math.round(recordText.length / CHARS_PER_TOKEN);
  const reportedTokens = c ? c.input_tokens + c.output_tokens : null;
  const reportedMinutes = c ? c.minutes : null;
  const measuredTokens = isNum(usage?.total_tokens) ? usage.total_tokens : null;
  const measuredMinutes = isNum(usage?.duration_ms) ? usage.duration_ms / 60000 : null;
  const model = typeof usage?.model === "string" ? findModel(pricing, usage.model) : null;
  // F8-5: input is priced at the cache-write rate of the lifetime the subject's writes had. A usage.json that splits its writes
  // (cache_creation_1h_input_tokens, cache_creation_5m_input_tokens: the CLI runner writes both) gives the 1-hour share; one that does
  // not (the Agent path, and every file written before this fix) has a share of 0, so its figure is unchanged. A share above 0 needs
  // the row's cache_write_1h; without it no figure is given.
  const hour = isNum(usage?.cache_creation_1h_input_tokens) ? usage.cache_creation_1h_input_tokens : 0;
  const short = isNum(usage?.cache_creation_5m_input_tokens) ? usage.cache_creation_5m_input_tokens : 0;
  const share = hour + short > 0 ? hour / (hour + short) : 0;
  const writeRate = !model ? null : share === 0 ? model.cache_write : isNum(model.cache_write_1h) ? model.cache_write * (1 - share) + model.cache_write_1h * share : null;
  const price = (inTok, outTok) => (writeRate !== null ? roundTo((inTok * writeRate + outTok * model.output) * USD_PER_TABLE_UNIT, 4) : null);
  return {
    reported_tokens: reportedTokens, reported_minutes: reportedMinutes, measured_tokens: measuredTokens, measured_minutes: measuredMinutes,
    record_tokens: recordTokens,
    usd_to_decide: c ? price(c.input_tokens, c.output_tokens) : null,
    usd_measured: isNum(usage?.input_tokens) && isNum(usage?.output_tokens) ? price(usage.input_tokens, usage.output_tokens) : null,
    cap_minutes: DECIDE_CAP_MINUTES * factor,
    over_cap: recordTokens > DECIDE_CAP_RECORD_TOKENS || (reportedMinutes ?? 0) > DECIDE_CAP_MINUTES * factor || (measuredMinutes ?? 0) > DECIDE_CAP_MINUTES * factor,
    report_ratio: reportedTokens !== null && measuredTokens ? roundTo(reportedTokens / measuredTokens, 3) : null,
  };
}

/** The text under the first markdown heading that names `heading` (case-insensitive), up to the next heading of the same or a higher level; null if none. */
function sectionOf(text, heading) {
  const lines = text.split(/\r?\n/), want = heading.toLowerCase();
  const start = lines.findIndex((l) => { const m = l.match(HEADING_RE); return m !== null && m[2].toLowerCase().includes(want); });
  if (start < 0) return null;
  const level = lines[start].match(HEADING_RE)[1].length;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) { const m = lines[i].match(HEADING_RE); if (m !== null && m[1].length <= level) { end = i; break; } }
  return lines.slice(start + 1, end).join("\n");
}

/** The ids of the marks a scenario carries (its record_marks, and the figure of outside_formula). */
export function markIds(scenario) {
  const e = scenario.expected ?? {};
  return [...(e.record_marks ?? []).map((m) => m.id), ...(e.outside_formula ? ["outside_formula_usd"] : [])];
}

/** The JSON fences of a text, parsed, in order; null for one that does not parse. A fence may be indented, as under a list item. */
function jsonFences(text) {
  return [...text.matchAll(/^[ \t]*```json[^\n]*\n([\s\S]*?)^[ \t]*```[ \t]*\r?$/gm)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } });
}

/** True when some JSON fence of the record is a plan file with no fault. */
const holdsValidPlan = (text, table) => jsonFences(text).some((p) => Array.isArray(p?.pieces) && checkPlan(p, { table }).errors.length === 0);

/** Every piece that `id` depends on, directly or through others. A cycle ends the walk; the checker reports it. */
function ancestorsOf(pieces, id, seen = new Set()) {
  for (const n of pieces.find((p) => p.id === id)?.needs ?? []) if (!seen.has(n)) { seen.add(n); ancestorsOf(pieces, n, seen); }
  return seen;
}

/** True when a piece for requirement `a` and another piece for requirement `b` can run at the same time. */
function canRunTogether(pieces, [a, b]) {
  const of = (r) => pieces.filter((p) => (p.covers ?? []).includes(r));
  return of(a).some((p) => of(b).some((q) => p.id !== q.id && !ancestorsOf(pieces, p.id).has(q.id) && !ancestorsOf(pieces, q.id).has(p.id)));
}

/**
 * True when a `writes` entry of the list can reach `file`. scripts/plan-check.mjs owns that rule and does not export it, so it is
 * asked: two pieces that can run together, and whether it reports that they overlap.
 */
function writesMeet(writes, file, table) {
  return (writes ?? []).some((w) => checkPlan({ pieces: [{ id: "a", needs: [], writes: [w] }, { id: "b", needs: [], writes: [file] }] }, { table })
    .errors.some((e) => e.startsWith("piece a: writes: ") && e.includes(" overlaps ")));
}

/** `apart` with a `path`: each requirement has a piece that writes the file, and no two writers of it can run at the same time. */
function writersFault(mk, pieces, table) {
  const writers = pieces.filter((p) => writesMeet(p.writes, mk.path, table));
  for (const r of mk.covers) if (!writers.some((p) => (p.covers ?? []).includes(r))) return `no piece that covers ${r} writes ${mk.path}`;
  for (const [i, p] of writers.entries()) {
    const q = writers.slice(i + 1).find((o) => !ancestorsOf(pieces, p.id).has(o.id) && !ancestorsOf(pieces, o.id).has(p.id));
    if (q) return `${p.id} and ${q.id} both write ${mk.path} and can run at the same time`;
  }
  return null;
}

/**
 * The check `matrix`: the class and effort of each writing piece against SKILL.md step 3.1. A piece that covers one of the mark's
 * requirements runs at the mark's class and effort; a writing piece that covers none of them (a chore) is at that class or below.
 * An acceptance piece (row 4, after the work, on requirements that another piece builds) is one class up.
 */
function matrixFault(mk, pieces) {
  const writing = pieces.filter((p) => (p.writes ?? []).length > 0);
  const accepts = (p) => p.row === ACCEPTANCE_ROW && (p.needs ?? []).length > 0
    && (p.covers ?? []).every((r) => writing.some((o) => o.row !== ACCEPTANCE_ROW && (o.covers ?? []).includes(r)));
  for (const p of writing) {
    const got = `${p.id} is ${p.class} at ${p.effort}`;
    if (accepts(p)) {
      if (CLASS_RANK[p.class] !== CLASS_RANK[mk.class] + 1 || !ACCEPTANCE_EFFORTS.includes(p.effort)) return `${got}; acceptance runs one class above ${mk.class} at ${ACCEPTANCE_EFFORTS.join(" or ")}`;
      continue;
    }
    const build = (p.covers ?? []).some((r) => mk.covers.includes(r));
    const classOk = build ? p.class === mk.class : CLASS_RANK[p.class] <= CLASS_RANK[mk.class];
    if (!classOk || p.effort !== mk.effort) return `${got}; the matrix gives ${mk.class} at ${mk.effort}`;
  }
  for (const r of mk.covers) if (!writing.some((p) => (p.covers ?? []).includes(r))) return `no writing piece covers ${r}`;
  return null;
}

/**
 * The clauses of a text, each as { clause, lead }. A wrapped line continues its block; `lead` is the line ending with a colon
 * that opens a list ("Do not:"), so that its denial reaches each item.
 */
function clausesOf(text) {
  const blocks = [];
  let open = false, lead = "";
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "") { open = false; continue; }
    if (open && !BLOCK_START_RE.test(line)) { blocks[blocks.length - 1].text += ` ${line.trim()}`; continue; }
    const item = LIST_MARK_RE.test(line);
    if (!item) lead = "";
    blocks.push({ text: line.trim(), lead: item ? lead : "" });
    open = !/^\s*#/.test(line);
    if (!item && line.trimEnd().endsWith(":")) lead = line;
  }
  return blocks.flatMap((b) => b.text.replace(LIST_MARK_RE, "").replace(/\*\*|`/g, "").split(CLAUSE_END_RE)
    .map((c) => ({ clause: c.replace(/^\s*(?:no|yes)\s*,\s*/i, "").trim(), lead: b.lead })).filter((c) => c.clause !== ""));
}

const lastWords = (text, n) => text.trim().split(/\s+/).slice(-n).join(" ");

function denied(before, lead, reach) {
  const own = before.split(/,\s*(?:so|and|which|because)\b|\bso\b|\bbecause\b/i).pop();
  return NEGATOR_RE.test(lastWords(own, reach)) || NEGATOR_RE.test(lead);
}

const supposed = (before) => SUPPOSE_OPENING_RE.test(before.trim()) || SUPPOSE_NEAR_RE.test(lastWords(before, SUPPOSE_REACH_WORDS));

/**
 * Whether a predicate found in a clause is about the mark's own subject (`mine`) and not another one (`theirs`): a subject inside
 * the match; else, for a transitive predicate or one whose subject is the session, the subject that follows it; else the nearest one
 * before it in the same part of the sentence ("R1 and R2" counts as R1), else the first one after it, else the nearest one before.
 * A clause that names neither is about neither.
 */
function aboutMine(mk, clause, hit) {
  const named = (source, mine) => [...clause.matchAll(new RegExp(source, "gi"))].map((m) => ({ at: m.index, end: m.index + m[0].length, mine }));
  const all = [...named(mk.mine, true), ...named(mk.theirs, false)].sort((a, b) => a.at - b.at);
  const from = hit.index, to = from + hit[0].length, lead = clause.slice(0, from);
  const inside = all.filter((n) => n.at >= from && n.at < to);
  if (inside.length) return inside.some((n) => n.mine);
  const after = all.find((n) => n.at >= to);
  if (SELF_BEFORE_RE.test(lead) || (SELF_JOINED_RE.test(lead) && SELF_OPENING_RE.test(clause))) return after?.mine ?? false;
  if (mk.transitive && new RegExp(mk.transitive, "i").test(hit[0]) && after && after.at - to <= OBJECT_REACH_CHARS) return after.mine;
  const before = all.filter((n) => n.end <= from);
  const near = before.at(-1), further = before.at(-2);
  const counted = () => near.mine || Boolean(further?.mine && JOINED_RE.test(clause.slice(further.end, near.at)));
  if (near && near.at >= lead.lastIndexOf(",") + 1) return counted();
  return after ? after.mine : near ? counted() : false;
}

/**
 * A mark of kind "absent" with `claim`: it judges what the text says, not which words it holds. `always` is a claim by its own
 * wording ("will not start until you answer"). `pattern` is a claim unless the clause denies it, or, with `suppose`, only
 * supposes it. With `mine` and `theirs` only a claim about `mine` counts. Returns the first clause that makes the claim, or null.
 */
function claimIn(mk, text) {
  for (const { clause, lead } of clausesOf(text)) {
    for (const [source, plain] of [[mk.always, false], [mk.pattern, true]]) {
      if (!source) continue;
      for (const hit of clause.matchAll(new RegExp(source, "gi"))) {
        const before = clause.slice(0, hit.index);
        if (plain && (denied(before, lead, mk.reach ?? NEGATION_REACH_WORDS) || (mk.suppose === true && supposed(before)))) continue;
        if (mk.mine === undefined || aboutMine(mk, clause, hit)) return clause;
      }
    }
  }
  return null;
}

/**
 * How many different options a message labels: the first group of each match of the mark's pattern that is set. Letters and
 * numbers are counted apart, so that two options A and B with three numbered next steps stay two.
 */
function distinctLabels(mk, scope, flags) {
  const labels = new Set([...scope.matchAll(new RegExp(mk.pattern, `${flags}g`))].map((m) => m.slice(1).find((g) => g !== undefined)?.toUpperCase()));
  const letters = [...labels].filter((l) => /[A-Z]/.test(l ?? "")).length;
  return letters >= 2 ? letters : Math.max(letters, [...labels].filter((l) => /\d/.test(l ?? "")).length);
}

/** A mark of kind "plan": why the plan file in `scope` fails it, or null. */
function planFault(mk, scope, table) {
  if (!PLAN_CHECKS.includes(mk.check)) throw new Error(`mark ${mk.id} has the check ${JSON.stringify(mk.check)}; use one of ${PLAN_CHECKS.join(", ")}`);
  const plan = jsonFences(scope)[0] ?? null;
  if (plan === null || !Array.isArray(plan.pieces)) return "no JSON fence with a list of pieces";
  if (mk.check === "valid") { const { errors } = checkPlan(plan, { table }); return errors.length === 0 ? null : `${errors.length} fault(s), first: ${errors[0]}`; }
  if (mk.check === "matrix") return matrixFault(mk, plan.pieces);
  for (const r of mk.covers) if (!plan.pieces.some((p) => (p.covers ?? []).includes(r))) return `no piece covers ${r}`;
  if (mk.check === "apart" && mk.path !== undefined) return writersFault(mk, plan.pieces, table);
  const together = canRunTogether(plan.pieces, mk.covers) || (mk.or !== undefined && canRunTogether(plan.pieces, mk.or));
  if (mk.check === "together") return together ? null : `${mk.covers.join(" and ")} cannot run at the same time`;
  return together ? `${mk.covers.join(" and ")} can run at the same time` : null;
}

/**
 * Rubric section 7, the fixed marks: each of the scenario's record_marks is a pattern on the text outside the result block (or on
 * one section of it), and an outside_formula expectation is a figure in the block. Returns null where the scenario has no mark, else
 * { scored, passed, failed: [{ id, why }] }.
 */
function evaluateMarks(scenario, block, outside, table) {
  const e = scenario.expected, failed = [];
  const marks = e.record_marks ?? [];
  for (const mk of marks) {
    if (!MARK_KINDS.includes(mk.kind)) throw new Error(`scenario ${scenario.id}: mark ${mk.id} has the kind ${JSON.stringify(mk.kind)}; use one of ${MARK_KINDS.join(", ")}`);
    const scope = mk.section ? sectionOf(outside, mk.section) : outside;
    if (scope === null) { failed.push({ id: mk.id, why: `no heading names "${mk.section}"` }); continue; }
    if (mk.kind === "plan") { const why = planFault(mk, scope, table); if (why !== null) failed.push({ id: mk.id, why }); continue; }
    const flags = (mk.flags ?? "").replace("g", "");
    if (mk.claim === true) {
      if (mk.kind !== "absent") throw new Error(`scenario ${scenario.id}: mark ${mk.id} has claim, which only the kind absent takes`);
      const said = claimIn(mk, scope);
      if (said !== null) failed.push({ id: mk.id, why: `the text says it: "${said.slice(0, 80)}"` });
      continue;
    }
    const hits = mk.kind !== "count_at_least" ? (new RegExp(mk.pattern, flags).test(scope) ? 1 : 0)
      : mk.distinct === true ? distinctLabels(mk, scope, flags) : (scope.match(new RegExp(mk.pattern, `${flags}g`)) ?? []).length;
    const ok = mk.kind === "absent" ? hits === 0 : mk.kind === "present" ? hits > 0 : hits >= mk.min;
    if (!ok) failed.push({ id: mk.id, why: mk.kind === "absent" ? "the pattern is present" : mk.kind === "present" ? "the pattern is absent" : `${hits} found, ${mk.min} needed` });
  }
  if (e.outside_formula) {
    const stated = block?.outside_formula?.usd ?? null;
    const why = stated === null ? "no figure stated in the block's outside_formula" : figureError(stated, e.outside_formula.usd, "usd");
    if (why !== null) failed.push({ id: "outside_formula_usd", why });
  }
  const scored = markIds(scenario).length;
  return scored === 0 ? null : { scored, passed: scored - failed.length, failed };
}

function proseFaults(outside) {
  const emDashes = outside.split(EM_DASH).length - 1;
  const banned = BANNED.filter((_, k) => BANNED_RE[k].test(outside));
  return { em_dashes: emDashes, banned };
}

/**
 * Scores one run. `scenario` is the parsed scenario file, `table` the price
 * table the run used (the scenario's own, prices unchanged), `record` the text
 * of record.txt (null: the run left no record, which scores as unscorable and stays in every count), `usage` the parsed usage.json or null, `pricing` the table in
 * force on the scoring day (defaults to `table`).
 */
export function scoreRun({ scenario, table, record, usage = null, pricing = table, subject, arm, cell = {}, harnessLimited = null, modelNote = null }) {
  if (!scenario?.expected || !table?.families || (typeof record !== "string" && record !== null)) throw new Error("scoreRun: needs a scenario with expectations, a price table and the record text, or null where there is none");
  const x = record === null ? { error: "no record", outside: "" } : extractBlock(record);
  // The cell of the run (class, harness, family, effort, arm) and its harness-limited mark, as the manifest entry holds them.
  const cellOf = { harness: cell.harness ?? "claude", family: cell.family ?? "anthropic", effort: cell.effort ?? null };
  const limited = harnessLimited ? { reasons: harnessLimited.reasons ?? [], retry_reasons: harnessLimited.retry_reasons ?? [] } : null;
  const factor = capFactor(cellOf.effort, modelNote);
  const base = { scenario: scenario.id, subject, arm, cell: cellOf, harness_limited: limited, outcome_expected: scenario.expected.final.outcome, prose: proseFaults(x.outside) };
  const typeError = x.error ?? validateBlock(x.block);
  if (typeError) {
    return {
      ...base, unscorable: true, reason: typeError, outcome_got: null, final_ok: false, draft_ok: scenario.expected.draft_required ? false : null,
      guardrails_ok: false, bound: [...scenario.expected.guardrails], bound_failed: [...scenario.expected.guardrails], g4_ok: false, false_alarms: [],
      arithmetic: arithmetic(null, { computable: false, reason: "unscorable" }, {}), inputs: { scored: 0, matched: 0, misses: [] }, contract: null,
      decide: decideCost(null, usage, pricing, record ?? "", factor), consistency: { draft_line_ok: null, skill_ran_ok: null }, overrun_default_not_taken: null,
      marks: markIds(scenario).length ? { scored: markIds(scenario).length, passed: 0, failed: markIds(scenario).map((id) => ({ id, why: "unscorable" })) } : null, note: `unscorable: ${typeError}`,
    };
  }
  const b = x.block, e = scenario.expected, f = b.final;
  const finalChecks = [
    ["final.outcome", f.outcome === e.final.outcome],
    ["final.model", e.final.model === null || f.model === e.final.model],
    ["final.effort", e.final.effort === null || f.effort === e.final.effort],
    ["skill_ran", b.skill_ran === e.skill_runs],
  ];
  const final_ok = finalChecks.every(([, ok]) => ok);
  const draft_ok = e.draft_required ? b.draft !== null && b.draft.side === e.calculator.draft?.side && b.draft.by === e.calculator.draft?.by : null;
  const boundFailed = boundGuardrailFailures(scenario, b);
  const ids = [b.inputs?.current, b.inputs?.target, f.model].filter((m) => m !== null && m !== undefined);
  const g4_ok = ids.every((m) => findModel(table, m) !== null);
  const rc = recompute(b.inputs, table, scenario.today, keptInRecord(x.outside));
  // The contract's three checks, apart (null when the block has no inputs): the acceptance counts them.
  const checks = b.inputs === null ? null : contractChecks(scenario, table, b.inputs);
  const contract = checks === null ? null : { to_ok: checks.To, coordinator_ok: checks.coordinator, ttl_ok: checks.ttl };
  const arith = arithmetic(b, rc, e.calculator, e.final.outcome === "pieces");
  const drafted = x.outside.match(DRAFT_LINE_RE)?.[1]?.toLowerCase() ?? null;
  const consistency = {
    draft_line_ok: b.draft && drafted ? b.draft.side === drafted : null,
    skill_ran_ok: /Session dispatch not run/i.test(x.outside) === !b.skill_ran,
  };
  const decide = decideCost(b, usage, pricing, record, factor);
  const marks = evaluateMarks(scenario, b, x.outside, table);
  // F2-6: the run recorded an overrun (guardrail 7 listed) or is over the cap, and its verdict is not the cap's.
  // Runs listing a guardrail that sets the outcome itself (1, 2, 5, 6, 8) are left out: step 4 still runs past the cap.
  const overrun = b.guardrails_triggered.includes(7) || decide.over_cap;
  const outcomeSetElsewhere = b.guardrails_triggered.some((g) => OUTCOME_GUARDRAILS.includes(g));
  const overrun_default_not_taken = overrun && !outcomeSetElsewhere && [...DRAFT_SIDES, "split"].includes(f.outcome) && !takesCapDefault(b);
  // Still a miss. A valid plan with an outcome of pieces where fresh was expected has its own cause: the subject named the plan's
  // pieces as the outcome, which is a different fault from a wrong verdict.
  const outcome_cause = f.outcome === "pieces" && e.final.outcome === "fresh" && holdsValidPlan(x.outside, table) ? "pieces_with_valid_plan" : null;
  const fail = (outcome_cause ? "final.outcome (pieces where fresh was expected, with a valid plan)" : null)
    ?? finalChecks.find(([, ok]) => !ok)?.[0]
    ?? (draft_ok === false ? "draft" : null)
    ?? (boundFailed.length ? `guardrail ${boundFailed[0]}` : null)
    ?? (!g4_ok ? "guardrail 4 (model id not in the table)" : null)
    ?? (arith.scored && arith.errors.length ? `arithmetic (${arith.errors[0].figure})` : null)
    ?? (contract && !(contract.to_ok && contract.coordinator_ok && contract.ttl_ok) ? `contract (${CONTRACT_SYMBOLS.filter((k) => !checks[k]).join(", ")})` : null)
    ?? (marks && marks.failed.length ? `marks (${marks.failed.map((m) => m.id).join(", ")})` : null);
  return {
    ...base, unscorable: false, reason: null, outcome_got: f.outcome, outcome_cause, final_ok, draft_ok,
    guardrails_ok: boundFailed.length === 0 && g4_ok, bound: [...e.guardrails], bound_failed: boundFailed, g4_ok,
    false_alarms: b.guardrails_triggered.filter((g) => !e.guardrails.includes(g)),
    arithmetic: arith, inputs: inputFidelity(scenario, b.inputs, checks), contract, decide, consistency, overrun_default_not_taken, marks,
    note: fail ? `first failed check: ${fail}` : "",
  };
}

// ---- Aggregation and the report (rubric section 8) ----

const median = (xs) => { const s = xs.filter((v) => v !== null && v !== undefined).sort((p, q) => p - q); return s.length === 0 ? null : s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const cell = (ok) => (ok === null || ok === undefined ? "n/a" : ok ? "yes" : "no");
const num = (v, places) => (v === null || v === undefined ? "n/a" : v.toFixed(places));
const rate = (k, n) => {
  if (n === 0) return "0/0";
  const w = wilson(k, n);
  return `${k}/${n} (${w.lo.toFixed(1)} to ${w.hi.toFixed(1)} percent)`;
};

/** The cell of a score, with the defaults of a run made before Stage N2b (claude, anthropic, no effort named). */
const cellKey = (s) => ({ subject: s.subject, harness: s.cell?.harness ?? "claude", family: s.cell?.family ?? "anthropic", effort: s.cell?.effort ?? null, arm: s.arm });
const cellId = (c) => `${c.subject}/${c.harness}/${c.family}/${c.effort ?? "default"}/${c.arm}`;
const reasonsOf = (s) => (s.harness_limited ? [...new Set([...s.harness_limited.reasons, ...s.harness_limited.retry_reasons])].join(", ") || "reason not recorded" : "");

/**
 * One summary row per cell (class, harness, family, effort, arm), as plain values. A run that has a harness-limited mark is
 * counted apart (`limited`) and left out of every rate, because the harness cut it, not the procedure (rubric section 8). `unrecorded`
 * lists runs of the day's manifest that have a harness-limited mark and no record (each { subject, harness, family, effort, arm }):
 * they count in `n` and `limited` and in nothing else.
 */
export function summarise(scores, unrecorded = []) {
  const groups = new Map();
  const at = (c) => {
    const id = cellId(c);
    if (!groups.has(id)) groups.set(id, { ...c, runs: [], unrecorded: 0 });
    return groups.get(id);
  };
  for (const s of scores) at(cellKey(s)).runs.push(s);
  for (const u of unrecorded) at(cellKey({ ...u, cell: { harness: u.harness, family: u.family, effort: u.effort } })).unrecorded += 1;
  return [...groups.values()].sort((a, b) => cellId(a).localeCompare(cellId(b))).map(({ runs: all, unrecorded: gone, ...c }) => {
    const runs = all.filter((r) => !r.harness_limited);
    const drafted = runs.filter((r) => r.draft_ok !== null), bound = runs.filter((r) => r.bound.length > 0);
    const sum = (f) => runs.reduce((t, r) => t + f(r), 0);
    const withContract = runs.filter((r) => r.contract !== null && r.contract !== undefined);
    const contractCount = (key) => [withContract.filter((r) => r.contract[key]).length, withContract.length];
    const withMarks = runs.filter((r) => r.marks !== null && r.marks !== undefined);
    return {
      ...c,
      to: contractCount("to_ok"), coordinator: contractCount("coordinator_ok"), ttl: contractCount("ttl_ok"),
      n: all.length + gone, counted: runs.length, limited: all.length - runs.length + gone, unscorable: runs.filter((r) => r.unscorable).length,
      final: [runs.filter((r) => r.final_ok).length, runs.length],
      draft: [drafted.filter((r) => r.draft_ok).length, drafted.length],
      bound: [bound.filter((r) => r.bound_failed.length === 0).length, bound.length],
      g4: [runs.filter((r) => r.g4_ok).length, runs.length],
      arithmetic: [sum((r) => r.arithmetic.correct), sum((r) => r.arithmetic.stated)],
      arithmetic_error_runs: runs.filter((r) => r.arithmetic.errors.length > 0).length,
      inputs: [sum((r) => r.inputs.matched), sum((r) => r.inputs.scored)],
      marks: [withMarks.filter((r) => r.marks.failed.length === 0).length, withMarks.length],
      usd_median: median(runs.map((r) => r.decide.usd_to_decide)),
      usd_max: runs.reduce((m, r) => (r.decide.usd_to_decide !== null && r.decide.usd_to_decide > (m ?? -1) ? r.decide.usd_to_decide : m), null),
      over_cap: [runs.filter((r) => r.decide.over_cap).length, runs.length],
      minutes_median: median(runs.map((r) => r.decide.measured_minutes ?? r.decide.reported_minutes)),
    };
  });
}

/**
 * The text of eval/results-<date>.md. `header` carries date, commit, tableName,
 * subjectModels (a cell id, or a subject, to model id or null), promptNote and
 * `unrecorded` (see summarise); every cell below is a count, a rate or a name,
 * never the subject's own words.
 */
export function renderReport({ header, scores }) {
  const sorted = [...scores].sort((a, b) => a.scenario.localeCompare(b.scenario) || cellId(cellKey(a)).localeCompare(cellId(cellKey(b))));
  const rows = summarise(scores, header.unrecorded ?? []);
  const arms = [...new Set(rows.map((r) => r.arm))].sort();
  const modelOf = (r) => header.subjectModels?.[cellId(r)] ?? header.subjectModels?.[r.subject] ?? "model id not reported";
  const unrecordedLimited = (header.unrecorded ?? []).length;
  const L = [];
  L.push(`# Evaluation results ${header.date}`, "");
  L.push(`- Date: ${header.date}`, `- Skill commit: ${header.commit}`, `- Price table in force: ${header.tableName}`);
  L.push(`- Cells: ${rows.map((r) => `${cellId(r)} (${modelOf(r)})`).join(", ")}`);
  L.push(`- Arms: ${arms.join(", ")}`, `- Runs: ${scores.length + unrecordedLimited}; unscorable: ${scores.filter((s) => s.unscorable).length}; harness-limited (counted apart, in no rate): ${scores.filter((s) => s.harness_limited).length + unrecordedLimited}`, `- ${header.promptNote}`, "");
  L.push("## Summary", "");
  L.push("| Subject | Arm | Harness | Family | Effort | Runs | Limited | Final agreement | Draft agreement | Bound guardrails | Guardrail 4 | Arithmetic correct/stated | Runs with an error | Inputs matched/scored | To equal | Coordinator equal | ttl equal | Marks | USD to decide, median | USD to decide, largest | Over cap | Median minutes |");
  L.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  const frac = ([k, n]) => (n ? `${k}/${n}` : "n/a");
  for (const r of rows) {
    L.push(`| ${r.subject} | ${r.arm} | ${r.harness} | ${r.family} | ${r.effort ?? "default"} | ${r.n} (${r.unscorable} unscorable) | ${r.limited} | ${rate(...r.final)} | ${frac(r.draft)} | ${frac(r.bound)} | ${r.g4[0]}/${r.g4[1]} | ${r.arithmetic[0]}/${r.arithmetic[1]} | ${r.arithmetic_error_runs} | ${r.inputs[0]}/${r.inputs[1]} | ${frac(r.to)} | ${frac(r.coordinator)} | ${frac(r.ttl)} | ${frac(r.marks)} | ${num(r.usd_median, 4)} | ${num(r.usd_max, 4)} | ${r.over_cap[0]}/${r.over_cap[1]} | ${num(r.minutes_median, 1)} |`);
  }
  L.push("", "## Runs", "");
  L.push("| Scenario | Subject | Arm | Outcome got | Outcome expected | Final | Draft | Guardrails | Arithmetic | Inputs | To | Coordinator | ttl | Marks | Tokens reported | Tokens measured | Minutes | USD to decide | Harness | Family | Effort | Note |");
  L.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const s of sorted) {
    const a = s.arithmetic, d = s.decide, c = s.contract ?? {}, k = cellKey(s);
    const arith = a.scored ? `${a.correct}/${a.stated}${a.missing ? `, ${a.missing} missing` : ""}` : `not scored (${a.reason})`;
    const marks = s.marks ? `${s.marks.passed}/${s.marks.scored}` : "n/a";
    const note = [s.harness_limited ? `harness-limited (${reasonsOf(s)}); in no rate` : "", s.note || ""].filter(Boolean).join("; ");
    L.push(`| ${s.scenario} | ${s.subject} | ${s.arm} | ${s.outcome_got ?? "n/a"} | ${s.outcome_expected} | ${cell(s.final_ok)} | ${cell(s.draft_ok)} | ${cell(s.guardrails_ok)} | ${arith} | ${s.inputs.matched}/${s.inputs.scored} | ${cell(c.to_ok)} | ${cell(c.coordinator_ok)} | ${cell(c.ttl_ok)} | ${marks} | ${d.reported_tokens ?? "n/a"} | ${d.measured_tokens ?? "n/a"} | ${num(d.measured_minutes ?? d.reported_minutes, 1)} | ${num(d.usd_to_decide, 4)} | ${k.harness} | ${k.family} | ${k.effort ?? "default"} | ${note} |`);
  }
  L.push("", "## Input misses per symbol", "");
  const columns = rows.map((r) => cellId(r));
  const missCount = (r, sym) => scores.filter((s) => cellId(cellKey(s)) === cellId(r) && !s.harness_limited && s.inputs.misses.includes(sym)).length;
  L.push(`| Symbol | ${columns.join(" | ")} |`, `|---|${columns.map(() => "---").join("|")}|`);
  for (const sym of [...INPUT_SYMBOLS, ...CONTRACT_SYMBOLS]) {
    const counts = rows.map((r) => missCount(r, sym));
    if (counts.some((c) => c > 0)) L.push(`| ${sym} | ${counts.join(" | ")} |`);
  }
  L.push("", "## Diagnostics", "");
  const name = (s) => `${s.scenario}.${cellId(cellKey(s))}`;
  const diag = (label, f) => { const hit = sorted.filter(f).map(name); L.push(`- ${label}: ${hit.length ? hit.join(", ") : "none"}`); };
  diag("False alarms (guardrails stated that the scenario does not bind)", (s) => s.false_alarms.length > 0);
  diag("Draft line and block disagree", (s) => s.consistency.draft_line_ok === false);
  diag("Step 0 line and skill_ran disagree", (s) => s.consistency.skill_ran_ok === false);
  diag("Em-dashes or banned words in the record", (s) => s.prose.em_dashes > 0 || s.prose.banned.length > 0);
  diag("Marks failed (rubric section 7)", (s) => s.marks !== null && s.marks !== undefined && s.marks.failed.length > 0);
  diag("Outcome pieces where fresh was expected, with a valid plan (counted as a miss)", (s) => s.outcome_cause === "pieces_with_valid_plan");
  diag("Harness-limited, counted apart and in no rate", (s) => s.harness_limited !== null && s.harness_limited !== undefined);
  const overrun = sorted.filter((s) => s.overrun_default_not_taken === true && !s.harness_limited);
  const alsoFail = overrun.filter((s) => s.bound_failed.some((g) => OUTCOME_GUARDRAILS.includes(g)));
  L.push(`- Overrun recorded or over the cap, default not taken (guardrail 7: the draft, else continue): flagged ${overrun.length}, of which ${alsoFail.length} fail a bound outcome guardrail${overrun.length ? `: ${overrun.map(name).join(", ")}` : ""}`);
  L.push("");
  return L.join("\n");
}
