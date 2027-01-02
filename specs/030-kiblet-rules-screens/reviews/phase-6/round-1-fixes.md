# Phase 6, round 1: fixes

Tested candidate: `e4edda5aa2574a0f966eb8a01f20539004a85963`. The red tests are in `290b9d9`, their run on that commit in `red-fix-1.log`.

Paths are under `packages/studio-rules/`. Tests: CO = `test/browser/conditions.test.mjs`, RE = `test/browser/reflow.test.mjs`,
LF = `test/logic/form.test.mjs`.

| ID | Resolution | Test | Where |
|----|------------|------|-------|
| R1-01, ARCH-039 | T070 is ticked and handover.md is removed. The results of T070 are in a file of their own in this folder | none | `tasks.md` |
| R1-02 | tested, no code: the test passes before the fix too | RE "the mouse goes down on a tile that is half below the window…" | none |
| R1-03 | tested: the test passes before the fix too | CO "a usual name and the two priorities are not repeated where they fit" | none |
| R1-04 | no change in the files: the message of the squash commit takes the short form | none | none |
| R1-05 | fixed: 26 jobs, 16 installs, and the two that also fetch a browser | none | `docs/ci.md` |
| ARCH-036 | fixed: the width is estimated from the letters, not from their number | red: CO "a chosen project is repeated below its field wherever the field cuts it off…", LF "whether a select could cut off a name…" | `src/logic/form.ts`, `mayNotFit()`; `form-parts.ts`; `docs/design/rules/component-gaps.md` |
| ARCH-037 | deferred: the landing pass, with a question to the operator | none | none |
| ARCH-038 | fixed in the plan | none | `plan.md`, D7 |

## The estimate

It differs from the numbers in the review. Narrow letters count 0.6, other small letters 1, other signs of ASCII 1.3, "m", "w",
"M", "W", "@" and "%" 1.6, all other characters 2; the limit is 18.7. One is 9.5 px, the width of an "o". By the widths measured in
Chromium no sign of ASCII needs more than it counts, and the limit is the room of the narrowest field without the line of its own
(178 px). The two priorities are not left out: they count too, and fit.

The line is also there for some names that fit, above all in a wide window. It can be missing with a wider font in place of
Schibsted Grotesk, and for rare signs wider than two small letters.
