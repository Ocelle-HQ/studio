# Phase 3 evidence: Issue and PR templates

Supplementary record (tasks.md "Red evidence note"). Paths are repository-relative; command output is quoted after
`tooling/speckit/bin/redact-sandbox-paths.sh`.

## Context: mission 014 is still not merged (studio#63)

As in phases 1 and 2, the story worktrees have no npm packages. `story-test.sh` SKIPS every test file that imports
`yaml` statically: here both of this phase's own red test files, `scripts/hygiene/community-templates.test.mjs` (it
parses the committed forms with `yaml`, plan.md Phases, phase 3 row) and `scripts/hygiene/hygiene.test.mjs`. So
`red.sh` and `tdd-check.sh` do not see the T027 and T028 red cases. `cargo-pins.test.mjs`, `rust-toolchain.test.mjs`
and `operator-id.test.mjs` each fail one test on the unchanged base, because the `check-hygiene.mjs` child they spawn
cannot load `yaml`; those failures are unrelated and never counted as red. T029 says to stop and ask the operator
while a phase's own test file is SKIPPED; by operator decision (relayed for this phase) the phase goes ahead and the
red cases `red.sh` cannot see are run by hand below. No test was moved, skipped or weakened, and no story tooling or
`story-config.yml` was changed.

## T025: base

`base.sh 3` recorded `8a34fcb` (the operator's phase-2 acceptance) in `base.sha`, committed with the red commit.

## T026: scaffold

Scaffold commit `bb29983` `chore(010-community-files-and-licence-check): phase 3 scaffold`: only
`scripts/hygiene/community-templates.mjs`, exporting `templateProblems({ forms, config, prTemplate })` that returns
`[]`, wired into nothing. `.specify/extensions/story/scripts/scaffold.sh 3`:

```
{"phase":"3","sha":"bb299832f228d36f00402aefff7545086e9ad765","tests_touched":false,"recorded":true}
```

## T029: red

Red commit `b069613` `test(010-community-files-and-licence-check): phase 3 red — Issue and PR templates` (tests
only: `scripts/hygiene/community-templates.test.mjs`, `scripts/hygiene/hygiene.test.mjs`, plus `base.sha` and
`scaffold.sha`).

`.specify/extensions/story/scripts/red.sh 3 phase`:

```
{"phase":"3","label":"phase","sha":"b069613c9b253a14707e8de11d56c5ed74671007","tests_only":true,"red":true,"recorded":true,"exit_code":1,"log":"specs/010-community-files-and-licence-check/reviews/phase-3/red-phase.log","non_test":" ","hint":""}
```

`red-phase.log`, file by file (`story-test: node: ran 40 of 61 files`, `cargo: pass`):

| File | Ran? | Result | Counted as red? |
|---|---|---|---|
| `scripts/hygiene/community-templates.test.mjs` | **SKIPPED** (`yaml`) | not run | **not seen by red.sh or tdd-check.sh** (studio#63); manual run below |
| `scripts/hygiene/hygiene.test.mjs` | **SKIPPED** (`yaml`) | not run | **not seen by red.sh or tdd-check.sh** (studio#63); manual run below |
| `scripts/hygiene/entry-points.test.mjs` | ran | 1 fails (`entry points: every *.test.mjs in a test:scripts directory is imported by its index.js`), an assertion: `missing: scripts/hygiene/community-templates.test.mjs` | **yes**: expected red of this phase (analysis T3, below) |
| `scripts/hygiene/cargo-pins.test.mjs` | ran | 1 fails (`the hygiene script runs the exact-pin rule only when a root Cargo.toml exists`) | no: unrelated, fails on the base too (child misses `yaml`) |
| `scripts/hygiene/rust-toolchain.test.mjs` | ran | 1 fails (`the hygiene script reports a floating toolchain channel`) | no: unrelated, same cause |
| `scripts/hygiene/operator-id.test.mjs` | ran | 1 fails (`end to end: the repository scan applies the exception, a record pass of the same file does not`) | no: unrelated, same cause |
| cargo | ran | pass | n/a |

So the only red `red.sh` sees in a file of this phase is the `index.js` import guard; the phase's own two test files
are seen only by the manual runs below.

### Analysis finding T3: the `index.js` import failure is an expected red

At the red commit `community-templates.test.mjs` exists but `scripts/hygiene/index.js` does not import it yet (T036
adds the import during implementation). Two guards fail on that, both on an assertion about the missing import, a
real red on missing behaviour of this phase:

- `scripts/hygiene/entry-points.test.mjs` (run by `red.sh`, table above).
- `scripts/hygiene/hygiene.test.mjs`, `index.js imports every test file of scripts/hygiene, so node --test
  scripts/hygiene/ runs them all` (the phase-1 T005 case; SKIPPED by `story-test.sh`, failing in the manual run
  below with `+ [ 'community-templates.test.mjs' ]`).

T029's list of expected failures ("real files missing; every variant; the gate-text case") is extended by these
two. Both pass after T036.

### Manual red runs (T027, T028)

SKIPPED by story-test.sh; not seen by red.sh or tdd-check.sh (studio#63). Both run on the red commit `b069613`, in a
detached scratch worktree outside the repository (`git worktree add --detach <scratch> b069613`), `yaml` from
`pnpm install --frozen-lockfile --offline` in that worktree (shared pnpm store; nothing installed globally).

`node --test --test-reporter=tap scripts/hygiene/community-templates.test.mjs`: exit 1; `# tests 71`, `# pass 0`,
`# fail 71`. Every failure is an `AssertionError`, none a module or syntax error (no `ERR_MODULE_NOT_FOUND`, no
`SyntaxError` in the output):

- `the committed issue forms, config.yml and PR template exist, parse and give no problem`:
  `.github/ISSUE_TEMPLATE/bug.yml exists` (the real files are missing).
- The 70 variant cases each fail on `a problem for <file>`: the scaffold's `templateProblems` returns `[]`, so no
  mutation is reported (20 for `bug.yml`, 15 for `feature.yml`, 16 for `epic.yml`, 10 for `config.yml`, 9 for
  `pull_request_template.md`). They cover every rule class of research R4: a missing form, a form that does not
  parse, a non-mapping form; no top-level `name`, `description` or `body` in each form; an empty name or description;
  a body that is not a list; a disallowed top-level key; an unknown `type`; a non-mapping body item; a non-markdown
  item without a string `attributes.label`; a duplicate id; a malformed id (also one with a line break, shown on one
  line); a duplicate label; a markdown-only body; each form without each of `problem`, `evidence`, `acceptance`,
  `related`; bug without `steps`, `expected`, `actual`, feature without `proposal`, epic without `goal`,
  `children`; a required id on a markdown item; `bug.yml` without its security pointer, with it not first, or with a
  first markdown item naming only `SECURITY.md` or only private vulnerability reporting; `config.yml` missing,
  unparsable or not a mapping, `blank_issues_enabled` not `false` (`true`, `"false"`, absent), `contact_links` not a
  list, a contact link without (or with an empty) `name`, `url` or `about`, a non-mapping contact link, no security
  route, a security route on another host or for another repository (`https://github.com/other/repo/security/policy`,
  a lookalike repository, another host, `http`, a path walk, a suffix), the three accepted routes accepted and a
  fourth URL refused; the PR template missing, missing each of the six prompts, a prompt only in running text, and a
  claim of code-owner review.

`node --test --test-reporter=tap scripts/hygiene/hygiene.test.mjs`: exit 1; `# tests 88`, `# pass 86`, `# fail 2`:

- `not ok 69 - index.js imports every test file of scripts/hygiene, so node --test scripts/hygiene/ runs them all`:
  the T3 expected red above.
- `not ok 85 - an issue form naming a listed evidence script does not make it a gate script; a workflow naming it
  does`: `deepStrictEqual` gives `[ 'tooling/speckit/bin/scope-check.sh' ]` instead of `[]` for the repository where
  only the issue forms name the script (`check-hygiene.mjs` reads every `.github/*.yml` as a gate text). An assertion
  failure on the missing behaviour.

## T038: verification on `2253ab0`

All runs on the implementation commit `2253ab0` (`feat(010-community-files-and-licence-check): phase 3 — Issue and
PR templates`), in detached scratch worktrees outside the repository, `yaml` from `pnpm install --frozen-lockfile
--offline` in each worktree (shared pnpm store; nothing installed globally). Not run by `red.sh` or `tdd-check.sh`.

- Quickstart, Phase 3: `node --test scripts/hygiene/community-templates.test.mjs`: exit 0, `# tests 71`, `# pass 71`,
  `# fail 0` (the real-files case and every variant).
- Real-file variants, each undone with `git checkout` afterwards, each failing the real-files case (exit 1, 1 of 71
  fails) with a problem naming the file and what is wrong:
  - id `evidence` renamed in `feature.yml`: `.github/ISSUE_TEMPLATE/feature.yml: missing field "evidence"`;
  - the security URL in `config.yml` cut to `https://github.com/Ocelle-HQ/studio/security`:
    `.github/ISSUE_TEMPLATE/config.yml: no contact link to this repository's security route (SECURITY.md)`;
  - the `## Gates run` heading removed: `.github/pull_request_template.md: missing prompt: gates run`;
  - `bug.yml` replaced by YAML that does not parse: `.github/ISSUE_TEMPLATE/bug.yml parses` fails.
- `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`: exit 0. `hygiene: 0 finding(s)` (the new templates
  add no finding, and no finding needs the Hygiene rule's allowance); `test:scripts` 828 tests, 828 pass (the new
  `community-templates.test.mjs` through `index.js`, and the `hygiene.test.mjs` gate-text and `index.js` import cases);
  `test:terminology` 13 tests, 13 pass. None of the 25 hygiene expectFailPatterns occurs in that output (checked
  string by string against `gates/plants/hygiene/plant.json`).
- `node scripts/gate-proof.mjs local --only hygiene`: exit 0, `gate-proof: coverage ok`,
  `gate-proof: hygiene ok (planted exit 1, 217750 ms)`: every one of the 25 plants still fails with its pattern, the
  clean run holds none, and the worktree was clean afterwards.
- No bare `#N` and no address in `.github/ISSUE_TEMPLATE/*` or `.github/pull_request_template.md`; issues are asked
  for as full URLs.
- SC-002: the community profile paths exist in the tree: `README.md`, `LICENSE`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/` (`bug.yml`, `feature.yml`, `epic.yml`, `config.yml`),
  `.github/pull_request_template.md`. The live community profile is post-merge evidence for the operator.

`red.sh` and `tdd-check.sh` cannot show `community-templates.test.mjs` or the `hygiene.test.mjs` cases green, because
both stay SKIPPED without mission 014 (studio#63); the runs above are their green evidence.

## Review round 2 fixes (operator round at landing, SonarCloud)

Findings OP-01 (S3403, `show()`) and OP-02 (S8786, the PR heading regex) in `round-2.md`. Both are refactors with no
behaviour change, so there is no red commit and `red.sh` was not run: the new tests pin existing behaviour and pass
on the code from before the fix (constitution VIII asks for red only for behaviour changes; fix skill step 3). Each
new test is shown meaningful by a mutation of the old code that it catches and the earlier suite does not.

`community-templates.test.mjs` is still SKIPPED by `story-test.sh` (studio#63, mission 014 not merged), so every run
below is by hand, in a detached scratch worktree outside the repository (`git worktree add --detach <scratch> ...`),
packages from `pnpm install --frozen-lockfile --offline` in that worktree (shared pnpm store, nothing installed
globally). The scratch worktree was removed afterwards.

- Pinning tests, commit `caacfb7` (tests only): three new cases in `scripts/hygiene/community-templates.test.mjs`,
  `a malformed id that JSON cannot render is shown with String()` (undefined, a function, a symbol, a `toJSON` that
  returns undefined), `a prompt heading within the boundaries is accepted` (0 and 3 leading spaces, 1 and 6 hashes,
  tab separator, trailing spaces and tabs, several separators, a no-break space after the separator, upper case and
  trailing text, CRLF) and `a prompt heading outside the boundaries is a problem` (4 leading spaces, a leading tab,
  7 hashes, no separator, a lone CR, U+2028, U+2029).
- On the old module (`21cda37`) with the new test file: `node --test --test-reporter=tap
  scripts/hygiene/community-templates.test.mjs`: exit 0, `# tests 74`, `# pass 74`, `# fail 0`.
- Mutation proof (`mutation-fix-2.log`): 14 mutations of the old module (2 for `show()`, 12 for the heading check:
  each quantifier bound, the separator class, the leading indent class, the trim, the end of the text, the dotAll
  flag, the CRLF split). Each makes exactly one new case fail; with the test file from before round 2 (71 tests) all
  14 survive.
- Differential fuzz (`mutation-fix-2.log`, not committed as a test): 2,000,000 random lines over the boundary
  alphabet give 0 differences between the old regex and the new prefix-and-slice. `'#'` + 50,000 spaces + CR takes
  2791.9 ms with the old regex and 0.1 ms with the new code.
- Fix commit `0d8d2f2` (the tested candidate): `JSON.stringify(value) ?? String(value)`, and `HEADING_OPEN =
  /^ {0,3}#{1,6}[ \t]/` with the text sliced off and trimmed, lines holding `/[\r\u2028\u2029]/` skipped.
- Checks on `0d8d2f2`, in the scratch worktree:
  - `node --test --test-reporter=tap scripts/hygiene/community-templates.test.mjs`: exit 0, `# tests 74`, `# pass
    74`, `# fail 0`.
  - `pnpm hygiene`: exit 0, `sync-check: ... in sync`, `hygiene: 0 finding(s)`.
  - `pnpm test:scripts`: exit 0, `# tests 1049`, `# pass 1049`, `# fail 0`, `# skipped 0`.
  - `node --test scripts/hygiene/`: exit 0, `# tests 335`, `# pass 335`, `# fail 0`.
  - `npx eslint scripts/hygiene/community-templates.mjs scripts/hygiene/community-templates.test.mjs`: exit 0, no
    output.
- The other regexes in `community-templates.mjs` (`ID`, `CODE_OWNER`, the non-ASCII escape, the quote strip, the
  security-pointer wording `/private\s+vulnerability\s+report/i`, the `\r?\n` split) have no adjacent quantifiers over
  overlapping classes, so none has the backtracking shape of OP-02. None was changed.
- Not run: `tdd-check.sh` (not this role's step), `red.sh` (no behaviour defect, so no red).

## Landing: main merge 4bbe1f2

Merging `origin/main` (`58a9e14`) into the branch as `4bbe1f2` left a semantic conflict: main grew the hygiene plant
descriptor to 27 entries (the pnpmfile hook routes, 022) while 010 added two (the licence field and the SECURITY.md
e-mail). The textual resolution put main's 27 entries first and 010's two last, all with main's `ciCommand`, and
appended 010's two patterns to main's expected list. Checked on `4bbe1f2`: 29 entries, one distinct `ciCommand`
(the detectors run with node first), 29 distinct `expectFailPattern`s, the expected list in descriptor order. The
index-based assertions in `the plant descriptor names the unique label and commits no token literal` (`plants[14]`,
`[17]`, `[18..20]`, `[21]`, `[22]`, `[23]`, `24 + i`) still name main's entries, because 010's sit at 27 and 28; only
the count assertion was stale.

Runs in a detached scratch worktree outside the repository, packages from `pnpm install --frozen-lockfile --offline`
(shared store, nothing installed globally); the scratch worktree was removed afterwards.

- Before, on `4bbe1f2`: `node --test scripts/hygiene/hygiene.test.mjs`: exit 1, `# pass 87`, `# fail 1`, `not ok 68 -
  the plant descriptor names the unique label and commits no token literal`, `29 !== 27` at
  `hygiene.test.mjs:926`.
- Fix commit `2cf184e`: `assert.equal(plants.length, 29)`.
- After, on `2cf184e`:
  - `node --test scripts/hygiene/hygiene.test.mjs`: exit 0, `# tests 88`, `# pass 88`, `# fail 0`.
  - `pnpm lint`: exit 0 (`eslint . --max-warnings 0`), with pnpm's engine warning that the local Node patch
    version differs from the pinned `22.22.2`.
  - `pnpm test:scripts`: exit 0, `# tests 1509`, `# pass 1509`, `# fail 0`, `# skipped 0`.
  - `pnpm test:terminology`: exit 0, `# tests 13`, `# pass 13`, `# fail 0`.
  - `node tooling/speckit/bin/sync-check.mjs`: exit 0, `sync-check: ... in sync`.
  - `node scripts/check-hygiene.mjs`: exit 0, `hygiene: 0 finding(s)`.
  - `node --test tooling/speckit/test/*.test.mjs`: exit 0, `# tests 875`, `# pass 875`, `# fail 0`, `# skipped 0`.
- Not run: `tdd-check.sh` (not this role's step), `red.sh` (a landing fold of a stale count, no behaviour change).
