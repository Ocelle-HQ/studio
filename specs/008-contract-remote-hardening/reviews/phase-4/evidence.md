# Phase 4 evidence: verify-remote reads weights at the recorded commit

Red commit: 68362fa (tests only; `red.sh 4 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
`red-phase.log` shows all 15 contract test files run (`ran 15 of 15 files`), none skipped and none unusable; only
`cli.test.mjs` exits 1, on assertion failures: 20 tests, 14 pass, 6 fail, each because the behaviour is missing:

- (a) core HEAD moved with other weights: exit 1, the weights read at core HEAD (`lane weight claimed: producer 0.1`),
  success line without `at core <coreSha>`, no information line; with core HEAD equal to coreSha, exit 0 but the
  success line lacks `lane weights compared at core <coreSha>`.
- (b) a missing or malformed coreSha: exit 0 (no coreSha check); a branch pin without coreSha exits 0 "not verifiable
  upstream".
- (c) a side-branch coreSha with matching weights: exit 0 (no core-main check).
- (d) core main unreachable: exit 2 with today's git error text, not `fail closed: cannot fetch Spec Kitty core main`.

## pnpm contract:check && pnpm test:contract

Exit 0.

```text
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 221 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
# tests 292
# pass 292
# fail 0
# skipped 0
```

## Quickstart Phase 4: unreachable core (offline core leg)

`CONTRACT_CORE_URL` named a path that does not exist below a private `TMPDIR`; the contract remote was the real
upstream (with `GIT_ALLOW_PROTOCOL=file` the tag resolution of the contract fails first, before the core step, so the
core step is reached only with the contract remote reachable). Exit 2; the private `TMPDIR` held no `contract-main-*`
or `contract-remote-*` entry afterwards.

```text
NOTICE: CONTRACT_CORE_URL is set; the core remote is overridden and nothing here is verified against upstream.
contract:verify-remote: fail closed: cannot fetch Spec Kitty core main
```

No "not an ancestor" line.

## Quickstart Phase 4: real pnpm contract:verify-remote (network reachable)

No `CONTRACT_*_URL` override. Exit 0.

```text
contract:verify-remote: pin c4ae9879fb032518153be8c32b33fa591d7a1772 exists; 204 vendored files compared with 204 upstream files; lane weights compared at core 0e0d1a9638044d571e25f5310d6968a32ae6b73f
contract:verify-remote: core HEAD dd575da3eb2dc3a4782fc823ad1818b51c1e9257 differs from the recorded 0e0d1a9638044d571e25f5310d6968a32ae6b73f (information)
contract:verify-remote: upstream head 941352e5b10c7ea3569a94f24ea7e1ca30d41bce; contract paths changed since the pin (contracts/mission-status, contracts/_shared)
contract:verify-remote: ok
```

## node scripts/check-hygiene.mjs

```text
hygiene: 0 finding(s)
```

No known findings on this tree.
