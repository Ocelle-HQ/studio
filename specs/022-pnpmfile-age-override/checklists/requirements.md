# Specification Quality Checklist: Treat pnpmfile hooks as an age override

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-27
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- The feature is a hygiene rule, so file names, pnpm setting names and the rule's finding text are the subject matter,
  not implementation detail; they are named because the requirement is about them.
- D1 (never allow) and D2 (global/user pnpmfiles out of scope) are operator decisions, recorded in the spec.
- Spec check 2 fixes (2026-12-27): R14 covers `HOME` being set (SPEC-2-01); R13 covers a `.pnpmfile.` path that is
  written or otherwise mentioned in scanned text except after `rm` (SPEC-2-02, operator answer (a)). FR-003, US3
  scenarios 7 and 9 and SC-001 carry both, and each stays testable as hygiene output; today's scanned places hold
  neither form, so FR-011 holds.
- Phase 1 gate amendment (2026-12-27): the `rm` exemption of R13 is dropped (operator option 2, amending SPEC-2-02
  (a)), so any `.pnpmfile.` path in scanned text is a finding; R12 also covers options between `config` and `set`,
  the `pnpm c` alias and quoted option values (ARCH-004). FR-003, US3 scenario 9, SC-001, Edge Cases, Out of scope
  and Assumptions follow, each still testable as hygiene output; today's scanned places hold no `.pnpmfile.` path,
  so FR-011 holds.
- Analysis C3 amendment (2026-12-27, operator answer (a)): R11 covers `pnpmfile=` / `global-pnpmfile=` text in any
  spelling anywhere in the scanned places, not only an `.npmrc` key, and R12 covers `npm config set`; D2 and Out of
  scope cover a contributor's own machine, not CI steps. FR-003, US3 scenario 10 and SC-001 follow, each testable as
  hygiene output; today's scanned places hold neither form, so FR-011 holds.
- Analysis C4/C5 amendment (2026-12-28, per operator C4/C5 decision (b), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck): in the scanned places any mention of the word `pnpmfile` is a finding naming the
  matched token, except the ignore forms `ignore-pnpmfile`, `ignorePnpmfile`, `ignore_pnpmfile` and
  `--ignore-pnpmfile`; this one rule replaces the R6–R13 scanned-text form lists, and R13's `configDependencies` /
  bare `--config` forms, R14, FR-001 and FR-002 are unchanged. US3 scenarios 3, 4 and 11, Edge Cases, FR-003, FR-004,
  SC-001, SC-003, Out of scope and Assumptions follow, each testable as hygiene output; today's scanned places hold no
  `pnpmfile` mention outside comments, so FR-011 holds.
- Analysis C6/C7 amendment (2026-12-28, per operator C6/C7 decision (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck): workflow and action files are matched on their decoded YAML (every key and
  scalar value, escapes and escaped line breaks resolved, no YAML comments), with lines from the YAML parser, and a
  workflow or action file that is not valid YAML is a finding; a `#` inside a block or quoted scalar counts.
  `package.json` scripts and `.npmrc` files are unchanged. The three earlier mention-rule choices (case-sensitive
  exact ignore forms; separators around the word, not inside it; the token is the `[A-Za-z0-9._-]` run around the
  hit) and the implementer's extra cases are operator-confirmed. US3 scenarios 5 and 12, Edge Cases, FR-003, FR-005,
  FR-006, SC-001, SC-003, Out of scope and Assumptions follow, each testable as hygiene output; today's workflow and
  action files are valid YAML and their decoded text holds none of the forms, so FR-011 holds.
- Operator Q1/Q2 amendment (2026-12-28, per operator Q1 (a) / Q2 (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): only `*.yml` and `*.yaml` workflow and action files are decoded as
  YAML and can give the "is not YAML" finding; every other scanned file under `.github/actions/` keeps the raw-text
  scan (mention rule, R13, R14, age forms; comment rule per Q3 below). Shell-quoting obfuscation in static text
  (`--pnpm''file`, `$'\x70npmfile'`) is accepted residual risk in Out of scope, follow-up #153. US3 scenario 12 and a
  new scenario 13, Edge Cases, FR-003, FR-005, FR-006, SC-001, SC-003, Out of scope and Assumptions follow, each
  testable as hygiene output; every file under `.github/workflows/` and `.github/actions/` is `*.yml` today, so
  FR-011 holds.
- Operator Q3 amendment (2026-12-28, per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
  2026-12-28): in a non-YAML file under `.github/actions/` every line counts, with no `#` comment rule, so a shell
  comment naming `pnpmfile` there is a finding. US3 scenario 13, Edge Cases, FR-005, SC-001 and SC-003 follow, each
  testable as hygiene output; no such file is tracked today, so FR-011 holds.
- Analysis U1/U2/I3 fold-in (2026-12-28, per operator U1 (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): GitHub expressions (`--pnpm${{ '' }}file`, `H${{ '' }}OME=`), text
  worked out at run time, and a shell line continuation inside a word (`--pnpm\` then `file` on the next line) are
  accepted residual risk in Out of scope, follow-up #153; FR-003 names `.github/workflows/*.yml` / `*.yaml`, the
  files scanned there since spec 003. Edge Cases, FR-003 and Out of scope follow; no requirement gains a test, and
  FR-011 holds.
