# Contract: the pin record and gate C8

C8 (`scripts/contract/check.mjs`, `provenanceProblems`) fails offline, with the `pin provenance` token, when:

- `provenance` is not `main`, `tag` or `branch` (today);
- a branch pin lacks `branch` or `reason`, or `--require-main` is set (today);
- a main pin carries `branch`, `reason` or `tag` (today);
- a tag pin lacks `tag` or carries `branch`/`reason` (today); **its `tag` does not match the release pattern (new)**;
- **any pin lacks `coreSha` or it is not 40 lowercase hex (new)**.

The token is the string `pin provenance` (`TOKENS.pinProvenance` in check.mjs).

`pnpm contract:verify-remote` (network, not a gate), in this order:

1. On every provenance, before the `branch` pin's "not verifiable upstream" exit: a missing or malformed `coreSha`
   exits 1, naming the field and `pnpm contract:update`.
2. For main and tag pins, after the contract checks of today, core `main` is fetched without file contents:
   - fetched, and `coreSha` is not an ancestor of it: exit 1, `coreSha <sha> is not an ancestor of Spec Kitty core
     main; re-pin with pnpm contract:update`;
   - core `main` cannot be fetched: exit 2, `contract:verify-remote: fail closed: cannot fetch Spec Kitty core main`.
     This is today's fail-closed exit for a failed fetch, and it is never reported as "not an ancestor".
3. The lane weights are read at `coreSha`, and the line reads `lane weights compared at core <coreSha>`.
4. A core HEAD that differs from `coreSha` is printed as information only.

Writers: `pnpm contract:update` only. Readers: `check.mjs`, `drift.mjs`, `verify-remote.mjs`, the drift workflow.
No Rust or frontend reader.

`pnpm contract:update` options after this mission:

```text
contract:update [--tag <release tag>] --sha <sha> [--core-sha <sha>]
contract:update --from-repo <dir> --sha <sha> --core-from-repo <dir> --core-sha <sha> [--branch <label>] [--reason <text>]
```

Before writing anything it refuses with exit 2 in these cases:

- on the network path, when core `main` was fetched and the core commit (core HEAD, or `--core-sha`) is not an
  ancestor of it (`core <sha> is not an ancestor of Spec Kitty core main`);
- when the producer lane weights at the core commit differ from `PRODUCER_LANE_WEIGHTS`;
- when a `--from-repo` re-pin lacks either `--core-*` option.

On the network path, a core that cannot be fetched (the core commit, or core `main` for the ancestry check) also
exits 2 through update's existing fail-closed handler (`contract:update: fail closed: …`) and writes nothing. For core
`main` the message is `cannot fetch Spec Kitty core main`, not "not an ancestor".

A `--from-repo` re-pin reads core only from the local checkout (`git cat-file`), never the network. `CONTRACT_CORE_URL`
overrides the core remote for tests and prints a stderr NOTICE when set, as `CONTRACT_REMOTE_URL` does.
