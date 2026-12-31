# Command contracts

All commands are Node 22 scripts using built-ins only; nothing under `scripts/supply-chain/` imports `yaml`. Exit
codes: 0 pass; 1 the check ran and a rule refused (a finding, a refusal); 2 the check could not verify, fails closed
(a network or service error, a malformed or unexpected response, the online deadline exceeded) or a usage or
unexpected error. The same split as `.github/scripts/locked-fetch.mjs`, which already exits 2 on a network error.
`--now <RFC 3339>` overrides the clock everywhere (tests, the plant generator, local runs); an unparseable value is a
usage error. Plants never pass it: they run the gate's `ciCommand` on the real clock (research R-06).

## Library (`scripts/supply-chain/`)

| Export | Module | Used by |
|---|---|---|
| `validateEntries(file, lockfiles, now)`: every offline defect code except `exclusion` and `age override` | `exceptions.mjs` | the hygiene rule, the locked fetch, `check.mjs` |
| `checkWorkspaceAgreement(parsedWorkspace, entries)`: `exclusion`, and `minimumReleaseAge` = 20160 (`age override`); takes YAML its caller parsed | `workspace.mjs` | the hygiene rule only |
| `checkAgeOverrides(files)`: `age override` outside `pnpm-workspace.yaml` (research R-13). Amended 2026-12-28: now `checkAgeOverrides(files, yaml)`, with the pnpmfile hook routes; see [specs/022-pnpmfile-age-override `contracts/hygiene-findings.md`](../../022-pnpmfile-age-override/contracts/hygiene-findings.md) | `workspace.mjs` | the hygiene rule only |
| `editExclusions(workspaceText, items)`: line editor for the `minimumReleaseAgeExclude` block (research R-08) | `workspace.mjs` | `add`, `add-linked`, `prune` |
| OSV, npm registry and crates index clients; `fetch`, per-request timeout, deadline and clock injected | `osv.mjs` | `check.mjs` |

## `scripts/check-hygiene.mjs` (existing; new rule)

Adds findings with rule `security-age-exception`, one per defect, `file` = the exceptions file, `pnpm-workspace.yaml`
or the file holding an age override, the message naming `ecosystem:package@version` (or the file and line for an
age override) and the defect code of [data-model.md](../data-model.md). It runs `validateEntries`, then
`checkWorkspaceAgreement` on `pnpm-workspace.yaml` parsed with `yaml`, then `checkAgeOverrides`. Reads the clock once
per run.

## `node scripts/supply-chain/check.mjs`

| Form | Effect |
|---|---|
| `check.mjs` | `validateEntries` only; prints findings. It does not run the workspace checks (`exclusion`, `age override`): the hygiene gate owns them. |
| `check.mjs --online` | The `supply-chain` gate command. (1) Lists the entries (research R-15): when the file parses, one `$GITHUB_STEP_SUMMARY` table (when the variable is set) and one `::warning title=security age exception::…` line per entry, or `0 entries` in the summary. (2) `validateEntries`, as `check.mjs`. (3) With zero entries prints `supply-chain: 0 entries (no advisory lookup)` and makes no OSV or npm registry call; otherwise, per advisory entry, fetches `https://api.osv.dev/v1/vulns/` + `encodeURIComponent(evidence.osv_id)`, fails when the live `id` differs from `evidence.osv_id`, prints differences that do not break support (spec gate, "Q6 Pass, show the change"), and re-checks the patched-version rule and necessity (`fix available`); per linked entry re-checks necessity (`not required`); per entry re-reads the publish time. (4) The Cargo age check over every registry crate in `Cargo.lock` via `https://index.crates.io/…`, in every state. Every result is printed; no check short-circuits another. |
| `check.mjs add <npm\|cargo> <package> <version> <advisory> --reason <text>` | Builds an advisory entry from OSV and the registry; refuses if the version is not patched, already 14 days old, or not necessary (`fix available`, judged at `added`, which it sets to the UTC date of the clock); writes the file and (npm) the exclusion item with `editExclusions`. |
| `check.mjs add-linked <npm\|cargo> <package> <version> --parent <package>@<version> --reason <text>` | Builds a linked entry; refuses if it is not in the parent's lockfile closure, already 14 days old, or not necessary (`not required`). |
| `check.mjs prune` | Removes entries whose effective expiry has passed (data-model: an advisory entry stays while a linked entry naming it is unexpired) and their exclusion items, with `editExclusions`. |

`editExclusions` handles only the fixed shape of `pnpm-workspace.yaml`: the `minimumReleaseAgeExclude:` key directly
after `minimumReleaseAge: 20160`, followed only by `  - '<item>'` lines, or absent. It replaces, inserts or removes that
block and exits 1 when the file has another shape.

Network: only `api.osv.dev`, `registry.npmjs.org` and `index.crates.io`; no credential; at most 8 concurrent requests;
30 s timeout per request; one overall deadline of 90 s for the online step, after which every pending request is
aborted and the check prints `supply-chain: deadline (90 s) exceeded` and exits 2; no retry that could turn an error
into a pass. Tests inject `fetch`, the timeouts and the clock; no test in `test:scripts` waits in real time or opens a
socket other than to localhost.

## `.github/workflows/ci.yml` (`supply-chain` job)

`name: 'Gate: supply-chain'`, `timeout-minutes: 3`, Node setup with no install, step
`node scripts/supply-chain/check.mjs --online`; proof-leg matrix entry `gate: supply-chain`, `timeout: 8`; in
`all.needs`.

## `.github/scripts/locked-fetch.mjs` (existing; changed)

Unchanged command line. Reads `<--root>/.github/security-age-exceptions.json` (the same root it reads
`pnpm-workspace.yaml` from). `checkPackument` gains one input, the set of excepted `name@version` (entries that pass
`validateEntries` and are unexpired at `--now`); a version younger than `minimumReleaseAge` is accepted only if its
registry name and bare version are in that set, and the success line names each excepted version used. Integrity and
every other refusal, and its exit codes, are unchanged.
