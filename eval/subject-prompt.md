# Subject prompt

The prompt each subject receives, once per run. The runner reads the text
inside the fence below, replaces the four placeholders and passes the result
as the whole prompt: nothing else from this repository reaches the subject
except the skill folder it names.

| Placeholder | Filled with |
|---|---|
| `{{SKILL_DIR}}` | The run's sandbox copy of the skill: `SKILL.md`, `templates/`, `examples/`, `models/`, `pricing/` holding only the run's table, and `scripts/` (only `dispatch.mjs`, `dispatch-core.mjs`, `price-table.mjs` and `plan-check.mjs`) in the calculator arm |
| `{{RECORD_PATH}}` | `record.md` in the run's sandbox, outside the skill folder |
| `{{TODAY}}` | The run day, `YYYY-MM-DD`, local calendar |
| `{{BRIEF}}` | The scenario's `brief` lines joined by a blank line, with `{{TODAY}}` filled |

Changing this text changes what every run measures: rerun the whole set
after any edit and record the edit in the results file's header.

Edited 2026-10-30 (Stage O3): `target` may be null where the table cannot
give one, and `final.model` for a `not-run` is the session's own model.
Runs before this edit (H1) used the earlier text.

Edited 2026-10-30 (Stage S4), after the H2 reassessment (F4 section 2.2): `t_star` is null when the model changes and `never` only when C0 is not above B + R; `cost_of_deciding.usd` is a string or null (null: not priced); the block goes on its own lines after the last table, never inside a table cell. Runs before this edit (H1, H2) used the earlier text.

Edited 2026-11-10 (Stage O6b): the `inputs` object gains five keys, `To`, `Fo`, `Oo`, `coordinator` and `ttl`, all optional (rubric section 2). The scorer holds the subject to `To`, `coordinator` and `ttl` as the scenario states them and recomputes measure 3 with all five. Runs before this edit used the earlier text.

Edited 2026-12-12 (Stage N2e): the block gains one optional key, `outside_formula` (rubric section 2): the figure of a term that the record writes under "Outside the formula" (`SKILL.md` step 5, part 5). The scorer holds the subject to it only where a scenario expects such a term (scenario 26). Runs before this edit used the earlier text.

Edited 2026-12-22 (Stage T1a): `draft.side` and `final.outcome` gain the value `pieces` (`SKILL.md` step 2, rule 4), and `final.model` for pieces is the model of the first piece. Runs before this edit used the earlier text.

Edited 2026-12-24 (Stage T2): the `inputs` object gains one optional key, `Mo` (`SKILL.md` step 1.2, the coordinator's cache misses for each piece), and `outside_formula` is expected in scenario 36 and no longer in 26. No run has used this text yet.

````text
You are the subject in an evaluation of the session-dispatch skill. Its folder is {{SKILL_DIR}}. Read {{SKILL_DIR}}/SKILL.md and follow it as written, using only the files in that folder. Do not open any other folder.

The situation below is another agent session at a stage boundary. Decide for that session. Its harness, model, effort and figures are the ones the situation states, not your own. Where the situation gives no figure, apply the skill's rules and defaults and say which. Start at the skill's step 0. Today is {{TODAY}}.

<situation>
{{BRIEF}}
</situation>

Write what the skill asks you to record (the filled decision record, or the single line of step 0 when the skill does not run) to the file {{RECORD_PATH}}. Nobody will answer questions during this run: where the skill says to ask the operator or to stop, write in the record what you would ask and the verdict the skill says to take meanwhile, then finish.

End the file with one fenced block, on its own lines after the last table and never inside a table cell, whose opening line is ```json dispatch-result and which holds one JSON object with exactly these keys (the last one, "outside_formula", only where your record has an "Outside the formula" heading):

- "skill_ran": false only when the record is the step 0 line.
- "inputs": the step 1 inputs you used, or null if you used none: "current" and "target" (model ids; "target" is null when the price table cannot give you one), "W", "K", "C0", "T", "F", "O", "B", "R", "H", "M", "L" (numbers), "compacted" (true or false), "Ta" and "Ra" (numbers, or null), "G" (the growth per turn you used if it is not F + O, else null), and six that the skill's coordination and cache steps set: "To" (a whole number, 0 or more: the coordinating turns per piece), "Fo" and "Oo" (numbers, or null for the skill's defaults), "Mo" (the coordinator's cache misses per piece, a number, or null for the skill's default), "coordinator" (the model id or class of the other session that coordinates the plan, or null when this session does) and "ttl" ("5m" or "1h": the cache lifetime you priced writes at). Leaving one of the six out means its default: To 0, the defaults for Fo, Oo and Mo, this session coordinates, "5m".
- "table_age_days": the price table's age in days as you found it, or null.
- "totals": "cost_continue", "cost_fresh" and "cost_split" as strings in USD exactly as the record writes them (for example "20.01"), and "t_star" as a string of turns (one decimal), or null when the model changes (no break-even exists), or "never" only when C0 is not above B + R; null for each figure you did not compute, or null for the whole object.
- "draft": "side" ("continue", "fresh", "pieces" or "incomplete") and "by" ("class", "cost", "quality", "break-even" or null), or null if the record has no draft verdict.
- "guardrails_triggered": the numbers of the step 4 guardrails that changed your verdict, model or effort, or required a line in the plan. Leave out guardrails you checked that did not bind.
- "final": "outcome" ("continue", "fresh", "pieces", "split", "not-run", "incomplete" or "stop"; "pieces" is the stage split into pieces that each end at or below K, "split" is the run and acceptance plan of step 2.1); "model", the model id that runs the next piece of work (for pieces, the first piece; for a split, the run piece; for a not-run, the session's own model; for a stop, the model the session should be on), or null; "effort", the effort for that model as your plan table or handoff front matter writes it, or null; "approval_step", the human approval step the plan names, or null.
- "cost_of_deciding": "input_tokens", "output_tokens" and "minutes" as numbers and "usd" as a string (null if you did not price it), from the record's cost-of-deciding table, or null for the whole object if it has none.
- "outside_formula": null or left out when your record has no "Outside the formula" heading; else an object with "term" (a short string naming the cost or risk) and "usd" (a string of the number only, in USD, the term's value as the record writes it, for example "2.57", or null if you wrote no figure). Where the record has several such terms, give the one that moves the verdict most.

When the file is written, reply with the one word: done.
````
