# Contract: the pin record and gate C8

C8 (`scripts/contract/check.mjs`, `provenanceProblems`) fails offline, with the `pin provenance` token, when:

- `provenance` is not `main`, `tag` or `branch` (today);
- a branch pin lacks `branch` or `reason`, or `--require-main` is set (today);
- a main pin carries `branch`, `reason` or `tag` (today);
- a tag pin lacks `tag` or carries `branch`/`reason` (today); **its `tag` does not match the release pattern (new)**;
- **any pin lacks `coreSha` or it is not 40 lowercase hex (new)**.

Writers: `pnpm contract:update` only. Readers: `check.mjs`, `drift.mjs`, `verify-remote.mjs`, the drift workflow.
No Rust or frontend reader.

`pnpm contract:update` options after this mission:

```text
contract:update [--tag <release tag>] --sha <sha> [--core-sha <sha>]
contract:update --from-repo <dir> --sha <sha> --core-from-repo <dir> --core-sha <sha> [--branch <label>] [--reason <text>]
```

It compares the producer lane weights at the core commit with `PRODUCER_LANE_WEIGHTS` before writing anything and
refuses with exit 2 on a mismatch.
