# Phase 5 evidence: Stable release over an rc pin: exit 5

Red commit: b5269cd (tests only; `red.sh 5 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
`red-phase.log` shows all 16 contract test files run (`ran 16 of 16 files`), none skipped and none unusable. Two files
exit 1, on assertion failures, each because the behaviour is missing:

- `drift.test.mjs`: 29 tests, 20 pass, 9 fail. Exit 0 where 5 is expected (newest tag stable; newest tag a newer rc;
  several newer stables); today's stable-line wording (the changed expectation of the existing exit-1 test); the
  missing stable line on exit 1 after a newer rc and on exit 4; in-process through `drift()`'s injected `fetchRef`,
  exit 0 where 2 and 3 are expected (the injection is not taken yet).
- `contract-drift-workflow.test.mjs` (new): 12 tests, 6 pass, 6 fail. No `5)` arm, so exit 5 gets the generic
  message; drift.mjs, docs/ci.md and the README list 0–4; the workflow arms lack 5 and the header's red exits lack 3
  and 5.

The passing red tests guard kept behaviour the tasks name: only newer rcs exit 0 with no stable line, a stable pin is
unchanged, main pins never exit 5, and exits 0 to 4 of the workflow step.

## Phase tests (quickstart Phase 5)

`node --test scripts/contract/drift.test.mjs scripts/contract/contract-drift-workflow.test.mjs`: exit 0.

```text
# tests 41
# pass 41
# fail 0
# skipped 0
```

## pnpm contract:check && pnpm test:contract

Exit 0.

```text
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 221 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
# tests 315
# pass 315
# fail 0
# skipped 0
```

## Gate proof (contract plants)

`node scripts/gate-proof.mjs local --only contract` on the clean committed tree at fa6e7ab: exit 0.

```text
gate-proof: coverage ok
gate-proof: contract ...
gate-proof: contract ok (planted exit 1, 376124 ms)
```

## Hygiene

`node scripts/check-hygiene.mjs` at fa6e7ab: `hygiene: 0 finding(s)`, exit 0. No known findings were reported on
this tree.

## Other fast checks at fa6e7ab

- `pnpm lint`: exit 0.
- `pnpm run test:scripts`: exit 0 (1509 tests, 1509 pass, 0 fail, 0 skipped).
