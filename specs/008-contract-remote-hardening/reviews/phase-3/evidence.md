# Phase 3 evidence: Core commit recorded and compared at update

Red commit: 5448b1c (tests only; `red.sh 3 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
`red-phase.log` shows all 15 contract test files run, none skipped; the four phase files exit 1 on assertion failures:

- `update.test.mjs`: 19 tests, 4 pass, 15 fail. No `coreSha` written ((d), core HEAD default), no refusal ("Missing
  expected rejection" for `--core-sha` mismatch, not an ancestor, core main unreachable, lane-weight mismatch, core read
  throwing), unknown options (the `parseUpdateArgs` key set, the parse-time refusals), `remote.readCoreFromRepo is not
  a function`, and the four spawned runs writing the tree.
- `remote.test.mjs`: 10 tests, 3 fail: `remote.ancestryOnMain is not a function`.
- `check.test.mjs`: 98 tests, 2 fail: C8 accepted a missing and malformed `coreSha`.
- `cli.test.mjs`: 14 tests, 1 fails: no `CONTRACT_CORE_URL` notice.

Green-commit test change (no assertion changed): the unused rest parameter of the `seam` helper in the update
parse-time test was removed, because `pnpm lint` (`no-unused-vars`) failed on it.

## Re-pin (T028)

`pnpm contract:update --tag service-v0.1.0-rc.5 --sha c4ae9879fb032518153be8c32b33fa591d7a1772` (real network, no
`CONTRACT_*_URL` override, so no NOTICE line). Exit 0.

```text
$ node scripts/contract/update.mjs --tag service-v0.1.0-rc.5 --sha c4ae9879fb032518153be8c32b33fa591d7a1772
 M contracts/spec-kitty/PIN.json
contract:update: done; read the diff (vendored files, types, fixtures) before committing
```

`git diff --stat` of the re-pin: `contracts/spec-kitty/PIN.json | 3 ++-` and nothing else (vendored bytes, hashes,
generated types and fixtures unchanged). The diff is `coreSha` added (`0e0d1a9638044d571e25f5310d6968a32ae6b73f`,
core `main` HEAD at the time of the run, checked by update to be on core `main` with equal lane weights) and
`retrievedAt` changed.

## pnpm contract:check && pnpm test:contract (on the re-pinned PIN.json)

Exit 0.

```text
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 221 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
# tests 286
# pass 286
# fail 0
# skipped 0
```

None of the eleven contract plant patterns occurs in that clean output.

## Quickstart Phase 3 edit (`coreSha` removed from PIN.json, then restored)

```text
contract: pin provenance: a pin needs coreSha, the Spec Kitty core commit of the lane weights (40 lowercase hex; re-pin with pnpm contract:update)
contract gate: 1 problem(s)
```

Exit 1. PIN.json was restored from a copy afterwards.

## node scripts/check-hygiene.mjs

```text
hygiene: 0 finding(s)
```

No known findings to list.

## pnpm lint

Exit 0.
