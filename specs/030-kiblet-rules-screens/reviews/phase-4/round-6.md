---
phase: 4
round: 6
reviewer: reviewer-renata
verdict: approved
base: b517e365c93232743d1d8e522bb38eca1c073f94
head: 0f10b009a5e9c2254cea0410bb8823e770c9d4c3
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-6.json
architecture_digest: sha256:1bffa822bf90d7701c604851fd94d7e408edfa3aaf8ecf4067db3bf2050d8e45
---

# Phase 4 review, round 6

The code and the tests under review are those of b933119c5344402441138187f8d2347c05e72e94. The commits after it, up to
`head`, change only files under `reviews/`. P, R and U are the modals of data-model.md: a waiting rule, an approved rule, the
question about public projects. "Tried" means: in Chromium, on this code.

## Findings

No blocking finding, four notes. The three blocking findings of round 5 are resolved. None of the notes can lead to a wrong yes.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-021 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts | Andy's note: tocome.ts still holds two things: the record of what was read, which writes the session, and the decisions about words, which only read it. Moving the record out is deferred to phase 5, but only round-5-fixes.md says so; the tasks of phase 5 do not. | Andy's remedy: Nothing for this phase. Before the red tests of phase 5, add the move and the path of the new module to the tasks of phase 5. The words import the record, never the other way. |
| ARCH-022 | note | contract-fidelity | architecture | specs/030-kiblet-rules-screens/data-model.md | Andy's note: The open question about public projects can say "The project gets it already. The project is private" while Studio knows that the project is public again. For all projects it says "No public project needs this yes". (Tried, the same. U offers nothing then. As soon as the details are being read, which duties 1 and 10 ask for, the sentence is gone; when they are there, U asks again.) | Andy's remedy: Name it as a known limit in data-model.md, or let row 10a (b) say only which rule it is while `hasPublicProject()` is true. Keep offering nothing there until the details are new. |
| R6-01 | note | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/answer-parts.ts:226 | When a loss ends and the details are what they were, nothing says so. Tried: a yes for public projects is lost, the modal was closed, the person opens the message and presses "Read it again"; the new details show that nothing was stored. The sentence about the loss goes away and "Give it to public projects" is back, but no text says that the answer did not arrive, and nothing is announced. The focus was on the start line already, so a person with a screen reader hears "The rule is being read again" and then nothing. What is on the screen is true, and plan D15 does not list this state, so it is a note. | Nothing in this phase. Decide it in plan D15 before phase 5, because a form has the same moment: for example a sentence, announced, that the answer was not stored. |
| R6-02 | note | other | lit | packages/studio-rules/package.json:18 | The package check needed 152 s again, 2 s more than its goal. The speed-up of plan D10 is said to come at the start of phase 5, but tasks.md has it only in T066, under a condition. | Nothing in this phase. Add it to the first tasks of phase 5, with ARCH-021. |

**Is ARCH-022 a note?** I looked at it as if it were mine, because its sentence is false for a moment, as in round 5. The
difference: in round 5 one ordinary change was enough, and the false words stayed until the person did something. Here an open
question, a flag that goes there and back, and details of the time between are needed, and the reading that the host starts
ends it. Nobody says yes to anything because of it.

## The phase as a whole

I did not follow the last fix only. Two things of my own, both with the real element and its words:

**A random host with its own truth.** It drives the element in Chromium, presses the real buttons and reads the text of
tiles, modals and messages. Two projects with flags that change; rules for one project and for all, with versions that wait,
end other rules or go against them; Eve, who approves, rejects, stops, gives and proposes; reads that are slow, fail or carry
what was so when they began; lists that fail; each result and most refusals, losses that were stored and that were not, offline and an
ended sign-in. After every 40 steps all is read again, and then every sentence is compared with the truth.

| | Sequences of 600 steps | Comparisons | Changes of a flag | Approve / give / stop / reject | Wrong |
|---|---|---|---|---|---|
| Without offline, sign-in and ending rules | 299 | 4,485 | 12,410 | 679 / 87 / 320 / 61 | 0 |
| With them | 179 | 2,685 | 7,403 | 383 / 35 / 144 / 33 | 0 |
| With them, other seeds | 300 | 4,500 | 12,839 | 605 / 51 / 226 / 62 | 0 |
| The code before this fix (a7f6b24) | 59 | 885 | not counted | not counted | 15: 14 silent tiles, 1 "agents get it" |

The last line shows that it can see the faults of round 5. At each yes it also checked: the text of the version was on the screen; an approval
had waiting details; it carries the public statement exactly if the words were there and the project is public; the projects
named for a yes for public projects are those that are public by the data on the screen; the preview has the number that is sent;
no second answer goes out while one is out. None failed.
Limit: it compares when all is read again, not each moment between. It supplies lists in the order in which they were read. When my
first version did not, tiles stayed silent; host duty 10 now asks for that order, and the limit is named.

**A walk with the keyboard**, for one project and for all: open, approve, proof, stored, the question, the project private and
public again, give, close while it is out, lost, open from the message, read again, stop, Escape back, stop. At each step I read
the focus, what was announced, the messages and the events. One event for each answer, none for the rest; the focus is never on
`body`; each state of plan D15 on this way is announced once.

What I saw there and in the random host, together with the tests of each scenario:

| Scenario | State |
|---|---|
| US3-1 to US3-6 | right: changed data, on its way, proof, loss, refusals, answered elsewhere |
| US3-7 to US3-10 | right: the message, its tag, one that waits behind a modal, the focus only if its tile is gone |
| US4-1, US4-2 | right, now also when the project becomes public or private |
| US4-3 to US4-5, US4-7 | right: the question, exact preview, what public projects lost, "Not now" and "Private projects only" send nothing |
| US4-6 | right: only the confirmation sends; Escape goes back to the button |

## Contract fidelity

- **The design is what the code does.** `noteKnown()` notes for public projects only a yes and an end, or that the yes is needed;
  `isPublicNow()` asks `view.projects` each time, for one project its flag, for all whether any is public. The tile, R, row 7 of P,
  U and the messages ask there. `null` hides nothing on the tile and in R, and P, U and the messages need `true`.
- **Answers.** `offers.ts` did not change in this fix and does not read the record. The fix changes words only.
- **The fix note is right**, also in its three limits. All limits that data-model.md names are acceptable: each ends with the
  next list or read that the host owes, or needs a restored backup, and Kiblet refuses an answer to what is over.
- **Security.** Text from Kiblet goes through `exactText()`; no HTML, link, I/O, dependency, secret or machine path was added.
- **Scope.** The diff since base changes only the package and the feature's folder. All 76 commits are signed off.
- **Look.** R at 1280 (light), 390 (dark) and 320 by 256 pixels (light), for one project and for all: nothing scrolls sideways,
  axe finds nothing, and in R at 320 by 256 each control comes into view with Tab. The operator has seen the pictures of phase 4.
- **Tasks.** T039 to T049 are ticked and their work is there.

## Test quality

- **Red first.** `red-fix-5.log`: 12 failed tests, all by an assertion about the missing behaviour. No test file changed after the
  red commit 88c60c9.
- **No test is weaker.** Only the ways that asked for the old rule were taken out. What replaces them is stricter: the
  host of the random sequences now changes the list and the details with the flag.
- **Changes to the code.** 14 of my own in a disposable clone, most of them in the lines of this fix: all were caught, by 2 to 26
  failed results each.
- No test is skipped, focused or marked as to do.

## Checks run

In clean clones of 0f10b009a5e9c2254cea0410bb8823e770c9d4c3, Node 22.24.0 (CI pins 22.22.2), pnpm 11.18.0, 4 cores, Chromium
159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 152 s (goal 150): types, 615 logic and 594 browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass; both ran before this file was written |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass, 220 and 205 tests |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped, 169 s |
| `architecture-check.sh phase-status 4` | exit 0: no blocking finding, none for the operator |
| `tdd-check.sh 4` | `pass`, 1041 s, run again by me on this head: the six red commits 1, base counted as 1 (2 by itself, because the support files of phase 4 are missing there), scaffold 1, head 0. The committed `tdd-check.json` is for e9240c5, the same code |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

Not tried: questions and forms, which are phase 5, and lists with hundreds of rules.

## Earlier findings

| Finding | Now | Evidence |
|---|---|---|
| ARCH-019 | resolved | No silent tile in the random host, 14 on the code before; the tests for one project and for all, read and run |
| R5-01 | resolved | (a), (b) and (c) are in the tests of LR and TC, read and run; noting "needs none" again fails 3 results |
| R5-02 | resolved | No false "agents get it" in the random host, 1 on the code before; leaving out the list fails 3 results |
| R5-03 (note) | resolved | Tried: "None" is gone while a public project is there. "a private project" stays until the details are new, as the design says |
| R5-04 (note) | known limit | data-model.md names it; acceptable, the next list ends it |
| R5-05 (note) | known limit | data-model.md names the backup, host duty 10 the order of lists |
| ARCH-020 (note) | known limit | data-model.md names it |
| ARCH-021 (note) | open | Copied above |
| R5-06 (note) | open | R6-02 |
