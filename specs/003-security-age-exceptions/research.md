# Research: verified, time-boxed security exceptions to the 14-day release age

Facts checked on 2026-12-21 in this repository and against the pinned tools. Each item: decision, rationale,
alternatives.

## R-01 pnpm 11.18.0 `minimumReleaseAgeExclude` grammar and matching

**Facts** (bundled source of the pinned pnpm 11.18.0, `config/version-policy`, `parseVersionPolicyRule`,
`evaluateVersionPolicy`, and `pickPackageFromMeta` in the resolver):

- An item is `name`, `name@1.2.3`, `@scope/name@1.2.3` or `name@1.2.3||1.2.4`. The name/version split is the first `@`
  after position 0 for scoped names. Every version must pass `semver.valid` (a range is `INVALID_VERSION_UNION`); a
  name containing `*` together with versions is `NAME_PATTERN_IN_VERSION_UNION`.
- A bare name (no `@version`) returns `true`: every version of that package is exempt.
- Rules are evaluated in order and the **first** rule whose name matches returns; a later item for the same name is
  never reached. Two versions of one package must therefore be one `name@a||b` item.
- The resolver calls the policy with `meta.name` (the registry package name, not an alias) and filters the packument
  by publish date, keeping the listed `trustedVersions`. Versions are registry version strings: a lockfile snapshot's
  peer suffix (`1.2.3(peer@x)`) never takes part. Dependencies are resolved separately, each through the same filter,
  so an exact exclusion never exempts the excepted version's dependencies.

**Decision**: items are exactly `name@v` or `name@v1||v2…` (versions sorted by semver order, so the derived item is
canonical), one per npm package with entries. The locked fetch matches on the registry name and the bare version
(`bareVersion` already strips the peer suffix), the same rule pnpm applies. This answers the spec's open item on
peer-suffixed snapshots.

**Alternatives**: one item per version (rejected: pnpm silently ignores the second); generating
`pnpm-workspace.yaml` (rejected: the hygiene gate verifies the hand-written item instead, so the file stays readable
and a reviewer sees the exclusion in the diff).

## R-02 OSV record shape and lookup

**Facts** (`GET https://api.osv.dev/v1/vulns/GHSA-c2qf-rxjj-qqgw`, reachable without credentials from this
environment): top-level `id`, `aliases` (here `CVE-2022-25883`), `modified`, optional `withdrawn`, and `affected[]`,
each with `package {ecosystem, name, purl}`, `ranges[] {type, events[]}` and optional `versions[]`. One package can
appear in **several** `affected` blocks (semver: three blocks, one per major line). RustSec records are served under
`RUSTSEC-…` ids. Ecosystem strings are `npm` and `crates.io`.

**Decisions**:

- The evidence records `osv_id`, `aliases`, `modified`, `withdrawn` (null when absent) and `affected`: every
  `affected` block whose package matches the entry (ecosystem and name), with its `ranges` and `versions`, and
  nothing else of the record. Blocks for other packages are not recorded.
- The entry's `advisory` must be `osv_id` or one of `aliases` (spec Story 2 scenario 4). The online check fetches
  `/v1/vulns/{osv_id}`; a CVE or RUSTSEC id that OSV serves only as an alias is resolved when the entry is added
  (R-08), never at check time.
- **Multi-event and multi-block ranges** (SPEC-2-02): within one range, events are read in order; each `introduced`
  opens an affected interval that the next `fixed` (exclusive) or `last_affected` (inclusive) of the same range
  closes; an interval still open at the end runs to infinity. `introduced: "0"` means from the lowest version. Every
  block and every range counts. The patched-version rule (spec Context) is applied over the union.
- **Non-semver ranges** (SPEC-2-02): a range of type `GIT` (or any type other than `SEMVER` and `ECOSYSTEM`) for the
  entry's package makes the entry fail closed ("unsupported range"), because no version order can be proven. `npm`
  and `crates.io` `ECOSYSTEM` ranges use semver order.
- `versions[]`: a listed version equal to the entry's version means affected.

**Alternatives**: `/v1/query` by package and version (rejected for the check: it answers "affected", not "patched",
and cannot prove a fix); the GitHub Advisory API (rejected: needs a token through the proxy and is GitHub-only, while
OSV covers GHSA, CVE and RUSTSEC).

## R-03 The "vulnerable range" field (SPEC-2-03)

**Decision**: the field `fixes` names the range that makes the version patched: `{ "introduced": "…", "fixed": "…" }`
or `{ "introduced": "…", "last_affected": "…" }`, copied from one recorded evidence interval for the package. The
offline check fails ("fixes mismatch") unless that interval is in the recorded evidence and its `fixed` is at or below
the version (or its `last_affected` below it). It is the human-readable answer to "which vulnerability does this
version close", and it is verified, so it cannot drift from the evidence.

**Alternatives**: drop the field (rejected: the operator's brief names it; it is what a reviewer reads first).

## R-04 Publish time and expiry (SPEC-2-07)

**Facts**: npm `time[version]` in the packument (already read by the locked fetch); crates.io sparse index entries
carry `pubtime` (`https://index.crates.io/se/rd/serde`, every line has it, RFC 3339 UTC).

**Decision**: the add helper (R-08) copies the publish time from the registry; the online check also re-reads it and
fails when it differs from the recorded `published` ("publish time mismatch"). So the recorded time is always the
registry's, the expiry (`published` + 14 × 24 h) is exact, and removing an expired entry is safe: the version is then
14 days old. The spec's assumption that the time is not re-read online is replaced by this (applied to the spec by the
squad fix).

**Alternatives**: trust the recorded time (rejected: an earlier-than-real time makes removal unsafe, SPEC-2-07).

## R-05 Automated Cargo age check (FR-011, SPEC-2-08)

**Facts**: `Cargo.lock` holds 63 registry crates. Fetching the 63 sparse-index files from `index.crates.io` (a static
CDN, no credential, no API rate limit) and reading `pubtime` for each locked version took 341 ms in this environment;
no locked crate is younger than 14 days today (checked 2026-12-21).

**Decision**: add it. The online gate checks every registry crate in `Cargo.lock`: its `pubtime` must be at least 14
days before now, unless a valid unexpired cargo entry names that exact crate and version. A missing `pubtime` or a
version absent from the index fails closed. The bound for "cheap" (SPEC-2-08) is FR-014's: it runs inside the new gate
job, which must stay under the 2-minute first-feedback budget, with no new credential and no new action.

**Alternatives**: the crates.io API (`/api/v1/crates/{name}/{version}`; rejected: its crawler policy is one request a
second, about 63 s a run); review only (rejected: the check is cheap and makes Cargo enforce the same rule as npm).

**Consequence**: Dependabot cargo PR #46 (young transitive crates) will be red on this gate until its crates are 14
days old, which is the rule, now enforced instead of reviewed.

## R-06 Where the checks run and how the gate is proven

**Facts**: the hygiene job fetches `yaml` and `ajv` through the locked fetch and runs `pnpm hygiene` (sync-check, then
`scripts/check-hygiene.mjs`). Gate structure (`checkGateStructure`): every gate job id equals one proof-leg matrix entry
and one `gates/plants/<gate>/` directory, and `all.needs` is exactly the gate jobs, `proof-leg` and `proof`. The proof
record schema enumerates the gate ids (`kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`).

**Decisions**:

- **Offline rule** (FR-007, FR-008): a new hygiene rule `security-age-exception`, called from
  `scripts/check-hygiene.mjs`, so it runs on every hygiene run with the files and the current time. It has its own
  plant in `gates/plants/hygiene/plant.json`.
- **Online check** (FR-009, R-05): a new gate job `supply-chain` ("Gate: supply-chain"), Node built-ins only, no
  install, no fetch: `node scripts/supply-chain/check.mjs --online`. It runs on every pull request and push, never
  path-filtered. With zero entries it makes no OSV call and prints "0 entries"; the cargo age check always runs. It
  gets `gates/plants/supply-chain/plant.json`, a proof-leg matrix entry, an `all.needs` entry and the gate id in the
  proof record schema enum.
- **Q6 (operator, 2026-12-21: B)**: when the live record differs from the recorded evidence but still supports the
  entry (exists, not withdrawn, lists the package, the version is patched, the entry id is the OSV id or an alias),
  the online check passes and prints the differing fields; it fails only when the live record no longer supports the
  entry. The offline rule still checks the recorded evidence for internal consistency.

**Alternatives**: the online check as a step of the hygiene job (rejected: a network failure would read as a hygiene
failure, and the hygiene gate is offline by design); path-filtered online job (rejected by the operator, Q2 A).

## R-07 What "valid" means for the locked fetch (SPEC-2-05)

**Decision**: the locked fetch imports the same library and applies the full **offline** validation of the file
(shape, advisory evidence and patched version, linked parent, lockfile closure, expiry against its `--now`), but not
the `pnpm-workspace.yaml` agreement (that needs YAML; the hygiene gate checks it). A young version is accepted only
when a valid, unexpired npm entry names its exact registry name and bare version. An invalid file or invalid entry
grants nothing: young versions are refused as today, and the message names the entry's problem. It never refuses an
old-enough version because of a bad entry (the hygiene gate reports that), so the hygiene job can still fetch `yaml`
and report the defect clearly.

## R-08 Adding an entry

**Decision**: `node scripts/supply-chain/check.mjs add <npm|cargo> <name> <version> <advisory> --reason "…"` (and
`add-linked … --parent <name>@<version>`) fetches the OSV record (resolving a CVE or RUSTSEC alias through
`/v1/query` by package when `/v1/vulns/{id}` does not list the package), the registry publish time, writes the entry
into the file (sorted, two-space JSON) and, for npm, rewrites the one matching `minimumReleaseAgeExclude` item. It
refuses when the version is not patched or is already 14 days old (no entry needed). A person can also write the entry
by hand; the gates verify it either way.

## R-09 Node and semver

**Decision**: Node built-ins only (the locked fetch and the gate run before any install). A small semver comparator
(SemVer 2.0 precedence, pre-releases included, build metadata ignored) in the shared library; npm and Cargo versions are
both semver. Tests pin it against known orderings.

## R-10 CI budget (SC-005)

Baseline: run 50823081041, `hygiene` 25 s, first feedback 21 s, `all` 404 s wall clock. The new rule adds a JSON
parse and, with entries, one lockfile closure walk: well under 1 s. The `supply-chain` job: checkout plus Node setup
(about 15 s as in other no-install jobs) plus 0.3–2 s of index fetches; its proof leg runs a few plants of the same
size. Neither touches the critical path (`proof (contract)`, about 400 s). Measured numbers go into `docs/ci.md`
"Performance budgets" with the PR's run id.
