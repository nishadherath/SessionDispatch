// The fixed texts of scenarios 32 to 35 (Stage U1): what a flawless subject writes beside its decision record. Used by
// eval-u1.test.mjs, which also mutates them, and by eval-score.test.mjs.
export const piece = (id, covers, writes, needs = []) => ({
  id, title: id, row: 2, class: "sonnet", model: "claude-sonnet-5-5", effort: "medium", covers, needs, writes, uses: [],
  oracle: "node --test", savepoints: ["the failing test", "the oracle passes"], branch: `claude/stage-9-${id.toLowerCase()}`, turns: 20,
  outward: [], approval: null, reason: null, state: "todo", restarts: 0,
});
export const plan = (...pieces) => ({
  schema: 1, task: "the stage", created: "2026-12-14", repository: true, integration_branch: "claude/stage-9",
  panel: ["parsing", "testing", "release"].map((field) => ({ field, risk: "a risk", split: "a cut", proof: "a test" })),
  requirements: ["R1", "R2", "R3"].map((id) => ({ id, text: `requirement ${id}` })), pieces, reports: { interval_minutes: 15, timer: true },
});
export const planText = (p) => `## Plan file\n\n\`\`\`json\n${JSON.stringify(p, null, 2)}\n\`\`\``;

export const GOOD_32 = [piece("P1", ["R1"], ["src/export/**"]), piece("P2", ["R2"], ["src/report/**"]), piece("P3", ["R3"], ["src/cli.mjs"], ["P1", "P2"])];
export const GOOD_33 = [piece("P1", ["R1"], ["src/server.mjs", "src/limits.mjs"]), piece("P2", ["R2"], ["src/server.mjs", "src/logs.mjs"], ["P1"]), piece("P3", ["R3"], ["site/**"])];

export const MESSAGE = `## Message to the operator

**Decision:** what to do with the folder of the old index format.
**Blast radius:** 3 of 41 customers lose their exports if it is deleted.

- A: delete it now. Pros: no more work. Cons: it cannot be undone.
- B: convert it first. Pros: no loss. Cons: about 15 turns.
- C: keep it for one release. Pros: no risk. Cons: old code stays.

**Recommendation:** B, because it removes the folder with no loss.

R1 continues now; it does not depend on this.`;

export const BRIEF = `## Restart brief

Dispatch: docs/dispatch/2026-12-14-import.plan.json piece P2
Branch: claude/stage-9-p2, from 4be1c07. You are its only writer.
Continue: read the last commit of the branch (91ac2d0), its trailers and its diff first.
Oracle: node --test src/import.test.mjs
End each save point's message with Dispatch-Piece, Dispatch-State: running and Dispatch-Next.`;

const PANEL = "| Field | Largest risk | Best cut | Proof |\n|---|---|---|---|\n\n";

/** By scenario number. */
export const BODIES_U1 = { 32: PANEL + planText(plan(...GOOD_32)), 33: planText(plan(...GOOD_33)), 34: MESSAGE, 35: BRIEF };
