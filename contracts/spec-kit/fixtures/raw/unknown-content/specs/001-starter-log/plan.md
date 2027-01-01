# Implementation Plan: Sourdough Starter Log

**Branch**: `001-starter-log` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-starter-log/spec.md`

## Summary

A single-page web app, installed on the kitchen tablet, that keeps starters and feedings in the browser's IndexedDB.
The main screen lists the starters sorted by how overdue they are; one tap on a starter opens the feeding form, and a
second tap saves it. A service worker caches the app so that it runs without a network.

## Technical Context

**Language/Version**: TypeScript 5.9

**Primary Dependencies**: none at run time; Vite for the build

**Storage**: IndexedDB in the tablet's browser

**Testing**: Vitest with a fake IndexedDB

**Target Platform**: the kitchen tablet's browser (current Chrome)

**Project Type**: single-page web app, no server

**Performance Goals**: the list renders in under 100 ms with twenty starters

**Constraints**: works offline; large touch targets for floury hands

**Scale/Scope**: up to twenty starters, a few thousand feedings a year

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is still the unfilled template, so it sets no gates. Re-checked after Phase 1: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/001-starter-log/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── store.ts             # IndexedDB access
├── due.ts               # overdue sorting
├── ui/list.ts
├── ui/feed-form.ts
└── sw.ts                # service worker

tests/
├── store.test.ts
└── due.test.ts
```

**Structure Decision**: one front-end project; the app talks to no other system, so there is no `contracts/`
directory.

## Complexity Tracking

No violations to justify.
