# Implementation Plan: Hygiene exception for the operator id in flow records

**Branch**: `claude/op-hygiene-operator-id` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-hygiene-operator-id-exception/spec.md` (approved 2026-12-21),
triage `triage/011-hygiene-operator-id-exception.md`.

As in the spec, **the id** is the string `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs` matches as the former
private organisation. No artifact, source, test, plant or doc of this change spells it out (FR-007, SC-004).

## Summary

The `private-repo-ref` rule stops reporting a line in an allowed markdown flow record when every `PRIVATE_OWNER`
match on that line is a bare occurrence. The decision is made by the file path (three anchored patterns) and by the
characters around each match (reference forms), never by a line-text allow pattern. The repository-name matchers and
every other rule are untouched. The exception is exported as a frozen, separately listed rule exception that
`--list-allowed` prints next to the existing path allow-list entry. Three gate-proof plants and a unit-test suite
written first prove both sides: the allowance where it applies, and the finding everywhere else.

## Technical Context

**Language/Version**: Node.js ESM (`.mjs`), the version the repository pins (`.nvmrc` / `engines`); no new runtime.

**Primary Dependencies**: none new. `node:test`, `node:assert/strict` for tests; the existing hygiene scanner
(`scripts/check-hygiene.mjs`) and pure rules (`scripts/hygiene/rules.mjs`); the gate-proof harness
(`scripts/gate-proof/lib.mjs`) and `gates/plants/hygiene/plant.json`.

**Storage**: N/A (files in the repository).

**Testing**: `pnpm test:scripts` (`node --test scripts/hygiene …`, so a new `scripts/hygiene/*.test.mjs` is picked
up with no `package.json` change); `pnpm hygiene`; `node scripts/gate-proof.mjs local --only hygiene`.

**Target Platform**: the CI hygiene gate and local runs (Linux, macOS).

**Project Type**: repository tooling (a lint-style gate).

**Performance Goals**: no measurable change in the hygiene run: three anchored path regexes per file and one extra
global match per line only on lines that already match `PRIVATE_OWNER`.

**Constraints**: no literal id in any non-record file (FR-007); `PRIVATE_OWNER` stays the single source of the id;
fail closed (a path or a form not explicitly allowed stays a finding); no scanner or `symlink` rule change (FR-014);
no flow-script change (FR-013).

**Scale/Scope**: one rule in one file, one listing line in the CLI, one new test file, small edits to two existing
tests, three plants, one docs section.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| VII Public-repository hygiene | The gate keeps rejecting the id everywhere outside markdown flow records and in every reference form, records included. Nothing else is relaxed. The id is never spelled out in source, tests, plants or docs. | Pass (an exception, recorded below) |
| VIII Test-first, evidence | Phase 1 starts with a red commit holding only the new and changed tests (FR-012); the operator decisions keep the operator's id, which is what this change makes possible. | Pass |
| IX Independent review | Class governance-security: spec check, five-lens squad, analysis, review with the security, ci-perf and docs-hygiene lenses, landing review. | Pass |
| X Signed-off commits | Every commit `-s`, conventional subject. | Pass |
| Governance: exceptions | Scope (FR-002, FR-004), rationale (VII vs VIII) and sunset (FR-011) are recorded in `docs/hygiene.md`, in the exception's `reason`, and in the PR description; the operator approved the scope at triage and spec. | Pass |

Re-check after design: unchanged; the design adds no dependency, no new surface beyond the listing line, and no
relaxation beyond FR-001.

## Design

### D1. Where the exception lives (research R1)

A new frozen export in `scripts/hygiene/rules.mjs`, separate from `ALLOW_LIST`:

```text
RULE_EXCEPTIONS = frozen [ frozen {
  rule: 'private-repo-ref',
  filePatterns: frozen [ three anchored RegExps of FR-002 ],
  scope: 'bare organisation-name matches only; reference forms stay findings',
  reason: '<rationale + sunset, no id>',
} ]
```

`ALLOW_LIST` keeps exactly its one path-rule entry, so `isAllowed`, `stripAllowed` and the test "the allow-list holds
only the vendored README example" are untouched. `--list-allowed` prints the `ALLOW_LIST` lines first (unchanged
format), then one line per rule exception:
`<rule>  <filePatterns sources joined by ' | '>  <scope>  (<reason>)`.

### D2. The rule change (research R2, R3)

In `publicRepoLineFindings(file, n, lineText, repoMatchers)`:

```text
ownerHit = PRIVATE_OWNER.test(lineText)
           && !(isOperatorRecord(file) && onlyBareOwner(lineText))
if (ownerHit || repoMatchers.some(...)) → finding (unchanged message)
```

- `isOperatorRecord(file)`: `RULE_EXCEPTIONS[0].filePatterns.some((re) => re.test(file))`. `file` is the
  repository-relative, forward-slash path the scanner already passes to every path-scoped rule (`git ls-files`
  output; confirmed in R3), so `./x`, backslashes or case variants never match.
- `onlyBareOwner(lineText)`: iterate a global, case-insensitive copy built from `PRIVATE_OWNER.source` (no second
  copy of the id), and return false if any match is in a reference form. Reference forms (FR-004 plus the two the
  spec check suggested, SPEC-1-05):
  - next char is `/`;
  - previous char is `/` or `\`;
  - next char is `.` and the one after it is an ASCII letter or digit;
  - next char is `:` and the one after it is an ASCII letter or digit (a GitHub `owner:branch` label).
  A `:` before the match (`human:<id>`) and a `:` followed by a space or line end (`<id>: x`) are bare.
- `@<id>/…` is never matched by `PRIVATE_OWNER` (its look-behind excludes `@`), so it never reaches the reference
  check and stays a non-finding in records and elsewhere (pinning test T-AT below). The look-behind is not changed.

### D3. Tests (written first; Phase 1 red commit)

New file `scripts/hygiene/operator-id.test.mjs` (picked up by `node --test scripts/hygiene`). The id is assembled
from fragments exactly as `public-repo.test.mjs` does; test titles avoid bracketed rule ids.

- **T-ALLOW** (US1, SC-001): the bare id is no finding in `triage/011-x.md` (frontmatter `decided_by: "human:<id>"`,
  prose), `specs/011-x/approvals.md` and `ops/002-y/approvals.md` (Operator and Note cells), `specs/011-x/spec.md`,
  `specs/011-x/plan.md`, `ops/002-y/op.md`, `specs/011-x/reviews/phase-1/round-1.md`,
  `specs/011-x/reviews/phase-1/round-1-fixes.md`, `specs/011-x/reviews/phase-1/operator-accepted.md`,
  `specs/011-x/reviews/squad/round-1/refute.md`, `specs/011-x/reviews/spec/check-1.md`,
  `specs/011-x/checklists/requirements.md`; in upper, lower and mixed case; the same text with CRLF.
- **T-PATH** (US2, SC-002): every path in US2 scenarios 1-4 yields `private-repo-ref` for the bare id, including
  `specs/011-x/contracts/x.md`, `ops/002-y/plants/x.md`, `specs/011-x/fixtures/a.md`, the `.json`, `.yaml`, `.mjs`,
  `.sh`, `.txt`, `base.sha` files, the READMEs, `triage/notes.md`, `triage/sub/001-x.md`, `specs/x.md` and the
  near-miss paths (`Specs/…`, `….MD`, `xspecs/…`, `docs/specs/…`, `specs/1-x/…`, `specs/001_X/…`,
  `triage/011-x.markdown`, `./specs/011-x/spec.md`).
- **T-REF** (US3, SC-002): in an allowed record, each reference form is a finding: `<id>/<name>`, `github.com/<id>`,
  `https://github.com/<id>/x`, `git@github.com:<id>/x`, `<id>.github.io`, `<id>:main`, `\<id>`; also on a line that
  starts with a bare `human:<id>` Operator cell and has `<id>/<name>` in the Note cell; a line with one bare and one
  reference match.
- **T-OTHER** (US3 sc. 3-4, FR-005, FR-006): in an allowed record, a built-in former repository name and an
  `HYGIENE_PRIVATE_REPOS` name are findings; a line with a bare id plus a private host, a credential shape or a sandbox
  path keeps that rule's finding.
- **T-AT** (pinning, operator request): `@<id>/name` (and `'@<id-lower>/mission-ui'`) is no `private-repo-ref`
  finding in `specs/011-x/plan.md` and in `docs/x.md` and `packages/x/a.ts`.
- **T-LINK** (FR-014): `checkSymlinks([{ path: 'specs/011-x/spec.md', target: '../../docs/x.md', real: 'docs/x.md' }], tracked)`
  and the same for `triage/011-x.md` and `ops/002-y/approvals.md` each return one `symlink` finding.
- **T-LIST** (FR-008): `RULE_EXCEPTIONS` is frozen (array, entries and pattern arrays), has exactly one entry for
  `private-repo-ref` with three patterns, and neither its `JSON.stringify` (patterns as sources) nor the
  `--list-allowed` output matches `PRIVATE_OWNER`.
- **T-PLANT-CONTROL** (US4 sc. 3, FR-009): the plant (b) path `ops/999-plant-hygiene/approvals.md` with only the bare
  `human:<id>` row yields no `private-repo-ref`; with the plant's Note text it yields one.

Existing tests changed (FR-008, SC-005), in the same red commit:

- `scripts/hygiene/hygiene.test.mjs` "--list-allowed prints the one entry…": expect two lines; the first unchanged,
  the second starting `private-repo-ref ` and naming `triage/` and `(specs|ops)/`. Retitled accordingly.
- `scripts/hygiene/hygiene.test.mjs` plant descriptor test: three new `expectFailPattern` values appended at the end
  of the list (D4), so `plants[14]`, `plants.slice(7, 14)`, `plants.slice(15, 17)` and `plants[17]` keep their
  meaning; add an assertion that each new plant's generator creates its directory and writes exactly its target.
- `ALLOW_LIST.length === 1` (`hygiene.test.mjs` "the allow-list holds only the vendored README example") is **not**
  changed, because the exception is not in `ALLOW_LIST` (D1).

Red state: T-ALLOW, T-LIST, T-PLANT-CONTROL and the two edited existing tests fail before D1/D2 (the rest pass and
pin today's behaviour). `tdd-check.sh` records it.

### D4. Plants (research R4)

Appended to `gates/plants/hygiene/plant.json`, same `gate` and `ciCommand` as the other hygiene plants, each a
`generator` that assembles the id from fragments at run time and writes one new untracked file:

| # | target | content | expectFailPattern |
|---|---|---|---|
| a | `plant-hygiene-operator-id.txt` | `operator <id>` (bare) | `[private-repo-ref] plant-hygiene-operator-id.txt` |
| b | `ops/999-plant-hygiene/approvals.md` | approvals header + a row with Operator `human:<id>` and Note `moved to <id>/x` | `[private-repo-ref] ops/999-plant-hygiene/approvals.md` |
| c | `ops/999-plant-hygiene/contracts/x.md` | `operator <id>` (bare) | `[private-repo-ref] ops/999-plant-hygiene/contracts/x.md` |

Number `999`: three digits (FR-002), unused by any op or spec, and far from the sequence the flow assigns. Generators
for (b) and (c) call `mkdirSync(dirname(target), { recursive: true })` before `writeFileSync('<target>', …)`.
`restorePlant` removes the untracked file; the empty `ops/999-plant-hygiene/` (and `contracts/`) directory stays,
which `git status --porcelain` does not report, so the leg's clean-after check holds. The harness is not changed
(SPEC-2-03): an empty directory is invisible to git and to the scanner, and changing `restorePlant` would widen the
change into the gate-proof harness. The quickstart notes the leftover directory for local runs.

### D5. Docs

`docs/hygiene.md`:

- rule table, `private-repo-ref` row, "passes" column: add "the bare organisation name in markdown flow records
  (`triage/NNN-*.md`; `*.md` at the top of `specs|ops/NNN-*/` and under its `reviews/` and `checklists/`); reference
  forms (`name/…`, `…/name`, `name.host`, `name:ref`, `\name`) never pass".
- allow-list policy: "The allow-list has one entry" becomes "one path entry and one rule exception"; a new paragraph
  states the exact path rule, the reference-form rule, the rationale (VIII records operator decisions with the
  operator's id, which equals the former organisation name; VII is kept by confining the allowance to markdown
  records and to bare occurrences), the sunset (FR-011), the symlink note (committed links fail the `symlink` rule;
  an untracked link at a record path is a local-only gap), and that `--list-allowed` prints it.
- plants paragraph: the three new plants.

The PR description repeats scope, rationale and sunset (filled by `/ocelle-land`).

## Project Structure

### Documentation (this feature)

```text
specs/011-hygiene-operator-id-exception/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── checklists/requirements.md
├── reviews/             # spec checks, squad rounds, phase reviews
└── tasks.md             # /speckit-tasks
```

No `contracts/`: the change has no external interface beyond the `--list-allowed` line, specified in D1.

### Source Code (repository root)

```text
scripts/hygiene/rules.mjs              # RULE_EXCEPTIONS, isOperatorRecord, onlyBareOwner, publicRepoLineFindings
scripts/check-hygiene.mjs              # --list-allowed prints RULE_EXCEPTIONS too
scripts/hygiene/operator-id.test.mjs   # new (red first)
scripts/hygiene/hygiene.test.mjs       # --list-allowed count, plant descriptor list
gates/plants/hygiene/plant.json        # three plants
docs/hygiene.md                        # rule table, allow-list policy, plants
```

**Structure Decision**: one phase. The change is one rule with its tests, listing, plants and docs; splitting it would
leave a phase whose tests cannot go green alone.

## Complexity Tracking

No constitution violation to justify. The exception itself is recorded under Governance (D5).
