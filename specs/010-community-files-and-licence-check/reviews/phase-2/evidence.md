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
