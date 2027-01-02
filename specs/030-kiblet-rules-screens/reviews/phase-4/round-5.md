---
phase: 4
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: b517e365c93232743d1d8e522bb38eca1c073f94
head: 10b85b9db0f3e846f7bd64a9a234630cf91593c0
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-5.json
architecture_digest: sha256:145a997a406a2b1f4465f36fa0d6f5b7dfba82e7638930759694abe3568e7954
---

# Phase 4 review, round 5

The code and the tests under review are those of 1a40f07062a2c2e4912b556a89aa03e2457aea7c. The commits after it, up to
`head`, change only files under `reviews/`. P, R and U are the modals of data-model.md: a waiting rule, an approved rule, the
question about public projects. "Tried" means: in Chromium, on this code, unless it says logic.

## Findings

Three blocking findings and six notes. **None of them can lead to a wrong yes.** The three have one cause: that a version needs
no yes for public projects is kept as if it were final, or taken for granted, but it changes when a project becomes public.
One change closes all three. I tried it ("The rule"). The three blocking findings of round 4 are resolved.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-019 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:94 | Andy's claim: A rule that a list once showed as needing no yes for public projects never says 'yet' again when its project becomes public, although the newest list says that it needs one. Sequence: the list has an approved rule for a private project (appliesToPublicProject false), and nobody opens it; the project becomes public; the host supplies projects and a new list, as duty 10 asks. The tile has 'Public project' but not 'No project gets it yet'. It stays so, with every further list, until the rule is opened and read. If its details are in the view it can outlast that too: the host supplies 'reading' under 20 with a new object of the old list, then the new list and the details under 20. All is read, and the tile and R in row 15 are still silent. For all projects 'Private projects only' is missing, and R says 'All projects, public ones too' and nothing about the missing yes. So the person believes that public projects have a rule that they do not get. (Tried in Chromium, for one project and for all: the same. A wrong yes: no.) | Andy's remedy: Do not note 'needs none' from a list: the list that is there can be asked itself. A yes and an end are final; that a rule needs no yes is a state of its project. In a disposable clone this one condition (publicApproval is there, or the version is not in force) ends both sequences; two tests in session-rule.test.mjs and the random comparison then fail, because they ask for the present behaviour, so correct the model and those tests first. The same remains for 'needs none' from details that the host no longer supplies: 2 of 6,000 short sequences. Decide it in data-model.md too, for example that a later list which shows that the yes is needed takes back 'needs none', and only that, while the own flag in view.projects is true. Failing tests first, for the tile and R, for one project and for all: never opened; opened before; 'reading' and a new object of the old list before the content; details that were taken away. (Tried: its first half alone is not enough, see R5-01. "The rule" below closes both.) |
| R5-01 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:86 | The same false silence from details, and Andy's remedy does not close all of it. Tried, for one project and for all. (a) Details say that no yes is needed; the project becomes public; list and projects are new; the details are read again and fail (`unread`), or are taken away: the tile has no "yet", and it stays so. (b) The new list comes first, and then the details of a read that began before the change: "needs none" is noted after the list, so "a later list takes it back" does not help until there is one more list. (c) The other way round, in logic only: the project becomes private, and details of before the change say "yet" in R. Now that is rare, 14 of 882,755 looks, but with only the first half of Andy's remedy it is 5,279. The person believes that a public project has a rule that it does not get, or the reverse (US4-1, US4-2). A wrong yes: no. | Never keep that a version needs no yes, whoever says it. It follows from the projects that are there now, so ask `view.projects` each time: "The rule" below. Failing tests first: (a), (b) and (c), for the tile and R, for one project and for all. |
| R5-02 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:148 | "Approved. Your agents get it from now on." stays when the project of the rule becomes public. Tried: approve a rule for a private project, close, `stored`; the project becomes public; projects and a new list come, as duty 10 asks. The message still says that the agents get it, and no project gets it any more. For all projects the same with the first public project; there the private ones still get it. No failure and no old list is needed, as in ARCH-019. The person believes that a rule works that works nowhere. With ARCH-019 fixed the tile below says "No project gets it yet", so the two contradict each other. data-model.md does not name this among the things that cut the message. A wrong yes: no. | Cut it, for good, as soon as a list, or details that were read after the approval, show that the version needs a yes for public projects. Say it in "What cuts a message". Failing test first, for one project and for all. |
| R5-03 | note | contract-fidelity | a11y | packages/studio-rules/src/elements/studio-rules-screen/rule-parts.ts:29 | R keeps old facts about the project. Tried: "needs none" was read, the project becomes public, the details are being read again or could not be read: R says "Public projects: None" and "docs-site, a private project", and the tile behind it says "Public project". The row says that the details are being read or could not be read, and data-model.md lets old content stay, so it is a note. | Leave out "Public projects: None" while a public project is there for the version. Tried with the rule, 3 lines. |
| R5-04 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:67 | Two reads that cross. Tried in logic: R is being read under 20, a waiting version of the same rule under 21; Eve gives the rule to public projects; the details under 21, read before her yes, come first, then those under 20 with her yes. R says "Get it too, approved by Eve", and after closing the tile says "No project gets it yet", because 20 is less than 21. An end that comes in this way is lost too. Rare: 73 of 882,755 looks. The next list ends it. The same kind: a read of another rule that began before a waiting version left its list opens that version again, so R can show it as waiting. | A yes and an end are final, so details that are new count for them also with a lower number. Tried, 8 lines: the false "yet" is gone. The random hosts of the model must then not make an end undone by such details. Or name it as a known limit. |
| R5-05 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:99 | What is kept as final and can still come back. Tried in logic: (a) a rule leaves the list and is there again; (b) a list has a state that Studio does not know, and the next one says in force; (c) a list has the yes, and the next one does not. The tile stays silent until the rule is opened and read. In Kiblet only a restored backup does this: it has no way to delete a project, and `replaced`, `withdrawn`, `rejected` and `outdated` never go back. If the host supplies an older list after a newer one, (a) happens too. | Name the restore as a known limit, and say in host duty 10 or 11 that lists are supplied in the order in which they were read. |
| ARCH-020 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:73 | Andy's note: After the approval of a new version is stored, the version that it replaces still counts as open: until the list is read again its tile says 'No project gets it yet', and R offers 'Stop this rule' and 'Give it to public projects' for it. (Tried, the same. It is so too if only details show that the newer version is in force.) | Andy's remedy: Name it as a known limit in data-model.md, or note the replaced version with the stored approval. (Noting it was tried, 7 lines. It works, but two tests of case A ask for the opposite, so I would name it as a known limit.) |
| ARCH-021 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:62 | Andy's note: tocome.ts now holds two things: the record of what was read, which writes the session, and the decisions about words, which only read it. Phase 5 adds questions and forms to both. | Andy's remedy: Nothing for this phase. If phase 5 adds questions to the record, move the record into a module of its own first; the words import it, never the other way. |
| R5-06 | note | other | lit | packages/studio-rules/package.json:18 | The package check needed 152 s, 2 s more than its goal. Phase 4 has no time left; the speed-up of plan D10 is planned for the start of phase 5. | Nothing in this phase. Do D10 first in phase 5. |

**Why three are blocking.** Making a project public is an ordinary act in Kiblet. In each of the three the host does all that
its duties ask, or one read fails or is late, and Studio then lets the person believe that a rule reaches a project that does
not get it. In R5-04 and R5-05 it takes a crossing of reads or a restored backup, and in ARCH-020 the old version counts
nowhere, so they stay notes.

## The rule

For data-model.md, in "What was read about public projects stays known". I would choose this:

> Final are only a yes for public projects and the end of a version. That a version needs *no* such yes is not final: it is so
> only while no public project is there for it, and a project can become public at any time. So it is never kept, whether a
> list or details say it. Studio asks `view.projects` each time. For a version for one project that is its own flag; for one
> for all projects it is whether any project there is public.
>
> - If the own flag is `false`, or no project is public, nothing says "yet": not the tile, R, row 7 of P, or rows 9 and 10 of U.
> - Otherwise the version that is shown decides, if no yes and no end is known: on the tile that of the list; in R that of the
>   details, and before any were read that of the list. An own flag `null` hides nothing on the tile and in R. Row 7 of P, U
>   and the messages need `true`, as before.
> - If the content that U showed last needs no yes, U asks nothing in rows 9 and 10.
> - R leaves out "Public projects: None" while a public project is there for the version.

In the list of what ends the question, "needs none" goes. In "What cuts a message": *agents get it* is cut too when a list, or
details read after the result, show that the version needs a yes for public projects. Host duty 10, last sentence: an approved
rule shows what its details say; `projects` only decides whether "yet" may be said.

Why not a number or "a later list takes it back": a list has no number, so nobody can tell which of the two was read first.
The flag is there in both orders. For all projects it is exact: Kiblet defines `appliesToPublicProject` as "a project where it
applies is public now", and a rule for all projects applies to each.

**Tried** in a disposable clone, 25 lines added and 14 removed in five source files:

- All 605 logic and 592 browser tests pass, 150 s, after 4 lines of the tests and 4 of the model that ask for the old rule
  were changed: two ways in `session-rule.test.mjs`, one way of one test in `to-come.test.mjs`, and `none` in the model.
- A random host with its own state (below) finds none of the three any more, in three ways of supplying the data. The
  probes in Chromium show the right words too.
- The answers that were sent are the same, one for one.

## Random sequences

A host with its own truth, 8,000 sequences of 100 steps: public flags of two projects that change, versions that wait, are
approved, given, stopped and replaced by the person and by Eve; reads that are slow, fail, cross and come late; lists that fail;
details that are taken away; results that are stored, lost and refused. After each step the tile, R, U and the messages are
compared with all that was supplied. 882,755 looks.

| What is wrong | Now | First half of Andy's remedy | The rule |
|---|---|---|---|
| Tile silent, list and flag say that a yes is needed (ARCH-019, R5-01) | 143,473 | 52,020 | 0 |
| R silent, the same | 23,683 | 6,599 | 0 |
| R says "yet", the project is private (R5-01 c) | 14 | 5,279 | 0 |
| Message "agents get it", the list says that a yes is needed (R5-02) | 527 | 527 | 0 |
| Message "not yet", the project is private | 13 | 13 | 0 |
| R has the content "needs none", the list says needed (R5-03) | 8,354 | 8,354 | 8,354, but "None" is left out |
| Old version, the newer one known from a result or details (ARCH-020, H) | 436 | 461 | 513 |
| "Yet" after a yes or an end, reads that crossed (R5-04) | 73 | 73 | 73 |
| Kept as open after its end, the same (R5-04) | 353 | 353 | 353 |

The rows of ARCH-020 grow because tiles that were silent for the wrong reason speak now. In all runs no version was called over
that nothing had ended. With `projects` supplied before the lists, and with the same list supplied as a new object, the
result of the rule is the same.

## What is kept, and whether it can change

| Kept as final | Can it change? | State |
|---|---|---|
| A stored yes, the yes in a list or in details | no; a restored backup only | right; R5-05 |
| `gone`, not in force, a stored stop, `rule-ended`, replaced by a newer version | no; a restored backup only | right; R5-05 |
| It left its list | only if an older list comes, or after a restore | R5-05 |
| A state that Studio does not know | Kiblet has none today | R5-05 |
| Needs no yes, from a list | **yes**, with each public flag | ARCH-019 |
| Needs no yes, from details, also those of another rule | **yes** | R5-01 |
| The message "agents get it" | **yes** | R5-02 |
| Project and "None" in the content of R | yes, until it is read again | R5-03 |
| A waiting version was answered, rejected, outdated | no | right |
| After `newer-version`: over when the newer one counts | no | right |

**The reverse**, each way to learn of a yes or an end, and each later read. "Later" is `reading`, `unread`, missing, `gone`, an old
list, a list that is `unread`, and lower numbers.

| Learned from | Tile, R, row 7 of P, U, later | Messages |
|---|---|---|
| Stored; lost and settled by details | right | right |
| Refused: `rule-ended`, `answered`, `newer-version` | right | right |
| A list: yes, end, newer version | right; also when it becomes `unread` | cut |
| Details: own, as a waiting rule, or of another rule | right, but R5-04 if reads crossed | cut |
| It left its list | right, but R5-04 for a waiting version in R | cut |
| Approval of a newer version, or its details | ARCH-020 | cut only by a list |
| List first or details first, equal numbers | right for a yes and an end; ARCH-019, R5-01 for "needs none" | right |

The tables of round 4 have no false "yet" left, except R4-03, which was decided, and the row "needs none", which is now
wrong in the other direction.

## Known limits

- The three ends of a waiting version: acceptable. The words stay true enough, Kiblet refuses the answer, and the list ends it.
- H, and rows 11 and 13 to 15 by the details: acceptable. Host duty 11 reads them again, and only an answer to the text on the
  screen is offered.
- An old version after `newer-version` that still offers "Stop this rule": acceptable, Kiblet refuses it.
- To add: ARCH-020, R5-05, and R5-04 if it is not fixed.

## Contract fidelity

- **A yes for something that was not seen: not found.** `offers.ts` did not change since round 4 and does not ask what is known;
  `results.ts` lost one line that wrote the old record. In the sequences 8,269 answers were sent, and none was a second yes for
  public projects against the details on the screen.
- **The fix note is right** in what it says it did; I checked it by the tests, the sequences and
  changes to the code. For a list data-model.md names only "that yes or the version is not in force"; the code goes beyond it.
- **Lenses.** No I/O, dependency, secret or machine path was added. The diff changes only the package and the feature's folder. All
  65 commits are signed off. Pictures of R in row 10 at 1280 pixels, and of a modal without a text at 390: nothing is cut off,
  and the box and the button have room.

## Test quality

- **Red first.** `red-fix-4.log`: 32 failed tests as Andy counts them. The errors that I read are failed assertions about the missing
  behaviour; there is no import or syntax error. No test file changed after the red commit 4d94161.
- **No test is weaker.** The two changed expectations of the fix note follow the design.
- **Changes to the code.** 12 of my own in a disposable clone, other ones than Andy's: all were caught, by 1 to 4 tests.
- **What the tests do not see.** They supply "needs none" while the project stays public in `projects`, which no host that keeps duty 10
  does, and the model notes it as final. So they ask for ARCH-019. In the random host of the package a change of a flag does not
  change the list.
- No test is skipped, focused or marked as to do.

## Checks run

In clean clones of 10b85b9db0f3e846f7bd64a9a234630cf91593c0, Node 22.24.0 (CI pins 22.22.2), pnpm 11.18.0, 4 cores, Chromium
159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 152 s (goal 150): types, 605 logic and 592 browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass; both ran before this file was written |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass, 220 and 205 tests |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped, 103 s |
| `architecture-check.sh phase-status 4` | exit 2: one blocking finding, none for the operator |
| `tdd-check.sh 4` | `pass`, 861 s, run again by me on this head: red commits 1, 1, 1, 1 and 1, base counted as 1 (2 by itself, because the support files of phase 4 are missing there), scaffold 1, head 0. The committed `tdd-check.json` is for 44f78a8, the same code |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

Not tried: questions and forms, which are phase 5, and lists with hundreds of rules, which Andy measured.

## Earlier findings

| Finding | Now | Evidence |
|---|---|---|
| ARCH-016 | resolved | A yes after a loss stays known in the sequences; the tests of the fix note, read and run |
| R4-01 | resolved | The same for Eve's yes, in each way of the table above; only reads that cross are left, R5-04 |
| R4-02 | resolved | U asked nothing after a yes or an end in any sequence; leaving out the own flag fails 1 test, leaving out row 10 fails 2 |
| ARCH-017 (note) | resolved | No "yet" after `gone` or an end, except R5-04 |
| ARCH-018 (note) | resolved | The test and its opposite, a newer one that only waits, read and run |
| R4-03 (note) | decided | Host duty 11 |
| R4-04 (note) | resolved | What a list said stays when it is `unread`. It is also where ARCH-019 came from |
| R4-05 (note) | resolved | The new test, read and run |
