---
phase: 1
round: 3
reviewer: reviewer-renata
verdict: approved
base: b19c50aebf7a7b4031d5ad190eb3961783d16fbf
head: c3eb25cf813695ef48b3218418c261c2a25107fc
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-3.json
architecture_digest: sha256:d580ea75d94c1a589ad86bcd07e47fea1ee9ff8b982c2840e60428590c34d098
---

# Phase 1 review, round 3

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | note | test-quality | security | scripts/terminology.test.mjs:43, scripts/manifest-screen.test.mjs:52 | My first `tdd-check.sh 1` run at c3eb25cf returned `status: fail`, `head_exit: 1`. The one failing test was `the real tree has no finding, and the scan covered the quickstart and every package source` (terminology.test.mjs), with `ENOENT … stat '<tmp>/packages/mission-ui/src/elements/zz-plant'`. That is a race. `manifest-screen.test.mjs` plants `elements/zz-plant` in the shared tree and removes it, and the terminology walk ran over that tree at the same moment. Both files are byte-identical to base b19c50ae (`git diff --quiet` exits 0) and neither is a phase 1 path. I ran the check again at the same head with nothing else running, and it gives `status: pass`, `head_exit: 0`, no problems. That second run is the one committed here. Phase 1 caused none of this. | None for this phase. Worth its own follow-up: make the terminology walk tolerate entries that vanish, or stop manifest-screen planting into the tree that other tests scan. |
| ARCH-006 | note | test-quality | architecture | scripts/hygiene/equivalence-fixtures.test.mjs:34 | (Andy, receipt 2, carried and unchanged in receipt 3) The caught dynamic import swallows every load error, not only a missing module, which hides the cause of a broken builder. The tests still fail. | (Andy) Optional: rethrow unless `ERR_MODULE_NOT_FOUND`. Non-blocking. |

No blocking finding. Architecture receipt 3 has 0 blocking, 0 operator_required and no overruled or remediate ids, so no ARCH row is blocking.

## Contract fidelity

- Delta since round 2 (head c01c8a5c): round-2.md, merge 5ba8b7a0 of origin/main d4d06504, tdd-check record 7d722c76 and architecture receipt 3. The merge brings only the landing records of other features (`specs/005-rust-crate-rename` and `specs/027-hygiene-proof-leg-cost`, approvals.md and reviews/landing.json). `git diff --quiet c01c8a5c HEAD -- scripts tooling crates apps packages contracts vendor package.json pnpm-lock.yaml .github` plus this feature's spec.md, plan.md, tasks.md, base.sha and red-commits exits 0. The scanner, the tools, the tests and the tasks are byte-identical to what rounds 1 and 2 reviewed.
- I also read the whole phase diff again myself (`git diff b19c50ae..HEAD -- scripts/hygiene/rules.mjs scripts/hygiene/index.js package.json`), for the security lens:
  - Guard soundness (plan D3). Every one of the 37 `LINE_GUARDS` entries needs only literals that its regex requires. I checked each against its pattern and flags.
    - `BARE_REF` puts its alternation inside a group that is followed by a literal `#`, so `has('#')` is sound.
    - The `i` regexes are QUOTED_KEY, BEARER, PRIVATE_OWNER, URL_HOST, HOST_PORT and SCP_REMOTE. Their guards are either free of letters (`://`, `@`, `:`, `.`, `:<digit>`) or compare against the whole string in upper case. Non-unicode `i` matching never maps a non-ASCII character onto an ASCII letter, and `toUpperCase` can only add matches (`ſ` gives `S`, `ı` gives `I`). So the upper-case guard is a superset of what the regex matches, which is the safe direction.
    - The whole-file `live` pre-filter is sound, because a literal in a line is also a literal in the file.
  - Path rules: `pathFindings` evaluates CI-root, home, Users and Windows guards on the rewritten text at the point each regex runs, not on the raw line. The joined-home case has a test (line-guards.test.mjs:150).
  - `fileContext` computes the same path predicates as the old per-line code. `isAllowed` and `stripAllowed` keep their old default behaviour for direct callers, and `may` defaults to `ALWAYS` outside `scanText`.
  - The operator-id exception still applies only under `operatorRecords` at an operator record path, and the repository-name matchers are still never relaxed or guarded.
- Differential probe of my own, in a disposable scratch copy outside the repository and never committed. I extracted `scripts/` at base and at HEAD with `git archive` and ran 300,000 random multi-line texts through both `scanText` implementations:
  - inputs mixed guard literals, their case variants and non-ASCII folding characters (`ſ`, `ı`, `K`, `ß`), separators and CRLF;
  - files: 369 repository paths, one per directory and extension, plus `.npmrc`, kitty, kittify and community-template paths;
  - option sets: default, `strictCi`, `operatorRecords`, `skipPaths` and combinations, with and without `names`;
  - result: **0 differences**, with 17 rules producing findings (private-repo-ref, ledger-id, sandbox-path, ci-path, user-path, private-host, bearer-literal, os-username, email-address, legacy-issue-ref, credential-shape, auth-token-key, plant-hygiene-token, auth-token-assignment, cli-identity, npmrc-auth, scratchpad-path).
- Tasks: T001 to T022 under `## Phase 1:` are all `[X]`, and the work is present as rounds 1 and 2 established. Nothing outside phase 1 changed apart from the merged landing records of other features.
- Security lens: the phase changes no secret, workflow, trigger, permission, action pin, lockfile or merge rule. The hygiene gate still exits 0 on the tree, and it finds what the old scanner found (the probe above, and the equivalence evidence of T016).

## Test quality

- The red-commit test files (line-guards, equivalence, test-inventory, story-test-lists) are unchanged since red commit 3486b84c (`git diff 3486b84c..HEAD` on them is empty). `equivalence-fixtures.test.mjs` is unchanged since round 2. None was weakened.
- `scripts/hygiene/line-guards.test.mjs:169` has an `if (…) assert.ok(…)`. It is the implication the property states (whenever the regex matches the variant, the guard holds). Lines 114 and 122 assert that every entry has matching texts, so the property is not vacuous. This is not a conditional-assertion defect.
- `test.skip` and `test.todo` in `scripts/test-inventory.test.mjs:26-27` are fixture text for the inventory tool, not skipped tests.
- The 38 tests of the five phase test files pass at HEAD.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1`, run 1 (the committed record's head was 5ba8b7a0) | c3eb25cf | fail: `head_exit: 1`, the race in R3-01 (terminology walk vs manifest-screen plant, both outside the phase and unchanged since base). Logs kept outside the repository and not committed, because run 2 overwrote them. |
| `.specify/extensions/story/scripts/tdd-check.sh 1`, run 2 (committed) | c3eb25cf | pass: `final_tests_on_base_exit: 1` (counted 1), `head_exit: 0`, red commit `phase` exit 1, no problems |
| `node scripts/check-hygiene.mjs` | c3eb25cf | pass, exit 0, `hygiene: 0 finding(s)` |
| `npm run test:scripts` | c3eb25cf | pass, exit 0, 1617 tests, 1617 pass, 0 fail, 0 skipped |
| `npm run test:contract` | c3eb25cf | pass, 315 tests, 0 fail, 0 skipped |
| `npm run test:terminology` | c3eb25cf | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | c3eb25cf | pass, exit 0 |
| `node --test` on the five phase test files | c3eb25cf | pass, 38 pass, 0 fail |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | c3eb25cf | exit 0, ready, 0 blocking, 0 operator_required, digest as in frontmatter |
| Differential `scanText` fuzz, base against head (disposable copy) | c3eb25cf | 300,000 comparisons, 0 differences |
| `node scripts/hygiene/equivalence.mjs compare --baseline …` (full, with control) | none | not run this round. The scanner is byte-identical to the round 1 head, so the implementer's evidence/equivalence.json stands, together with my differential probe. |
| CPU measurement (SC-001, D11) and `gate-proof.mjs leg` | none | not run this round. The scanner is unchanged, so cpu.json and leg.json (implementer evidence) stand. |

## Earlier findings

Round 2 was `approved` with no blocking finding, so there is nothing to resolve. Round 1's R1-01 and R1-02 stay resolved: the test file and tasks.md are unchanged since round 2, and `tdd-check` passes at this head.
