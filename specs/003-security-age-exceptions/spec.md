# Feature Specification: Verified, time-boxed security exceptions to the 14-day release age

**Feature Branch**: `claude/op-security-age-exception`

**Created**: 2026-12-21

**Status**: Draft

**Triage**: [`triage/003-security-age-exceptions.md`](../../triage/003-security-age-exceptions.md) (mission,
governance-security, approved by the operator 2026-12-21)

**Input**: Operator decision of 2026-12-21 on #4: "remove the 14 day rule when fixing vulnerabilities". The 14-day
minimum release age stays for everything else. A version that fixes a known vulnerability may be younger only through
an explicit, verified, time-boxed exception, never a blanket switch.

## Context

Today the 14-day minimum release age is enforced in four places, each on its own:

| Where | How |
|---|---|
| `pnpm-workspace.yaml` | `minimumReleaseAge: 20160`, with the comment "No exclusions". pnpm refuses any younger direct or transitive version. |
| `.github/scripts/locked-fetch.mjs` | its own age check (same value, read from `pnpm-workspace.yaml`) for the jobs that run without `pnpm install`. |
| `.github/dependabot.yml` | a 14-day `cooldown` per ecosystem; security updates are already not delayed by it. |
| Cargo | review policy only (the `Cargo.toml` comment and `docs/ci.md`): Cargo has no release-age setting. |

So a security fix published less than 14 days ago cannot land at all: pnpm refuses it, the locked fetch refuses it,
and the Cargo rule says to wait. This feature adds one narrow way through, and nothing wider.

**Fact checked for pnpm 11.18.0** (the pinned version; `parseVersionPolicyRule` in its bundled source):
`minimumReleaseAgeExclude` entries are `name`, `name@1.2.3`, `@scope/name@1.2.3` or `name@1.2.3||1.2.4`. Versions
must be exact semver (a range is an error); a name glob with a version is an error; a bare name excludes **every**
version of that package; the **first** entry whose name matches decides, so two excepted versions of one package must
be written as one `name@v1||v2` entry. An exact `name@version` exclusion exempts only that version: its dependencies
are still checked against `minimumReleaseAge`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Land a security fix that is younger than 14 days (Priority: P1)

A maintainer (or Dependabot security update) needs to move a dependency to a version that fixes a published
vulnerability, and that version was released less than 14 days ago. The maintainer adds one exception entry naming the
package, the exact version, the advisory and its evidence, and the matching exact pnpm exclusion. CI verifies the entry
and the install accepts exactly that version. Every other version, and every other package, still has to be 14 days
old.

**Why this priority**: This is the operator's decision itself; without it a vulnerable version stays in use for up to
14 days after a fix exists.

**Independent Test**: In a fixture repository, a young version with a valid entry is accepted by the age checks
(pnpm exclusion list, locked fetch); the same version without an entry, or a different young version of the same
package, is refused.

**Acceptance Scenarios**:

1. **Given** an npm package version published 3 days ago that the advisory lists as a fixed version, **When** the
   maintainer adds a valid entry and the matching `name@version` exclusion, **Then** the hygiene gate passes and the
   locked fetch (and pnpm) accept that exact version.
2. **Given** the same entry, **When** the lockfile names a different young version of that package (for example the
   next patch), **Then** the locked fetch refuses it with the age message, as today.
3. **Given** the excepted version pulls in a transitive dependency version younger than 14 days that has no entry of
   its own, **When** the locked fetch (or pnpm) checks the closure, **Then** that transitive version is refused.
4. **Given** no entries at all (the normal state), **When** CI runs, **Then** every check behaves exactly as today and
   no network call is made for exceptions.

---

### User Story 2 - The gate rejects an exception that is not justified (Priority: P1)

A reviewer must be able to trust that every exception is real: a known advisory that names the package, an excepted
version that is a patched version, an exact version, and an expiry. An entry that fails any of these turns the hygiene
gate red with a message naming the entry and the reason.

**Why this priority**: An exception path that accepts anything is a blanket switch, which the operator ruled out.

**Independent Test**: The hygiene rule's tests (red first) and its plants: each defect below, planted in a copy of the
file, makes the gate fail with its own message.

**Acceptance Scenarios**:

1. **Given** an entry whose advisory id is missing or is not a `GHSA-xxxx-xxxx-xxxx` or `CVE-YYYY-NNNN+` id, **Then**
   the gate fails ("advisory").
2. **Given** an entry whose recorded advisory evidence does not list the entry's ecosystem and package, **Then** the
   gate fails ("not affected").
3. **Given** an entry whose version is not a fixed version for that package in the recorded evidence (it is still
   inside the vulnerable range, or no recorded range is fixed by it), **Then** the gate fails ("not a fix").
4. **Given** an entry whose recorded advisory id differs from the id inside its evidence, **Then** the gate fails.
5. **Given** an entry whose version is a range, a tag or has a wildcard, or whose package name has a wildcard, **Then**
   the gate fails.
6. **Given** an entry whose expiry is not the recorded publish time plus 14 days, **Then** the gate fails.
7. **Given** an entry whose expiry date has passed, **Then** the gate fails ("expired: remove the entry").
8. **Given** a `minimumReleaseAgeExclude` item in `pnpm-workspace.yaml` with no matching npm entry, a bare name, a
   wildcard, or a version set that differs from the file's entries for that package, **Then** the gate fails; and an
   npm entry with no matching exclusion also fails.
9. **Given** an entry whose advisory, looked up live, does not exist, does not list the package or does not list the
   version as fixed, or whose recorded evidence differs from the live advisory in a field the check uses, **Then** the
   online advisory check in CI fails.

---

### User Story 3 - Cargo follows the same rule (Priority: P2)

Cargo has no release-age setting; the 14-day rule for crates is a review rule. A crate security fix younger than 14 days
is recorded in the same file, and the review rule and docs point there, so the same verification covers both
ecosystems.

**Why this priority**: Rust is a smaller dependency surface here and Dependabot cargo PR #46 shows the rule in
practice; the shared file keeps one policy, but npm is where the tooling enforces it automatically.

**Independent Test**: A cargo entry is verified by the same hygiene rule (shape, evidence, expiry) and the same online
check; the docs and the `Cargo.toml` comment name the file.

**Acceptance Scenarios**:

1. **Given** a valid cargo entry, **Then** the hygiene gate and the online check pass and no pnpm exclusion is expected
   for it.
2. **Given** a cargo entry with any defect from Story 2, **Then** the gate fails the same way.
3. **Given** the docs and the `Cargo.toml` comment, **Then** both state that a crate younger than 14 days is accepted
   only with an entry in the exceptions file.

---

### User Story 4 - The rule is stated plainly where people look (Priority: P3)

A contributor reading `docs/ci.md` "Supply chain", the README, or the comments in `pnpm-workspace.yaml` and
`.github/dependabot.yml` learns the rule in one sentence: security fixes may skip the age rule only through a
verified, expiring exception in the file, and nothing else may.

**Why this priority**: Prose only, but the old prose ("No exclusions") becomes false the moment the feature lands.

**Independent Test**: The four places say the same rule and link the file; no place still says "no exclusions"
without the qualifier.

**Acceptance Scenarios**:

1. **Given** the four places, **Then** each states the rule and names the file; the docs also list the entry fields,
   how to add and remove an entry, and the repository settings it relies on.

### Edge Cases

- Two excepted versions of one npm package: they must be one exclusion item `name@v1||v2` (pnpm's first match wins);
  the gate fails if they are split into two items.
- A scoped npm package (`@scope/name@1.2.3`): the name/version split is on the last `@`, as pnpm does.
- One advisory fixing several packages: one entry per package and version, each with the same advisory id.
- The advisory id is a CVE that OSV knows only through an alias of a GHSA: the evidence records the OSV id actually
  fetched and its aliases; the entry's id must be the OSV id or one of its aliases.
- An advisory that was withdrawn after the entry was added: the online check fails.
- An entry whose version is no longer in the lockfile (the fix was superseded by a later version): the gate fails
  ("unused entry: remove it"), so dead entries cannot accumulate. Cargo entries are checked against `Cargo.lock`.
- The expiry passes while a PR is open: the gate on that PR turns red; the fix is to delete the entry and its
  exclusion, which is always safe because the version is then old enough.
- A malformed or missing exceptions file: the gate fails closed. An empty list is valid.
- api.osv.dev unreachable or answering an error while entries exist: the online check fails closed, never passes.
- A pnpm exclusion that also names a package used only through the vendored `@ocelle/*` workspace links: not relevant,
  those are workspace links, not registry versions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The repository MUST have exactly one exceptions file, `.github/security-age-exceptions.json`, as the
  single source of truth for versions allowed to be younger than the minimum release age. Its normal state is an
  empty list.
- **FR-002**: Each entry MUST record: ecosystem (`npm` or `cargo`), package name, one exact version, advisory id
  (`GHSA-…` or `CVE-…`), the vulnerable range the version fixes, a reason, the date added, the version's publish time,
  the expiry (publish time plus 14 days), and the advisory evidence fetched from api.osv.dev (the OSV id, aliases,
  modification time, and the affected package and ranges used for the check).
- **FR-003**: `pnpm-workspace.yaml` `minimumReleaseAgeExclude` MUST contain exactly one item per npm package that has
  entries, written as `name@v` or `name@v1||v2` with the exact versions of that package's entries, and nothing else:
  no bare name, no wildcard, no range. When there are no npm entries, the key is absent or an empty list.
- **FR-004**: `minimumReleaseAge` MUST stay 20160 minutes; the feature MUST NOT change it, remove it, or add any other
  setting that relaxes the age rule.
- **FR-005**: The locked fetch MUST accept a version younger than the minimum release age only when the exceptions
  file has a valid, unexpired npm entry for that exact name and version; every other package and version in the
  closure keeps the age check. Integrity checks, the lockfile pinning and all other refusals are unchanged.
- **FR-006**: An exception MUST exempt only its own package and version. Transitive dependencies of the excepted
  version keep the age rule unless each has its own entry
  [NEEDS CLARIFICATION: what justifies an entry for a young transitive dependency that has no advisory of its own —
  (A) nothing: wait the 14 days; (B) a linked entry that names the parent entry's advisory and is checked to be in
  the parent version's lockfile closure; (C) an entry with a recorded operator approval].
- **FR-007**: A hygiene rule MUST fail the hygiene gate, naming the entry and the reason, for every defect in
  Story 2 scenarios 1–8 and the edge cases "split exclusion", "unused entry" and "malformed file". It runs offline,
  using only the repository's files and the evidence recorded in the entries.
- **FR-008**: The expiry check MUST compare against the current date, and its tests MUST control that date.
  An expired entry fails the hygiene gate on every run, not only when the file changes.
- **FR-009**: An online advisory check MUST run in CI, query api.osv.dev for each entry, and fail when the advisory
  is missing or withdrawn, does not list the package, does not list the version as fixed, or disagrees with the
  recorded evidence in a field the offline check uses. It MUST fail closed on network or service errors while
  entries exist [NEEDS CLARIFICATION: when it runs — (A) on every pull request and push, with no network call and an
  explicit "0 entries" result when the file is empty; (B) only when the exceptions file or `pnpm-workspace.yaml`
  changes, plus a daily scheduled run; (C) on every run, always querying].
- **FR-010**: The hygiene rule and the online check MUST each have tests written red first and plants proving the
  gate fails on a planted defect, following the repository's gate-proof pattern. A skipped or missing check MUST NOT
  count as success in the `all` aggregate.
- **FR-011**: Cargo MUST follow the same file: the `Cargo.toml` comment and `docs/ci.md` state that a crate version
  younger than 14 days is accepted only with a valid cargo entry; the hygiene rule and the online check verify cargo
  entries the same way. If the plan finds an automated cargo age check cheap (bounded cost, no new credential), it
  MUST use the same file; otherwise the plan records why not.
- **FR-012**: Docs MUST state the rule plainly in `docs/ci.md` "Supply chain", the README, and the comments in
  `pnpm-workspace.yaml` and `.github/dependabot.yml`: security fixes may skip the age rule only through a verified,
  expiring exception in the file. The docs MUST also describe how to add an entry (including fetching the evidence),
  when to remove it, and the repository settings the fix path relies on (Dependabot alerts and security updates).
- **FR-013**: Who approves an entry MUST be defined
  [NEEDS CLARIFICATION: (A) the pull request that adds it, which only the operator merges, with no extra field;
  (B) an `approved_by` operator id recorded in the entry and checked for shape, in addition to the merge].
- **FR-014**: The change MUST keep CI within its budget (first feedback under 2 minutes, a pull request under 8
  minutes wall time) and add no new third-party action, secret or registry credential.

### Key Entities

- **Exception entry**: one excepted package version. Fields per FR-002. Identity: ecosystem + package + version.
- **Advisory evidence**: the part of the OSV record the checks use (id, aliases, modified time, withdrawn flag, the
  affected entry for the package with its ranges and fixed versions), recorded in the entry when it is added.
- **pnpm exclusion item**: one `minimumReleaseAgeExclude` string, derived from the npm entries of one package.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a valid entry, a fixed version younger than 14 days is accepted by every age check that covers its
  ecosystem; without one, it is refused — shown by tests on both paths.
- **SC-002**: Each of the 8 defect kinds in Story 2 scenarios 1–8, plus the split-exclusion and unused-entry cases,
  fails the hygiene gate with a message naming the entry; each has a red-first test, and at least one planted defect
  runs as a gate plant.
- **SC-003**: Live-advisory mismatches (Story 2 scenario 9) fail the online check; a service error with entries
  present fails it too — shown by tests with a controlled advisory source.
- **SC-004**: No version other than an entry's exact package and version is exempt: a test shows a young transitive
  dependency of an excepted version is still refused.
- **SC-005**: With the empty file (the normal state), CI results and the installed packages are unchanged and wall
  time grows by less than 15 seconds.
- **SC-006**: The four documentation places state the same rule and none still claims "no exclusions" unqualified.

## Assumptions

- The repository settings Dependabot alerts and Dependabot security updates are turned on by the operator (requested
  2026-12-21; the API showed security updates disabled). Without them nothing proposes fixes automatically, but the
  manual path works.
- api.osv.dev is reachable from GitHub-hosted runners and from this environment without a credential; it is the only
  advisory source. The GitHub Advisory Database is reached through OSV's GHSA records.
- Expiry is computed from the registry publish time (npm `time[version]`, crates.io `created_at`) recorded in the entry;
  the online check re-reads it.
- GitHub Actions versions are out of scope (they are SHA-pinned and have no age gate here). The separate 14-day check
  in `scripts/vendor/ocelle.mjs` is out of scope (#50).
- The constitution needs no amendment: the operator's decision of 2026-12-21 is the explicit approval Principle IX
  requires for relaxing a standard, and the relaxation is bounded by this spec.
