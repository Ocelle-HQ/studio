# Implementation Plan: How Studio may write to Kiblet and where the password is typed

**Branch**: `claude/kiblet-rules-boundary` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: `specs/029-constitution-kiblet-boundary/spec.md` (approved 2026-12-30, `approvals.md`), triage
`triage/029-kiblet-rules-boundary.md`, scope amendment for #130 (`approvals.md`). The operator's decisions D1 to D23 and
the settled text (D15) are in the spec.

## Summary

One phase, governance text and its guard, no product code:

1. **Constitution** (`.specify/memory/constitution.md`): the settled text goes into principle II, with the two
   surrounding edits (D15) and version 1.2.0 (D13). The orchestrator commits it (FR-017).
2. **Derived guidance**: the `rust-host` lens in `classes.json`, one bullet in `.claude/agents/rust-randy.md` and one
   table row in `tooling/speckit/architecture-review.md` say the same as the constitution (FR-016).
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

**Scale/Scope**: about eight lines of constitution, three derived texts, one test file.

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

**Lens** (`lenses["rust-host"]`): the present string, one space, then exactly:

```text
Principle II Kiblet rule, binding with the decision record in specs/029-constitution-kiblet-boundary/spec.md: in the Studio app only the Kiblet adapter in studio-core talks to Kiblet, only through its published owner interface, only for the actions in the record's table, directly and only over HTTPS with a checked certificate, never through a web proxy or a redirect; the dashboard does not use the adapter; every write needs an explicit act of the person for exactly that one item and is never repeated by itself; the password is typed only in a desktop-host window without a webview; the password and the sign-in secret stay in memory and never reach a webview, an event or command payload, a log, a fixture, a file, an address, a process argument or an environment variable.
```

**Profile** (`.claude/agents/rust-randy.md`, "Host boundaries", inside the stack section, after the bullet about the
Tauri webview), one bullet:

```text
- Kiblet: only the Kiblet adapter in `studio-core` talks to it, within the limits of constitution II and the decision
  record in `specs/029-constitution-kiblet-boundary/spec.md`. Test the refusals too: a write without an act of the
  person, a write for several items, a failed certificate check, a redirect, and a secret in an event, log or file.
```

**Architecture review** (`tooling/speckit/architecture-review.md`, "Studio's architectural units"): the row `crates/`
gets, at the end of its boundary rule: "Only the Kiblet adapter in `studio-core` talks to Kiblet; the dashboard does not
use it." Its governing source becomes "Constitution II, III; `specs/029-constitution-kiblet-boundary/spec.md`".

### P3. Guard test

The existing file is extended. Expected texts are literals in the test, never read from the spec at run time.

| # | Assertion | Red at base | Covers |
|---|---|---|---|
| G1 to G5, G9 | as today | no | FR-001, FR-016 |
| G6 | "What this replaces" has the new parenthesis and not the old one | yes | FR-016 |
| G7 | Last Amended is a date no earlier than 2026-12-30, and the version is at least 1.2.0 | yes | D13 |
| G8 | the lens is exactly the string of P2 | yes | FR-016, FR-022 |
| G10 | the whole body of principle II, white space collapsed, equals one literal: the present sentences with the settled text at its place | yes | FR-001, FR-021, SC-003, SC-004 |
| G11 | the comparison of G10 fails for three trial texts made in memory from the literal: one sentence added, one removed, one changed | no | SC-006 |
| G12 | `rust-randy.md` holds the bullet of P2, and the row of `architecture-review.md` holds its sentence | yes | FR-016 |
| G13 | the SHA-256 of the decision record `spec.md` equals a literal, so that an edit of the record needs an edit of the guard in the same change | no | FR-023 |

G10 and G11 use the same function, so G11 tests the real comparison. G1 to G4 stay: they name the sentence that broke.
The message of G10 and G13 says that the text changes only in a governance-security pull request with the operator's
approval.

G13 pins the record as it is when the red commit is made. After that commit `spec.md` changes only with the guard.

### P4. Spec notes of check 3

The squad fix puts these into `spec.md`. The operator confirmed a, b and c on 2026-12-30.

| | Note | Text to add |
|---|---|---|
| a | SPEC-3-02 | A chosen certificate stays with its address, also after a disconnect, a change of address and a restart. A file that is replaced on disk does not count until the person chooses it again. |
| b | SPEC-3-03 | A server error of Kiblet (500 or 503) counts as a lost answer, for a write and for a disconnect. |
| c | SPEC-3-06 | A fresh proof is asked for only when a yes needs it, so the password window then always shows the item. |
| d | SPEC-3-01 | "Exactly the name" refuses a wildcard certificate; name this cost. |
| e | SPEC-3-04 | FR-023 covers the whole record, also Terms and the settled text. |
| f | SPEC-3-05 | The password window shows every field of the content, for a stored and for a written version. |
| g | SPEC-3-07 | The refused parts of an address are the user name, the password, the query and the fragment. |

### P5. What this does not do

No check reads product code: there is no Kiblet code yet. #189 and #191 bring their own tests for the limits, and the
lens makes their reviews look for them. The issue texts of #188 and #191 still speak of secure storage (D6); changing
them is GitHub state and is left to the operator.

## Project Structure

```text
specs/029-constitution-kiblet-boundary/   # decision record, plan, research, data-model, quickstart, tasks, reviews
.specify/memory/constitution.md           # P1, orchestrator only
tooling/speckit/governance/classes.json   # P2, lenses.rust-host
.claude/agents/rust-randy.md              # P2, stack section
tooling/speckit/architecture-review.md    # P2, one row
tooling/speckit/test/constitution-ii.test.mjs  # P3
```

No `contracts/`: the change has no external interface. No change in `package.json`: the guard is already in
`test:scripts`.

## Phasing

One phase, run by hand by the orchestrator as in mission 021, because the implementer may not write the constitution and
the guard cannot be green without it:

1. Red (implementer, `red.sh`): only the guard file. It fails on G6, G7, G8, G10 and G12.
2. Green (implementer): the three texts of P2. The guard then fails on G6, G7 and G10 only; the implementer reports that
   and stops. `tasks.md` records this as the approved deviation from "All tests must pass".
3. Green (orchestrator): the edit of P1, committed alone.
4. `tdd-check.sh 1`, the architecture receipt and the phase review, with the constitution commit inside `base..HEAD`.

The derived texts and the constitution land in one pull request, so `main` never has one without the other.

## Complexity Tracking

None.
