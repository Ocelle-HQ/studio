---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 11a748c293c03cfd55301ea40f299b7e1fd10be0
head: f5b31a84155247bb2181e1b7ac290ea2f353a3d7
tdd_check: pass
lenses: [security, contract]
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | contract | scripts/contract/remote.test.mjs:140-147 | T004 requires that every git call of `fetchRef`, the returned helpers included, goes through `run`. The tests show this for the four steps (`:116`) and for `file()` through real git, but no test shows that `contractFiles()` and `treeIds()` use the injected `run`. I checked it with my own probe, not committed: the helpers called `ls-tree`, `cat-file` x2, `rev-parse` x2 and `show`, all through `run`. The behaviour is correct, but nothing guards it against a regression. | Optional: in a later phase that touches `remote.test.mjs`, check the helper calls through a recording `run`. |

No blocking findings.

## Contract fidelity

- **FR-001** (remove the directory and rethrow the original error): `scripts/contract/remote.mjs:144-161`.
  `mkdtempSync` stays outside the `try`, so no directory exists when it throws. `init`, `fetch`, `rev-parse` and the
  eager `show` all sit inside one `try`. The `catch` calls `rm(dir, { recursive: true, force: true })` inside its own
  `try { } catch { }` and then `throw err`, so it rethrows the same object. This is the form research R1 and T004
  specify.
- **FR-002** (kept behaviour):
  - The prefix `contract-remote-` is unchanged (`:145`).
  - The returned shape is unchanged: `dir`, `commit`, `committerDate`, `contractFiles`, `treeIds`, `file` and `cleanup`.
    `committerDate` is now computed eagerly inside the `try`. It was already eager before (an object-literal
    property), so the semantics are unchanged.
  - `cleanup()` still uses `rmSync` (`:172`), unchanged as T004 requires.
  - `exitCodeFor` (`scripts/contract/drift.mjs:24-27`) is untouched. My probe showed that an error rethrown from a
    failed fetch keeps `status: 128` and the `Command failed: git fetch` message, so it still maps to 2. A rev-parse
    failure still maps to 3.
- **Seams:** `rm` and `run` default to `rmSync` and the module's `git`. Every production caller passes no seam:
  `verify-remote.mjs:64,76,83`, `drift.mjs:120` and `update.mjs:44,55,64` (`deps.fetchRef ?? fetchRef`, called with
  the sha only). Production behaviour therefore uses exactly the old runner.
- **Boundary probe** (my own cases, run against HEAD from a scratch directory outside the repository, not committed):
  - Valid cases: an annotated release tag is still peeled to its commit, and a fetch by full sha works.
  - Invalid cases: an unreachable path (exit code 2 kept) and a tag on a tree (exit code 3) leave no directory. A
    non-`Error` throw value (a string) and a thrown `undefined` are rethrown identically.
  - Zero `contract-remote-*` entries remained in the private TMPDIR after all cases.
- **Security lens:** No new secret, dependency, workflow, permission or trigger. The git calls keep the
  `execFileSync` argument arrays, so there is no shell interpolation. The tests use only local stub repositories with
  `GIT_ALLOW_PROTOCOL=file`, and every `fetchRef` call passes an explicit `url`, so `repoUrl()` (the real network
  default) is never evaluated in the tests. Error messages are unchanged and add no paths. The `rm` and `run` seams
  are options on an exported function, and no caller forwards untrusted options into them.
- **Contract lens:** No vendored contract, schema, fixture or generated type changes. The phase's only compatibility
  surface is the internal `fetchRef` API shape, and FR-002 keeps it.
- **Constitution:**
  - VII hygiene: clean, 0 findings.
  - VIII test-first: the red commit comes first, see the test-quality section.
  - X: all three phase commits (8f9443e, 5409684, 14e39d7) carry `Signed-off-by`.
  - I to VI do not apply: no screens, Rust, a11y or naming surface.
- **Tasks:** T000 to T005 are ticked, and the work is present:
  - T001: `base.sha` = 11a748c, the merge commit.
  - T002/T003: red commit 8f9443e touches only the test file, recorded in `red-commits`.
  - T004: `remote.mjs`.
  - T005: `evidence.md` with the story-test, contract, gate-proof, hygiene and lint outputs.

  Nothing outside the phase paths changed apart from `tasks.md` ticks and `reviews/phase-1/` evidence.

## Test quality

- **Red reasons:** `red-phase.log` (red commit 8f9443e) has 6 failing cases, each for missing behaviour, not a setup
  error:
  - leftover `contract-remote-*` directories (fetch unreachable, missing ref, tag on a tree, `:1636-1728`);
  - an ignored injected `run` (init `:1616`, show `:1729`);
  - a removal case where `fetchRef` threw the wrong or no captured error (`:1766`).

  The positive control passes, as expected. There are no `unusable`, `SyntaxError` or `ERR_MODULE_NOT_FOUND` hits and
  no skipped files.
- **No weakening:** `git diff 8f9443e..HEAD -- scripts/contract/remote.test.mjs` is empty. The test file is byte for
  byte the red version.
- **Assertions:** every case asserts observable behaviour and can fail: the rethrown error (same object for injected
  errors, the git message for real errors), the exact leftover list in a private TMPDIR, and the call order of the
  seam. There are no conditional assertions, `skip`/`only`, snapshots or swallowed errors. `inPrivateTmp` catches the
  error only to assert on it, and checks that `os.tmpdir()` follows TMPDIR and that the directory starts empty.
- **Coverage of the spec:**
  - US1 scenarios 1-4 are covered by tests 2, 3, 4 and 7. Scenario 3 is the tag on a tree; the `show` case adds the
    fourth step.
  - Scenario 5 (drift exit 2) is covered by the existing `drift.test.mjs` case 152, which passes in my
    `pnpm test:contract` run.
  - The removal-failure edge case is test 6.
  - Per R1, there is no TMPDIR-is-a-file case.
- **No scaffold:** `scaffold.sha` is absent, which is correct for this phase.

## Checks run

All checks ran on candidate f5b31a84155247bb2181e1b7ac290ea2f353a3d7, the clean tree at HEAD:

| Command | Result |
|---------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `status: pass`, `head_exit: 0`, `final_tests_on_base_exit: 1` (counted), no problems. The committed `tdd-check.json` named 14e39d7, not HEAD, so I re-ran the check, and it refreshed `tdd-check.json` and the `check-*.log` files. |
| `node --test scripts/contract/remote.test.mjs` | exit 0, 7/7 pass, 0 skipped |
| `pnpm contract:check && pnpm test:contract` | exit 0, contract gate ok, 263/263 pass, 0 skipped. The 263 include `remote.test.mjs`. |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | exit 0, sync-check in sync, `hygiene: 0 finding(s)`. There are no known findings to list. |
| `pnpm lint` | exit 0 |
| Boundary probe of `fetchRef` | My own cases, listed under contract fidelity. Run outside the repository and not committed. All behaved as specified. |

Not run, both covered by other runs:

- `cargo fmt` / `clippy` / `test`: there is no Rust change in this phase.
- `node scripts/gate-proof.mjs leg --gate contract`: the implementer recorded it in `evidence.md`, but I did not re-run
  it. Phase 1 changes no plant or gate rule, and the gate itself (`contract:check`) passed above.

## Earlier findings

None. This is round 1.
