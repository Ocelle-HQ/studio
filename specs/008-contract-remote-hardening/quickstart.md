# Quickstart: verify the contract remote hardening

```bash
pnpm install --frozen-lockfile
pnpm contract:check && pnpm test:contract     # the CI contract gate
```

- Phase 1: `node --test scripts/contract/remote.test.mjs`; no `contract-remote-*` left in the test's TMPDIR.
- Phase 2: in PIN.json, replace `"tag": "service-v` with `"tag": "v` → `pnpm contract:check` fails with "is not a
  service-v release tag".
- Phase 3: remove `coreSha` → C8 fails with "a pin needs coreSha"; `pnpm contract:update --tag service-v0.1.0-rc.5
  --sha c4ae9879fb032518153be8c32b33fa591d7a1772` (network) rewrites only `coreSha` and `retrievedAt`.
- Phase 4: `pnpm contract:verify-remote` (network) prints "lane weights compared at core <coreSha>", and, when core
  HEAD has moved, "core HEAD <sha> differs from the recorded <coreSha> (information)". With an unreachable core
  (`CONTRACT_CORE_URL` naming a path that does not exist) it exits 2 with "fail closed: cannot fetch Spec Kitty core
  main", not exit 1 "not an ancestor".
- Phase 5: `node --test scripts/contract/drift.test.mjs scripts/contract/contract-drift-workflow.test.mjs`.
- Gate proof for the contract plants: README "Verify the gates are not vacuous" (and `docs/ci.md`, "Running the gates
  locally").
