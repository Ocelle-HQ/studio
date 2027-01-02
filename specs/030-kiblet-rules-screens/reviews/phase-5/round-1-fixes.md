# Phase 5, round 1: fixes

Tested candidate: `21687948def910fd544be0be8803e668a0609b28`. The red tests are in `46675c8`, their run on that commit in `red-fix-1.log`. The design is in
c21ddca.

Paths are under `packages/studio-rules/`. Tests: FS = `test/browser/form-states.test.mjs` (new), FO =
`test/browser/focus.test.mjs`, LF = `test/logic/session-form.test.mjs`. Code: `parts/` = `src/elements/studio-rules-screen/`.

Most findings were one kind: a sentence that is true in one state and stays in another. FS "each sentence of the form is there
exactly where it is true" (four: a new rule, one written as new, a changed proposal, a changed approved rule) goes through the
rows 1 to 13 and 15 and the results. It asks for each sentence if it is there, and only where it is true, and looks at the
first line, the actions and the focus. Below it is "the table".

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-023, R1-03 | fixed: the first line says what saving does only where "Save and approve" is offered, no result stands and no field has a problem. The same rule for all forms. An empty form after a loss keeps its own line | the table; FS "an empty form after a loss…"; FO "the state of the form changes…", "a new rule is saved…" (two) | `parts/form-parts.ts`, `firstLine()` |
| ARCH-024 | fixed: the start line | LF and FS, both ""Check if it was saved": …", with each result of the check | `src/logic/formstep.ts`, `pressForm()` |
| R1-01 | fixed: each changed field has its name and its new value, beside the text if that changed. A version that was not there before is shown whole | FS "the version in force is replaced, one field alone…", "the text and other fields changed…", "after a save that was refused for a newer version…", "the first version that counts…", "a source or a link…", "a rule that saving ends changed…", "hidden characters in what changed…" | `parts/change-parts.ts` (new) |
| R1-02 | fixed: R and F take the cases of row 8 from one function | the table, approved rule | `parts/answer-parts.ts`, `ruleGoneSays()` |
| R1-04 | fixed: a control that is locked counts as gone | FS "a kind has the focus and the fields are locked…", "the focus is never lost when something comes…" (three) | `parts/studio-rules-screen.ts`, `updated()` |
| R1-05 | fixed: a new rule that is stored from its open form counts as opened by "Add a rule" | LF "a new rule that began as another one is stored…"; FS "…is stored, and then stopped…" | `src/logic/saves.ts`, `takeStoredSave()` |
| R1-06 | fixed: "The form says what is wrong." only while a problem is shown, then "You can save it again." | the table | `parts/form-parts.ts`, `saveSays()` |
| ARCH-025 | known limit in the design, c21ddca. No code | none | `data-model.md` |
| ARCH-026 | host duty 12, c21ddca. No code | none | `intents.md` |
| ARCH-027 | fixed: the form begins with what was agreed in P or R; newer details are row 11 | LF "the form opens in the same moment as newer details come…" | `src/logic/formstep.ts`, `openForm()` |
| ARCH-028, first part | fixed: without a public project there is no promise, and the button is "Save and approve" | the table | `parts/form-parts.ts`, `saveSays()`, `formModal()` |
| ARCH-028, second part | in the design, c21ddca. No code | none | `data-model.md` |
| ARCH-029 | deferred: phase 6 | none | none |
| R1-07 | fixed: the first field with a problem, also from the message | LF "a field problem that came after closing…"; FO "the save comes back with a field problem after closing…" | `src/logic/formstep.ts`, `openFormMessage()` |
| R1-08 | fixed: the warning names the project | FS "a hidden character in the name of the chosen project…" | `parts/form-parts.ts`, `hiddenHere()` |
| R1-09 | fixed, as the operator decided: no "Cancel" in rows 1 and 4 | the table | `parts/form-parts.ts`, `formModal()` |

## Also closed: the same kind

| What | Red test | Where |
|------|----------|-------|
| "This rule counts in fewer places…" stayed after another place was chosen | the table | `parts/form-parts.ts`, `saveSays()` |
| "This project does not have this kind of work" was said of a project that left the list: nobody knows its kinds | the table | `parts/form-parts.ts` |
| A problem with the kinds or the files of one project stayed after another one was chosen | LF and FS "another project is chosen…" | `src/logic/form.ts`, `problemsAfter()` |
| A new name of the chosen project was "not shown here" | FS "the chosen project has another name…" | `parts/change-parts.ts` |
| A hidden character in the kinds of the project, or in an unknown priority, had no warning | FS "a hidden character in…" (two) | `parts/form-parts.ts`, `hiddenHere()` |
| In the modals of a question and of an approved rule the focus was lost when the start line was replaced and the row stayed. The random host found it | FS "the start line of an open question or rule…" | `parts/studio-rules-screen.ts`, `updated()` |

## Guards

The code before this fix passes this too.

- LF "the opened draft is saved and the form that was left is closed: the focus is on the tile of its own rule".

## Changed expectations

- FO "the state of the form changes while a button has the focus…": row 11 begins with "What is in the form is still here.".
- FO "a new rule is saved…" (two): the same line after the save was sent. It closes with Escape: there is no "Cancel".
- FO "the form that was left for a kept draft returns…" and "the opened draft is saved: the form that was left returns…": the
  close button instead of "Cancel".
- `test/browser/form.test.mjs` "the save comes back, a separate yes…": the save is for a public project. For a private one these
  words were false.

## Known limits

- A problem that belongs to no field, such as "nothing new", stays until the next save. An older test wants it so.
