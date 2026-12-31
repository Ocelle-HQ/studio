# Phase 4, round 5: fixes

Tested candidate: `b933119c5344402441138187f8d2347c05e72e94`. The red tests are in `88c60c9`, their run on that commit in `red-fix-5.log`. The model of
the random sequences and its host were corrected before them. The design is in 276195b and 812e458.

Paths are under `packages/studio-rules/`. Tests: TC = `test/browser/to-come.test.mjs`, LM =
`test/logic/session-messages.test.mjs`, LR = `test/logic/session-rule.test.mjs`. "Random" is the comparison with the model in
LR. Code: `parts/` = `src/elements/studio-rules-screen/`.

The three blocking findings had one cause: that a version needs no yes for public projects was kept as if it were final. Now
only that yes and the end of a version are kept. Whether a public project is there is asked of `view.projects` each time.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-019 | fixed: a list that shows "needs none" is not noted | LR "an approved rule …: its project becomes public…" (two), with both sequences; TC "a project becomes public, …" (two); Random | `src/logic/tocome.ts`, `noteKnown()`, `isYesOrEnd()` |
| R5-01 | fixed: details are not noted for it either, (a) and (b); while no public project is there nothing says "yet", (c) | the same, and LR "…: its project becomes private…" (two) | `src/logic/tocome.ts`, `noteKnown()`, `saysYet()`; `parts/answer-parts.ts`, row 7 of P |
| R5-02 | fixed: a list, or details read after the result, that show that the version needs the yes cut the message for good. It is not announced again | LM "the message "agents get it" about a rule without a public project, …" (two); TC as for ARCH-019; Random | `src/logic/tocome.ts`, `isOver()` |
| R5-03 | fixed: R leaves out "Public projects: None" while a public project is there for the version. The rest of the old content stays | TC as for ARCH-019 | `parts/rule-parts.ts`, `content()` |
| R5-04 | known limit in the design, 276195b. No code | none | `data-model.md` |
| R5-05 | known limit in the design; host duty 10 has the order of lists. No code | none | `data-model.md`, `intents.md` |
| ARCH-020 | known limit in the design. No code | none | `data-model.md` |
| ARCH-021 | deferred: phase 5, before questions go into the record | none | none |
| R5-06 | deferred: phase 5 begins with plan D10 | none | none |

## Also in the design text

| What | Red test | Where |
|------|----------|-------|
| A rule for all projects and no public project: U asks nothing in rows 9 and 10 | TC "the question about public projects, all: once it is over…" | `parts/public-parts.ts`, `publicModal()` |
| The same: the message "not yet" is cut for good | LM "the message "not yet" of a rule for all projects…" | `src/logic/tocome.ts`, `isOver()` |

## Guards

The code before this fix passes these too.

- LR "…: that it needs no yes for public projects does not take back a yes that is known" (two).
- LR "an approved rule for one project that is not in the list of projects: that hides nothing".
- In TC "the question about public projects, …": the content that U showed last needs no yes.

## Changed expectations

These asked for the old rule.

- LR "…: once it is known that no yes for public projects can come…" (two): without the ways "details that apply to no public
  project" and "a list in which it applies to no public project".
- TC "what was read about public projects stays known, …" (two): without the way "for no public project". The test of the
  question keeps it.

The model does not keep "needs none" any more. Its host now follows duty 10: when a project becomes public or private, the
list and the details change too, in any order, and a read that began before says what was so then.

## Known limits

- The words of P about a yes stay with its old content until it is read again, as the design has it. If the last public
  project becomes private in that time, P can still say that Studio asks about public projects next, or that they lose a rule.
- "Approved. Your agents get it from now on." stays until a list or details show the change. `projects` alone does not cut it.
- "You can answer again" after a stop stays if the details that show the end were read before the result. The next list cuts it.
