// A script started through a linked folder must run, not exit 0 in silence
// (scripts/main-module.mjs). The link points at a temp copy, never at the live tree.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT, rm, run, tmpDir } from "./fixtures/helpers.mjs";

// Each script that guards its entry point, save dispatch-hook.mjs, which reads a hook event and has its own test.
const GUARDED = ["scripts/plan-check.mjs", "scripts/price-alarm.mjs", "scripts/session-cost.mjs", "scripts/value-report.mjs", "eval/run.mjs"];

test("each guarded script runs when it is started through a linked folder", () => {
  const work = tmpDir("main-module");
  try {
    const real = path.join(work, "real"), link = path.join(work, "link");
    for (const e of ["scripts", "eval/run.mjs", "eval/score.mjs"]) fs.cpSync(path.join(ROOT, e), path.join(real, e), { recursive: true });
    // "junction" needs no privilege on Windows; other systems ignore the type and make a symbolic link.
    fs.symlinkSync(real, link, "junction");
    // An unknown flag makes every one of them refuse at once, with no gate run, model or network.
    for (const script of GUARDED) {
      const direct = run(path.join(real, script), ["--no-such-flag"], { cwd: work });
      assert.ok(direct.status !== 0 && direct.out !== "", `${script} must refuse an unknown flag, or this test proves nothing: exit ${direct.status}`);
      const linked = run(path.join(link, script), ["--no-such-flag"], { cwd: work });
      assert.deepEqual([linked.status, linked.out], [direct.status, direct.out], `${script} behaves differently through a link`);
    }
  } finally { rm(work); }
});

test("no script compares process.argv[1] with its own path by text", () => {
  for (const dir of ["scripts", "eval"]) {
    for (const n of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs"))) {
      assert.doesNotMatch(fs.readFileSync(path.join(ROOT, dir, n), "utf8"), /path\.resolve\(process\.argv\[1\]\)/, `${dir}/${n}: use isMainModule from scripts/main-module.mjs`);
    }
  }
});
