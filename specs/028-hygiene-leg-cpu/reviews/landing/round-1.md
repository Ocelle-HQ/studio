---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1
head: ddaa47ed2868ddf8d1a1dfca01f1a61dbb52493a
tdd_check: pass
lenses: [security, ci-perf]
---

# Landing review, round 1

This round reviews the integrated diff `origin/main...HEAD` as one change, from scratch. `origin/main` is at
650f6fc8, which is also the merge base. HEAD ddaa47ed merges 650f6fc8 into the branch, after bd25a85a merged
5d2930a8. Neither merge has a conflict hunk (`git show --cc` is empty for both). Since the landing start fcb2f101, the
branch adds only those two merges. The class is `governance-security`, and `review-plan.mjs current` gives the lenses
security and ci-perf, with `landing_review: true`. The brief covers correctness and fail-closed behaviour, contract
compatibility, the two lenses and test quality.

The substantive change (21 paths outside `specs/` and `triage/`):

- `scripts/hygiene/rules.mjs`: per-file path facts (`fileContext`), a literal guard table (`LINE_GUARDS`) checked
  once per file and once per line before each raw-line regex, guards on the rewritten text for the path rules, and the
  user-path regexes built once per module. No rule, finding text, allow list entry or rule exception changes.
- New tools `scripts/hygiene/equivalence.mjs` (with its fixture builder `equivalence-fixtures.mjs` and the committed
  expected output `fixtures/equivalence-expected.json`) and `scripts/test-inventory.mjs`, and their tests.
- `scripts/hygiene/line-guards.test.mjs` and three new imports in `scripts/hygiene/index.js`.
- Phase 2: `tdd-check.test.mjs` and `architecture-gates.test.mjs` split into five files plus two fixture modules under
  `tooling/speckit/test/lib/`, five new names in the `package.json` `test:scripts` list, and one new test in
  `story-test-lists.test.mjs`.

The rest is spec, plan, evidence and review records, the triage record and the run summary.

Architect Andy applies to this feature (`landing_architecture_review: true`). The landing receipt comes later in the
`/ocelle-land` order, on the final candidate. `architecture-check.sh landing-status` reports that
`reviews/landing/architecture-1.json` does not exist yet, so this round binds no receipt. Each phase review bound and
checked its own receipt.

On `tdd_check: pass`: the committed results are phase 1 `pass` and phase 2 `exempt` (kind `no-behaviour`). I find the
exemption justified. Phase 2 only regroups existing tests and adds no behaviour. I checked that the assertion lines of
the split files are the same multiset before and after (see Test quality), and the inventory shows the same names.

`units.sh --require-all` exits 1 at HEAD with "phase 2: code changed after review round 6". The cause is the merged
`main` content only. `ocelle-land` § 1 says `--require-all` judges the branch before `main` is merged. At the
pre-merge landing start fcb2f101 the code equals round 6's head be7b6bba: `git diff be7b6bba fcb2f101`, outside the
review-only paths, is empty. `verdict.sh 1` and `verdict.sh 2` print `ok: true` (phase 1 round 3 approved and
fresh; phase 2 round 6 approved, not fresh only because of the merges).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | other | security | scripts/hygiene/equivalence-fixtures.test.mjs:61; docs/hygiene.md | ARCH-002, carried in. The permanent fixture-equivalence test binds the expected file to `specs/028-hygiene-leg-cpu/evidence/baseline.json`. It also requires every rule id the scanner can emit to appear in the expected file. A later mission that adds or changes a rule or a finding text will fail this test, which is fail-closed. But no document says how to re-record `equivalence-expected.json` (`equivalence.mjs record --baseline <rev> --force`), or what the binding to this feature's `baseline.json` should then point to. As written, that mission would have to edit a landed feature's evidence or this test. The operator left ARCH-002 as a note at the tasks gate (approvals.md, 2026-12-29T01:24:48Z), and no gate is weakened. | None for this PR. Open a follow-up issue: document the re-record procedure in `docs/hygiene.md`, and bind the test to the expected file's own baseline record and not to this feature's evidence. |
| L1-02 | note | other | ci-perf | specs/028-hygiene-leg-cpu/tasks.md:217 | ARCH-005 (phase 2 receipt 3), carried in. T029's list of gates does not include `pnpm lint`. That gap let a lint failure reach CI once during phase 2 (fixed in e08269f1). `pnpm lint` passes at this candidate, and CI `Gate: eslint` passes. | None for this PR. This is a flow follow-up: the phase gate lists should name `pnpm lint`. |
| L1-03 | note | contract-fidelity | security | specs/028-hygiene-leg-cpu/evidence/leg.json:637; specs/028-hygiene-leg-cpu/data-model.md:31, :97 | R6-01, carried in. `diff_check.ok` is `false`. It agrees with `checks[]`, as data-model.md:28 defines `ok`, but the validation at :31 and :97 asks for `true`. The two failing checks (1 and 4) name exactly the four `scripts/hygiene/equivalence*` files changed by e08269f1 and 85cc09f7. The record's `deviation` cites the operator's overrule of ARCH-006 (`reviews/phase-2/architecture-4-decision.md`, 95e8d6a7). I read both commits: they add NOSONAR comments, drop two dead initial values and add an explicit comparator with the same order as a plain `.sort()`. They change no behaviour. No script consumes `diff_check`. The honest `false`, with the decision named, weakens no gate. | None. Read `ok` together with `deviation.decision`. |

R6-02, carried in, is resolved (see Checks run): CI run 52865949421 at the candidate ddaa47ed concluded `success`.
All 24 jobs succeeded, including `Gate: all` (job 163662314896), and the SonarCloud quality gate passed.

## Contract fidelity

- **FR-001, FR-002, SC-006 (nothing forbidden changed).**
  - `git diff --name-only origin/main...HEAD` lists nothing under `gates/` or `.github/`. It also lists no change
    to `scripts/check-hygiene.mjs`, `pnpm-lock.yaml`, `eslint.config.mjs` or the Sonar configuration.
  - `package.json` changes only the `test:scripts` file list: five added names, none removed.
  - `test:story-flow`, the hygiene `ciCommand` and the test concurrency flags are unchanged.
  - In `rules.mjs`, every finding call keeps its rule id and text. `ALLOW_LIST` and `RULE_EXCEPTIONS` are unchanged.
  - `main` has not changed `rules.mjs` or any scanner module since the baseline 31f51699
    (`git diff 31f51699 650f6fc8 -- scripts/hygiene/rules.mjs` is empty). So the merges cannot have brought a
    regex that the guard table does not know.
- **FR-005 (same output), soundness of the guards.** A guard may skip a regex only when the regex cannot match. I
  read every `LINE_GUARDS` entry against its regex. Each literal is a substring of every possible match, on the text
  the regex actually runs on:
  - the raw line;
  - the path text after the allow-list strip, the `\/` unescape and the CI-root removal;
  - for `KITTY_ABSOLUTE`, the unescaped JSON value.

  The `i`-flagged regexes (`QUOTED_KEY`, `BEARER`, `PRIVATE_OWNER`; `URL_HOST`, `HOST_PORT` and `SCP_REMOTE` have
  case-free literals) compare an upper-cased text against an ASCII literal. Under non-`u` case folding, no
  non-ASCII character folds to ASCII, and `toUpperCase` maps characters independently of their neighbours. So an
  ASCII match stays a contiguous upper-case run, and the guard can only over-admit. That is safe.

  The whole-file guard is sound for the same reason: no literal holds a line break. The guards on the rewritten
  text (`path`, `kitty-path`) are never consulted through `ctx.may`, which admits only `line` entries. They are
  called directly with `.need`, so the per-file `live` set cannot wrongly drop them.

  The CI-root removal checks each guard on the text so far, which is exactly the text its `replace` would run on.
  `fileContext` computes once per file what the old code computed once per line from the path alone. The allow-list
  patterns have no `g` flag, so caching their `.test(file)` results changes nothing. `ctx.may` defaults to
  `ALWAYS`, so direct callers of `kittyLineFindings` and `publicRepoLineFindings` still run every regex.
- **Differential check of my own.** I extracted the baseline 31f51699 and the candidate's `scripts/` into a
  scratch directory (never committed). I compared their `scanText` outputs with JSON string equality over 200,000
  random multi-line texts (four seeds of 50,000). The texts were built from about 110 fragments: every rule's
  trigger, near-misses, mixed case, escaped slashes, CRLF, `ı`, `ß`, `ſ` and the Kelvin sign. They ran over 19
  paths (kitty records, `.npmrc`, record files, community files, the allow-listed vendored README and others) and 7
  option sets (strictCi, skipPaths, operatorRecords, names, privateRepos). Result: 0 differences, about 81 % of
  cases with findings. As a control, I narrowed one guard (`QUOTED_KEY` to a literal it cannot meet). The same
  harness then reported 1,161 differences in 20,000 cases. So the harness can detect a change.
- **FR-006, SC-004 on the merged tree.** I ran
  `node scripts/hygiene/equivalence.mjs compare --baseline 31f51699861dfdfaaf269ee103414b3b691c3a03` at the
  candidate. That covers the clean tree (now including `main`'s new files) and the 30 plants, each applied to a
  disposable worktree, plus every fixture CLI and in-process case. Result: 175 cases compared, 0 differences, exit 0.
  The tool removed its worktree afterwards (`git worktree list` shows only the main checkout).
- **Equivalence tool, fail-closed.**
  - The full run refuses tracked uncommitted changes.
  - Each side must print a count line and exit 0 or 1 on trees. Either side failing closed is a tool error, exit 2,
    never a pass.
  - The baseline's exit is checked against the plant's expected pattern.
  - A plant that does not restore cleanly is a tool error.
  - The same directory on both sides is refused.
  - A control that changes nothing exits 1 with "not detected".
  - Scanner spawns get an explicit environment, so the parent's `HYGIENE_*` values never reach them.
  - Error text is redacted to `<tmp>` and `<repo>`.
  - The tool runs code from a git revision it is given (`git archive`). That is the repository's own history,
    trusted like the checkout, and the tool runs only by hand, never in CI or a `ciCommand` (FR-008).
- **FR-012, FR-014, SC-005 (same tests).** `test-inventory.mjs record` at the candidate gives 1621 tests. Compared
  with `evidence/test-inventory-phase-1.txt` (1617), every difference comes from `main`'s
  `tooling/speckit/test/constitution-ii.test.mjs` (029): G10 to G13 are added, and the titles of G2, G3, G6, G7 and
  G8 changed. That is the only test file that changed between fcb2f101 and ddaa47ed. Every test of this feature
  keeps its name and suite path. `plant-hygiene-node-test` and the `crate-names.mjs` anchors still apply: all 30
  plants applied and restored in the equivalence run, and coverage passes.
- **FR-013.** The five new `tooling/speckit/test/` files are named in `test:scripts`. The three new `scripts/hygiene`
  tests are imported by `index.js` and are not named in `package.json`. `scripts/test-inventory.test.mjs` is named
  once. The new `story-test-lists.test.mjs` test holds that rule for top-level `scripts/*.test.mjs` files, and
  sync-check is in sync.
- **Security lens.**
  - No workflow, permission, trigger, pin, secret, dependency, lockfile, hygiene exception or supply-chain exception
    changed.
  - Fixture content that would trip a rule is built at run time from fragments. The expected file escapes `/` and
    `-` in stdout, and its own test checks that it holds no machine path, drive letter or OS username.
  - `npm run hygiene` finds 0 problems at the candidate.
  - The path mentions under `specs/028-hygiene-leg-cpu/` are generic prefixes in prose, and hygiene passes on them.
  - SonarCloud: "Quality Gate passed" and "No new alerts" at ddaa47ed.
  - The remaining risk is a too-narrow guard in a future edit. My differential and the fixture equivalence in
    `test:scripts` would catch it, and so would `line-guards.test.mjs` (see Test quality).
- **ci-perf lens.**
  - No `ci.yml` job, matrix entry, timeout or deadline changed.
  - CI run 52865949421 at the candidate: the `Gate: proof (hygiene)` leg took 168,231 ms (job 163659103463: 31 runs,
    a run sum of 579,720 ms, clean run 166,521 ms, `plant-hygiene-node-test` 166,202 ms). That is within the
    300 s goal and below both baseline runs (397.1 s and 311.2 s at 31f51699).
  - The recorded final-head legs (273.5 s and 171.8 s, run 52833982313) also stand.
  - Locally, `pnpm test:scripts` took 84 s of wall time for 1621 tests.
  - The equivalence and inventory tools are not part of any `ciCommand` (FR-008).
  - The new tests add CPU to `test:scripts`, but the CI leg figures above already include them.

## Test quality

- **Phase 1 tests.**
  - `line-guards.test.mjs` checks that every guarded regex has one well-formed entry, that multi-regex rules have
    an entry per regex, and the property "match implies guard" on the scanner's own lines and on texts that
    lack the literal. It also covers the rewritten-text guards, the CI-root join case and case folding.
  - `equivalence-fixtures.test.mjs` compares the candidate scanner with the committed baseline output, in process and
    through the CLI in every mode. It requires every emittable rule id to be covered, and it fails by assertion when
    the builder is missing (R1-01).
  - `equivalence.test.mjs` exercises the tool's same, different, control, refuse and environment paths through tiny
    trees.
  - `test-inventory.test.mjs` covers duplicates, sub-tests, a skipped test counted as a difference, and parse errors.

  The `test.skip` and `test.todo` lines in the diff are fixture content inside `test-inventory.test.mjs`, not
  skipped tests. I found no `.only`, `.skip`, `todo` or conditional assertion added. Andy's phase 1 note that the
  guard property tests are sample-based is fair, but my differential above covers that gap for this candidate.
- **Phase 2 split.** The `assert…(` lines of the old `tdd-check.test.mjs` (121) and `architecture-gates.test.mjs`
  (149) on `origin/main` equal, as sorted multisets, those of the new files together with their fixture modules. The
  inventory shows the same names. No test was weakened, removed or made conditional.
- **Red evidence.** Phase 1's `tdd-check.json` is `pass`, with red commit 3486b84c. I did not rerun
  `tdd-check.sh`, because it writes phase evidence outside the landing scope. After the red commit, the phase 1
  test files changed in three commits:
  - e597ad2c adds `equivalence-fixtures.test.mjs`. This is by design (plan D4, T013): it compares against the
    baseline's output, so it passes on the unchanged scanner.
  - 44656ff0 is the R1-01 fix. It makes a missing builder fail by assertion, which is stricter. Phase 1 round 2
    explains why no `fix-1` red entry was needed.
  - e08269f1 is the dead-value cleanup: two `let name = ''` lines became `let name;`. That is neutral.

## Checks run

All local checks ran on candidate ddaa47ed2868ddf8d1a1dfca01f1a61dbb52493a in a clean tree.

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass: 1621 tests, 1621 pass, 0 fail, 0 skipped, exit 0, 84 s wall |
| `node --test tooling/speckit/test/*.test.mjs` | pass: 880 tests, 880 pass, 0 fail, 0 skipped, exit 0 |
| `pnpm test:contract` | pass, exit 0 |
| `pnpm test:terminology` | pass, exit 0 |
| `pnpm lint` | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `node scripts/check-hygiene.mjs` | 0 findings, exit 0 |
| `node scripts/gate-proof.mjs coverage` | coverage ok, exit 0 |
| `node scripts/hygiene/equivalence.mjs compare --baseline 31f51699…` (full: clean tree, 30 plants, fixtures) | 175 cases, 0 differences, exit 0 |
| `node scripts/test-inventory.mjs compare --expected …/test-inventory-phase-1.txt` | exit 1, differs (1617 against 1621); every difference comes from `main`'s constitution-ii.test.mjs (Contract fidelity) |
| `node scripts/test-inventory.mjs record` (to a scratch file) | 1621 tests, exit 0 |
| Differential `scanText` baseline against candidate (scratch, 200,000 cases) and its control | 0 differences; the control gives 1,161 differences |
| `verdict.sh 1`, `verdict.sh 2` | `ok: true` each |
| `units.sh --require-all` | exit 1 at HEAD, from the merged `main` code only; the code at fcb2f101 equals round 6's head (see above) |
| `architecture-check.sh landing-status` | not applicable yet: the landing receipt comes later in the `/ocelle-land` order |
| `.specify/extensions/story/scripts/tdd-check.sh` | not run: it writes phase evidence outside the landing scope. The committed results are used |
| `gh run list --commit ddaa47ed…`, `gh run view 52865949421` (read-only) | CI `success`, event `pull_request`, head ddaa47ed, 24 of 24 jobs `success`, `Gate: all` `success` (job 163662314896) |
| `gh run view 52865949421 --log --job 163659103463` (read-only) | hygiene leg 168,231 ms, "hygiene proven (clean 0, planted 1)" |
| `gh api …/commits/ddaa47ed…/check-runs` (read-only GET) | `SonarCloud Code Analysis` "Quality Gate passed"; `SonarCloud` "No new alerts" |

The orchestrator relayed CI at a3578197: run 52833982313, both attempts 24 of 24 jobs, `Gate: all` `success`, and
SonarCloud OK; also re-run 52848403185 attempt 2 at 2d11a5fc. Phase 2 round 6 verified these, and they agree with the
evidence. The landing judgement rests on the candidate's own run above.

## Earlier findings

This is the first landing round. The carried-in items:

| Item | Status | Evidence |
|---|---|---|
| ARCH-002 | open, note (L1-01) | `docs/hygiene.md` still has no re-record procedure. The operator left it as a note at the tasks gate. It is fail-closed. |
| ARCH-005 | open, note (L1-02) | `tasks.md:217` still does not list `pnpm lint`. It passes at the candidate. |
| R6-01 | accepted deviation, note (L1-03) | `diff_check.ok: false` with `deviation.decision` naming 95e8d6a7. I verified that the deviating commits change no behaviour. |
| R6-02 | resolved | CI run 52865949421 at ddaa47ed: `Gate: all` `success`, 24 of 24 jobs, SonarCloud gate passed. |

No phase blocker is open: phase 1 round 3 and phase 2 round 6 approved. ARCH-006 was overruled by the operator
(`reviews/phase-2/architecture-4-decision.md`).
