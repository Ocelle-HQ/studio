# Phase 4, round 4: fixes

Tested candidate: `1a40f07062a2c2e4912b556a89aa03e2457aea7c`. The red tests are in 994c076 and `4d94161`, their run on the second commit in
`red-fix-4.log`. The model of the random sequences was corrected before them; it had the same gaps. The design is in
76c3778 and 7089469.

`round-4.md` says "six notes" in one place. It has five in its table: ARCH-017, ARCH-018, R4-03, R4-04 and R4-05. All five
are below.

Paths are under `packages/studio-rules/`. Tests: TC = `test/browser/to-come.test.mjs`, AU = `test/browser/announce.test.mjs`,
LM = `test/logic/session-messages.test.mjs`, LR = `test/logic/session-rule.test.mjs`. "Random" is the comparison with the
model in LR. Code: `parts/` = `src/elements/studio-rules-screen/`.

The three blocking findings had one cause: what was read about public projects was forgotten when the details were read
again. The session now keeps it in one place, `known`, which takes the place of `gave`. `noteKnown()` writes it after each
step. The same place holds whether a waiting version can still be answered and whether an approved one still counts
(cases A to I below). The tile, P, R, U and the messages ask it.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-016 | fixed: a yes that details show after a loss stays known, with the modal open or closed | LR "an approved rule …: once it is known that no yes for public projects can come…" (two); TC "what was read about public projects stays known, …" (two); Random | `src/logic/tocome.ts`, `noteKnown()`, `saysYet()` |
| R4-01 | fixed: the same for the yes of somebody else, in the details, after `answered` and in the list; also in row 7 of P | the same | the same; `parts/answer-parts.ts`, `rowSays()` |
| R4-02 | fixed: in rows 9 and 10 U asks only while a yes can come and the own flag is `true`; else it has the line and the title of rows 1 to 8, and the preview is not shown | TC "the question about public projects, …: once it is over…" (two) | `parts/public-parts.ts`, `publicModal()` |
| ARCH-017 | fixed: a version that is gone, not in force or for no public project is noted in the same place, so (a) to (d) end | LR as for ARCH-016; TC "a rule that was stopped, and its details then show another state…", "what was read about public projects stays known, …" | `src/logic/tocome.ts`, `noteKnown()` |
| ARCH-018 | fixed: a version of the same rule with a greater number in the list of approved rules cuts the message about the approval. A newer one that only waits does not | LM "the first list after an approval has another version of the rule in its place…"; Random | `src/logic/tocome.ts`, `isOver()` |
| R4-03 | decided in the design, 76c3778: the open question goes by the details, and host duty 11 reads them again. No code | none | `intents.md`, host duty 11 |
| R4-04 | fixed: what a list said is noted when it comes, so it stays known when the list is unread | LR as for ARCH-016, and "…a list that shows the yes counts from the moment it came…" (two) | `src/logic/tocome.ts`, `noteKnown()` |
| R4-05 | test added; the code was right | none: AU "approved, and then "Not now" or "Private projects only"…" is a guard | `test/browser/announce.test.mjs` |

## Found while fixing

A run of random sequences against a host with its own state compared the words with all that the host had supplied. It is
not in the repository.

| What | Test | Where |
|------|------|-------|
| The details of another rule can show this version too: as the version in force, or as a rule that a yes ends, goes against or replaces a part of. They are "details with content in which the version has that yes", so they count, and they cut the message too | red: LR "an approved rule …, in the details of another rule that a yes would touch…" (two); LM "the message of a closed modal, "yet", …: each thing that says otherwise cuts it…" (two) | `src/logic/tocome.ts`, `versionsIn()`, `isOver()` |

## Cases A to I

The same run found these. The design settled them in 7089469.

| Case | Resolution | Red test | Where |
|------|------------|----------|-------|
| A: after `newer-version` the old rule said "yet" again | fixed: it is over when the newer one is known to count; one that only waits ends nothing | LR "…, and the newer version that a refusal named: the old one is over only when…" (two); Random | `src/logic/tocome.ts`, `noteKnown()` |
| B: after `newer-version` the text of the old version stood under the name of the newer one | fixed in P and R | TC "after "newer-version" the modal never shows the text of the old version…" | `parts/answer-parts.ts`, `ownContent()` |
| C: R said "Get it too" of a rule that was known to be over | fixed in rows 1 to 5, 9 and 10 | TC "what was read of a version stays known, …: an approved rule…" (two) | `src/logic/tocome.ts`, `canComeTo()`; `parts/rule-parts.ts` |
| D: a rule that left its list was open again when it was read again | fixed: to leave the list is noted, with a number that is not below what was read of it | LR "what was read of … version stays known, …" (four); TC as for C and E | `src/logic/tocome.ts`, `noteKnown()` |
| E: P said "waits", "After your yes" and what a yes ends of a rule that was answered | fixed in rows 1 to 5, 9 and 10 | TC "what was read of a version stays known, …: a waiting rule…" (two) | `src/logic/tocome.ts`, `canComeTo()`; `parts/proposal-parts.ts` |
| F: a list says more than the details that are open | host duty 11 reads the details again. No code | none | `intents.md`, host duty 11 |
| G: R showed a waiting version that was already answered | fixed in every row and in "Stop this rule?" | TC as for C | `parts/rule-parts.ts` |
| H: row 8 says "does not count any more" while a newer version is known only from details | known limit, below. No code | none | none |
| I: "You can answer again" stayed when a list or another rule showed the end | fixed | LM "an answer that did not count…"; Random | `src/logic/tocome.ts`, `isOver()` |

A list that shows only the yes for public projects says nothing of whether the rule counts. So each of the two things has
its own number: LR "…a list that shows only its yes says nothing of whether it counts…" (two).

In a modal without a text the two boxes of rows 5 and 9 touched. With case B that is seen more often, so they have room now:
TC as for B, `parts/answer-parts.ts`, `withoutText()`.

## Known limits

- The three ends of a waiting version that data-model.md names as known limits (8bada96).
- H: row 8 goes by `view.rules`. If only details show the newer version, it says that this version does not count any
  more. That is true, but it does not name the newer one.
- In rows 11 and 13 to 15 the details with content decide, also if a list already says otherwise (F and R4-03).
- An approved rule after `newer-version`, of which the newer one was not read: nothing shows that it counts, so R keeps
  "Get it too" and offers "Stop this rule" (A).
- A waiting rule after `newer-version`, or with a newer version of the same rule in the list of approved rules: the design
  does not count either as its end. The same holds for a waiting version whose details as an approved rule are `gone`.

## Guards

The code before this fix passes these too.

- AU "approved, and then "Not now" or "Private projects only": the message is short from the start, and it is announced once".
- LR "an approved rule …: what was read of it as a waiting rule, before its approval, says nothing about public projects"
  (two). A simpler way to note it would fail here.
- In LM "the message of a closed modal …: what does not speak of this version…": the case with older details of another rule.
- In TC "what was read of a version stays known, …: a waiting rule…": in row 15 the details that are there decide, also with
  the rule in the list of approved rules.

## Changed expectations

- LR "an approved rule …, and a refusal names a newer version: while it decides…" (two): at the end, when the person went
  on, the old version said "yet" again. The newer one is approved and in force there, so by case A it does not any more.
- LM "an answer that did not count…": at the end of each case of a waiting rule, the data that would allow the answer had
  the same version in the list of approved rules too. That list now ends it, so these data do not have it any more. For
  an approved rule nothing changed.

The model changed: it notes what was read, for each way of the design; before, it noted only `stored`. It also has the
messages about answers that did not count. The random host gives a number to one reading only. The
random sequences have more: a list that shows "for no public project" or "not in force", one that is unread, and one that is
supplied once more. The helper `saysYet()` in `test/support/session.mjs` gives the data only to code that still takes them.
