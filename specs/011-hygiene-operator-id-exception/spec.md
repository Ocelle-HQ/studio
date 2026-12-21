# Feature Specification: Hygiene exception for the operator id in flow records

**Feature Branch**: `claude/op-hygiene-operator-id`

**Created**: 2026-12-21

**Status**: Draft

**Input**: Triage 011 (`triage/011-hygiene-operator-id-exception.md`, approved). Operator answer "Allow in flow
records" (2026-12-21), relayed by the orchestrator; no GitHub issue. Operator fork decisions at triage: closed
subfolder allowlist, markdown only; JSON review evidence excluded; the exception is listed by `--list-allowed`; it ends
when the organisation pattern no longer matches the operator id. The feature directory number equals the triage number
(011). Operator scope amendment 1 (2026-12-21, relayed by the orchestrator, after squad round 1): the governance
approvals files `docs/governance/*-approvals.md` are allowed too (see Background).

Throughout this spec, **the id** means the string the `private-repo-ref` rule matches as the former private
organisation (`PRIVATE_OWNER` in `scripts/hygiene/rules.mjs`). It is also the operator's GitHub id. This spec, the
tests and the plants never spell it out.

## Background

The flow records operator decisions with the operator's id (constitution VIII): `decided_by` in triage records,
`accountable` in `op.md`, the Operator column of `approvals.md`, `accepted_by` in `operator-accepted.md`, the
`reviewer` of an operator review round, and orchestrator notes that quote the operator. The hygiene gate (constitution
VII) rejects the id everywhere, so every lane that records an operator decision fails the gate. The operator refused
to change the id and chose to allow it in the flow's markdown records, so that no reviewed evidence is ever rewritten,
while keeping it out of everything else and out of any organisation or repository reference.

**Operator scope amendment 1** (2026-12-21, given by the operator and relayed by the orchestrator): the bare id is also
allowed in `docs/governance/*-approvals.md`, the gate-row files of mission #52's scorecard (the first one is
`docs/governance/scorecard-approvals.md`). Only markdown files that match exactly this one glob qualify: one path
segment directly under `docs/governance/`, a lower-case name ending in `-approvals.md` (FR-002 gives the exact
pattern). The same fail-closed bare-match rule (FR-004) and the same repository-scan-only restriction (no `--record`,
no `--scan-dir`, no built output) apply. `docs/governance/` does not exist on `main` yet; this change creates no file
there. Nothing else is relaxed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Recorded operator decisions pass the hygiene gate (Priority: P1)

A lane records operator decisions (triage approval, gate approvals with notes, accepted reviews). The records carry the
bare id. The hygiene gate passes on those records without anyone rewriting them.

**Why this priority**: This is the blocker: today every lane that records a decision is red.

**Independent Test**: Scan record files under allowed paths that carry the bare id in every position the flow writes
(frontmatter, approvals rows including the Note column, fixes, review rounds, spec checks, checklists, spec prose,
`operator-accepted.md`, governance approvals rows); the scan reports no `private-repo-ref` finding.

**Acceptance Scenarios**:

1. **Given** `triage/011-x.md` with `decided_by: "human:<id>"` in its frontmatter and the id in its prose, **When** the
   hygiene scan runs, **Then** neither line is a `private-repo-ref` finding.
2. **Given** `specs/001-x/approvals.md` and `ops/002-y/approvals.md` with the id in the Operator column and in the Note
   column, **When** the scan runs, **Then** no `private-repo-ref` finding is reported.
3. **Given** the id in `specs/001-x/spec.md`, `ops/002-y/op.md`, `specs/001-x/reviews/phase-1/round-1.md`,
   `specs/001-x/reviews/phase-1/operator-accepted.md`, `specs/001-x/reviews/squad/round-1/refute.md` and
   `specs/001-x/checklists/requirements.md`, **When** the scan runs, **Then** none is a finding.
4. **Given** any of the above with CRLF line endings, **When** the scan runs, **Then** the result is the same.
5. **Given** `docs/governance/scorecard-approvals.md` with a gate row whose Operator cell is `human:<id>` and with the
   id in its Note cell (operator scope amendment 1), **When** the scan runs, **Then** no `private-repo-ref` finding is
   reported.

---

### User Story 2 - The id stays out of everything that is not a flow record (Priority: P1)

A contributor or agent writes the id into code, scripts, docs, config, a contract, a fixture, JSON evidence or a
README. The hygiene gate still fails, exactly as today.

**Why this priority**: The exception must not widen the gate beyond the operator's decision; this is the security
half of the change.

**Independent Test**: Scan the bare id in each excluded path; every one is a `private-repo-ref` finding.

**Acceptance Scenarios**:

1. **Given** the bare id in `README.md`, `docs/x.md`, `scripts/x.mjs`, `.github/workflows/x.yml`, `packages/x/a.ts`,
   `apps/x/a.ts`, `vendor/x.md` or a root `plant.txt`, **When** the scan runs, **Then** each is a finding.
2. **Given** the bare id in `specs/001-x/contracts/x.md`, `ops/002-y/plants/x.md`, `specs/001-x/fixtures/a.md`,
   `specs/001-x/reviews/phase-1/lens-security.json`, `specs/001-x/reviews/phase-1/tdd-check.json`,
   `specs/001-x/data.yaml`, `specs/001-x/x.mjs`, `specs/001-x/x.sh`, `specs/001-x/x.txt` or
   `specs/001-x/reviews/phase-1/base.sha`, **When** the scan runs, **Then** each is a finding.
3. **Given** the bare id in `ops/README.md`, `triage/README.md`, `triage/notes.md`, `triage/sub/001-x.md`,
   `specs/x.md`, `specs/README.md`, **When** the scan runs, **Then** each is a finding.
4. **Given** the bare id in near-miss paths `Specs/001-x/spec.md`, `specs/001-x/spec.MD`, `xspecs/001-x/spec.md`,
   `docs/specs/001-x/spec.md`, `specs/1-x/spec.md`, `specs/001_X/spec.md`, `triage/011-x.markdown`, **When** the scan
   runs, **Then** each is a finding.
5. **Given** an allowed record path such as `specs/001-x/approvals.md` or `docs/governance/scorecard-approvals.md`
   holding the bare id, **When** it is scanned with `check-hygiene.mjs --record` (or as part of `--scan-dir` or built
   output) instead of the repository scan, **Then** it is a finding (FR-002).
6. **Given** the bare id in the other `docs/governance/` paths `docs/governance/scorecard.md`,
   `docs/governance/x-approvals.json`, `docs/governance/sub/x-approvals.md`, `docs/governance/Scorecard-approvals.md`,
   `docs/governance/-approvals.md`, `docs/governance/scorecard-approvals.MD`, `docs/Governance/scorecard-approvals.md`
   or `docs/governance/scorecard-approvals.md.bak`, **When** the scan runs, **Then** each is a finding (operator scope
   amendment 1 covers only the FR-002 pattern).

---

### User Story 3 - Organisation and repository references stay findings everywhere (Priority: P1)

Inside a flow record, someone writes the id as an organisation or repository reference: `<id>/<name>`, a
`github.com/<id>` URL, `git@github.com:<id>/x`, or a host such as `<id>.github.io`. The gate still fails, even when the
same line also carries an allowed bare `human:<id>`.

**Why this priority**: The operator kept reference forms flagged in records too; they point at the former private
organisation, not at a person.

**Independent Test**: Scan each reference form inside an allowed record file; each is a finding.

**Acceptance Scenarios**:

1. **Given** an allowed record file with `<id>/<name>`, `github.com/<id>`, `https://github.com/<id>/x`,
   `git@github.com:<id>/x` or `<id>.github.io`, **When** the scan runs, **Then** each line is a `private-repo-ref`
   finding.
2. **Given** an approvals row whose Operator cell is `human:<id>` and whose Note cell contains `<id>/<name>`, **When**
   the scan runs, **Then** the line is a finding.
3. **Given** an allowed record file with a former private repository name (the built-in list or
   `HYGIENE_PRIVATE_REPOS`), **When** the scan runs, **Then** it is a finding, as today.
4. **Given** an allowed record line with the bare id and another rule's violation (a private host, a credential shape,
   a sandbox path), **When** the scan runs, **Then** that other rule's finding is reported unchanged.
5. **Given** `docs/governance/scorecard-approvals.md` with a gate row whose Operator cell is `human:<id>` and whose Note
   cell contains `<id>/<name>` or `https://github.com/<id>/x`, **When** the scan runs, **Then** the line is a
   `private-repo-ref` finding (operator scope amendment 1 keeps the reference-form rule).

---

### User Story 4 - The exception is visible, proven and has an end (Priority: P2)

A maintainer lists the gate's exceptions, runs the gate proof, or reads the hygiene docs, and sees the exception, its
exact scope, why it exists and when it ends.

**Why this priority**: The constitution's Governance section requires scope, rationale and sunset for an exception,
and the gate proof keeps the exception from silently widening.

**Independent Test**: `--list-allowed` prints the exception; the gate proof's hygiene plants fail the gate as expected;
`docs/hygiene.md` states the scope, the reference-form rule, the rationale and the sunset.

**Acceptance Scenarios**:

1. **Given** the change, **When** `node scripts/check-hygiene.mjs --list-allowed` runs, **Then** it prints the existing
   vendored-README entry and the new record-path exception (rule, path scope, reason), and nothing prints the id.
2. **Given** the gate proof (`node scripts/gate-proof.mjs local --only hygiene`), **When** it runs the new plants,
   **Then** each makes the hygiene gate fail with the expected `[private-repo-ref] <plant file>` line:
   (a) the bare id in an untracked non-record file `plant-hygiene-operator-id.txt`;
   (b) `<id>/<name>` in the Note column of an untracked `ops/<n>-plant-hygiene/approvals.md` whose Operator cell holds
   an allowed `human:<id>`;
   (c) the bare id in an untracked `ops/<n>-plant-hygiene/contracts/x.md`.
   `<n>` is a triage-style number (three or more digits, as in FR-002), so the plant directory is a record directory:
   `ops/<n>-plant-hygiene/approvals.md` matches the FR-002 path rule and `ops/<n>-plant-hygiene/contracts/x.md` fails
   it only because of the `contracts/` subdirectory. The plan picks a number no existing op uses.
3. **Given** the plant file of scenario 2 (b) at the same path but holding only the bare `human:<id>` (no reference
   form), **When** the scan runs, **Then** it reports no `private-repo-ref` finding on that path. This proves the plant
   path is an allowed record path, so plant (b) fails only because of its reference form.
4. **Given** `docs/hygiene.md`, **When** a maintainer reads the rule table and the allow-list policy, **Then** they find
   the exact path rule, the reference-form rule, the rationale (constitution VII and VIII) and the sunset criteria.

### Edge Cases

- A line with two matches, one bare and one in reference form: the line is a finding.
- Bare contexts (FR-004; this list is exhaustive, everything else is a reference form). Immediately before the match:
  the line start, a space, `"`, `'`, `|`, `(`, a backtick, or exactly `human:`. Immediately after it: the line end, a
  space, `"`, `'`, `|`, `)`, `,`, `;`, a backtick, or `.` or `:` not followed by an ASCII letter or digit. A match
  inside a whitespace-delimited token that contains `://` is a reference form whatever its neighbours. So `org:<id>`,
  `user:<id>`, `owner=<id>`, `<id>&#47;x`, `<id>%2Fx`, `<id>\/x`, `<id>@…` and a tab, `*` or `[` next to the id are
  findings in records too.
- The id in different letter case: the existing rule is case-insensitive and stays so; the allowance and the
  reference-form test apply whatever the case.
- The `@scope/` npm form stays unmatched by the organisation pattern, as today; this change does not alter that.
- A symlink at a record path: a committed symlink at a record path still fails the hygiene gate through the existing
  `symlink` rule (#54), whose allow-list has no `specs/`, `ops/` or `triage/` entry (FR-014). The scanner is not
  changed: it reads files by following links, so a link's target text is scanned under the link's own path. An
  untracked link at a record path is not in the index, so the `symlink` rule does not see it, and the allowance may
  apply to its target text in a local scan. This is a known local-only gap: CI scans a checkout of committed files,
  where any link at a record path fails through the `symlink` rule.
- A path given with a leading `./` or with backslashes: the allowance uses the same repository-relative, forward-slash
  path the scanner already uses for every other path-scoped rule; any other spelling is not allowed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The `private-repo-ref` rule MUST NOT report a line in an allowed record file whose only private-repository
  matches are bare occurrences of the id.
- **FR-002**: A file is an allowed record file only when its repository-relative path matches, case-sensitively, one of:
  `^triage/[0-9]{3,}-[a-z0-9-]+\.md$`; `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/[^/]+\.md$`;
  `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/(reviews|checklists)/(?:[^/]+/)*[^/]+\.md$`;
  `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$` (operator scope amendment 1, 2026-12-21, relayed by the
  orchestrator: the gate-row files of mission #52's scorecard, one path segment under `docs/governance/`, a lower-case
  name ending in `-approvals.md`, a non-empty stem that does not start with `-`). The decision uses only the path:
  no line-text allow pattern, no frontmatter or table parsing. The allowance applies only in the repository scan, to
  the paths git lists; `--record`, `--scan-dir` and the built-output scan never apply it, whatever path they are given.
- **FR-003**: Every other file, including any other subdirectory of a record directory (`contracts/`, plants, fixtures,
  scripts, data), every non-`.md` file under `specs/`, `ops/` and `triage/`, the READMEs, and every file under
  `docs/governance/` that does not match the fourth FR-002 pattern (other names, other extensions, subdirectories,
  upper-case spellings), MUST keep today's behaviour for the id.
- **FR-004**: In every file, allowed record files included, a line MUST be a `private-repo-ref` finding when any match of
  the id on it is in a reference form: immediately followed by `/`; immediately preceded by `/`; or immediately followed
  by `.` and an ASCII letter or digit. The plan may add forms; it may not remove these. The check fails closed: a match
  is bare only between the neighbours listed in Edge Cases, and every other match is a reference form.
- **FR-005**: The repository-name matchers (built-in names and `HYGIENE_PRIVATE_REPOS`) MUST NOT be relaxed anywhere.
- **FR-006**: No other hygiene rule changes; on an allowed line, every other rule fires as today.
- **FR-007**: The id MUST NOT be spelled out in any new place in source, tests, plants or docs; values are assembled from
  fragments at run time, as the existing rules and plants do. The allowance reuses the existing organisation pattern
  rather than adding a second copy of the id.
- **FR-008**: `--list-allowed` MUST print the record-path exception (rule name, path scope, reason) alongside the
  existing entry, without printing the id. The existing tests that assert a single allowed entry are updated
  accordingly; the plan names them.
- **FR-009**: The gate proof MUST gain the three plants of User Story 4, scenario 2, each an untracked file generated at
  run time from fragments, each expected to fail the hygiene gate with its own `[private-repo-ref] <file>` line. The
  plant-descriptor test is updated for the new plants. Plants (b) and (c) live under `ops/<n>-plant-hygiene/` with `<n>`
  three or more digits, so the plant directory matches the FR-002 record-directory pattern. A test (a unit test or a
  plant-descriptor assertion) proves that the same path as plant (b) holding only the bare `human:<id>` yields no
  `private-repo-ref` finding (User Story 4, scenario 3). Restoring a plant also removes the directories the plant
  created (only those that did not exist before it ran, and only once empty), so a `leg` run in a working checkout
  leaves no `ops/<n>-plant-hygiene/` behind; this is the only gate-proof harness change, pinned by a gate-proof test.
- **FR-010**: `docs/hygiene.md` MUST document the exception: the path rule (all four FR-002 patterns, the governance
  approvals pattern included), the reference-form rule, the rationale and the sunset (FR-011). The pull request
  description repeats them.
- **FR-011**: Sunset: the exception is removed when the organisation pattern is removed from the rules or no longer
  matches the operator's recorded id. The docs and the allow-list reason state this.
- **FR-012**: The change is test-first: a red commit with the new tests (both the allowed cases and the still-flagged
  cases) precedes the rule change.
- **FR-013**: Nothing already recorded is rewritten by this change, and no flow script (`decide.sh`, `op-new.sh`,
  `record-gate.sh`, `accept.sh`) changes.
- **FR-014**: A committed symlink at an allowed record path MUST still fail the hygiene gate through the existing
  `symlink` rule; a test pins this. The scanner's file reading and the `symlink` rule do not change. The untracked-link
  case is a documented local-only gap (Edge Cases).

### Key Entities

- **Allowed record file**: a markdown flow record, or a governance approvals file `docs/governance/*-approvals.md`
  (operator scope amendment 1), identified by its path (FR-002).
- **Bare occurrence**: a match of the id between the bare neighbours listed in Edge Cases (FR-004); `human:<id>` is
  bare.
- **Reference form**: a match of the id used as an organisation, repository or host (FR-004).
- **Record-path exception**: the documented, listed exception with scope, rationale and sunset (FR-008, FR-010, FR-011).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every allowed position listed in User Story 1 produces zero `private-repo-ref` findings.
- **SC-002**: Every excluded path in User Story 2 and every reference form in User Story 3 produces exactly the
  findings it produces today (at least one `private-repo-ref` per line).
- **SC-003**: All three new plants fail the hygiene gate in the gate proof, and every existing plant still does; the
  same path as plant (b) with only the bare id yields no `private-repo-ref` finding.
- **SC-004**: A case-insensitive search of the change for the id finds zero literal occurrences outside allowed record
  files (FR-002): none in source, tests, plants, docs, config or the pull request description. Flow records that the
  lane itself writes under allowed record paths (triage, approvals, accepted reviews) may carry the bare id, as FR-001
  allows and FR-013 keeps unrewritten.
- **SC-005**: Apart from FR-001, every existing hygiene test passes unchanged; the only edited existing tests are the
  single-allowed-entry assertions (FR-008) and the plant-descriptor list (FR-009).

## Assumptions

- The scanner passes repository-relative, forward-slash paths to the rules (true for every existing path-scoped rule;
  the plan confirms).
- Committed symlinks are refused by the hygiene gate (#54) and stay so at record paths (FR-014). The scanner does read
  a link's target under the link's own path; only untracked links at record paths can use the allowance, and only in a
  local scan (Edge Cases).
- Neither repository secret `HYGIENE_FORBIDDEN_NAMES` nor `HYGIENE_PRIVATE_REPOS` contains the id, in any letter case
  (operator answer, 2026-12-21). So the `os-username` rule and the repository-name matchers do not flag the bare id in
  CI, and FR-005 and FR-006 stand.
- Records in other lanes that already carry the bare id become clean once this lands; records that use a reference
  form stay findings and are corrected by their owning lanes in new commits.
- The constitution does not change; its Governance section allows an exception with operator approval and a recorded
  scope, rationale and sunset.
- Record numbering across parallel lanes (#61) is out of scope.
- `docs/governance/` does not exist on `main`; mission #52 creates it and its `*-approvals.md` gate-row files, which
  record operator gate answers with the operator's id as the flow records do. This change creates no file there; the
  tests use in-memory paths and a throwaway repository.
