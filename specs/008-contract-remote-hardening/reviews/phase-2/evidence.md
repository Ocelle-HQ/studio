# Phase 2 evidence: C8 checks the tag name offline

Red commit: 6374036 (tests only; `red.sh 2 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
In `red-phase.log`, `scripts/contract/check.test.mjs` ran (not skipped) with 96 tests, 94 pass and 2 fail. Both
failures come from missing behaviour. The invalid-tag table fails on its first row (`v1.0`): C8 returned no
`pin provenance` problem. The common.mjs export test fails on "common.mjs exports isReleaseTag". The valid-tag table
(scenario 1) and the import-graph guard (R2) pass at the red commit, as planned.

Implementation commit (tested candidate): 7ab83ae. It also renames one red test, with the reason in the commit body:
the scenario-2 test title contained "pin provenance", the `expectFailPattern` of an existing contract plant, and the
gate proof requires every plant token to be absent from the clean output. Only the title changed; the assertions did
not.

## pnpm contract:check && pnpm test:contract (at 7ab83ae)

Exit 0.

```text
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 221 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
# tests 267
# pass 267
# fail 0
# skipped 0
```

`node --test scripts/contract/check.test.mjs`: tests 96, pass 96, fail 0, skipped 0.

## Quickstart Phase 2 edit (`"tag": "service-v` → `"tag": "v` in PIN.json, then restored)

```text
contract: pin provenance: tag v0.1.0-rc.5 is not a service-v release tag (service-v<major>.<minor>.<patch>[-rc.<n>])
contract gate: 1 problem(s)
```

Exit 1. PIN.json was restored and `git diff` is empty afterwards.

## node scripts/gate-proof.mjs leg --gate contract (out: a temporary directory outside the repository, at 7ab83ae)

```text
gate-proof: contract proven (clean 0, planted 1, 269677 ms)
```

Fragment: `cleanExit 0`, `plantedExit 1`, `patternMatched true` (every plant, the new tag plant included),
`tokenAbsentFromCleanOutput true`. The clean run's output does not contain "is not a service-v release tag".

## node scripts/check-hygiene.mjs

```text
hygiene: 0 finding(s)
```

## pnpm lint

Exit 0 (`eslint . --max-warnings 0`).
