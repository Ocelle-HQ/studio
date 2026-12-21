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
- **Multi-event and multi-block ranges** (SPEC-2-02): OSV only recommends sorted events, and its reference
  evaluation (OSV schema, "Evaluation") sorts them first, so the check does too: within one range, the events are
  sorted by the ecosystem's semver order (`introduced: "0"` lowest; at an equal version, `introduced` before `fixed`
  and `last_affected`), then each `introduced` opens an affected interval that the next `fixed` (exclusive) or
  `last_affected` (inclusive) closes; an interval still open at the end runs to infinity. Listed order is never used:
  read in listed order, `[introduced 0, introduced 2.0.0, fixed 1.0.1, fixed 2.0.5]` would make the vulnerable 2.0.3
  "patched". Every block and every range counts. The patched-version rule (spec Context) is applied over the union.
- **`limit` events**: a range of the entry's package with a `limit` event fails closed ("unsupported range"), like a
  `GIT` range; no advisory for npm or crates.io in OSV is known to use one, so applying `limit` is not worth its
  code. Red tests cover unsorted events and a `limit` event.
- **Non-semver ranges** (SPEC-2-02): a range of type `GIT` (or any type other than `SEMVER` and `ECOSYSTEM`) for the
  entry's package makes the entry fail closed ("unsupported range"), because no version order can be proven. `npm`
  and `crates.io` `ECOSYSTEM` ranges use semver order.
- `versions[]`: a listed version equal to the entry's version means affected.

**Alternatives**: `/v1/query` by package and version (rejected for the check: it answers "affected", not "patched",
and cannot prove a fix); the GitHub Advisory API (rejected: needs a token through the proxy and is GitHub-only, while
OSV covers GHSA, CVE and RUSTSEC).

## R-03 The "vulnerable range" field (SPEC-2-03)

**Decision**: the field `fixes` names the range that makes the version patched: `{ "introduced": "…", "fixed": "…" }`
or `{ "introduced": "…", "last_affected": "…" }`, copied from one recorded evidence interval for the package, built
from the sorted events (R-02). The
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
version absent from the index fails closed ("not in index"). The bound for "cheap" (SPEC-2-08) is FR-014's: it runs
inside the new gate job, which must stay under the 2-minute first-feedback budget, with no new credential and no new
action. It runs on every run, with zero entries too (operator decision, squad plan round 1, PLAN-CI-PERF-1-002 → a,
"Always on"); spec FR-009, US1 scenario 4 and SC-005 say "no advisory lookup" accordingly, and an index.crates.io
outage blocking every pull request is a recorded, accepted risk (plan § Risks).

**Bounds** (PLAN-CI-PERF-1-003): all requests of the online check (index files, OSV records, packuments) go through
one pool of at most 8 concurrent requests, each with a 30 s timeout, under one overall deadline of 90 s from the
start of the online step; at the deadline every pending request is aborted and the check fails closed with
`supply-chain: deadline (90 s) exceeded` (exit 2). Sequential worst case without this: 63 × 30 s ≈ 31 min. The job has
`timeout-minutes: 3` and its proof-leg matrix entry `timeout: 8` (clean run plus three plants, each bounded by the
deadline). The fetch function, the per-request timeout, the deadline and the clock are injected; a test with a stalled
fetch and a fake timer shows the check fails at the deadline without waiting in real time.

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

- **Library split** (PLAN-CORRECTNESS-1-001): `scripts/supply-chain/exceptions.mjs` (built-ins only) exports
  `validateEntries(file, lockfiles, now)`, every offline defect code except `exclusion` and `age override`, used by
  the locked fetch, `check.mjs` and the hygiene rule; `scripts/supply-chain/workspace.mjs` (built-ins only) exports
  `checkWorkspaceAgreement(parsedWorkspace, entries)` (`exclusion`, and `minimumReleaseAge` = 20160 for `age
  override`), which takes YAML already parsed by its caller, and `checkAgeOverrides(files)` (R-13), a text scan. Only
  the hygiene rule calls the two workspace functions, parsing `pnpm-workspace.yaml` with the `yaml` package the
  hygiene job already fetches. Nothing in `scripts/supply-chain/` imports `yaml`, so the locked fetch and the
  `supply-chain` job never need it.
- **Offline rule** (FR-007, FR-008): a new hygiene rule `security-age-exception`, called from
  `scripts/check-hygiene.mjs`, so it runs on every hygiene run with the files and the current time: `validateEntries`
  plus the two workspace checks. It reports every defect of an entry, not only the first.
- **Online check** (FR-009, R-05): a new gate job `supply-chain` ("Gate: supply-chain"), Node built-ins only, no
  install, no fetch: `node scripts/supply-chain/check.mjs --online`. It runs on every pull request and push, never
  path-filtered (operator, SPEC-1-02 → A, reviews/spec/check-1-fixes.md). It first lists the entries (R-15), then runs
  `validateEntries` (not the workspace checks: the hygiene gate owns them), then the online steps. With zero entries
  it makes no OSV or npm registry call and prints "0 entries (no advisory lookup)"; the Cargo age check always runs.
  Every online check of every entry runs and every failure is printed (no short-circuit), so a plant's expected
  pattern does not depend on check order. It gets `gates/plants/supply-chain/plant.json`, a proof-leg matrix entry,
  an `all.needs` entry and the gate id in the proof record schema enum.
- **Q6 (operator, spec gate 2026-12-21, "Q6 Pass, show the change", approvals.md)**: when the live record differs from the recorded evidence but still supports the
  entry (exists, not withdrawn, lists the package, the version is patched, the entry id is the OSV id or an alias),
  the online check passes and prints the differing fields; it fails only when the live record no longer supports the
  entry. The offline rule still checks the recorded evidence for internal consistency.

**Plants** (PLAN-CI-PERF-1-001): plants run the gate's exact `ciCommand` on the runner's real clock, with no `--now`
(`scripts/gate-proof/lib.mjs` forbids a plant `command`), so no plant commits a timestamp that the passing of time can
turn into a different defect. `expectFailPattern` is a literal substring of the run's output (`output.includes` in
`scripts/gate-proof/lib.mjs`), not a regex; the hygiene patterns are the prefix `scripts/check-hygiene.mjs` prints,
`FINDING [<rule>] <file>: <message>`, where the message starts with the entry id and the code for an entry defect
(`scripts/supply-chain/exceptions.mjs`) and with `age override:` for an age setting (`scripts/supply-chain/workspace.mjs`).
The generator and its evidence live under `scripts/supply-chain/`, not `gates/plants/supply-chain/`, which holds only
`plant.json` and is created with the job in Phase 2 (deviation Q8, plan.md; the hygiene rules `plant-lintable` and
`gate-coverage` forbid anything else there):

| Gate | Plant | Overlay | `expectFailPattern` (only this path prints it) |
|---|---|---|---|
| `supply-chain` | `fix available` | generator `node scripts/supply-chain/plant-entry.mjs` writes `.github/security-age-exceptions.json` with one advisory entry for `semver@7.8.5` (in `pnpm-lock.yaml`), advisory `GHSA-c2qf-rxjj-qqgw` (fixed in 7.5.2), committed evidence fragment `scripts/supply-chain/fixtures/semver-evidence.json`, and `published` = run time − 1 day, `expires` = `published` + 14 days, `added` = run date | `npm:semver@7.8.5: fix available` (7.5.2 and later 7.x releases are years old, so this stays true) |
| `supply-chain` | `publish time mismatch` | the same generator | `npm:semver@7.8.5: publish time mismatch` (the real publish time is years before the run) |
| `supply-chain` | `not in index` | `Cargo.lock` anchored edit: the locked `serde` version becomes `999.0.0` | `cargo:serde@999.0.0: not in index` |
| `hygiene` | invalid entry | the same generator with `--advisory GHSA-bad` | `[security-age-exception] .github/security-age-exceptions.json: npm:semver@7.8.5: advisory` |
| `hygiene` | `age override` | `package.json` anchored edit adding `--config.minimum-release-age=0` to one script | `[security-age-exception] package.json: age override` |

The generated entry passes every offline check at any run time (not expired, in the lockfile, consistent evidence,
patched), so the supply-chain plants reach the online step; the exclusion agreement is not part of the
`supply-chain` offline run, so no `pnpm-workspace.yaml` overlay is needed. The generator takes `--now` (default: the
real clock) so a test can run it with the clock moved 15 and 400 days ahead and check that each plant's expected
pattern is still printed and that the hygiene plants print no `expired` for the generated entry.

**Alternatives**: the online check as a step of the hygiene job (rejected: a network failure would read as a hygiene
failure, and the hygiene gate is offline by design); path-filtered online job (rejected by the operator, SPEC-1-02 →
A, reviews/spec/check-1-fixes.md); committed plant entries (rejected: they turn `expired` 14 days later and never
reach the online path).

## R-07 What "valid" means for the locked fetch (SPEC-2-05)

**Decision**: the locked fetch imports the same library and applies `validateEntries` (R-06: shape, advisory evidence
and patched version, linked parent, lockfile closure, effective expiry against its `--now`), but not the workspace
checks (`exclusion`, `age override`: they need YAML, and the hygiene gate owns them). It reads
`<--root>/.github/security-age-exceptions.json`. A young version is accepted only
when a valid, unexpired npm entry names its exact registry name and bare version. An invalid file or invalid entry
grants nothing: young versions are refused as today, and the message names the entry's problem. It never refuses an
old-enough version because of a bad entry (the hygiene gate reports that), so the hygiene job can still fetch `yaml`
and report the defect clearly.

## R-08 Adding an entry

**Decision**: `node scripts/supply-chain/check.mjs add <npm|cargo> <name> <version> <advisory> --reason "…"` (and
`add-linked … --parent <name>@<version>`) fetches the OSV record (resolving a CVE or RUSTSEC alias through
`/v1/query` by package when `/v1/vulns/{id}` does not list the package), the registry publish time, writes the entry
into the file (sorted, two-space JSON) and, for npm, rewrites the one matching `minimumReleaseAgeExclude` item. It
refuses when the version is not patched, is already 14 days old (no entry needed), or fails the necessity rule
(R-11, R-12). A person can also write the entry by hand; the gates verify it either way.

**Editing `pnpm-workspace.yaml` without a YAML library** (PLAN-CORRECTNESS-1-001): `add` and `prune` run before any
install, so they use a line editor for the file's fixed shape, in `scripts/supply-chain/workspace.mjs`: the
`minimumReleaseAgeExclude:` key directly after the `minimumReleaseAge: 20160` line, followed only by `  - '<item>'`
lines, or absent. The editor replaces that block (or inserts it, or removes it when no npm entries remain) and
refuses with exit 1 when the file does not have that shape, so it never guesses. Tests cover insert, replace, remove
and the refusal; the hygiene gate re-checks the result with the real YAML parser.

## R-09 Node and semver

**Decision**: Node built-ins only (the locked fetch and the gate run before any install). A small semver comparator
(SemVer 2.0 precedence, pre-releases included, build metadata ignored) in the shared library; npm and Cargo versions are
both semver. Tests pin it against known orderings.

## R-10 CI budget (SC-005)

Baseline: run 50823081041, `hygiene` 25 s, first feedback 21 s, `all` 404 s wall clock. The new rule adds a JSON
parse and, with entries, one lockfile closure walk: well under 1 s. The `supply-chain` job: checkout plus Node setup
(about 15 s as in other no-install jobs) plus 0.3–2 s of index fetches, bounded by the 90 s deadline (R-05); its proof
leg runs the clean run and three plants of the same size. Neither touches the critical path (`proof (contract)`, about
400 s).

**Test cost** (PLAN-CI-PERF-1-004): the `scripts/supply-chain` tests run in `test:scripts`, which the hygiene gate runs
once and the hygiene proof leg runs once per run (clean run plus each plant: 18 plants today, 20 with the two new
ones, so 21 runs). Every network client, timeout, deadline and clock is an injected parameter; no test in
`test:scripts` waits in real time or opens a socket other than to localhost. Ceiling: the new tests add under 3 s to
`test:scripts`, so under 15 s to the hygiene job (with the rule) and about 21 × 3 s ≈ 63 s to the hygiene proof leg,
against its 10-minute timeout. Measured numbers for the hygiene job, the hygiene proof leg, the `supply-chain` job and
its proof leg go into `docs/ci.md` "Performance budgets" with the PR's run id.

## R-11 Necessity of an advisory entry (PLAN-SECURITY-1-001 → a, "Necessity rule")

**Decision**: an advisory entry is refused ("fix available") when, at its `added` date (00:00 UTC), the registry had a
patched version (same evidence, same rule) published at least 14 days before, on the entry version's compatible
line: same major when the major is 1 or more, same major and minor for `0.x`. Pre-releases do not count, and for
cargo neither do yanked versions. Sources: the npm packument (`versions`, `time`) and the crates.io index file
(`vers`, `pubtime`, `yanked`), the same documents the publish-time check already fetches, so no new host. `add`
refuses with this result; the online check recomputes it for every advisory entry, on the recorded evidence and on the
live OSV record, and refuses when either shows a fix (review R2-05, operator decision (a)): a recorded range narrowed
by hand cannot hide an old patched release. Evaluating at `added`, not at the
current time, keeps an entry stable for its 14 days: a patched version that only turns 14 days old later does not
invalidate it (operator answer of 2026-12-21 to Q7: (a) "At the added date").

**Bound on `added`** (PLAN-SECURITY-1-001, verify 1): an entry can be written by hand (R-08), so `validateEntries`
refuses ("added date") an `added` after today (UTC), before the UTC date of `published`, or, for a linked entry,
before its parent's `added`. `published` cannot be moved either, because the online check re-reads it (`publish time
mismatch`, R-04), and `expires` = `published` + 14 days; so `added` lies inside the entry's own 14-day life, and the
earliest date it can claim is one the add helper could really have run on. Example: `semver@7.8.5` published
yesterday with `added` = 2020-01-01 is refused offline ("added date"); with `added` = yesterday, 7.5.2 is years old,
so it is refused as `fix available`. Red tests for the bound: `added` one day after today, the UTC date of
`published` (passes), the day before it (refused), a linked entry the day before its parent's `added` (refused).
Red tests for the rule: an old patched version on the same line
(refused), only on another major (accepted), only a pre-release or a yanked crate (accepted), the boundary instant.

## R-12 Necessity of a linked entry (PLAN-SECURITY-1-002 → a, "Necessity check")

**Decision**: a linked entry is refused ("not required") unless (1) its package is a direct dependency of the
parent's excepted version, read from the parent version's published manifest (npm packument
`versions[v].dependencies`, `optionalDependencies` and `peerDependencies`; crates.io index line `deps[]`, matching
`package` when a dependency is renamed, else `name`), and (2) at the entry's `added` date no version of the package
published at least 14 days before satisfied that declared requirement (non-pre-release, and for cargo not yanked).
Requirements are evaluated by a built-ins range matcher in `exceptions.mjs`: npm ranges (`^`, `~`, `x`/`*`, hyphen,
comparators, `||`) and Cargo requirements (caret default, `~`, `=`, `<`/`>`, `*`, comma lists). A requirement it cannot
parse (an `npm:` alias, a URL, a tag) fails closed ("not required: unsupported requirement"). `add-linked` refuses
with this result; the online check recomputes it. The reference time is the entry's `added` date (operator answer
Q7 (a)), bounded as in R-11 ("added date"; a linked entry also not before its parent's `added`, so it cannot claim a
date before the parent's requirement could be read). A young transitive two levels below the excepted version therefore
cannot be excepted; the docs say so. Red tests: direct and satisfied by an old version (refused), direct and only
young versions satisfy (accepted), not direct (refused), unsupported requirement (refused), each range form.

## R-13 Age settings outside `pnpm-workspace.yaml` (PLAN-SECURITY-1-003 → a, "Fix in this op")

**Facts**: pnpm 11.18.0 declares `minimum-release-age` and `minimum-release-age-exclude` as config keys, so they can
come from environment variables (`pnpm_config_…`, `npm_config_…`), `--config.…` flags, `pnpm config set` or an
`.npmrc`, and would exempt versions with no entry. Today only comments mention the setting outside
`pnpm-workspace.yaml` (`.github/workflows/ci.yml`, `.github/actions/node/action.yml`).

**Decision**: `checkAgeOverrides(files)` scans, outside comments, `.github/workflows/*.yml`, `.github/actions/**`,
the `scripts` of every tracked `package.json` and any `.npmrc`, for `minimum[-_]?release[-_]?age` in any case (which
covers the exclude forms), and fails ("age override") on a match; the hygiene rule also fails when
`minimumReleaseAge` is not exactly 20160. A committed `.npmrc` is already a hygiene finding; this adds the reason.
Red tests: an env entry in a workflow, a `--config.minimum-release-age=0` flag in a composite action and in a
`package.json` script, an `.npmrc` key, `minimumReleaseAge: 1440`, and a comment that names the setting (passes).

## R-14 Effective expiry (PLAN-FRESH-1-001 → b, "Parent lives as long")

**Decision**: a linked entry's effective expiry is its own `expires`; an advisory entry's is the latest `expires`
among itself and the linked entries that name it. `expired` compares the current time with the effective expiry;
`prune` removes an advisory entry only when its effective expiry has passed (its linked entries have then expired
too), and the exclusion item goes with it. While kept past its own `expires`, the parent's version is old enough
anyway, so its exception grants nothing new; it stays only so the linked entry keeps its parent. Red tests: a child
published after its parent, at the parent's `expires` (no finding), at the child's `expires` (both expired), and
`prune` at each instant.

## R-15 Making entries visible (PLAN-SECURITY-1-004 → a, "CI summary + warning")

**Decision**: `check.mjs --online` first parses the file and, when it is readable, writes a table of every entry
(kind, `ecosystem:package@version`, advisory, effective expiry) to the file named by `$GITHUB_STEP_SUMMARY` (when set)
and prints one `::warning title=security age exception::<kind> <ecosystem:package@version> <advisory> expires
<effective expiry>` line per entry, before any check; with zero entries the summary says `0 entries`. `docs/ci.md`
tells the operator to look for these before merging. The summary path and the output stream are injected in tests.
A `.github/CODEOWNERS` entry for the exceptions file and `pnpm-workspace.yaml` is a separate, already queued change,
not this feature.
