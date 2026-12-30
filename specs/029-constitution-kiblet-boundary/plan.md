# Implementation Plan: How Studio may write to Kiblet and where the password is typed

**Branch**: `claude/kiblet-rules-boundary` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: `specs/029-constitution-kiblet-boundary/spec.md` (approved 2026-12-30, `approvals.md`), triage
`triage/029-kiblet-rules-boundary.md`, scope amendment for #130 (`approvals.md`). The operator's decisions D1 to D26 and
the settled text (D15) are in the spec. D24 to D26 were decided in squad round 1.

## Summary

One phase, governance text and its guard, no product code:

1. **Constitution** (`.specify/memory/constitution.md`): the settled text goes into principle II, with the two
   surrounding edits (D15) and version 1.2.0 (D13). The orchestrator commits it (FR-017).
2. **Derived guidance**, six texts in three files: the `rust-host`, `lit` and `svelte` lenses in `classes.json`, one
   bullet in `.claude/agents/rust-randy.md` and two table rows in `tooling/speckit/architecture-review.md`. They say the
   same as the constitution (FR-016).
3. **Guard** (`tooling/speckit/test/constitution-ii.test.mjs`), written first: it pins the full text of principle II
   (#130, FR-021), the surrounding edits, the derived guidance and the decision record (FR-023).
4. **Decision record**: `spec.md` itself. T4 makes it binding, so it is part of what lands.

## Technical Context

**Language/Version**: Markdown, JSON, and a Node.js ESM test on the repository's pinned Node.

**Primary Dependencies**: none new; `node:test`, `node:assert/strict`, `node:fs`, `node:crypto`.

**Storage**: N/A. **Performance Goals**: N/A.

**Testing**: `node --test tooling/speckit/test/constitution-ii.test.mjs` (already in `test:scripts`), then
`pnpm test:scripts` and `npm run hygiene`.

**Target Platform**: CI (`test:scripts`, hygiene) and local runs.

**Project Type**: governance text and flow tooling.

**Constraints**: the constitution text is the operator's, verbatim; only the orchestrator commits it; no other principle
changes; the shared contract block of the implementer profiles stays the same in every profile (`sync-check.mjs`).

**Scale/Scope**: about eight lines of constitution, six derived texts in three files, one test file.

## Constitution Check

*GATE: must pass before research; checked again after design.*

| Principle | Check | Result |
|---|---|---|
| I | Text untouched, pinned by G5. Screens still send intents only. | Pass |
| II | The subject. No existing sentence changes (FR-001, G1 to G4, G10); the settled text is added. | Pass (amended here) |
| III | No contract, type or fixture changes. | Pass |
| IV, V | No UI here. How they read for the password window is D12, recorded in the spec for #191. | Pass |
| VII | No secret, private path or operator id in the new text; hygiene on every commit. | Pass |
| VIII | The guard alone is the red commit. The implementer stops with the guard red on the constitution checks only; this is the deviation that mission 021 used (Phasing). | Pass |
| IX | Spec check, squad, analysis, architecture and phase reviews, landing review; the wording is the operator's; the operator merges. | Pass |
| X | Every commit signed off, conventional subject. | Pass |
| Governance | A pull request labelled governance-security with the operator's approval. | Pass |

After design: unchanged. No new dependency, script entry or surface.

## Design

### P1. Constitution edit (orchestrator)

1. Principle II: the settled text (spec, "Settled text"), wrapped like the file, directly after "and credentials never
   reach a webview." and before "A change that moves a responsibility".
2. "What this replaces": "(II, VII; II now also allows the Spec Kit reader)" becomes "(II, VII; II now also allows the
   Spec Kit reader and sets the limits for Kiblet)".
3. Version line: `**Version**: 1.2.0`, Last Amended set to the date of the commit. "Ratified" stays as it is.

Commit: `docs(constitution): add the limits for Kiblet to principle II (#188)`, alone.

If #107 lands first, its text stays and this text is placed by the same rule; the full pin of G10 then covers both.

### P2. Derived guidance (implementer)

**Lenses** (`lenses` in `classes.json`): each lens keeps its present string and gets, after one space, the string below,
exactly as it stands here.

`rust-host`:

```text
Principle II Kiblet rule, binding with the decision record in specs/029-constitution-kiblet-boundary/spec.md: in the Studio app only the Kiblet adapter in studio-core talks to Kiblet, only through its published owner interface, only for the actions in the record's table, directly and only over HTTPS with a checked certificate, never through a web proxy or a redirect; the dashboard does not use the adapter; every write needs an explicit act of the person for exactly that one item and is never repeated by itself; only after a refusal because a sign-in or a fresh proof was missing may the same act send it again, directly after the password; the password is typed only in a desktop-host window without a webview and is forgotten directly after the request that needs it (or after the sign-in and the fresh proof that directly follows it); the sign-in secret, also an ended one, is kept only in memory, never in the secure storage of the operating system; neither ever reaches a webview, an event or command payload, a log, a fixture, a diagnostic report, a file, an address, a process argument or an environment variable.
```

`lit` and `svelte`, the same string in both:

```text
Principle II Kiblet rule (specs/029-constitution-kiblet-boundary/spec.md): in the Studio app an intent that changes a rule or a question comes only from a press of the person for exactly that one item, with a confirmation for reject, stop and leave out, never from a timer, a start-up, a default or a loop; before every yes the page shows every field of the item in full with hidden characters marked; the page has no password field and no choice of a certificate file.
```

The press and the confirmation are built in `packages/mission-ui` and `packages/mission-shell`. A phase that touches
only these gets the `lit` or the `svelte` lens and not `rust-host`.

**Profile** (`.claude/agents/rust-randy.md`, "Host boundaries", inside the stack section, after the bullet about the
Tauri webview), one bullet:

```text
- Kiblet: in the Studio app, only the Kiblet adapter in `studio-core` talks to it, within the limits of constitution II
  and the decision record in `specs/029-constitution-kiblet-boundary/spec.md`. Test the refusals too: a write without an
  act of the person, a write for several items, a failed certificate check, a redirect, and a secret in an event, log or
  file.
```

**Architecture review** (`tooling/speckit/architecture-review.md`, "Studio's architectural units"), two rows. Each
sentence goes to the end of the boundary rule of its row:

- Row `crates/`: "In the Studio app, only the Kiblet adapter in `studio-core` talks to Kiblet; the dashboard does not
  use it." The governing source becomes "Constitution II, III; `specs/029-constitution-kiblet-boundary/spec.md`".
- Row `apps/desktop` and `apps/dashboard` (the hosts): "The Kiblet password is typed only in a desktop-host window
  without a webview; the dashboard does not use the Kiblet adapter." The governing source becomes "Constitution II;
  `specs/029-constitution-kiblet-boundary/spec.md`".

### P3. Guard test

The existing file is extended. Expected texts are literals in the test, never read from the spec at run time. G13 reads
the spec of this mission only to compute its digest.

| # | Assertion | Red at base | Covers |
|---|---|---|---|
| G1 to G5, G9 | as today | no | FR-001, FR-016 |
| G6 | "What this replaces" has the new parenthesis and not the old one | yes | FR-016 |
| G7 | Last Amended is a date no earlier than 2026-12-30, and the version is at least 1.2.0 | yes | D13 |
| G8 | the `rust-host`, `lit` and `svelte` lenses are each exactly the present string plus the string of P2 | yes | FR-016, FR-022 |
| G10 | the whole body of principle II, white space collapsed, equals one literal: the present sentences with the settled text at its place | yes | FR-001, FR-021, SC-003, SC-004 |
| G11 | the comparison of G10 fails for three trial texts made in memory from the literal: one sentence added, one removed, one changed | no | SC-006 |
| G12 | `rust-randy.md` holds the bullet of P2, and the `crates/` row and the hosts row of `architecture-review.md` each hold their own sentence and source of P2 | yes | FR-016 |
| G13 | the SHA-256 of the decision record `spec.md` equals a literal, so that an edit of the record needs an edit of the guard in the same change | no | FR-023 |

G10 and G11 use the same function, so G11 tests the real comparison. G1 to G4 stay: they name the sentence that broke.
The message of G10 and G13 says that the text changes only in a governance-security pull request with the operator's
approval.

G13 pins the record as it is when the red commit is made. After that commit `spec.md` changes only with the guard.

The red commit also corrects the words of the file, because its references mean mission 021:

- The header names both missions and says that expected texts are literals and that G13 reads the spec of 029 only for
  its digest.
- Names and messages say "021 D7", "021 D8" and "029 plan P2" instead of "D7", "D8" and "plan.md P2".
- The name of G7 has the new date and version.

No assertion of G1 to G5 or G9 changes.

### P4. Spec notes of check 3

Applied to `spec.md` by the fixes of squad round 1, before G13 pins the record. Nothing is left to add.

| | Note | Applied in |
|---|---|---|
| a | SPEC-3-02 (confirmed by the operator) | FR-013, with the case of a stored choice that cannot be read; edge cases |
| b | SPEC-3-03 (confirmed by the operator) | FR-006 and FR-011, for every lost answer; edge cases |
| c | SPEC-3-06 (confirmed by the operator) | FR-006; "Actions and hosts", "Give the password again" |
| d | SPEC-3-01 | D25; Terms, "Checked certificate"; FR-013; edge case |
| e | SPEC-3-04 | FR-023; Key Entities, "Decision record" |
| f | SPEC-3-05 | D24; K17; the `lit` and `svelte` string of P2; FR-005 and FR-009; "Actions and hosts"; User Story 2, scenario 5 |
| g | SPEC-3-07 | D26; FR-013; edge cases |
| | Status line | "Approved (2026-12-30, `approvals.md`)" |

### P5. What this does not do

No check reads product code: there is no Kiblet code yet. #189 and #191 bring their own tests for the limits, and the
`rust-host`, `lit` and `svelte` lenses make their reviews look for them.

`README.md:344` says "Studio core talks to `127.0.0.1` only". That is true until the adapter exists. The change that
adds the adapter (#189 or #191) limits the sentence to the Mission Status service. This mission does not change the
README.

The issue texts of #188 and #191 still speak of secure storage (D6); changing them is GitHub state and is left to the
operator.

## Project Structure

```text
specs/029-constitution-kiblet-boundary/   # decision record, plan, research, data-model, quickstart, tasks, reviews
.specify/memory/constitution.md           # P1, orchestrator only
tooling/speckit/governance/classes.json   # P2, lenses rust-host, lit and svelte
.claude/agents/rust-randy.md              # P2, stack section
tooling/speckit/architecture-review.md    # P2, two rows
tooling/speckit/test/constitution-ii.test.mjs  # P3
```

No `contracts/`: the change has no external interface. No change in `package.json`: the guard is already in
`test:scripts`.

## Phasing

One phase, run by hand by the orchestrator as in mission 021, because the implementer may not write the constitution and
the guard cannot be green without it:

1. Red (implementer, `red.sh`): only the guard file. It fails on G6, G7, G8, G10 and G12.
2. Green (implementer): the six texts of P2. The guard then fails on G6, G7 and G10 only; the implementer reports that
   and stops. `tasks.md` records this as the approved deviation from "All tests must pass".
3. Green (orchestrator): the edit of P1, committed alone.
4. `tdd-check.sh 1`, the architecture receipt and the phase review, with the constitution commit inside `base..HEAD`.

The derived texts and the constitution land in one pull request, so `main` never has one without the other.

## Complexity Tracking

None.
