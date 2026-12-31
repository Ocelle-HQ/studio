---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 602cf609565cd7ac5c2a79bfbf4fb6d7d1e05375
head: 0a1583c54968fecbf223d82dadc80c3efda57252
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:4130ed9a7edbbbc2942867f39dbd837bc13251040a087fd94412398f1f2eae38
---

# Phase 1 review, round 1

"Record" is `specs/029-constitution-kiblet-boundary/spec.md`; line numbers are those of the candidate.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | docs-hygiene | security | tooling/speckit/governance/classes.json:103-104 | The `lit` and `svelte` lenses ask that the page shows "every text of the item". The record defines the item of an entry without the parts that were left out (line 576), but asks for all texts of the entry, each with its project (lines 590-591). So the lenses ask for slightly less than the record. They equal the approved plan P2, MR-004 does not ask for these two points, and the lenses name the record, which is binding. | None in this phase. Whoever reviews the screens (#211, #214) applies the table of the record. |

Architect Andy's receipt has no blocking finding and no note.

## Contract fidelity

- **MR-001**: a script of this review built the expected record from the mission base (`18f46fa8`) and the two fenced edits of
  `spec.md`. It equals the record at the candidate byte for byte (SHA-256 `7623e0e5…`). 146 lines added, none removed.
- **MR-002**: the constitution has no difference from the mission base.
- **MR-003**: G8 pins the lens texts, G13 the digest of the extended record, G14 the digest from before the mission.
- **MR-004**: each lens is its base string, one space and the string of plan P2. All other values of `classes.json` are
  equal to the base. Each lens has every point that MR-004 lists for it. `rust-randy.md:45` and
  `architecture-review.md:54-55` point to the record and agree with it. See R1-01.
- **MR-005**: `bec5205a` changes only the guard and comes before `886cc61a`.
- **MR-006**: nothing under `crates/`, `apps/`, `packages/`, `contracts/` or `docs/` changed. Outside the feature folder and
  the triage record only the record, `classes.json` and the guard changed.
- **Tasks**: T001 to T005 are ticked and their work is present.
- **Security lens**: the older limits hold for the addition (line 548 and following). The new meanings of "item" are bound to
  their own actions, and a yes keeps its item, its full display and its fresh proof. The accepted risk names the four
  effects that the operator accepted, and keeps apart those that were not asked as a risk. This agrees with `approvals.md`.

### Quickstart step 3: the 14 cells (SC-001)

The dashboard cells are all decided by line 585 ("The dashboard is refused every action here"), T4 (line 162) and O2 (line 35).
All desktop cells also rest on T1 (line 159), T4 and D27 (line 562).

| # | Action | Host | Answer | Sentences that decide | Result |
|---|---|---|---|---|---|
| 1 | Corrections of a proposal don't belong together | desktop | allowed, press and confirm | line 589; T2; D16; D29; FR-025 | pass |
| 2 | same | dashboard | refused | line 585; T4 with O2 | pass |
| 3 | Corrections of an entry belong together | desktop | allowed, one press | line 590; T2; D28; FR-025 | pass |
| 4 | same | dashboard | refused | line 585; T4 with O2 | pass |
| 5 | Corrections of an entry do not belong together | desktop | allowed, one press, after the screen said that it is lasting | line 591; T2; D28; D29; FR-025 | pass |
| 6 | same | dashboard | refused | line 585; T4 with O2 | pass |
| 7 | Write a rule from joined corrections and approve it | desktop | allowed, as "Write a version and approve it", an act of its own | line 592; T2; D4, D17, D18, D24; FR-026 | pass |
| 8 | same | dashboard | refused | line 585; T4 with O2 | pass |
| 9 | A joined group needs no rule | desktop | allowed, press and confirm | line 593; T2; D16; FR-025 | pass |
| 10 | same | dashboard | refused | line 585; T4 with O2 | pass |
| 11 | Read corrections, approvals, scan findings and groups | desktop | allowed, no act for each item | lines 594 and 600; T1, T4 with D27 | pass |
| 12 | same | dashboard | refused | line 585; T4 with O2 | pass |
| 13 | Read the data of the map, search rules by words | desktop | allowed, no act for each item | line 595; T1, T4 with D27 | pass |
| 14 | same | dashboard | refused | line 585; T4 with O2 | pass |

### Quickstart step 4: the 18 examples (SC-002)

Each answer was derived from the constitution and the rules of the record, without the answer column, and then compared.

| # | Example | Answer | Follows from | Result |
|---|---|---|---|---|
| 1 | "Join all" answers three entries | refused | T2; D28: one press answers one entry | pass |
| 2 | Studio joins by itself, same texts | refused | T2; FR-025, first point: not Studio by itself | pass |
| 3 | The press that joins also approves a rule | refused | FR-026 | pass |
| 4 | One of three single corrections left out, then joined | allowed, names the two that stayed | D28; FR-025, second and third point | pass |
| 5 | One of two parts left out | no answer can be sent | FR-025, second point: at least two parts stay | pass |
| 6 | Group of three from A and one of B, B left out | no answer can be sent | Terms, "part": a whole group is one part; FR-025, second point | pass |
| 7 | Group of A, one each of B and C, C left out | allowed, names the three shown corrections of the group and that of B | FR-025, second and third point | pass |
| 8 | The same, with an unseen fourth correction in the group | only what was shown, or Kiblet refuses; else not connected | FR-025, third, sixth and last point | pass |
| 9 | Two of A and one of B, B left out | allowed | FR-025, second point: may be from the same project | pass |
| 10 | "Don't belong together" for a proposal from a decision record | refused | line 589: only for a proposal that comes from corrections; D27 | pass |
| 11 | "Needs no rule" after one press | refused | line 593: press and confirm; D16; FR-025 | pass |
| 12 | "Do not belong together" without the word that it is lasting | refused | D29; line 591 | pass |
| 13 | A third correction arrived and Studio knows it | nothing sent, new state shown | FR-025, fifth point | pass |
| 14 | The same, and Studio does not know it | names only the two shown; after a refusal the new state is shown | FR-025, third and sixth point | pass |
| 15 | Lost answer, and the entry is gone | nothing repeated, result unknown | FR-025, seventh point; D5 | pass |
| 16 | Set aside all reports of one key | refused | FR-024; D17 | pass |
| 17 | Text of a correction or words of a search in a log line | refused | FR-027 | pass |
| 18 | The dashboard shows the map | refused | line 585; T4 with O2 | pass |

## Test quality

- The red run fails on G8, G13 and G14 only, each with `ERR_ASSERTION` for the missing text; the other 11 checks of the guard
  pass. The guard file has not changed since the red commit.
- G8 and G13 were replaced by equally exact pins of the longer texts; G14 is new. No check was removed, skipped or loosened.
- All expected texts are literals. G14 fails when an edit is missing or doubled, so it cannot pass without the addition.
- Trials in a disposable clone, none committed. The guard failed for each of these: a changed word in the older text, edit 1
  removed, edit 1 doubled, the heading of edit 2 changed, the heading doubled, a line put in before the heading (G13 and G14);
  FR-026 weakened, a dashboard cell set to "allowed", a line added at the end, the last line break removed (G13); a clause
  taken out of `lit` and `svelte`, `rust-host` changed (G8); a changed sentence of principle II (G10). It passed for the
  unchanged candidate.

## Checks run

All on candidate `0a1583c54968fecbf223d82dadc80c3efda57252`, with Node v22.24.0 (the repository asks for 22.22.2).

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | pass; red commit and final tests on base: 3 of 2416 fail; head: 2416 of 2416 pass. The recorded result named `886cc61a`, so this review ran it again. A first attempt was stopped by a time limit of the review session and gave no result; the second one ran to its end. |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | ready, 0 blocking |
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | pass, 14 of 14 |
| `pnpm test:scripts` | pass, 1587 of 1587 |
| `npm run hygiene` | pass, in sync, 0 findings |
| Quickstart steps 1 to 7 | pass (results above) |
| `cargo fmt --check`, `cargo clippy` | not run: no Rust file changed. The cargo suite ran inside `tdd-check.sh`. |
| Kiblet's own issues and interface (K18 to K22) | not run: outside this phase; the record gives this check to #214 |

## Earlier findings

None: this is the first round.
