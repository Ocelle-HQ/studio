# Command contracts

All commands are Node 22 scripts using built-ins only. Exit codes: 0 pass, 1 policy failure (a finding, a refusal),
2 usage or an unexpected error. `--now <RFC 3339>` overrides the clock everywhere (tests, plants); an unparseable value
is a usage error.

## `scripts/check-hygiene.mjs` (existing; new rule)

Adds findings with rule `security-age-exception`, one per defect, `file` = the exceptions file or
`pnpm-workspace.yaml`, the message naming `ecosystem:package@version` and the defect code of
[data-model.md](../data-model.md). Reads the clock once per run.

## `node scripts/supply-chain/check.mjs`

| Form | Effect |
|---|---|
| `check.mjs` | Offline validation only (the same library call the hygiene rule makes); prints findings. |
| `check.mjs --online` | Offline validation, then: with zero entries, prints `supply-chain: 0 entries (no advisory lookup)`; otherwise fetches `https://api.osv.dev/v1/vulns/{evidence.osv_id}` per advisory entry and re-reads each entry's publish time; prints differences that do not break support (Q6 B). Then the Cargo age check over every registry crate in `Cargo.lock` via `https://index.crates.io/…`. This is the `supply-chain` gate command. |
| `check.mjs add <npm\|cargo> <package> <version> <advisory> --reason <text>` | Builds an advisory entry from OSV and the registry, refuses if the version is not patched or already 14 days old, writes the file and (npm) the exclusion item. |
| `check.mjs add-linked <npm\|cargo> <package> <version> --parent <package>@<version> --reason <text>` | Builds a linked entry; refuses if it is not in the parent's lockfile closure or already 14 days old. |
| `check.mjs prune` | Removes expired entries and their exclusion items (the routine cleanup). |

Network: only `api.osv.dev`, `registry.npmjs.org` and `index.crates.io`, 30 s timeout per request, no credential,
no retry that could turn an error into a pass.

## `.github/scripts/locked-fetch.mjs` (existing; changed)

Unchanged command line. Reads `.github/security-age-exceptions.json` next to `pnpm-workspace.yaml`. `checkPackument`
gains one input, the set of excepted `name@version` (valid, unexpired npm entries at `--now`); a version younger than
`minimumReleaseAge` is accepted only if its registry name and bare version are in that set, and the success line names
each excepted version used. Integrity and every other refusal are unchanged.
