# Research: A cheaper hygiene proof leg (mission 028)

Measurements in this file were taken in the lane's cloud container (4 vCPU, Intel Xeon @ 2.10 GHz, Node 22) at
`main` fd58bb47 plus this mission's documents (the scanner is the same as at PR #178's head b9883493: #178 does not
touch `scripts/check-hygiene.mjs` or `scripts/hygiene/`). They are planning figures, not phase evidence: the phases
measure again at their own base (FR-009, FR-011). `/usr/bin/time` is not installed in that container; bash's `time`
keyword (`TIMEFORMAT='%R %U %S'`), which reports the user and system CPU of the command and its children, gives the
same user+sys figure. CI's `ubuntu-latest` has `/usr/bin/time`.

Re-check at the baseline revision, `main` 31f51699 (PR #178 and mission 005, which adds
`scripts/hygiene/crate-names.mjs` and the 30th plant), in the same kind of container (4 vCPU), for research only:
one clean-tree scan 11.5-12.0 s user+sys; `oldCrateNameFindings` about 141 ms of it (about 1 %); the pooled leg
`node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` proven, 31 runs, leg 201.6 s, run-duration sum 767.9 s,
CPU 739 s, clean run 184.0 s, plant `plant-hygiene-node-test` 186.8 s.

## R1. Where one clean-tree scan spends its CPU

- One default-mode scan of the clean tree (3 346 paths from `git ls-files -co --exclude-standard`): 11.6-12.9 s
  wall, 12.1-13.4 s user+sys, three runs. It is single-threaded (user+sys ≈ wall).
- Re-checked at 31f51699: 11.5-12.0 s user+sys; the old-crate-name check added by mission 005
  (`oldCrateNameFindings`, `crate-names.mjs`) takes about 141 ms (about 1 %), so the profile below still holds.
- `node --cpu-prof`, one run, 12.3 s of samples. Inclusive time:

  | Frame | ms | Share |
  |---|---|---|
  | `scanFiles` → `scanText` (per-line loop, `rules.mjs`) | 11 405 | 93 % |
  | `publicRepoLineFindings` | 6 151 | 50 % |
  | `privateHostCount` (three global regexes per line: `URL_HOST`, `HOST_PORT`, `SCP_REMOTE`) | 3 362 | 27 % |
  | `pathFindings` (self 1 869: builds two `RegExp` objects per line, `stripAllowed` reduce per line) | 2 267 | 18 % |
  | file-path regexes evaluated per line (`EMAIL_SCOPE_EXTRA`, `COMMUNITY_FILES`, `RECORD_FILE`, `EMAIL_SCOPE`, `KITTY_*`) | ≈ 900 | ≈ 7 % |
  | credential shapes (10 regexes per line) and token shapes | ≈ 700 | ≈ 6 % |
  | YAML, lockfile, PNG and workflow checks together | < 400 | < 3 % |
  | file reads (`readFileSync` + latin1 decode) | ≈ 175 | 1.4 % |

- So the cost is per line × per rule. Almost every line matches nothing: on the clean tree the scan reports zero
  findings. Work that does not depend on the line (file-path tests, `RegExp` construction) is repeated for every
  line, and every line pays for every regex even when a character the regex needs is absent.

**Decision (D2, D3):** cut the per-line cost in `rules.mjs` with three kinds of change, each order-preserving:
1. hoist work that depends only on the file (the file-path regex tests, the `isNpmrc`, email-scope, record and
   community flags, the allow-list entries that apply to the file) and work that depends on nothing (the
   `RegExp` objects `pathFindings` builds) out of the per-line loop;
2. guard each line rule with a cheap necessary condition (a literal substring or character the rule's regex cannot
   match without, D3), checked before the regex runs;
3. guard a whole file the same way: when the file's text lacks a rule's necessary condition, no line of it can match
   that rule.
The per-line loop, the order of rules within a line and the order of lines stay as they are, so findings keep their
printed order.

**Expected effect:** roughly 75-85 % of the samples sit in work that the guards skip on lines (or files) that cannot
match. SC-001 asks for 40 %; the guards alone are expected to clear it with margin. Measured at phase 1, not promised
here.

**Alternatives rejected:**
- *One combined regex per line* (alternation of every rule). Changes which rule a match is attributed to and the
  order of overlapping matches; the per-rule counts (`privateHostCount` counts every match of three regexes) would
  have to be reconstructed. Equivalence risk for a gain the guards already give.
- *Worker threads or child processes* (triage Q3): lower one scan's wall time, not its CPU; the pooled leg is
  already at its CPU floor (027 R2), so they add contention and count for nothing under FR-009. Excluded (D5).
- *Caching results between runs* (by blob hash): every leg run is a fresh worktree with a planted change; a cache
  would have to live outside the tree and be trusted by a merge gate. Excluded: a new trust surface for a gate.

## R2. Why a guard is safe, and how it is proven (D3)

A guard is a test `need(text)` such that `regex matches the text it runs on ⇒ need(text)`. Then skipping the regex
when `need(text)` is false changes no output. When the regex runs on the raw line, the same holds for a file when
`need(fileText)` is false, because every line is a substring of the file text.

The text a regex runs on is not always the raw line: a helper may rewrite the line first, and any rewrite can create
a match. Adding text can (`pathFindings`, `rules.mjs` around line 384, and `absolutePath` for kitty records, around
line 100, turn `\/` into `/` before matching; probed at 31f3a435: a JSON-escaped home path line does not contain
`/home/`, yet `scanText` returns `user-path`; an escaped runner path under `strictCi` returns `ci-path` and
`user-path`). Removing text can too, because deleting a middle segment joins its neighbours: probed at 6d8d26ed, a
line without `strictCi` holding `/hom`, then the `/__w/` CI root, then `e/` and a name has no `home` substring, yet
`scanText` returns `user-path`, because `pathFindings` strips the root and joins the rest into a home path.
`stripAllowed` removes text the same way. So neither a literal read off the regex (`/home/`) nor a slash-free one
(`home`) is a necessary condition on the raw line for a regex whose text is rewritten. For those regexes the guard is
evaluated on the rewritten text, after every rewrite, where the regex would run, and there is no raw-line or
whole-file guard; where no literal of the rewritten text is clear, the rule stays unguarded and only gets the
hoisting.

Guards are literal: a substring or a set of characters, read off the regex (for example `HOST_PORT` cannot match
without a `:` followed by a digit; `URL_HOST` without `://`; `SCP_REMOTE` without `@` and `:`; each credential shape
without its fixed prefix; the token shapes without `gh`, `github_pat_` or `npm_`). They are keyed by guarded regex,
not by rule id: several rules run several regexes (`credential-shape` 10, `plant-hygiene-token` 3, `sandbox-path` 4,
`private-host` 3, `user-path` 3), and a typo in one regex's literal must fail a test of its own. For `i`-flagged
regexes, case folding is not `toLowerCase()`: probed on Node 22, `new RegExp('µ','i').test('μ')` and the `ς`/`σ` pair
are true while a lower-case substring check is false and an upper-case check is true. So an `i` guard (without `u`)
compares `toUpperCase()` of both sides with an ASCII literal; `iu` regexes and the matchers built from the scan
environment (`os-username`, `private-repo-ref`) stay unguarded. A guard is never derived by running the regex on the
whole file, because a whole-text match differs from a line match at line boundaries (lookbehinds, `\b`, `^`/`$`,
character classes that admit `\n`).

Three layers prove it:
1. **Guard unit tests** (`scripts/hygiene/line-guards.test.mjs`, new): for every guarded regex, every one of the
   test's own lines (built from fragments in the file) that the regex matches, after the helper's rewrites, passes the
   guard on the rewritten text, including crafted escaped inputs and a stripped CI root that joins its neighbours; lines without the needed literal fail it; every table entry has a
   matching line. These are among the phase's red tests (D7).
2. **Fixture equivalence in `test:scripts`** (`scripts/hygiene/equivalence-fixtures.test.mjs`, new): the scanner's
   output on runtime-built fixtures, at least one line per guarded regex and the JSON-escaped path forms and the
   stripped-root join among them,
   equals expected output recorded from the baseline scanner (D4).
3. **The full equivalence check** (`scripts/hygiene/equivalence.mjs`, new, not a test file): baseline scanner versus
   new scanner on the clean tree, every plant and every fixture, run at the phase 1 head as evidence (D4).

## R3. Where the equivalence check runs and what it compares against (triage Q2, SPEC-1-06)

Constraints: the CI checkout has no history (`actions/checkout` without `fetch-depth`), so CI cannot read the
baseline scanner from git; the full check is about 60 scans (clean tree, every plant (30 at the baseline), fixtures,
two scanners), about 400 CPU-s at today's cost, so it cannot run inside `test:scripts` (FR-008); no `ci.yml` job may
change (FR-001).

**Decision (D4):** two parts.
- **In `test:scripts`, on every change:** the fixtures (D6) are built at run time in a temporary directory, the
  line rules run in process through `scanText` (including the default options the contract gate uses) and the
  scanner runs over them in each CLI mode, and the output is compared with expected output committed as
  `scripts/hygiene/fixtures/equivalence-expected.json`. The expected file is written by
  `equivalence.mjs record --baseline <baseline sha>`, which extracts the **baseline** scanner from git and records
  from it, so the file comes from the D1 baseline blobs whatever the working tree holds; it is recorded once, in
  phase 1's green step (2), and carries the baseline revision and scanner blob ids, which the fixture test checks
  against `evidence/baseline.json`. It holds an in-process section (fixture file, option set, findings) and, for each
  CLI case, the complete stdout (finding lines and the count line) and the exit status. Every spawn runs at the
  fixture root with relative arguments, so the stored text needs no rewriting and holds no machine path; finding
  messages carry no value the rules withhold. So CI compares against the baseline without history.
- **As phase evidence, once at the phase 1 head (and again after any later scanner change in the phase):**
  `node scripts/hygiene/equivalence.mjs compare --baseline <sha>` extracts the baseline revision's scanner
  (`git archive <sha> scripts/` into a temporary directory, with the checkout's `node_modules` linked for `yaml`),
  then runs both scanners on the clean tree, on every hygiene plant applied (with `applyPlant` from
  `scripts/gate-proof/lib.mjs`) to a git checkout of HEAD (`git worktree add --detach`, as gate-proof's
  `localGateRun` does, with the untracked, not ignored files copied in), and on every fixture in every mode. The
  scanner needs git (`git ls-files` in `listFiles` and the index read): on a plain copy both scanners exit 2 with
  empty stdout and would compare equal. So exit 2 on the clean tree or a plant is a tool error, and each case carries
  an expected exit. It writes `specs/028-hygiene-leg-cpu/evidence/equivalence.json` (data-model) and exits non-zero
  on the first difference, naming the tree or fixture, the mode and both outputs. `--control <rule>` disables that
  rule in the source of a temporary copy of the new scanner (not by filtering its output, which would show a
  difference even if both sides ran the same code) and must exit 1 (FR-007); each side's blob ids for the whole D1 module set (`check-hygiene.mjs` and every module it
  imports under `scripts/`) are recorded and checked against `evidence/baseline.json` and HEAD, and the control copy
  differs from HEAD in exactly the module that emits the control rule, so a control rule emitted outside `rules.mjs`
  (for example `licence-field` in `licence.mjs`) is checked the same way.

**Alternatives rejected:**
- *(b) A frozen copy of the baseline scanner in the repository.* A second copy of every gate rule that must never
  drift, and a copy a reviewer may mistake for the gate.
- *(c) A separate test list CI does not run.* Moves the proof out of every reviewer's normal run, and adds a list
  `sync-check.mjs` would have to learn.
- *Running the full check in CI with `fetch-depth: 0`.* Changes a `ci.yml` job (FR-001).

## R4. Scan environment and file listing (SPEC-2-04)

The default scan lists files with `git ls-files -co --exclude-standard`, so git's ignore settings (`.gitignore`
files, `.git/info/exclude`, `core.excludesFile` from global or system config) decide which untracked files are
scanned. The equivalence check runs both scanners on the same tree with the same environment, so any listing both
share is compared; a scanner that listed files another way could differ only under some ignore settings.

**Decision (D8):** the file listing is not changed: `listFiles`, `git()`, `walkDir`, `readText` and their calls keep
their exact code (a reviewer checks the diff; the phase review confirms). The equivalence tool runs both scanners
with `GIT_CONFIG_NOSYSTEM=1` and `GIT_CONFIG_GLOBAL` pointing at an empty file, the same `HOME`, and a fixed scan
environment (`HYGIENE_FORBIDDEN_NAMES`, `HYGIENE_PRIVATE_REPOS` set per case to a fake value or empty), and so does
`equivalence-fixtures.test.mjs`, never with bare `...process.env` (CI's `test:scripts` step exports the `HYGIENE_*`
secrets). The OS username is not recorded (constitution VII; at most a boolean that it was a forbidden name), and the
fixtures hold no text `forbiddenNames(userInfo().username)` would flag, so the expected output does not depend on who
runs it. The clock is part of the scan environment too (`check-hygiene.mjs` passes `Date.now()` to the exceptions
validation): fixture exception dates are date-independent or at least 50 years from any run date (D6). The fixtures
include an untracked file ignored by a `.gitignore` and one that is not.

## R5. Test-first for a change that must not change behaviour (SPEC-2-02)

FR-003 asks for a failing test before each behaviour change. Phase 1's scanner change has no observable behaviour by
definition, so a test of the scanner's output cannot be red before it. Two new units do have behaviour: the line and
file guards (D3) and the equivalence tool (D4).

**Decision (D7):** the phase 1 red commit holds the guard unit tests, the equivalence tool's tests (it detects a
difference, names the first one, records and compares the expected file, fails on its control, treats both scanners
failing closed as a tool error), the inventory tool's tests (D10, moved into phase 1 by operator decision
PLAN-CORRECTNESS-1-003 (c)) and the test-list assertion for top-level `scripts/*.test.mjs` (D9). They must fail on
the base by assertion, never by a module resolution error: `story-test.sh` classifies "Cannot find module" and
`ERR_MODULE_NOT_FOUND` as exit 2 (no evidence), which `red.sh` rejects. So the guards are exported from the existing
`scripts/hygiene/rules.mjs` (the red test imports the module as a namespace and asserts the export, which fails with
an assertion or a `TypeError`, exit 1), `line-guards.test.mjs` holds its own lines and does not import the fixture
builder, and the tools' tests spawn them and assert their exit status and output without copying the child's
resolution error into the assertion message. The fixture builder lands with the equivalence tool in green step (1);
the fixture equivalence test and its expected file (recorded with `record --baseline`) in green step (2), before the
scanner changes; it passes at every later commit. Phase 1 needs no `tdd-exempt.md`.

Phase 2 has no behaviour change left: moving tests between files and sharing setup change nothing a test could
observe, and the inventory tool is already in phase 1. Phase 2 records `tdd-exempt.md` kind `no-behaviour` (allowed
for the governance-security class; the reviewer judges), and the inventory comparison proves it.

## R6. What phase 1 may add to `test:scripts` (SPEC-2-03)

`test:scripts` runs twice in the leg, so every CPU second phase 1 adds to it costs two. One run alone in the container
at fd58bb47: 114 s wall, 217 s user+sys (160 user, 57 sys), 1 509 tests.

**Decision (D6):** phase 1's new test files (`line-guards.test.mjs`, `equivalence.test.mjs`,
`equivalence-fixtures.test.mjs` and `scripts/test-inventory.test.mjs`) together cost at most 5 s of CPU (user+sys),
measured directly as `node --test` over those four files alone on the phase's machine, median of at least 5 runs,
every run recorded in `evidence/cpu.json`. A difference of two whole `test:scripts` runs (about 217 CPU-s each, with
more than 5 % run-to-run spread, R7) minus an unmeasured saving cannot decide a 5 s bound, so it is not used. In
practice: line rules are tested in process through `scanText` (no spawn); CLI modes share one fixture tree per mode
and one spawn each (about 10 spawns, each about 0.3-0.5 CPU-s); the tools' tests use the small form on tiny trees and
tiny fixture commands.

## R7. Runs per figure for the 5 % bound (SPEC-2-01)

A single local pooled-leg run varies by more than 5 % (027 R2 saw 10-40 s spread around 225 s). The comparison must
not be decided by noise in either direction.

**Decision (D11):** every figure SC-007 compares is a median on the same machine, taken in the same session with no
other load: `pnpm test:scripts` wall time, median of 5 runs; the pooled leg's time and total CPU, median of at least
7 runs (three samples cannot resolve a 10-40 s spread against a 5 % bound of about 11 s). Runs alternate between the
two heads (phase 1 head, phase 2 head, phase 1 head, …) so drift in the machine affects both. Each figure is judged by
the ratio of the medians; a ratio above 1.05 whose two heads' run ranges overlap is recorded as inconclusive and goes
to the operator, never a pass on its own. SC-001's scan CPU is a median of 7 runs per scanner, alternating, both
scanners called as `node <scanner> --root <repository root>` with identical argv (default mode differs only in
`parseArgs`, which D8 freezes), each run's exit status and count line recorded. All runs are recorded, not only the
median.

For the CI figure (FR-016), `ci.yml` has only `pull_request` and `push` triggers and cancels superseded pull request
runs, and FR-001 forbids a new trigger. The second run is therefore a re-run of the `Gate: proof (hygiene)` job in
the same workflow run at the final sha (no new commit), recorded with run id, run attempt, job id and sha; both runs
must be completed. The floor follows the spec's definition, max(longest run, total CPU / 4): CI's run-duration sum is
wall time under the pool and tracks the leg itself (PR #178 reference: 1 322 / 4 = 330.5 s against a 341.6 s leg;
baseline at 31f51699: 1 564.2 / 4 = 391.0 s against 397.1 s and 1 220.9 / 4 = 305.2 s against 311.2 s), so the CPU
term is the total leg CPU measured locally at the final head with `--jobs 4`, labelled a same-code local figure.

## R8. Phase 2: what to change in `test:scripts`

- Node's test runner runs test files in parallel with concurrency `os.availableParallelism() - 1` (3 on 4 vCPU);
  the run ends with its slowest file. #180's per-file times (architecture-gates 37.1 s and others) predate #150; the
  current figures are measured at the phase 1 head (FR-011) before anything moves.
- Alone, one run uses 217 CPU-s in 114 s of wall time: about 1.9 of 4 vCPU. With a concurrency of 3 it could end
  near 72 s if its files were balanced, so the run alone is bounded by its longest files, not by CPU. In the pooled
  leg the same run competes with the planted runs and becomes CPU bound.
- `test:scripts` names directories (`scripts/hygiene`, `scripts/gate-proof`, `scripts/supply-chain`,
  `scripts/vendor`) whose `index.js` imports every test file: each directory runs as one test process. Splitting a
  file inside such a directory does not let its parts run in parallel; only files named one by one in the list (all
  of `tooling/speckit/test/` and the `scripts/*.test.mjs` files) are separate processes. The measurement therefore
  times each directory suite as a whole as well as each of its files.
- In the leg, the clean run and `plant-hygiene-node-test` each run all of `test:scripts`, under contention. A split
  helps only if the slowest file is longer than the run's CPU divided by its concurrency; otherwise the run is CPU
  bound and only less CPU helps.

**Decision (D9):** phase 2 first measures and records (FR-011), then the operator sets SC-002 from the measurement
(gate). The change prefers, in this order: (1) sharing expensive setup that tests of one file repeat (for example one
fixture repository per file instead of per test), which lowers CPU; (2) splitting a file whose wall time alone is
above the target into files of similar length, which lowers the critical path but adds a process each. Every split
keeps each test's name and suite path; the anchor of `plant-hygiene-node-test` stays in
`scripts/hygiene/hygiene.test.mjs` (FR-014); a file under `tooling/speckit/test/` is added to the `test:scripts` list,
one under `scripts/hygiene` and the other directory suites to that directory's `index.js` (FR-013).

## R9. Test inventory (FR-012)

`node --test --test-reporter=spec` prints a tree of suites and tests. Names alone can repeat across files.

**Decision (D10):** `scripts/test-inventory.mjs` (new) runs a test command with a machine-readable reporter
(`--test-reporter=tap` is enough: each `ok`/`not ok` line with its name, indented by depth, `# Subtest:` lines, and a
YAML block with `type`), builds for each test its suite path (ancestor names joined by ` > `) and name, sorts the list
with duplicates kept, and either writes it (`record`) or compares it with a recorded list (`compare`), failing with
the first missing or extra entry. Entries are classified by the YAML `type: 'test'` field, not by "a subtest with no
children": probed on Node 22, an empty `describe` prints `ok 2 - empty` with `type: 'suite'` and no children, and the
run reports `# tests 2` where the leaf rule would count 3. The tool checks its count against the run's `# tests` line.
The phase 1 head's list is recorded as `evidence/test-inventory-phase-1.txt`; the phase 2 head is compared against
it; the control deletes one test in a temporary copy and must fail. The tool and its own tests
(`scripts/test-inventory.test.mjs`, listed in `test:scripts`) are phase 1 deliverables (operator decision
PLAN-CORRECTNESS-1-003 (c)), so both heads hold them and the lists can be identical as FR-012 requires; the tests run
the tool only on tiny fixture commands after `--`, never the default `test:scripts` list.

## R10. Baseline revision

**Decision (D1):** the baseline revision is the `main` commit that holds PR #178 when phase 1 starts (`base.sh 1`
records the phase base; the implementer merges `main` first, by merge, never rebase). Its sha is written in
`evidence/baseline.json` with the scanner's blob ids, so the equivalence tool and the CPU measurement name the same
scanner. If #178 lands with a scanner change, the baseline figures are taken at that commit (spec Assumptions).
