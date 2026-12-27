---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 8b6969c38f9171c19f872ccd445d7f369eaa1ed6
head: 8782d675fee79b33cb29160d12c5bb971ff9be75
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD` for PR #74. `origin/main` is at 0052619, the merge base
is 8b6969c and HEAD is 8782d67 (the PR head, read back from the REST API). Class `governance-security`, lenses
security, docs-hygiene and ci-perf (`review-plan.mjs current`). Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`). This is landing round 1 of 1 (`landing_rounds: 1`
in `tooling/speckit/governance/bounds.json`).

This is a fresh second opinion. It covers the licence rule (`scripts/hygiene/licence.mjs`), the community-file e-mail
scope (`scripts/hygiene/rules.mjs`), the template checks (`scripts/hygiene/community-templates.mjs`), the narrowed
gate-text pattern in `scripts/check-hygiene.mjs`, contract compatibility with the existing rules, plants and gates, the
three lenses, and test quality.

On `tdd_check: fail`: each phase's committed `tdd-check.json` records `status: fail` with "tests fail at HEAD". The
phase reviews trace this to the story worktree having no npm install (studio#63, mission 014 not yet landed). Each
phase was accepted by the operator in writing at the escalation gate (`reviews/phase-{1,2,3}/operator-accepted.md`).
The `implement-before-014` and `feature` rows of `approvals.md` record that the operator chose to implement before
014 and accepts a red tdd-check caused only by #63. I did not re-run `tdd-check.sh`: its output is phase evidence
outside the landing scope, and it would fail again for the same reason. Instead I reproduced red and green myself with
dependencies installed (see Checks run). Every test the phases added fails on an assertion at its red commit and
passes at HEAD. So this approval rests on the operator's written acceptance plus that reproduction. It does not rest
on a passing `tdd-check.sh`, because there is none.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | note (follow-up) | `scripts/hygiene/licence.mjs:40-50` | When a `package.json` repeats the `license` key, the last value wins: `{"license":"MIT","license":"Apache-2.0"}` passes (probed). This matches `JSON.parse` and npm, so the effective licence really is Apache-2.0 and no FR-001 requirement is broken. But a reader sees MIT first. Also, the reported line comes from the first line that starts with `"license"`, and is 0 when the key is not at a line start (single-line JSON). | None for this landing. Follow-up: flag a repeated top-level `license` key as `cannot read the licence safely`, as the Cargo reader already does for a second key in one table. |
| L1-02 | note (follow-up) | `scripts/hygiene/licence.mjs:179-182`, `:190-198` | Workspace inheritance is always judged against the repository-root `Cargo.toml`, never against the crate's real workspace root (a nested workspace, or `package.workspace = "<path>"`). Probes: `n/m/Cargo.toml` with `license.workspace = true` under a nested `n/Cargo.toml` whose `[workspace.package]` licence is MIT passes, but `n/Cargo.toml` itself is a finding. So the gate still fails closed whenever that root is first-party. It can be bypassed only if the real workspace root is git-ignored or under `vendor/ocelle/`. No such crate exists, and FR-001 states the rule in terms of "the workspace licence". | None for this landing. Follow-up: resolve inheritance against the nearest enclosing first-party `[workspace]` (or the `package.workspace` path), and fail when that root is outside the checked set. |
| L1-03 | note (follow-up) | `scripts/hygiene/rules.mjs:301-307` | This confirms phase 2's R1-03 at HEAD. The strict e-mail mode covers exactly the FR-010 paths. An address in `.github/SECURITY.md` or `docs/CONTRIBUTING.md` gives no finding (probed end to end with `check-hygiene.mjs` in a scratch worktree), yet GitHub reads community files from `.github/` and `docs/` too, `.github/` first. `.github/PULL_REQUEST_TEMPLATE/*.md` is outside the scope as well. None of these files exists, and the spec names only the root files, so no requirement is broken. | Follow-up: when a community file is added under `.github/` or `docs/`, widen `COMMUNITY_FILES` in the same change, or widen it now to the GitHub lookup paths. |
| L1-04 | note | `scripts/hygiene/rules.mjs:330-331` | In the community files the scp exemption skips any `git@<host>` that is followed directly by `:`. So prose such as "write to git@corp.test: …" would pass. A clone URL (`git@github.com:owner/repo`) is correctly not an address, and the test pins this (`public-repo.test.mjs`, "leaves an scp-style git remote alone"). This is a low-risk residual. | None required. Optional: in community files, skip only when the `:` is followed by a path character. |
| L1-05 | note | `approvals.md` (feature row) vs PR #74 body | The feature gate note says to enable private vulnerability reporting "before merge". The PR body says the operator enables it "after landing, as US3 specifies". US3 scenario 3 only requires the PR description to tell the operator to enable it, which the body does, so the requirement is met. The two records disagree on timing. | The orchestrator confirms the timing with the operator before merge. No code change. |

There are no blocking findings.

## Contract fidelity

- **Licence rule, scope (FR-001, Key Entities).** `checkLicences` filters the gate's own `git ls-files -co
  --exclude-standard` list by basename (`package.json`, `Cargo.toml`, `package.yaml`, `package.json5`). It excludes
  only `${VENDOR_DIR}/`, where `VENDOR_DIR = 'vendor/ocelle'` (`scripts/vendor/integrity.mjs:11`), as a prefix from the
  root. My probes: `vendor/ocelle/x/package.json` (MIT) is not checked. `vendor/ocelle-x/package.json`,
  `Vendor/ocelle/package.json`, `vendor/other/…` and `packages/x/vendor/…` are all findings. `package.yaml` and
  `package.json5` always give a finding.
- **Licence rule, package.json.** A missing key, a non-string value, an SPDX expression, `"private": true` without a
  licence, `null`, a top-level array and a `__proto__`-nested licence are all findings. A BOM or invalid JSON fails
  closed. Only an own top-level `license` equal to `Apache-2.0` passes (`Object.hasOwn`). The deprecated `licenses`
  array alone is a finding.
- **Licence rule, Cargo.toml (fail-closed).** I probed these constructs, and each is a finding: a top-level
  `license`; `package.license` before `[package]`; an inline `package = { license = … }` at the top or under
  `[workspace]`; a quoted `"license"` key with another value; `[ "package" ]` headers; `license` after a multi-line
  array, including a `]` inside a string; tab separators; trailing comments; `license-file` alone; a virtual manifest
  with no `[workspace.package]`; `{ workspace = false }`; `{ workspace = true, x = 1 }`; `{ workspace = true_x }`;
  `license.workspace = "true"`; and a member inheriting from a root whose licence is MIT (both files flagged). These
  pass: `'Apache-2.0'`, `{ "workspace" = true }`, `license.workspace = true` under an Apache-2.0 root, CRLF line ends,
  and a `license` under `package.metadata` (arbitrary metadata, correctly out of scope). An escaped value
  (`"Apache\u002D2.0"`) is a finding even though TOML decodes it to `Apache-2.0`. That is a false positive on the safe
  side. Messages are JSON-escaped to printable ASCII and cut to 40 characters, so a value `"::error::x\nfoo"` prints
  as one inert line.
- **Plant (FR-002).** The licence plant edits `packages/mission-shell/package.json` in place, and its `find` string
  exists there at line 5. The e-mail plant appends a run-time-assembled `example.com` address to `SECURITY.md`. Both
  are appended at the end of `plant.json`, and `hygiene.test.mjs` pins the ordered pattern list. `gate-proof local
  --only hygiene` passes (planted exit 1), so the clean run carries neither pattern and the planted run carries both
  check-specific texts. `gates/dormant.json` does not list hygiene (US1 scenario 7).
- **E-mail scope (FR-010).** `COMMUNITY_FILES` is anchored and case-sensitive. Every address is a finding there,
  reserved domains, `.invalid` and noreply included. Upper-case addresses and nested
  `.github/ISSUE_TEMPLATE/sub/*.md` are caught (probed end to end). The existing strict and kittify modes are
  unchanged: the new branch runs first and `continue`s, so it cannot relax them. See L1-03 and L1-04 for what lies
  outside the scope.
- **Template checks (FR-007, FR-011).** `templateProblems` checks the issue-form shape (allowed top-level keys, known
  `type`, `attributes.label`, unique ids and labels, at least one input), the common fields `problem`, `evidence`,
  `acceptance`, `related` plus per-form fields, the bug form's leading security pointer, `blank_issues_enabled:
  false`, a contact link that is exactly one of this repository's three security URLs, and the six PR prompts as
  headings, with no code-owner claim. The committed files satisfy it. The check runs as a `node:test` suite inside
  the hygiene job's `pnpm test:scripts`, which is what FR-011 asks for: a test that can fail.
- **Gate-text narrowing.** The pattern goes from `^\.github\/.*\.ya?ml$` to
  `^\.github\/(?:workflows|actions)\/.*\.ya?ml$`. On the merged tree, the only YAML files this drops are
  `.github/dependabot.yml` and the four `ISSUE_TEMPLATE` files, and none of them executes a command. The test
  `hygiene.test.mjs` ("an issue form naming a listed evidence script…") pins both sides: an issue form or config does
  not make a listed script a gate script, while a workflow or a composite action still does. So the narrowing removes
  a false trigger and weakens no gate.
- **Compatibility.** The `cargo-pins.mjs` change is export-only (the diff adds `export` and nothing else), and its suite
  passes. `index.js` now imports `licence.test.mjs` and `community-templates.test.mjs`, and a new test fails if any
  `*.test.mjs` is left out. The README `## Licence` sentence and the `Gate: hygiene` row, and `docs/hygiene.md` (new
  `licence-field` table, widened `email-address` row), match the code as read.

## Lenses

- **security.** The rule fails closed on every unreadable construct I tried. Its findings never echo raw manifest text,
  and its e-mail findings withhold the value (tested). The plants commit no address or non-Apache manifest literal
  (`hygiene.test.mjs` asserts no address literal in `plant.json`), and the licence tests create their manifests in
  temporary repositories. SECURITY.md routes reports only to private vulnerability reporting, names the four surfaces
  of US3 scenario 1 and the supported version (default branch). The CoC verbatim check (phase 2 R1-02: two justified
  differences against the pinned upstream hash) stands. I did not re-fetch the upstream text. Residuals: L1-02, L1-03,
  L1-04.
- **docs-hygiene.** CONTRIBUTING.md points at `.nvmrc`, `packageManager`, `rust-toolchain.toml`,
  `pnpm-workspace.yaml`, `ci.yml` and `gates/dormant.json` rather than copying versions or gate lists. It links the
  constitution as governing and says the charter is history. Its anchors `docs/ci.md#supply-chain` (`docs/ci.md:246`)
  and `#running-the-gates-locally` (`:372`) exist, and so do `docs/development-workflow.md` and
  `scripts/contract/remote.mjs`. The README opening describes the product, its status, how to run it and epics #1, #7,
  #18, #19 and #32, and renames no package. The PR template claims no code-owner review. `pnpm hygiene` reports 0
  findings at HEAD and on the merged tree, so no operator id remains outside the records triage 011 allows.
- **ci-perf.** The licence rule reads only the manifests in the list the gate already builds. `check-hygiene.mjs` takes
  about 5.9 s locally in total. The new suites take about 0.95 s (`licence.test.mjs`, which spawns temporary git
  repositories), 0.17 s (`community-templates.test.mjs`) and 0.28 s (`public-repo.test.mjs`). There is no new
  dependency, network access or job. The hygiene proof leg took 239 s locally, for all hygiene plants together.

## Test quality

- **Red reproduced with dependencies installed** (scratch worktree, `pnpm install --frozen-lockfile --offline`):
  - at red `cb0d3df`, `licence.test.mjs` fails 32/32 and `hygiene.test.mjs` fails exactly the plant-list and
    index-import tests;
  - at red `47baa00`, `public-repo.test.mjs` fails exactly the four community-file tests and `hygiene.test.mjs` fails
    the plant list;
  - at red `b069613`, `community-templates.test.mjs` fails 71/71 and `hygiene.test.mjs` fails the index-import and
    issue-form gate-text tests.

  Every failure is `ERR_ASSERTION`. The missing module is turned into `assert.fail`, not a load error. All of them pass
  at HEAD.
- **No weakening after red.** `git diff <red>..HEAD` on each phase's test files shows insertions only (+117/+22 for
  phase 1, +20 for phase 2, none for phase 3).
- **Assertions.** I found no `skip`, `only` or `todo`, and no conditional assertion: the one `if` in
  `licence.test.mjs:41` is fixture setup, and the one in `community-templates.test.mjs:106` is a reader helper. The
  template variants assert that every problem names the mutated file and that at least one says what is wrong. The
  e-mail tests assert both the finding and that the value is withheld, and also run the real script on a scratch
  repository. The SC-001 and SC-004 variants and each scenario of US1 and US4 have a test. Phase 1's earlier coverage
  blockers (R1-02, R2-02) are closed according to round 3.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `pnpm install --frozen-lockfile --offline` | 8782d67 (scratch worktree) | ok |
| `pnpm hygiene` | 8782d67 | pass, 0 findings (sync-check in sync) |
| `pnpm test:scripts` | 8782d67 | pass, 828/828, 0 skipped |
| `pnpm test:terminology` | 8782d67 | pass, 13/13 |
| `node tooling/speckit/bin/sync-check.mjs` | 8782d67 | pass |
| `node --test tooling/speckit/test/*.test.mjs` | 8782d67 | pass, 182/182, 0 skipped |
| `node scripts/gate-proof.mjs local --only hygiene` | 8782d67 | pass: coverage ok, hygiene ok (planted exit 1) |
| `git merge-tree --write-tree origin/main HEAD` | 0052619 + 8782d67 | clean, tree b93966d |
| `pnpm install --frozen-lockfile --offline` | merged tree b93966d (scratch, unreferenced commit) | partial: one package of main's lockfile is not in the shared store (`ERR_PNPM_NO_OFFLINE_TARBALL`); `yaml` and the other modules the suites need resolved |
| `pnpm hygiene` | merged tree b93966d | pass, 0 findings |
| `pnpm test:scripts` | merged tree b93966d | pass, 831/831, 0 skipped |
| red reproduction (per-file `node --test`) | cb0d3df, 47baa00, b069613 | fail on assertions as listed under Test quality |
| `tdd-check.sh` | — | not run: an environmental fail (studio#63) that the operator accepted per phase; replaced by the red reproduction above |
| CI and SonarCloud for PR #74 | — | not run: not readable from this session; the orchestrator reads them |

Local Node was v22.23.5 against the `.nvmrc` pin 22.22.2. pnpm was 11.18.0, which matches `packageManager`. I did not
change the global toolchain.

## Earlier findings

There is no earlier landing round. The phase rounds' blocking findings were the environmental tdd-check failures
(phase 1 R1-01, R2-01, R3-01; phase 2 R1-01; phase 3 R1-01), each accepted by the operator in writing, and phase 1
R1-02 and R2-02 (untested fail-closed branches), which round 3 records as resolved. At HEAD,
`licence.test.mjs` covers those branches, and my own probes of them fail closed.
