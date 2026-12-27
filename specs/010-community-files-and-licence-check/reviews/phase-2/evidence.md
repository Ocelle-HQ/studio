# Phase 2 evidence: Security, conduct, contributing, README

Supplementary record (tasks.md "Red evidence note"). Paths are repository-relative; command output is quoted after
`tooling/speckit/bin/redact-sandbox-paths.sh`.

## Context: mission 014 is still not merged (studio#63)

As in phase 1 (`reviews/phase-1/evidence.md`), the story worktrees have no npm packages. `story-test.sh` SKIPS every
test file that imports `yaml` statically, here `scripts/hygiene/hygiene.test.mjs`, so `red.sh` and `tdd-check.sh` do
not see the T016 red case. `cargo-pins.test.mjs`, `rust-toolchain.test.mjs` and `operator-id.test.mjs` each fail one
test on the unchanged base, because the `check-hygiene.mjs` child they spawn cannot load `yaml`; those failures are
unrelated and never counted as red. By operator decision the phase goes ahead regardless, and the red case `red.sh`
cannot see is run by hand below.

## T014: base

`base.sh 2` recorded `2b0640c` (the operator's phase-1 acceptance) in `base.sha`, committed with the red commit (a
red commit may change the feature's `specs/` directory). No scaffold: the phase adds no module (`rules.mjs` exists).

## T017: red

Red commit `47baa00` `test(010-community-files-and-licence-check): phase 2 red — Security, conduct, contributing,
README` (tests only: `scripts/hygiene/public-repo.test.mjs`, `scripts/hygiene/hygiene.test.mjs`, and `base.sha`).

`.specify/extensions/story/scripts/red.sh 2 phase`:

```
{"phase":"2","label":"phase","sha":"47baa00170a7f1d413dbb221b2ca53caafd405a8","tests_only":true,"red":true,"recorded":true,"exit_code":1,"log":"specs/010-community-files-and-licence-check/reviews/phase-2/red-phase.log","non_test":" ","hint":""}
```

`red-phase.log`, file by file (`story-test: node: ran 40 of 60 files`, `cargo: pass`):

| File | Ran? | Result | Counted as red? |
|---|---|---|---|
| `scripts/hygiene/public-repo.test.mjs` | ran | 4 of 29 fail, each on an assertion, no module or syntax error: `the community files report every address, reserved domains and noreply included` (`deepEqual`: `[]` instead of one finding for each community path and address: ordinary, `example.com`, `example.org`, `example.net`, `.invalid`, two noreply forms); `a community-file finding withholds the address` (no finding at all); `the community scope is anchored at the root and leaves an scp-style git remote alone there` (two addresses on a community path give `[]`); `the script reports an address at a reserved domain in SECURITY.md of a scratch repository, value withheld` (the `--scan-dir` run exits 0) | **yes**: the community files are outside the e-mail scope |
| `scripts/hygiene/hygiene.test.mjs` | **SKIPPED** (`yaml`) | not run | **not seen by red.sh or tdd-check.sh** (studio#63); manual run below |
| `scripts/hygiene/cargo-pins.test.mjs` | ran | 1 fails (`the hygiene script runs the exact-pin rule only when a root Cargo.toml exists`) | no: unrelated, fails on the base too (child misses `yaml`) |
| `scripts/hygiene/rust-toolchain.test.mjs` | ran | 1 fails (`the hygiene script reports a floating toolchain channel`) | no: unrelated, same cause |
| `scripts/hygiene/operator-id.test.mjs` | ran | 1 fails (`end to end: the repository scan applies the exception, a record pass of the same file does not`) | no: unrelated, same cause |
| cargo | ran | pass | n/a |

So `red.sh`'s red is backed by `public-repo.test.mjs`, the phase's own test file, not only by the unrelated files.
The scp case (`git@github.com:owner/repo.git` on a community path gives no finding) and the `README.md`/`LICENSE`
assertion pass on the base, as they must; they sit inside the red tests as guards.

### Manual red run of `hygiene.test.mjs` (T016)

SKIPPED by story-test.sh; not seen by red.sh or tdd-check.sh (studio#63). Run on the red commit `47baa00`, in a
detached scratch worktree outside the repository, `yaml` from `pnpm install --frozen-lockfile --offline` (shared pnpm
store), command:

```
node --test --test-reporter=tap scripts/hygiene/hygiene.test.mjs
```

Exit 1; `# tests 87`, `# pass 86`, `# fail 1`:

- `not ok 68 - the plant descriptor names the unique label and commits no token literal`: `deepEqual` fails, the
  expected list ends with the e-mail plant pattern for `SECURITY.md` and `plant.json` has no such plant (the missing
  plant). An assertion failure on the missing behaviour.

## T020: Contributor Covenant source

`www.contributor-covenant.org` is refused by the agent proxy (analysis E5). By operator decision (E5), the text was
fetched from the upstream Contributor Covenant repository at a pinned commit instead:

- Commit: `8d00b9180c88cc0ea63ee291c3a10b96d0f05c31` (the `release` branch head, resolved with
  `git ls-remote https://github.com/EthicalSource/contributor_covenant`).
- URL:
  `https://raw.githubusercontent.com/EthicalSource/contributor_covenant/8d00b9180c88cc0ea63ee291c3a10b96d0f05c31/content/version/2/1/code_of_conduct.md`
- sha256 of the fetched file (5579 bytes):
  `c1d88617e6d856a1c8de43e8dab307fd47500b07ec2047efcd5bd692e7dd5080`
- The fetched file was kept outside the repository.

The fetched file is the site source of the 2.1 page: a TOML front-matter block (`+++`, `version = "2.1"`,
`aliases`, `reportingPlaceholder = "[INSERT CONTACT METHOD]"`, `+++`) and a blank line, then the Markdown text.
`CODE_OF_CONDUCT.md` is that Markdown text byte for byte, with two differences, both visible in
`diff <fetched file> CODE_OF_CONDUCT.md`:

1. The front matter (lines 1-6 of the fetched file) is dropped: it is the site generator's metadata, not part of
   the Code of Conduct text.
2. The one occurrence of the placeholder `[INSERT CONTACT METHOD]` (Enforcement section) is replaced by
   `GitHub private vulnerability reporting for this repository ([report privately](https://github.com/Ocelle-HQ/studio/security/advisories/new)), the only reporting route`
   (operator decision in spec.md: private vulnerability reporting is the only route; no address, no moderators
   contact page).

The Attribution section (Contributor Covenant version 2.1, the Mozilla enforcement ladder, the FAQ and translation
links), which the CC BY 4.0 licence of the Covenant requires, is unchanged.

## T024: verification on `2a1ad5d`

All runs on the implementation commit `2a1ad5d` (`feat(010-community-files-and-licence-check): phase 2 — Security,
conduct, contributing, README`), in detached scratch worktrees outside the repository. Not run by `red.sh` or
`tdd-check.sh`.

### US2 Independent Test: the `CONTRIBUTING.md` walkthrough

A fresh `git worktree add --detach` of `2a1ad5d` was used **in place of a clone** (analysis E6): same tree, no network
clone. In it, exactly the setup and gate commands `CONTRIBUTING.md` gives for the hygiene and Rust gates, in its order,
and nothing else, in one shell:

| # | Command (from `CONTRIBUTING.md`) | Result |
|---|---|---|
| 1 | `nvm install` (reads `.nvmrc`) | exit 0, `Now using node v22.22.2` |
| 2 | `npm install -g pnpm@<version>` with the `packageManager` version: `npm install -g pnpm@11.18.0` | exit 0; `pnpm --version` 11.18.0 |
| 3 | Rust: none to run; `cargo` picks `rust-toolchain.toml` up | `1.98.1` active (overridden by `rust-toolchain.toml`) |
| 4 | `pnpm install --frozen-lockfile` | exit 0, 547 packages (545 reused from the shared pnpm store) |
| 5 | `cargo fetch --locked` | exit 0 |
| 6 | `pnpm hygiene && pnpm test:scripts && pnpm test:terminology` | exit 0: `hygiene: 0 finding(s)`, `test:scripts` 756 tests, 756 pass; `test:terminology` 13 tests, 13 pass |
| 7 | `cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen` | exit 0, 27 `test result: ok` lines, none failed; no studio#62 flake |

No step failed, so no defect in `CONTRIBUTING.md` was found and it is unchanged. Environment notes, not defects
(analysis E6): the session's default Node is 22.23.5, so step 1 downloaded 22.22.2; during that download the agent
proxy refused one connection to a mirror host it does not allow (`iojs.org`), and nvm completed from its primary
download host. A first attempt of the walkthrough whose wrapper did not load nvm (so `nvm install` exited 127 and Node
stayed 22.23.5) was discarded and rerun in a new worktree; its later steps had passed too. The hygiene run is green
with no finding, so no finding needs the Hygiene rule's allowance.

### Gate, quickstart and proof leg

- `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`: the walkthrough's step 6 above (exit 0, no finding).
  The new `public-repo.test.mjs` cases and the `hygiene.test.mjs` pattern-list case run there and pass.
- None of the 25 hygiene expectFailPatterns occurs in that clean output (checked string by string against
  `gates/plants/hygiene/plant.json`), the bare `email-address` and `[email-address] SECURITY.md` included.
- Quickstart, Phase 2: an address at `example.com`, assembled at run time, appended to `SECURITY.md`, then
  `node scripts/check-hygiene.mjs`, exit 1:

  ```
  FINDING [email-address] SECURITY.md:34: e-mail address in a community file, where no address passes (value withheld)
  hygiene: 1 finding(s)
  ```

  Undone with `git checkout`; the tree was clean afterwards.
- `node scripts/gate-proof.mjs local --only hygiene`: exit 0, `gate-proof: coverage ok`,
  `gate-proof: hygiene ok (planted exit 1, 259792 ms)`. By `scripts/gate-proof/lib.mjs` `runLeg` that means: the
  clean run exited 0 and held no expectFailPattern, every one of the 25 plants exited non-zero with its pattern in the
  output (the licence plant, entry 24, and the e-mail plant on `SECURITY.md`, entry 25, included), and the worktree
  was clean after each restore.
- No bare `#N` in the README opening (lines 1-14), `CONTRIBUTING.md`, `SECURITY.md` or `CODE_OF_CONDUCT.md`; every
  issue reference has the `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)` form. The epics linked in the
  README opening (studio#1, studio#7, studio#18, studio#19, studio#32) and the issues `SECURITY.md` and
  `CONTRIBUTING.md` cite (studio#4, studio#15, studio#20, studio#21) are open (REST API, 2026-12-27).
- Every pin file, command and path `CONTRIBUTING.md` names exists: `.nvmrc`, `package.json` (`packageManager`),
  `rust-toolchain.toml`, `pnpm-workspace.yaml` (`minimumReleaseAge`), `.github/workflows/ci.yml`,
  `gates/dormant.json`, `docs/ci.md` (headings "Supply chain" and "Running the gates locally"), `docs/hygiene.md`,
  `docs/development-workflow.md`, `.specify/memory/constitution.md`, `.github/security-age-exceptions.json`,
  `SECURITY.md`; the two gate commands are those of `docs/ci.md` "Running the gates locally" and the scripts
  `hygiene`, `test:scripts` and `test:terminology` exist in `package.json`.

`red.sh` and `tdd-check.sh` cannot show the T016 case green, because `hygiene.test.mjs` stays SKIPPED without mission
014 (studio#63); the runs above are the record for it.

### For the landing PR description (US3 scenario 3)

Private vulnerability reporting is an operator-only repository setting. The PR description must tell the operator to
enable it (repository settings, security section, "Private vulnerability reporting"), since `SECURITY.md` and
`CODE_OF_CONDUCT.md` name it as the only reporting route.

### Analysis findings

- E6 (LOW): handled above (worktree in place of a clone; environment notes listed as such, not fixed in
  `CONTRIBUTING.md`).
- T3 (LOW): belongs to phase 3 (T029, the `index.js` import failure at the phase 3 red commit); nothing to record in
  this phase.
