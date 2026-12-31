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
| Cargo | review policy only, stated in `docs/ci.md` "Supply chain": Cargo has no release-age setting. (The one age comment in `Cargo.toml`, on line 11 directly below the `[workspace.dependencies]` header, records how the pins were chosen, not a review rule.) |

So a security fix published less than 14 days ago cannot land at all: pnpm refuses it, the locked fetch refuses it,
and the Cargo rule says to wait. This feature adds one narrow way through, and nothing wider.

**Fact checked for pnpm 11.18.0** (the pinned version; `parseVersionPolicyRule` in its bundled source):
`minimumReleaseAgeExclude` entries are `name`, `name@1.2.3`, `@scope/name@1.2.3` or `name@1.2.3||1.2.4`. Versions
must be exact semver (a range is an error); a name glob with a version is an error; a bare name excludes **every**
version of that package; the **first** entry whose name matches decides, so two excepted versions of one package must
be written as one `name@v1||v2` entry. An exact `name@version` exclusion exempts only that version: its dependencies
are still checked against `minimumReleaseAge`.

**Open for the plan's research**: how pnpm 11.18.0 matches an exact exclusion against a peer-suffixed lockfile
snapshot (`name@1.2.3(peer@x)`). The locked fetch's exact name-and-version match (FR-005) MUST follow the same rule
pnpm applies; the plan confirms that rule from the pinned source before the locked fetch is changed.

**Patched version** (one rule, used by every check in this spec): for the entry's ecosystem and package, using the
advisory's recorded affected ranges and listed versions, and comparing versions by the ecosystem's semver order, a
version is a patched version when both hold:

1. no recorded range or listed version affects it. A range affects every version from its `introduced` event up to,
   but not including, its `fixed` event, or up to and including its `last_affected` event; a range with neither
   affects every version from `introduced` on; and
2. at least one recorded range for the package has a `fixed` event at or below the version, or a `last_affected`
   event below it.

The events of a range are evaluated in the ecosystem's semver order, not in the order they are listed, as OSV's
reference evaluation does; a range with a `limit` event fails closed ("unsupported range").

So a version equal to a recorded fix qualifies, and so does a later version (fix 1.2.3, version 1.2.5) as long as no
recorded range affects it and the necessity rule below holds. A version below every range (never affected, no fix
behind it) does not qualify.

**Necessity** (operator decision of 2026-12-21, squad plan round 1, PLAN-SECURITY-1-001 → a): an exception is only for
a fix that cannot be had any other way. An advisory entry is refused ("fix available") when, at the time the entry was
added, the registry had a patched version (same rule, same evidence) at least 14 days old on the same compatible line
as the entry's version (same major for a major of 1 or more; same major and minor for a `0.x` version), not
pre-release and, for cargo, not yanked. A linked entry is refused ("not required") unless its package is a direct
dependency of the parent's excepted version and, at the time the entry was added, no version at least 14 days old
satisfied the parent version's declared requirement for it (PLAN-SECURITY-1-002 → a). Both are checked by the add
helper and again by the online check; the offline rule cannot check them, because they need registry data.

The reference time of both checks is the entry's `added` date, 00:00 UTC (operator answer of 2026-12-21 to Q7: (a)
"At the added date"), so a valid entry stays valid for its 14 days. So that `added` cannot be backdated past the
checks, it MUST NOT be after today, before the UTC date of the entry's `published` time, or, for a linked entry,
before its parent's `added` ("added date"). With `expires` = `published` + 14 days and `published` re-read online,
`added` therefore lies inside the entry's own 14-day life.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Land a security fix that is younger than 14 days (Priority: P1)

A maintainer needs to move a dependency to a version that fixes a published vulnerability, and that version was
released less than 14 days ago. The maintainer adds one exception entry naming the package, the exact version, the
advisory and its evidence, and the matching exact pnpm exclusion. CI verifies the entry and the install accepts exactly
that version. Every other version, and every other package, still has to be 14 days old. When the move comes as a
Dependabot security update, Dependabot cannot add the entry or the exclusion: its pull request stays red until a
maintainer adds both to its branch.

**Why this priority**: This is the operator's decision itself; without it a vulnerable version stays in use for up to
14 days after a fix exists.

**Independent Test**: In a fixture repository, a young version with a valid entry is accepted by the age checks
(pnpm exclusion list, locked fetch); the same version without an entry, or a different young version of the same
package, is refused.

**Acceptance Scenarios**:

1. **Given** an npm package version published 3 days ago that is a patched version for the advisory, **When** the
   maintainer adds a valid entry and the matching `name@version` exclusion, **Then** the hygiene gate passes and the
   locked fetch (and pnpm) accept that exact version.
2. **Given** the same entry, **When** the lockfile names a different young version of that package (for example the
   next patch), **Then** the locked fetch refuses it with the age message, as today.
3. **Given** the excepted version pulls in a transitive dependency version younger than 14 days that has no entry of
   its own, **When** the locked fetch (or pnpm) checks the closure, **Then** that transitive version is refused.
4. **Given** no entries at all (the normal state), **When** CI runs, **Then** every existing check behaves exactly as
   today, no advisory lookup (api.osv.dev) and no npm registry call is made for exceptions, and the online check
   reports "0 entries (no advisory lookup)". The automated Cargo age check (FR-011) still runs against
   index.crates.io on every run (operator decision, PLAN-CI-PERF-1-002 → a, "Always on").
5. **Given** the excepted version pulls in a transitive dependency version younger than 14 days, **When** the
   maintainer adds a valid linked entry for that exact version (FR-006) and its exact exclusion, **Then** the hygiene
   gate passes and the locked fetch (and pnpm) accept that exact transitive version, and no other.

---

### User Story 2 - The gate rejects an exception that is not justified (Priority: P1)

A reviewer must be able to trust that every exception is real: a known advisory that names the package, an excepted
version that is a patched version (or, for a linked entry, a version pulled in by one), an exact version, and an
expiry. An entry that fails any of these turns the hygiene gate red with a message naming the entry and the reason.

**Why this priority**: An exception path that accepts anything is a blanket switch, which the operator ruled out.

**Independent Test**: The hygiene rule's tests (red first) and its plants: each defect below, planted in a copy of the
file, makes the gate fail with its own message.

**Acceptance Scenarios**:

1. **Given** an entry (advisory or linked) whose advisory id is missing or is not a `GHSA-xxxx-xxxx-xxxx`,
   `CVE-YYYY-NNNN+` or `RUSTSEC-YYYY-NNNN` id, **Then** the gate fails ("advisory").
2. **Given** an advisory entry whose recorded advisory evidence does not list the entry's ecosystem and package,
   **Then** the gate fails ("not affected").
3. **Given** an advisory entry whose version is not a patched version (Context) for that package in the recorded
   evidence, **Then** the gate fails ("not a fix").
4. **Given** an advisory entry whose advisory id is neither the OSV id of its recorded evidence nor one of the
   evidence's recorded aliases, **Then** the gate fails ("advisory mismatch").
5. **Given** an entry whose version is a range, a tag or has a wildcard, or whose package name has a wildcard, **Then**
   the gate fails.
6. **Given** an entry whose expiry is not the recorded publish time plus exactly 14 × 24 hours, **Then** the gate
   fails.
7. **Given** an entry whose effective expiry (FR-008) is at or before the current time, **Then** the gate fails
   ("expired: remove the entry").
8. **Given** a `minimumReleaseAgeExclude` item in `pnpm-workspace.yaml` with no matching npm entry, a bare name, a
   wildcard, or a version set that differs from the file's entries for that package, **Then** the gate fails; and an
   npm entry with no matching exclusion also fails.
9. **Given** a linked entry whose named parent is not an advisory entry in the file, or whose advisory id differs from
   its parent's, **Then** the gate fails ("no parent").
10. **Given** a linked entry whose package and version are not in the lockfile closure of its parent's excepted
    version (`pnpm-lock.yaml` for npm, `Cargo.lock` for cargo), **Then** the gate fails ("not in closure").
11. **Given** an advisory entry whose advisory, looked up live, does not exist, is withdrawn, has an `id` other than
    the recorded OSV id, does not list the package, does not show the version as a patched version, or no longer has
    the entry's advisory id as its id or an alias, or whose live registry publish time differs from the recorded one,
    **Then** the online check in CI fails. When the live record differs from the recorded evidence but still supports
    the entry, the online check passes and prints the differing fields (operator, spec gate, "Q6 Pass, show the
    change", approvals.md).
12. **Given** an advisory entry for which, when it was added, a patched version at least 14 days old existed on the
    same compatible line (Context, "Necessity"), **Then** the add helper refuses it and the online check fails ("fix
    available").
13. **Given** a linked entry whose package is not a direct dependency of the parent's excepted version, or for which a
    version at least 14 days old satisfied the parent version's declared requirement when it was added, **Then** the
    add helper refuses it and the online check fails ("not required").
14. **Given** an age setting anywhere other than the `minimumReleaseAge` and `minimumReleaseAgeExclude` keys of
    `pnpm-workspace.yaml` (a `minimum-release-age` config key or flag, or a `pnpm_config_minimum_release_age*`
    environment variable, in a workflow, a composite action, a `package.json` script or an `.npmrc`), or a
    `minimumReleaseAge` other than 20160, **Then** the hygiene gate fails ("age override").

    **Amended 2026-12-28 by [specs/022-pnpmfile-age-override](../022-pnpmfile-age-override/spec.md) (FR-010):** a
    pnpmfile hook route is also an age override, with no allowance (no exception entry, variable or flag silences it):
    a tracked path with a segment that starts `.pnpmfile.` (any case); the `pnpm-workspace.yaml` keys `pnpmfile`,
    `globalPnpmfile` and `configDependencies`; any mention of `pnpmfile` in the scanned places other than the four
    `ignore-pnpmfile` forms; `configDependencies`; a bare `--config` in a pnpm add / install command; and the
    config-location routes. The only exemptions are the four `ignore-pnpmfile` forms. The routes are R1–R14 of
    [the hook-route table of spec
    022](../022-pnpmfile-age-override/spec.md#hook-routes-in-pnpm-11180), the findings are in [its
    `contracts/hygiene-findings.md`](../022-pnpmfile-age-override/contracts/hygiene-findings.md). `*.yml` / `*.yaml`
    workflow and action files are matched on their decoded YAML, and every other file under `.github/actions/` on all
    its raw lines with no comment rule, so the YAML `#` comment rule of FR-017 no longer applies to any workflow or
    action file, age settings included.
15. **Given** an entry whose `added` date is after today or before the UTC date of its `published` time, or a linked
    entry whose `added` date is before its parent's `added`, **Then** the gate fails ("added date") (Context,
    "Necessity"; operator answer Q7 (a)).

---

### User Story 3 - Cargo follows the same rule (Priority: P2)

Cargo has no release-age setting; the 14-day rule for crates is a review rule. A crate security fix younger than 14 days
is recorded in the same file, and the review rule and docs point there, so the same verification covers both
ecosystems. RustSec advisories qualify: a `RUSTSEC-` id is resolved through OSV like the others.

**Why this priority**: Rust is a smaller dependency surface here and Dependabot cargo PR #46 shows the rule in
practice; the shared file keeps one policy, but npm is where the tooling enforces it automatically.

**Independent Test**: A cargo entry is verified by the same hygiene rule (shape, evidence, expiry) and the same online
check; the docs and the `Cargo.toml` comment name the file.

**Acceptance Scenarios**:

1. **Given** a valid cargo entry, **Then** the hygiene gate and the online check pass and no pnpm exclusion is expected
   for it.
2. **Given** a cargo entry with any defect from Story 2, **Then** the gate fails the same way.
3. **Given** the docs and the new `Cargo.toml` comment above the `[workspace.dependencies]` header (the existing
   comment on line 11, below the header, stays), **Then** both state that a crate younger than 14 days is accepted
   only with an entry in the exceptions file.
4. **Given** a valid cargo entry whose advisory id is a `RUSTSEC-YYYY-NNNN` id with no GHSA or CVE alias, **Then** the
   hygiene gate and the online check pass.

---

### User Story 4 - The rule is stated plainly where people look (Priority: P3)

A contributor reading `docs/ci.md` "Supply chain", the README, or the comments in `pnpm-workspace.yaml` and
`.github/dependabot.yml` learns the rule in one sentence: security fixes may skip the age rule only through a
verified, expiring exception in the file, and nothing else may.

**Why this priority**: Prose only, but the old prose ("No exclusions") becomes false the moment the feature lands.

**Independent Test**: The four places say the same rule and link the file; no tracked file still says "no exclusions"
or that Cargo's age rule is review only, without the qualifier; every gate list names `supply-chain`.

**Acceptance Scenarios**:

1. **Given** the four places, **Then** each states the rule and names the file; the docs also list the entry fields
   (advisory and linked entries), how to add and remove an entry, the Dependabot flow (Story 1), that only the
   operator merges a pull request that adds or changes an entry and agents never do, that the `supply-chain` gate
   lists every entry in its run summary and as a warning annotation for the operator to look at before merging, and
   the repository settings it relies on.
2. **Given** the other places that state the age rule or list the gates (FR-012), **Then** none contradicts the rule
   and each gate list includes `supply-chain`.

### Edge Cases

- Two excepted versions of one npm package: they must be one exclusion item `name@v1||v2` (pnpm's first match wins);
  the gate fails if they are split into two items.
- A scoped npm package (`@scope/name@1.2.3`): the name/version split is on the first `@` after the scope's leading
  `@`, as pnpm 11.18.0 `parseVersionPolicyRule` does (research R-01).
- One advisory fixing several packages: one entry per package and version, each with the same advisory id.
- The advisory id is a CVE (or a RUSTSEC id) that OSV knows only through an alias of another record: the evidence
  records the OSV id actually fetched and its aliases; the entry's id must be the OSV id or one of its aliases.
- An advisory that was withdrawn after the entry was added: the online check fails.
- An entry whose version is no longer in the lockfile (the fix was superseded by a later version): the gate fails
  ("unused entry: remove it"), so dead entries cannot accumulate. Cargo entries are checked against `Cargo.lock`.
  This applies to linked entries too; a linked entry whose parent entry was removed fails ("no parent").
- A linked entry published after its parent expires after it. The parent advisory entry's effective expiry is the
  latest expiry among itself and its linked entries (FR-008), so the parent stays valid, and is not pruned, while a
  linked entry that names it is unexpired (operator decision, PLAN-FRESH-1-001 → b, "Parent lives as long").
- A young transitive dependency that is not a direct dependency of the excepted version (two levels down): it cannot
  be a linked entry ("not required"); the maintainer waits for it or pins an older version of the dependency between.
- The expiry passes while a PR is open: the gate on that PR turns red; the fix is to delete the entry and its
  exclusion, which is always safe because the version is then old enough.
- A malformed or missing exceptions file: the gate fails closed. An empty list is valid.
- api.osv.dev, registry.npmjs.org or index.crates.io unreachable, answering an error, too slow for the online check's
  overall deadline, or answering with a malformed response or one that is not the expected record: the online check
  fails closed, never passes. For index.crates.io this holds with zero entries too (the Cargo age check always runs).
- A pnpm exclusion that also names a package used only through the vendored `@ocelle/*` workspace links: not relevant,
  those are workspace links, not registry versions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The repository MUST have exactly one exceptions file, `.github/security-age-exceptions.json`, as the
  single source of truth for versions allowed to be younger than the minimum release age. Its normal state is an
  empty list.
- **FR-002**: The file holds two kinds of entry, both identified by ecosystem + package + version:
  - An **advisory entry** MUST record: ecosystem (`npm` or `cargo`), package name, one exact version, advisory id
    (`GHSA-…`, `CVE-…` or `RUSTSEC-…`, each resolved through api.osv.dev), the vulnerable range the version fixes
    (field `fixes`: one interval of the recorded evidence that the version is at or above the fix of), a reason, the
    date added, the version's publish time, the expiry, and the advisory evidence fetched from api.osv.dev (the OSV
    id, which has the shape of an OSV id and nothing else, aliases, modification time, withdrawn flag, and the
    affected package with its ranges and listed versions used for the patched-version check). The version MUST be a
    patched version (Context) and necessary (Context, "Necessity").
  - A **linked entry** MUST record: ecosystem, package name, one exact version, the advisory id of its parent, the
    parent (the package and exact version of an advisory entry in the same file and ecosystem), a reason, the date
    added, the version's publish time and the expiry. It records no advisory evidence of its own.
  - For both kinds the expiry is an RFC 3339 UTC timestamp equal to the publish time plus 14 × 24 hours, and the date
    added is not after today, not before the UTC date of the publish time and, for a linked entry, not before its
    parent's date added (Context, "Necessity").
- **FR-003**: `pnpm-workspace.yaml` `minimumReleaseAgeExclude` MUST contain exactly one item per npm package that has
  entries (advisory or linked), written as `name@v` or `name@v1||v2` with the exact versions of that package's
  entries, and nothing else: no bare name, no wildcard, no range. When there are no npm entries, the key is absent or
  an empty list.
- **FR-004**: `minimumReleaseAge` MUST stay 20160 minutes; the feature MUST NOT change it, remove it, or add any other
  setting that relaxes the age rule.
- **FR-005**: The locked fetch MUST accept a version younger than the minimum release age only when the exceptions
  file has a valid, unexpired npm entry (advisory or linked) for that exact name and version; every other package and
  version in the closure keeps the age check. Integrity checks, the lockfile pinning and all other refusals are
  unchanged.
- **FR-006**: An exception MUST exempt only its own package and version. A transitive dependency of an excepted
  version that is younger than the minimum release age keeps the age rule unless it has its own entry. When it has no
  advisory of its own, that entry is a linked entry (FR-002): it names the parent's advisory, it is verified to be in
  the excepted version's lockfile closure, and it follows the same exact-version and expiry rules (operator answer of
  2026-12-21).
- **FR-007**: A hygiene rule MUST fail the hygiene gate, naming the entry and the reason, for every defect in
  Story 2 scenarios 1–10, 14 and 15 and the edge cases "split exclusion", "unused entry" and "malformed file" (the
  offline defect codes of the plan's data model). It runs offline, using only the repository's files (including
  `pnpm-lock.yaml` and `Cargo.lock` for the closure check) and the evidence recorded in the entries, and reports every
  defect of an entry, not only the first.
- **FR-008**: The expiry check MUST compare the current time with the entry's effective expiry; an entry is expired
  when the current time is at or after it. A linked entry's effective expiry is its own expiry; an advisory entry's is
  the latest expiry among itself and the linked entries that name it (operator decision, PLAN-FRESH-1-001 → b). Its
  tests MUST control the current time, including the boundary instant and a linked entry published after its parent.
  An expired entry fails the hygiene gate on every CI run, not only when the file changes (operator answer of
  2026-12-21).
- **FR-009**: An online check MUST run on every pull request and push. With zero entries it MUST make no advisory
  (api.osv.dev) or npm registry call and report an explicit "0 entries (no advisory lookup)" result; the Cargo age
  check (FR-011) runs in every state (operator decision, PLAN-CI-PERF-1-002 → a). Otherwise it MUST query api.osv.dev
  for each advisory entry and the registry for each entry, and fail when the advisory is missing or withdrawn, its
  live `id` is not the recorded OSV id, it does not list the package, it does not show the version as a patched
  version (Context), the entry's advisory id is neither its id nor an alias, the live publish time differs from the
  recorded one, or the necessity rule (Context) fails ("fix available", "not required"). Differences between the live
  record and the recorded evidence that still support the entry are printed, not failed (spec gate, "Q6 Pass, show
  the change"). Linked entries are covered through their parent's advisory. It MUST fail closed on network or
  service errors, on malformed or unexpected responses, and when it cannot finish within its overall deadline.
- **FR-010**: The hygiene rule and the online check MUST each have tests written red first and plants proving the
  gate fails on a planted defect, following the repository's gate-proof pattern. The online check is present and runs
  on every pull request and push (FR-009), so it always reports a result; a skipped or missing check MUST NOT count
  as success in the `all` aggregate.
- **FR-011**: Cargo MUST follow the same file: a new `Cargo.toml` comment above the `[workspace.dependencies]`
  header (the existing comment on line 11, below the header, stays) and `docs/ci.md` state that a crate version younger than 14 days is accepted only with a valid cargo entry; the hygiene
  rule and the online check verify cargo entries the same way. The plan found an automated Cargo age check cheap
  (research R-05), so the online check checks every registry crate in `Cargo.lock` against the crates.io index, on
  every run, honouring valid cargo entries.
- **FR-012**: Docs MUST state the rule plainly in `docs/ci.md` "Supply chain", the README, and the comments in
  `pnpm-workspace.yaml` and `.github/dependabot.yml`: security fixes may skip the age rule only through a verified,
  expiring exception in the file. Every other place that states the age rule or lists the gates MUST agree with it:
  `docs/ci.md` "Locked fetch", "Lean gate set" and "Run budget per change", the README gate list and table, and the
  header comments of `.github/scripts/locked-fetch.mjs`, `.github/workflows/ci.yml` and
  `.github/actions/node/action.yml`. The docs MUST also describe how to add an entry (advisory and linked, including
  fetching the evidence), when to remove it, the Dependabot flow (a Dependabot security pull request for a young fix
  stays red until a maintainer adds the entry and the exclusion to its branch), that agents never merge a pull request
  that adds or changes an exception entry, that the operator looks for the `supply-chain` gate's entry list (FR-018)
  before merging, and the repository settings the fix path relies on (Dependabot alerts and security updates).
- **FR-013**: The approval of an entry MUST be the pull request that adds or changes it, which only the operator
  merges (constitution Principle IX). Entries carry no approval field (operator answer of 2026-12-21).
- **FR-014**: The change MUST keep CI within its budget (first feedback under 2 minutes, a pull request under 8
  minutes wall time) and add no new third-party action, secret or registry credential. The online check has an
  overall deadline inside the first-feedback budget, and its job and proof leg have timeouts.
- **FR-015**: The add helper and the online check MUST refuse an advisory entry that is not necessary (Context,
  "Necessity", "fix available") (operator decision, PLAN-SECURITY-1-001 → a, "Necessity rule"), judged at the entry's
  `added` date (operator answer Q7 (a), "At the added date"), whose bounds the offline rule checks ("added date").
- **FR-016**: `add-linked` and the online check MUST refuse a linked entry whose package is not a direct dependency of
  the parent's excepted version, or for which a version at least 14 days old satisfied the parent version's declared
  requirement when the entry was added ("not required") (operator decision, PLAN-SECURITY-1-002 → a, "Necessity
  check"), judged at the entry's `added` date (operator answer Q7 (a)), whose bounds the offline rule checks ("added
  date").
- **FR-017**: The hygiene rule MUST fail ("age override") on any age setting outside the `minimumReleaseAge` and
  `minimumReleaseAgeExclude` keys of `pnpm-workspace.yaml`: a `minimum-release-age` / `minimumReleaseAge` config key,
  flag or `pnpm config set`, or a `pnpm_config_minimum_release_age*` / `npm_config_minimum_release_age*` environment
  variable (any case, with or without the exclude suffix), in `.github/workflows/*`, `.github/actions/**`, the
  `scripts` of any `package.json`, or an `.npmrc`; and when `minimumReleaseAge` is not exactly 20160. Comments do not
  count (operator decision, PLAN-SECURITY-1-003 → a, "Fix in this op").

  **Amended 2026-12-28 by [specs/022-pnpmfile-age-override](../022-pnpmfile-age-override/spec.md) (FR-010):** a
  pnpmfile hook route is also an age override, with no allowance (no exception entry, variable or flag silences it): a
  tracked path with a segment that starts `.pnpmfile.` (any case); the `pnpm-workspace.yaml` keys `pnpmfile`,
  `globalPnpmfile` and `configDependencies`; any mention of `pnpmfile` in the scanned places other than the four
  `ignore-pnpmfile` forms; `configDependencies`; a bare `--config` in a pnpm add / install command; and the
  config-location routes. The only exemptions are the four `ignore-pnpmfile` forms. The routes are R1–R14 of
  [the hook-route table of spec
  022](../022-pnpmfile-age-override/spec.md#hook-routes-in-pnpm-11180), the findings are in [its
  `contracts/hygiene-findings.md`](../022-pnpmfile-age-override/contracts/hygiene-findings.md). `*.yml` / `*.yaml`
  workflow and action files are matched on their decoded YAML, and every other file under `.github/actions/` on all
  its raw lines with no comment rule, so the YAML `#` comment rule of FR-017 no longer applies to any workflow or
  action file, age settings included.
- **FR-018**: The `supply-chain` gate MUST list every entry of the file (kind, `ecosystem:package@version`, advisory,
  effective expiry) in its job summary (`$GITHUB_STEP_SUMMARY`) and as one `::warning` annotation each, on every run
  with a readable file, before any check, so a failing run shows them too; with zero entries the summary says "0
  entries" (operator decision, PLAN-SECURITY-1-004 → a, "CI summary + warning"). A `CODEOWNERS` entry for the file is
  not part of this feature (a separate change).

### Key Entities

- **Exception entry**: one excepted package version, either an advisory entry or a linked entry. Fields per FR-002.
  Identity: ecosystem + package + version.
- **Advisory evidence**: the part of the OSV record the checks use (OSV id, aliases, modification time, withdrawn
  flag, the affected package with its ranges and listed versions), recorded in an advisory entry when it is added.
  Same fields as FR-002.
- **pnpm exclusion item**: one `minimumReleaseAgeExclude` string, derived from the npm entries of one package.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a valid entry, a patched version younger than 14 days is accepted by every age check that covers
  its ecosystem; without one, it is refused — shown by tests on both paths.
- **SC-002**: Each offline defect code of the plan's data model (Story 2 scenarios 1–10, 14 and 15, the split-exclusion,
  unused-entry, duplicate, fixes-mismatch, withdrawn, unsupported-range and malformed cases) fails the hygiene gate
  with a message naming the entry; each has a red-first test, and at least one planted defect runs as a gate plant.
- **SC-003**: Live-advisory mismatches (Story 2 scenarios 11–13) fail the online check, and differences that still
  support the entry are printed and pass; a service error, a malformed response or a missed deadline fails it too;
  with zero entries it reports "0 entries (no advisory lookup)" without an advisory or npm registry call — shown by
  tests with a controlled advisory, registry and index source, and by plants that reach the online path.
- **SC-004**: No version other than an entry's exact package and version is exempt: a test shows a young transitive
  dependency of an excepted version is still refused without an entry, and accepted with a valid linked entry.
- **SC-005**: With the empty file (the normal state), the installed packages are unchanged, and CI results are
  unchanged except where a locked crate is younger than 14 days (the Cargo age check, FR-011) or the new
  `supply-chain` gate cannot reach index.crates.io (fails closed; risk accepted by the operator, PLAN-CI-PERF-1-002 →
  a). Measured on
  the feature's pull request run and recorded with its run id in `docs/ci.md` "Performance budgets": the `hygiene`
  gate job grows by less than 15 seconds over its recorded 25 s (run 50823081041), the online check job finishes
  under the 2-minute first-feedback budget, and `all` stays under 8 minutes wall clock.
- **SC-006**: The four documentation places state the same rule; no tracked file still claims "no exclusions" or
  review-only Cargo enforcement unqualified; every gate list and count includes `supply-chain` (FR-012).

## Assumptions

- The repository settings Dependabot alerts and Dependabot security updates are turned on by the operator (requested
  2026-12-21; the API showed security updates disabled). Without them nothing proposes fixes automatically, but the
  manual path works.
- api.osv.dev is reachable from GitHub-hosted runners and from this environment without a credential; it is the only
  advisory source. The GitHub Advisory Database and RustSec are reached through OSV's GHSA and RUSTSEC records.
- Expiry is computed from the registry publish time (npm `time[version]`, crates.io sparse-index `pubtime`), copied
  into the entry by the add helper and re-read by the online check on every run, which fails on a mismatch
  ("publish time mismatch"). So the recorded time is the registry's, and removing an entry at expiry is safe: the
  version is then 14 days old.
- api.osv.dev, registry.npmjs.org and index.crates.io are reachable from GitHub-hosted runners without a credential.
  An index.crates.io outage blocks every pull request (the Cargo age check always runs, fail closed); accepted by the
  operator (PLAN-CI-PERF-1-002 → a).
- GitHub Actions versions are out of scope (they are SHA-pinned and have no age gate here). The separate 14-day check
  in `scripts/vendor/ocelle.mjs` is out of scope (#50).
- The constitution needs no amendment: the operator's decision of 2026-12-21 is the explicit approval Principle IX
  requires for relaxing a standard, and the relaxation is bounded by this spec.
