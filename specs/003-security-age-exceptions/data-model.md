# Data model: security age exceptions

One file, `.github/security-age-exceptions.json`, validated by
[`contracts/security-age-exceptions.schema.json`](contracts/security-age-exceptions.schema.json) for shape and by
the offline rule for meaning.

```json
{
  "version": 1,
  "entries": []
}
```

## Entry (common fields)

| Field | Type | Rule |
|---|---|---|
| `kind` | `"advisory"` \| `"linked"` | |
| `ecosystem` | `"npm"` \| `"cargo"` | |
| `package` | string | npm: a valid package name, scoped allowed; cargo: a crate name. No `*`, no whitespace. |
| `version` | string | One exact semver version (`semver.valid`, no range, no tag, no `||`, no `v` prefix). |
| `advisory` | string | `GHSA-xxxx-xxxx-xxxx` (three groups of 4 characters from GitHub's alphabet `23456789cfghjmpqrvwx`, the schema pattern), `CVE-YYYY-NNNN+` or `RUSTSEC-YYYY-NNNN`. |
| `reason` | string | At least 20 characters. |
| `added` | date `YYYY-MM-DD` | Not after today (UTC), not before the UTC date of `published`, and for a linked entry not before its parent's `added` (`added date`). The reference time of the necessity checks (operator answer Q7 (a), research R-11). |
| `published` | RFC 3339 UTC timestamp | The registry publish time (npm `time[version]`, crates.io index `pubtime`). |
| `expires` | RFC 3339 UTC timestamp | Exactly `published` + 14 × 24 h. Expired when now ≥ the effective expiry (below). |

Identity: `ecosystem` + `package` + `version`; at most one entry per identity (SPEC-2-04, "duplicate entry").

**Effective expiry** (PLAN-FRESH-1-001 → b, research R-14): a linked entry's is its own `expires`; an advisory entry's
is the latest `expires` among itself and the linked entries whose `parent` names it. `expired` and `prune` use it.

## Advisory entry (extra fields)

| Field | Type | Rule |
|---|---|---|
| `fixes` | `{introduced, fixed}` or `{introduced, last_affected}` | One interval of `evidence.affected` for this package, built from the range's events sorted in semver order (R-02), with `fixed` ≤ `version` or `last_affected` < `version` (R-03). |
| `evidence.osv_id` | string | OSV id shape `^[A-Z][A-Z0-9]*-[A-Za-z0-9._-]+$` (else `malformed`); `advisory` is `osv_id` or one of `aliases`. |
| `evidence.aliases` | string[] | |
| `evidence.modified` | RFC 3339 timestamp | |
| `evidence.withdrawn` | timestamp or null | Must be null. |
| `evidence.affected` | array | Every OSV `affected` block for this package: `{package: {ecosystem, name}, ranges: [{type, events}], versions?: []}`. Non-empty; each `package` matches the entry (`npm` / `crates.io`). Only `SEMVER` and `ECOSYSTEM` ranges, without `limit` events. |

`version` must be a patched version over `evidence.affected` (spec Context, read as in research R-02: events sorted,
never in listed order). It must also be necessary (spec Context "Necessity", research R-11), which needs registry
data and is checked by `add` and the online check, not offline.

## Linked entry (extra fields)

| Field | Type | Rule |
|---|---|---|
| `parent` | `{package, version}` | An advisory entry with the same `ecosystem` exists for it; `advisory` equals the parent's. |

The linked entry's package and version must be in the lockfile closure of the parent's version (`pnpm-lock.yaml`
`snapshots` for npm, `Cargo.lock` `dependencies` for cargo). A linked entry has no `evidence` and no `fixes`. It must
also be necessary (research R-12: a direct dependency of the parent version, and no version at least 14 days old
satisfied the parent's requirement at `added`), checked by `add-linked` and the online check, not offline.

## Derived: pnpm exclusion items

For each npm package with entries: `"<package>@<v1>||<v2>…"`, versions in ascending semver order. The set of items in
`pnpm-workspace.yaml` `minimumReleaseAgeExclude` must equal the derived set exactly (order of items free). With no npm
entries the key is absent or `[]`.

## Defects (offline rule, finding rule `security-age-exception`)

Column "Where": `V` = `validateEntries` (built-ins only; run by the hygiene rule, the locked fetch and `check.mjs`);
`W` = the workspace checks (`checkWorkspaceAgreement`, `checkAgeOverrides`; run by the hygiene rule only, research
R-06). Every defect of an entry is reported, not only the first.

| Code | Condition | Where |
|---|---|---|
| `malformed` | file missing, not JSON, wrong `version`, unknown field, missing field, wrong type, `evidence.osv_id` not an OSV id | V |
| `advisory` | `advisory` not one of the three id shapes | V |
| `version` | `version` not one exact semver version, or `package` has `*` | V |
| `duplicate` | two entries with one identity | V |
| `not affected` | `evidence.affected` empty or for another package/ecosystem | V |
| `advisory mismatch` | `advisory` neither `evidence.osv_id` nor in `evidence.aliases` | V |
| `withdrawn` | `evidence.withdrawn` not null | V |
| `unsupported range` | a range type other than `SEMVER`/`ECOSYSTEM` for the package, or a range with a `limit` event | V |
| `not a fix` | `version` not a patched version | V |
| `fixes mismatch` | `fixes` not an interval of the evidence, or not one that patches `version` | V |
| `expiry` | `expires` ≠ `published` + 14 days | V |
| `added date` | `added` after today, before the UTC date of `published`, or (linked entry) before its parent's `added` (research R-11) | V |
| `expired` | now ≥ the effective expiry ("expired: remove the entry") | V |
| `no parent` | linked entry: no such advisory entry, or a different `advisory` | V |
| `not in closure` | linked entry: not in the parent version's lockfile closure | V |
| `unused entry` | `package@version` not in `pnpm-lock.yaml` packages (npm) or `Cargo.lock` (cargo) | V |
| `exclusion` | a `minimumReleaseAgeExclude` item that is a bare name, has `*`, a range, an unmatched package, a different version set, or a package split over two items; or an npm package with entries and no item | W |
| `age override` | an age setting outside the `pnpm-workspace.yaml` keys `minimumReleaseAge` / `minimumReleaseAgeExclude` (research R-13), or `minimumReleaseAge` ≠ 20160. **Amended 2026-12-28 by [specs/022-pnpmfile-age-override](../022-pnpmfile-age-override/spec.md) (FR-010):** a pnpmfile hook route is also an age override, with no allowance (no exception entry, variable or flag silences it): a tracked path with a segment that starts `.pnpmfile.` (any case); the `pnpm-workspace.yaml` keys `pnpmfile`, `globalPnpmfile` and `configDependencies`; any mention of `pnpmfile` in the scanned places other than the four `ignore-pnpmfile` forms; `configDependencies`; a bare `--config` in a pnpm add / install command; and the config-location routes. The only exemptions are the four `ignore-pnpmfile` forms. The routes are R1–R14 of [the hook-route table of spec 022](../022-pnpmfile-age-override/spec.md#hook-routes-in-pnpm-11180), the findings are in [its `contracts/hygiene-findings.md`](../022-pnpmfile-age-override/contracts/hygiene-findings.md). `*.yml` / `*.yaml` workflow and action files are matched on their decoded YAML, and every other file under `.github/actions/` on all its raw lines with no comment rule, so the YAML `#` comment rule of FR-017 no longer applies to any workflow or action file, age settings included. | W |

## Online check results

Exit codes as in [contracts/cli.md](contracts/cli.md): 1 when the check ran and a rule refused, 2 when it could not
verify (fail closed), matching `.github/scripts/locked-fetch.mjs`. Every result of every entry is printed.

| Result | Exit |
|---|---|
| `0 entries (no advisory lookup)` (no OSV or npm registry call) and the Cargo age check passed | 0 |
| every entry supported by the live record; differences printed (spec gate, "Q6 Pass, show the change") | 0 |
| an offline defect of `validateEntries` | 1 |
| live record missing (404), withdrawn, live `id` ≠ `evidence.osv_id` (`osv id mismatch`), package not listed, version not patched, entry id neither `id` nor alias, publish time differs (`publish time mismatch`) | 1 |
| `fix available` (research R-11) or `not required` (research R-12) | 1 |
| a locked crate younger than 14 days with no valid entry (`too young`), or absent from the index or without `pubtime` (`not in index`) | 1 |
| network error, HTTP error other than 404, malformed or unexpected JSON, the 90 s deadline exceeded | 2 (fail closed) |
