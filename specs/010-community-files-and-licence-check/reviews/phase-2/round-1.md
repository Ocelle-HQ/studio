---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 2b0640cded78fbf49860bb46e8f946d9474eafec
head: 1fd8a664335ab8e1b4a0354bf966b608074626cc
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf]
---

# Phase 2 review, round 1

Tested candidate: `2a1ad5d` (the phase implementation commit). HEAD `1fd8a66` differs from it only under
`specs/010-community-files-and-licence-check/` (`git diff --stat 2a1ad5d..1fd8a66`: the phase-2 review logs,
`evidence.md`, `tdd-check.json`, `tasks.md`), so every check below that ran on HEAD ran on the candidate's code.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/010-community-files-and-licence-check/reviews/phase-2/tdd-check.json | `tdd-check.sh 2`, rerun by this review at HEAD `1fd8a66`, reports `fail`: "tests fail at HEAD (exit 1)". The skill makes each listed problem blocking. Cause, verified: the only HEAD failures are one test each in `scripts/hygiene/cargo-pins.test.mjs`, `operator-id.test.mjs` and `rust-toolchain.test.mjs` (`check-head.log`). Each spawns `scripts/check-hygiene.mjs`, which loads `yaml` with a dynamic import (`:141`, `:328`). The story worktree has no npm packages (studio#63, mission 014 not landed). The same three tests fail on base. With `yaml` installed, all three pass at HEAD (41 of 41). `hygiene.test.mjs` is SKIPPED by `story-test.sh`, so tdd-check does not see the T016 case. This review ran it by hand (see Test quality). No failure has a cause in this phase. | Land mission 014 (studio#63) and rerun `tdd-check.sh 2` to `pass`, or the operator accepts the studio#63 gap for this phase in writing at the phase gate. No code change is asked of the implementer. |
| R1-02 | note | CODE_OF_CONDUCT.md:1, :39 | Verbatim check (T020, FR-006). This review fetched the pinned upstream source again (the E5 source the operator approved at the tasks gate). Its sha256 is `c1d88617e6d856a1c8de43e8dab307fd47500b07ec2047efcd5bd692e7dd5080`, 5579 bytes, equal to the hash in `evidence.md`. `diff` shows exactly two differences: (1) the 6-line TOML front matter (`+++`, `version`, `aliases`, `reportingPlaceholder`, `+++`, blank line) is dropped; (2) `[INSERT CONTACT METHOD]` is replaced by the private vulnerability reporting route at `:39`. (1) is site-generator metadata, not Covenant text. The published `code_of_conduct.md` that T020 names does not carry it, so dropping it is what reproduces the published text. It is not a change to the Code of Conduct. Every other line is byte-identical, the Attribution section (CC BY 4.0) included. Verbatim is met. | None. |
| R1-03 | note | scripts/hygiene/rules.mjs:301-307 | E-mail scope. The rule covers exactly the paths that FR-010 and T018 name, anchored at the root. GitHub also reads community files from `.github/` and `docs/` (`.github/SECURITY.md`, `docs/CODE_OF_CONDUCT.md`, etc.), and it reads `.github/` first. Such a file would escape the strict mode and could shadow the checked root file. No such file exists, and the spec does not ask for them. | None for this phase. If a community file is ever added under `.github/` or `docs/`, widen `COMMUNITY_FILES` in the same change. |
| R1-04 | note | scripts/hygiene/rules.mjs:331 | The inherited scp skip applies in the community files too: any `git@<domain>` followed directly by `:` is skipped, so `Contact git@corp.test: now` passes. T018 requires this skip, and the hole is a narrow one. | None. |
| R1-05 | note | README.md:3-14 | The README opening meets FR-008 and US2 scenario 1. It says what Mission Control (Studio) is and gives its status (pre-release, Phase 0/1 in progress, screens moving to Ocelle). It links "Run the workbench" (`:57`) and "Host workspace" (`:234`), both anchors resolve, and it links the five epics in `studio#N` form. No package is renamed, and it states that the screens package keeps its name. It is one dense 12-line paragraph. Splitting it into what it is, status, run and epics would read more easily. | Optional. |
| R1-06 | note | specs/010-community-files-and-licence-check/reviews/phase-2/evidence.md (US2 walkthrough) | The US2 walkthrough ran in a fresh detached worktree instead of a clone, as analysis E6 allows ("state in the evidence that a worktree was used"). The evidence says so. A worktree at `2a1ad5d` has the same tracked tree and no untracked or ignored files, the same starting state as a clone for every step `CONTRIBUTING.md` gives. The only thing a clone would add is the network fetch, which `CONTRIBUTING.md` does not describe. The discarded first attempt (nvm not loaded) is disclosed. Accepted. | None. |

## Contract fidelity

- **FR-010, T018 (`rules.mjs:301-336`).** `COMMUNITY_FILES` has the five anchored patterns of T018. In those files
  every `EMAIL_WITH_LOCAL` match is a finding, before `emailAllowed` and the noreply test are consulted. That gives the
  strictest mode: reserved domains, `.invalid` and noreply addresses all fail there. The message withholds the value.
  The scope and mode elsewhere are unchanged: `strictEmail` and the kittify branch are untouched, and a stories path
  and a `kitty-specs/` noreply address still behave as before. I tested the boundary with 18 cases of my own against
  `scanText`, from a scratch script outside the repository, never committed. All 18 matched the contract, with no
  value leaked into a finding. The cases:
  - flagged: a `mailto:` link, an upper-case address, two addresses on one line (two findings), a nested
    `.github/ISSUE_TEMPLATE/sub/x.yml`, a `mailto:` in `config.yml`, a noreply address in `CODE_OF_CONDUCT.md`, an
    address inside an HTML comment in the PR template;
  - not flagged: the scp remote, `Signed-off-by: Your Name <your-address>`, `lit@3.3.3` and `name@sha256:`,
    `.github/SECURITY.md`, `docs/SECURITY.md`, lower-case `security.md`, `README.md` (out of scope per the spec).
- **FR-010 producer and consumer.** The repository scan lists every file that is not ignored (`git ls-files -co
  --exclude-standard`, `check-hygiene.mjs:49`). Root and `.github/` files therefore reach `scanText` with the
  repository-relative path the patterns expect. The quickstart probe confirms this (Checks run).
- **FR-002 analogue, T023 (plant 25, `gates/plants/hygiene/plant.json:321-333`).** The plant is appended last, after
  the licence plant. It uses the hygiene `ciCommand` and assembles the address at run time, so no literal is
  committed. It uses `example.com` deliberately: that address passes on every other e-mail path, so the plant proves
  the strict mode itself, not just the scope. Its pattern `[email-address] SECURITY.md` is specific. The overlay
  restores from HEAD (`gate-proof/lib.mjs:209`). `hygiene.test.mjs:857` pins it in the ordered pattern list. The proof
  leg catches it (Checks run).
- **FR-005 (`SECURITY.md`).** It routes reports to private vulnerability reporting only and says there is no e-mail
  contact. It names the four in-scope surfaces of US3 scenario 1 with their issues and the `scripts/contract/remote.mjs`
  path. Supported versions: the default branch only, pre-release. It holds no `@`.
- **FR-006 (`CODE_OF_CONDUCT.md`).** See R1-02. Enforcement points only at private vulnerability reporting. There is
  no address and no moderators page.
- **FR-004 and US2 scenarios 2-4 (`CONTRIBUTING.md`).** It links the constitution as the governing document and says
  it supersedes other guidance, as constitution `:107`, `:118` do. It treats the charter and `kitty-specs/` as
  history. The pins are given by file, with no versions copied. The screen rules of I, V and VI are there. The naming
  (`studio-`, `@ocelle/studio-*`, `sk-*` changing in the rename PR) matches constitution `:55-57`. Gates are given by
  reference to `ci.yml` and `gates/dormant.json`. The age gate is given by reference to `pnpm-workspace.yaml` with no
  value. It covers DCO sign-off, the Spec Kit flow and a supply-chain section for studio#4. US2 scenario 3: the two
  gate commands at `:41-42` match `ci.yml:71` and `:91` exactly, `cargo fetch --locked` matches `ci.yml:88`,
  `packageManager` exists, and the anchors `#supply-chain` and `#running-the-gates-locally` match `docs/ci.md`
  headings `:246`, `:372`. The only `@` characters are `@ocelle/studio-*` and `pnpm@<version>`, which are not
  addresses.
- **FR-009 and doc rows.** `README.md` (`Gate: hygiene` row) and `docs/hygiene.md` (`email-address` row) describe the
  new scope and mode accurately.
- **Tasks.** T014-T024 are ticked and their work is present. Outside the Touches list, the phase changed only its
  own `specs/` review files and `tasks.md`.

## Test quality

- The red commit `47baa00` holds tests only (`red.sh`: `tests_only: true`). The test files are unchanged from red to
  candidate (`git diff 47baa00..2a1ad5d -- scripts/hygiene/*.test.mjs` is empty), so nothing was weakened.
- `public-repo.test.mjs:196-238`: four new tests. This review ran them at `47baa00`: 4 of 29 fail, each with an
  assertion failure on the missing scope (missing behaviour, not setup). At HEAD all pass. They cover:
  - every community path, including two that do not exist yet (`bug.yml`, `config.yml`);
  - ordinary, `example.com`, `example.org`, `example.net`, `.invalid` and two noreply addresses;
  - value withholding;
  - the scp skip;
  - root anchoring (`docs/CONTRIBUTING.md` and `packages/x/SECURITY.md` are not flagged);
  - `README.md` and `LICENSE` staying out of scope;
  - an end-to-end `--scan-dir` spawn.

  Addresses are built at run time, and no title holds an expectFailPattern. The assertions are unconditional and
  deterministic.
- `hygiene.test.mjs:857` (T016) is SKIPPED by `story-test.sh` (studio#63). This review ran it by hand with `yaml`
  installed. At red `47baa00`: 87 tests, 1 fail, `not ok 68 - the plant descriptor names the unique label and commits
  no token literal`, a `deepEqual` failure on the missing plant (correct red). At HEAD: it passes, together with
  `public-repo.test.mjs` (116 of 116).
- US3 scenario 3 (enable private reporting) is a PR-description obligation and is recorded in `evidence.md` for the
  landing PR. No test applies.

## Checks run

| Command | SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | `1fd8a66` | `fail`: "tests fail at HEAD (exit 1)". Red commit exit 1, final tests on base exit 1, HEAD exit 1. The only HEAD failures are the three studio#63 `yaml` tests (R1-01). cargo passes. 40 of 60 node files ran. |
| `pnpm hygiene` (scratch worktree, `pnpm install --frozen-lockfile --offline`) | `1fd8a66` (code = `2a1ad5d`) | pass: `hygiene: 0 finding(s)`, sync-check in sync |
| `pnpm test:scripts` | `1fd8a66` | pass: 756 tests, 756 pass, 0 skipped |
| `pnpm test:terminology` | `1fd8a66` | pass: 13 of 13 |
| `node --test scripts/hygiene/hygiene.test.mjs` | `47baa00` | exit 1, 1 of 87 fails (expected red, T016) |
| `node --test scripts/hygiene/public-repo.test.mjs` | `47baa00` | 4 of 29 fail (expected red, T015) |
| `node --test scripts/hygiene/hygiene.test.mjs scripts/hygiene/public-repo.test.mjs` | `1fd8a66` | pass: 116 of 116 |
| `node --test` cargo-pins, operator-id, rust-toolchain tests with `yaml` installed | `1fd8a66` | pass: 41 of 41 (shows that R1-01's failures are environmental) |
| Quickstart: run-time `example.com` address appended to `SECURITY.md`, `node scripts/check-hygiene.mjs` | `1fd8a66` | exit 1, `FINDING [email-address] SECURITY.md:34: ... (value withheld)`; the same address appended to `README.md` gives 0 findings. Both reverted. |
| `node scripts/gate-proof.mjs local --only hygiene` | `1fd8a66` | pass: `coverage ok`, `hygiene ok (planted exit 1, 251983 ms)`, all 25 plants including entry 25 |
| Covenant refetch, `sha256sum`, `diff` against `CODE_OF_CONDUCT.md` | `1fd8a66` | hash equal to the evidence; two differences, both justified (R1-02) |
| `scanText` boundary probe, 18 cases (scratch, never committed) | `1fd8a66` | 18 of 18 as specified |
| Rust gate (`cargo fmt`, `clippy`, `test`) | n/a | not run separately: the phase changes no Rust file. tdd-check's cargo run at `1fd8a66` passed. |

Lenses:

- **Security.** The change makes the rule stricter, with no new exception and no change to what may merge
  elsewhere. Value withholding holds. The plant commits no literal. `SECURITY.md` and `CODE_OF_CONDUCT.md` route
  privately and expose no address.
- **Docs hygiene.** The new prose has no sandbox path, private reference, operator id or bare `#N`. Hygiene reports
  0 findings, and the wording is accurate (R1-05 is optional).
- **CI perf.** No job, trigger or gate was added. The hygiene gate gains one regex branch per line. The proof leg
  gains one plant: 25 plants ran in about 252 s locally. Against the 10-minute leg budget in `docs/ci.md` and the
  measured 105 s for 23 plants in CI, the cost is marginal. Nothing is skipped or counted as success without
  running.

## Earlier findings

None: this is round 1.
