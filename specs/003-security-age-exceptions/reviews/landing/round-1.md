---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: e9b08eb9361a3f9eca281b3e3db563db0723605f
head: f977a5c82572ddd598f446318e73ee729b3f0365
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is at e9b08eb, which is also the merge base,
and HEAD is at f977a5c. The last code-bearing commit is 4f17c09, which merges e9b08eb into the branch. f977a5c adds only
`reviews/phase-2/operator-accepted.md`. Class `governance-security`; lenses security, ci-perf and docs-hygiene
(`review-plan.mjs current`).

This is a fresh second opinion. It covers the correctness and fail-closed behaviour of the exceptions in
`scripts/supply-chain/` (offline rule, `check.mjs --online`, `add`, `add-linked`, `prune`, the Cargo age check, and
the OSV, npm and crates.io clients). It also covers the hygiene rule wiring, the locked fetch, the pnpm-workspace
agreement, the CI wiring and contract compatibility with `main`. I judged against spec.md, plan.md, contracts/,
data-model.md and the constitution.

On `tdd_check: fail`: the committed `tdd-check.json` of both phases records `status: fail`. Phase 1 has the base exit 2
and the yaml-less HEAD tests. Phase 2 adds the scaffold exit 2 caused by the `lockfileClosure` export. The operator
accepted both in writing (`reviews/phase-1/operator-accepted.md`, 2026-12-21; `reviews/phase-2/operator-accepted.md`,
2026-12-22, which also records R7-01 as resolved by the main merge). The causes are the red/green worktree tooling gap
(#63), not missing behaviour. I did not re-run `tdd-check.sh`: it writes phase evidence outside the landing scope, and
it would fail again for the same accepted reason. The committed red logs show assertion failures (`ERR_ASSERTION`) and
no module-not-found error in any red log (phase 1: phase and fix-1; phase 2: phase and fix-1, -2, -4 and -5). The
fix-5 red was reproduced independently in phase 2 round 6. So this approval rests on the operator's written
acceptance plus that evidence. It does not rest on a passing `tdd-check.sh`, which does not exist.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | note | `scripts/check-hygiene.mjs:269` (the `scanned` filter); `scripts/supply-chain/workspace.mjs:86-108` (`checkAgeOverrides`) | A committed `.pnpmfile.cjs` can turn the age rule off, and the hygiene gate does not see it. pnpm 11.18.0 loads `.pnpmfile.cjs` by default (bundled `pnpm.cjs:110973`, `:111166`) and applies its `hooks.updateConfig`. **Reproduction** (disposable worktree at f977a5c, not committed): add `.pnpmfile.cjs` with `module.exports = { hooks: { updateConfig(config) { config.minimumReleaseAge = 0; return config; } } };`. Then `pnpm config get minimumReleaseAge` prints `0` (it prints `20160` without the file), and `node scripts/check-hygiene.mjs` reports `hygiene: 0 finding(s)`. FR-017 and US2 scenario 14 list the places to scan (workflows, composite actions, `package.json` scripts, `.npmrc`), and pnpmfiles are not among them. So this breaks no requirement as written, and the feature itself adds no such file (FR-004). But it is a way past the "nothing else may" rule (US4, FR-012) that the gate does not see. No `.pnpmfile*` is tracked today. | None for this landing. Follow-up: fail `age override` on any tracked `.pnpmfile.cjs` / `.pnpmfile.mjs` (or on any pnpmfile that mentions the setting), and on the `pnpmfile` and `configDependencies` keys of `pnpm-workspace.yaml`. Add a hygiene plant. |
| L1-02 | note | `scripts/supply-chain/osv.mjs:141` (`osvRecord`) vs `scripts/supply-chain/exceptions.mjs:457` (`evidenceProblems`) | The producer and the consumer disagree on one shape. The online client accepts an OSV range with `events: []`, and `add` copies it into `evidence.affected`. The offline rule then calls the same evidence `malformed`. Probe: for semver@7.8.5, with one valid range plus one range `{type: 'SEMVER', events: []}`, `patchedDefect` and `fixesDefect` both return null, so `add` would write the entry. `validateEntries` then reports `npm:semver@7.8.5: malformed: evidence.affected is not a list of OSV affected blocks`. This fails closed: the gate goes red and nothing is granted. | None for this landing. Optional: make `add` refuse (or drop) empty-event ranges with a clear message, or run `validateEntries` on the written entry before writing. |
| L1-03 | note | `scripts/supply-chain/exceptions.mjs:221` (`npmSets`) | The npm range matcher rejects a bare `v`-prefixed exact requirement (`v1.2.3` throws "unsupported requirement"). It accepts `=v1.2.3`, and npm accepts both. A parent that declares a dependency as `v1.2.3` therefore makes a legitimate linked entry fail with `not required: unsupported requirement`. This fails closed, as R-12 intends for anything the matcher cannot read. | None. Optional: accept the bare `v` prefix. |
| L1-04 | note | `docs/ci.md:161` ("Installs per run") | This is pre-existing and not introduced here. The row says 12 frozen installs (6 gates, 6 legs). There are 7 frozen-install gates (`contract`, `mission-shell`, `eslint`, `stylelint`, `no-io`, `data-driven`, `manifest`), and `docs/ci.md` itself speaks of "14 cold installs". This change correctly updated the row above it (Jobs per run: 24, 11 gates), and `supply-chain` adds no install, so FR-012 is met. | None for this landing; a docs follow-up. |

There are no blocking findings.

## Contract fidelity

- **Offline rule (FR-002, FR-007, FR-008; data-model § Defects).** `validateEntries` (`exceptions.mjs:494-603`)
  reports every V-code in data-model: `malformed` (file and entry, including an `osv_id` that is not an OSV id and a
  prototype-named ecosystem), `advisory`, `version`, `duplicate` (neither copy is granted), `not affected`,
  `advisory mismatch`, `withdrawn`, `unsupported range`, `not a fix`, `fixes mismatch`, `expiry`, `added date`,
  `expired`, `no parent`, `not in closure` and `unused entry`.
  - It reports every defect of an entry, not just the first.
  - A file-level defect leaves `valid` empty. A linked entry is granted only with a granted parent.
  - I checked every throwing path (`compareSemver`, `sortEvents`). Each is reached only after `unsupported()` has
    proved every event version parses, or after `isExactVersion`. So a crafted file cannot crash the rule into a
    non-finding.
  - Expiry is `now >= effectiveExpiry`. The effective expiry is the maximum of the advisory entry's own expiry and the
    expiries of its linked entries (R-14).
- **Patched-version rule (spec Context).** Events are sorted in semver order (`sortEvents`), and a `limit` event or a
  non-SEMVER/ECOSYSTEM range gives `unsupported range`. A listed version, or any interval containing the version, gives
  `not a fix`. A `fixed` at or below the version, or a `last_affected` below it, is required. My probes gave the expected
  result on each case:
  - multi-range gaps: patched;
  - unsorted events: patched;
  - GIT ranges: unsupported;
  - `limit` events: unsupported;
  - a version below every range: not a fix;
  - a re-introduced range: not a fix;
  - a listed version: not a fix;
  - empty ranges: not a fix;
  - a pre-release fix: patched.
- **Workspace agreement (FR-003, FR-004, FR-017).** `checkWorkspaceAgreement` requires
  `minimumReleaseAge === 20160` (a string `"20160"` fails) and an exact set equality between the derived
  `name@v1||v2` items and the listed ones. It refuses a bare name, a scoped bare name, a wildcard, a range, a split
  package, an unmatched or differing item and a non-list. `check-hygiene.mjs` parses the workspace with `yaml`
  (merge keys resolved). A parse error, an empty or comment-only document, and a missing file are each a finding, never
  a skip. `checkAgeOverrides` matches `minimum[-_]?release[-_]?age` case-insensitively outside comments. It catches the
  `pnpm_config_*` and `npm_config_*` variables (with or without `_exclude`), `--config.` flags and `.npmrc` keys at any
  depth, and `package.json` scripts. The one gap I found is outside FR-017's list (L1-01).
- **Locked fetch (FR-005, FR-006, R-07).** `checkPackument` skips only the age refusal, and only for
  `name@bareVersion` in the excepted set. Integrity, tarball host and every other refusal and exit code are unchanged.
  `readExceptions` takes the set from `validateEntries(...).valid`: npm entries that are valid and unexpired at
  `--now`, read under `--root`. A missing, invalid or malformed file grants nothing, and the refusal names the problem.
  An old-enough version is never refused because of a bad entry. A transitive dependency needs its own entry (SC-004,
  `locked-fetch.test.mjs:352`).
- **Online gate (FR-009, FR-018; contracts/cli.md).** `runCheck` (`check.mjs:438-470`) runs in this order:
  1. It lists every entry in `$GITHUB_STEP_SUMMARY` and as one `::warning` each, before any check, whenever the file
     parses. With zero entries the summary says "0 entries".
  2. It runs `validateEntries`.
  3. With zero entries it prints `0 entries (no advisory lookup)` and makes no OSV or npm call.
  4. Otherwise, for each entry with a usable identity, it re-reads the publish time (exact ms), the live OSV record and
     necessity. The live OSV check covers: 404 (`advisory not found`), `withdrawn`, `osv id mismatch`, the package not
     listed, the version not patched, and an id that is neither the live id nor an alias. Necessity is `fix available`
     on both the recorded and the live ranges, or `not required` with peer, optional and normal dependencies and
     Cargo renames.
  5. It runs the Cargo age check, always.

  Each check is wrapped in `guarded`, so nothing short-circuits. A refusal exits 1. An `Unverifiable` error exits 2
  and wins over a refusal. An unexpected error exits 2. A difference that still supports the entry is printed, not
  failed (Q6). Output lines are made single-line, and `::warning` data is escaped, so registry or OSV strings cannot
  inject workflow commands.
- **Clients and deadline (FR-009, FR-014).** The pool allows at most 8 requests in flight, with a 30 s timeout each
  and one 90 s deadline. At the deadline it aborts every active request and rejects every queued one, and later
  requests reject at once. There is no retry. A 404 is an answer, and any other status, a network error or a malformed
  body is `Unverifiable`. Network use is limited to api.osv.dev, registry.npmjs.org and index.crates.io, with no
  credential.
- **Cargo age check (FR-011).** It covers every `registry+`/`sparse+` crate in `Cargo.lock`. The source is checked
  before any lookup (a foreign registry is refused without a request). A missing version or `pubtime` is `not in index`,
  and `< 14 days` without a valid cargo entry is `too young`. A failed index read is counted as unverified, never as
  old.
- **Helpers (FR-015, FR-016; R-08).** `add` resolves a CVE or RUSTSEC alias through `/v1/query` and refuses
  `withdrawn`, `not a fix`, "already 14 days old" and `fix available` (judged at `added` = today UTC). It records the
  registry publish time verbatim and `expires` = publish time + 14 days. `add-linked` refuses `no parent`,
  `not in closure`, "already old" and `not required`. `prune` uses the effective expiry. Writes go through
  `editExclusions`, which is computed before any write, so a refusal leaves both files untouched. L1-02 is the one
  shape mismatch between `add` and the offline rule, and it fails closed.
- **CI wiring.** The `supply-chain` job has `name: "Gate: supply-chain"`, `timeout-minutes: 3`, `contents: read`, the
  pinned checkout, `./.github/actions/node` with no pnpm, fetch or install, and step `id: gate`. It is never
  path-filtered. The proof-leg matrix has the entry with `timeout: 8` and no pnpm, fetch or install. `all.needs`
  includes `supply-chain`, and `all` requires `.result == "success"` for every need, so a skipped job fails `all`
  (FR-010). The proof-record schema enum gains `supply-chain`. `gates/plants/supply-chain/` holds only `plant.json`
  (Q8). The three supply-chain plants expect patterns that only the online path prints, so a network error (exit 2,
  "could not verify") cannot satisfy them.
- **Compatibility with main.** `configFindings(root, files, yaml)` has the same signature as on `main`. The change to
  `check-hygiene.mjs` is purely additive (one call and two helpers). `scripts/hygiene/rules.mjs`,
  `scripts/gate-proof/lib.mjs`, `scripts/gate-proof.mjs` and `gates/dormant.json` are unchanged against `main`. The
  hygiene plant descriptor only appends entries 21 and 22, and earlier indices and the single `ciCommand` are kept and
  asserted. The test entry points only add imports: two in `scripts/hygiene/index.js`, the new
  `scripts/supply-chain/index.js`, and `scripts/supply-chain` in `test:scripts`. The `activePlantDirs` expectation
  gains `supply-chain`.
- **Constitution.** VII: new files hold package names, advisory ids and timestamps only, and `pnpm hygiene` gives 0
  findings. VIII: red-first evidence, with the tooling gap accepted by the operator. IX: the operator's decision of
  2026-12-21 is the approval of the relaxation. Each entry's approval is the operator's merge (FR-013), and the docs say
  agents never merge such a PR. X: commits are signed off.

## Lenses

- **security.** The rule fails closed everywhere I probed:
  - a missing, malformed or non-object file;
  - unknown fields and `__proto__`;
  - non-semver event versions;
  - unsupported npm or Cargo requirements (`latest`, `npm:`, `workspace:`, `file:`, `git+`, `github:`, `a/b`);
  - a CRLF lockfile (an empty closure, so `not in closure` / `unused entry`);
  - a non-crates.io Cargo source;
  - network errors, HTTP errors and malformed bodies;
  - the deadline.

  An invalid entry never widens the locked fetch. pnpm's own exclusion list must match the file exactly, so pnpm cannot
  be widened past the entries without the hygiene gate failing. The residual gap is L1-01 (pnpmfile `updateConfig`),
  outside the spec's enumeration and with no such file in the repository, so it is a follow-up. No new third-party
  action, secret or credential is added (FR-014).
- **ci-perf.** On f977a5c (run 51082045623, checks API):
  - `Gate: supply-chain`: 13 s (14:26:48Z-14:27:01Z);
  - `Gate: proof (supply-chain)`: 14 s;
  - `Gate: hygiene`: 24 s;
  - `Gate: proof (hygiene)`: 144 s against its 10-minute budget;
  - `Gate: all`: done at 14:32:43Z, about 6 min wall time from 14:26:48Z.

  These are within SC-005 and FR-014. Hygiene grows less than 15 s over the recorded 25 s, the online job is under
  2 minutes, and `all` is under 8 minutes. `docs/ci.md` records the measured runs. Locally, `node --test
  scripts/supply-chain` (195 tests) takes 0.76 s, and the online check with the empty file takes 0.53 s (63 crates).
  No test waits in real time or opens a socket.
- **docs-hygiene.** The README, `docs/ci.md` (Lean gate set, Architecture, Locked fetch, Run budget, Performance
  budgets, Supply chain, Security age exceptions, local commands), `pnpm-workspace.yaml`, `.github/dependabot.yml`,
  `Cargo.toml` (new comment above `[workspace.dependencies]`, the line-11 comment kept), and the headers of
  `ci.yml`, `action.yml` and `locked-fetch.mjs` all state the same rule and name the file.
  - `git grep -i "no exclusion"` outside this feature's records finds only a test title.
  - Every gate list I found includes `supply-chain`.
  - The docs cover the entry fields, add and remove, Dependabot, operator-only merge, the summary and warning listing,
    and the repository settings (US4).
  - No absolute home, temp or root path is added (only prose mentions inside earlier review rounds).
  - L1-04 is a pre-existing count error next to a row this change corrected.

## Test quality

- Coverage maps to the spec:
  - US1 scenarios 1-5 and SC-004: locked-fetch tests at `locked-fetch.test.mjs:170-374`, including the peer-suffixed
    bare-version match;
  - US2 scenarios 1-10, 14 and 15, and every V-code: one test per code in `exceptions.test.mjs`;
  - workspace and age-override codes: `workspace.test.mjs` and the end-to-end `security-age-exception.test.mjs` through
    `check-hygiene.mjs`;
  - US2 scenarios 11-13, the Q6 differences, fail-closed exits and the deadline: `check-online.test.mjs`;
  - US3 (RUSTSEC without an alias, cargo necessity with yanked versions and renames) and the Cargo age check:
    `cargo-age.test.mjs`;
  - FR-018 listing, including on a failing run: `check-online.test.mjs:192-246`;
  - the CI wiring: `supply-chain-gate.test.mjs`.
- The expiry tests control the clock, including the boundary instant and a linked entry published after its parent
  (FR-008).
- I found no `skip`, `only` or `todo`, and no swallowed error. The one `if (message)` in `check-online.test.mjs:442` is
  a table branch, and both arms assert.
- Since the last phase red commit d12e6e7, only additive test changes landed, and both were reviewed in phase 2:
  - fix-5 red 044706d adds the empty-workspace test and an optional `workspace` parameter;
  - b9679c0 adds a `performance` import to the timing test, with unchanged assertions.

  No test was weakened.
- The timing test in `pnpm-lock-reader.test.mjs` bounds 160 000-character lines at 1000 ms. That is far above the
  measured linear time and far below the quadratic one, so it is a meaningful, non-flaky guard.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `pnpm test:scripts` | f977a5c | pass, 564/564, 0 skipped |
| `node --test scripts/supply-chain` | f977a5c | pass, 195/195, 0.76 s |
| `node --test tooling/speckit/test/*.test.mjs` | f977a5c | pass, 43/43 |
| `pnpm hygiene` (sync-check and `check-hygiene.mjs`) | f977a5c | pass: in sync, `hygiene: 0 finding(s)` |
| `pnpm lint` | f977a5c | pass (exit 0) |
| `node scripts/supply-chain/check.mjs` (offline) | f977a5c | pass: `0 entries, no offline defect` |
| `node scripts/supply-chain/check.mjs --online` (live api.osv.dev, registry.npmjs.org, index.crates.io) | f977a5c | pass: `0 entries (no advisory lookup)`, `cargo: 63 crates at least 14 days old`, 0.53 s |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | f977a5c | pass: `supply-chain proven (clean 0, planted 1, 1846 ms)`; the excerpt shows `fix available`, `publish time mismatch` and `cargo:serde@999.0.0: not in index`; the tree was clean afterwards |
| `node scripts/gate-proof.mjs leg --gate hygiene` | f977a5c | pass: `hygiene proven (clean 0, planted 1, 145370 ms)`; the tree was clean afterwards |
| `node scripts/gate-proof.mjs coverage` | f977a5c | ok |
| CI, checks API (`commits/<sha>/check-runs`) | 4f17c09 (run 51080259725), f977a5c (run 51082045623) | 26/26 success on each: 24 `Gate:` jobs plus `SonarCloud` and `SonarCloud Code Analysis` |
| Boundary probes of `satisfies`, `patchedDefect`, `checkAgeOverrides`, `checkWorkspaceAgreement`, `splitExclusionItem` and `validateEntries` (scratch scripts, not committed) | f977a5c | as in Findings and Contract fidelity |
| The pnpmfile probe (disposable worktree, removed afterwards) | f977a5c | reproduces L1-01 |
| `.specify/extensions/story/scripts/tdd-check.sh 1` and `2` | — | **not run** at f977a5c: they write phase evidence outside the landing scope, and they fail in this environment for the operator-accepted reason. The recorded results are `fail` at b445fff (phase 1) and 88d3a01 (phase 2). |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run locally: the change touches no Rust source (only a `Cargo.toml` comment). `Gate: rust` and `Gate: proof (rust)` are green in CI on f977a5c. |

The local Node is 22.23.5, and the repository pins 22.22.2, so pnpm warns about the engine. CI uses the pinned
version, and all results above match CI.

## Earlier findings

This is landing round 1. Phase 2 round 7 had three blocking rows. R7-01 (no CI run on the candidate) is resolved: CI is
26/26 green on 4f17c09 and on f977a5c. The operator accepted R7-02 and R7-03 in writing, in
`reviews/phase-2/operator-accepted.md` (2026-12-22). The phase-1 round-1 blockers are covered by
`reviews/phase-1/operator-accepted.md`. No code changed after phase 2 round 7's code candidate (0a3ee2b) except the main
merge 4f17c09. That merge brings triage 021's governance files (`.specify/memory/constitution.md`, `classes.json`,
`constitution-ii.test.mjs`, and that feature's records). In `package.json` it only appends the new test to
`test:scripts` and keeps `scripts/supply-chain` in it. It touches no file of this feature's mechanism, and the checks
above pass on the merged tree.
