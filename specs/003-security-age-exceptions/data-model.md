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
| `advisory` | string | `GHSA-xxxx-xxxx-xxxx` (lower-case base32 groups of 4), `CVE-YYYY-NNNN+` or `RUSTSEC-YYYY-NNNN`. |
| `reason` | string | At least 20 characters. |
| `added` | date `YYYY-MM-DD` | Not after today. |
| `published` | RFC 3339 UTC timestamp | The registry publish time (npm `time[version]`, crates.io index `pubtime`). |
| `expires` | RFC 3339 UTC timestamp | Exactly `published` + 14 × 24 h. Expired when now ≥ `expires`. |

Identity: `ecosystem` + `package` + `version`; at most one entry per identity (SPEC-2-04, "duplicate entry").

## Advisory entry (extra fields)

| Field | Type | Rule |
|---|---|---|
| `fixes` | `{introduced, fixed}` or `{introduced, last_affected}` | One interval present in `evidence.affected` for this package, with `fixed` ≤ `version` or `last_affected` < `version` (R-03). |
| `evidence.osv_id` | string | `advisory` is `osv_id` or one of `aliases`. |
| `evidence.aliases` | string[] | |
| `evidence.modified` | RFC 3339 timestamp | |
| `evidence.withdrawn` | timestamp or null | Must be null. |
| `evidence.affected` | array | Every OSV `affected` block for this package: `{package: {ecosystem, name}, ranges: [{type, events}], versions?: []}`. Non-empty; each `package` matches the entry (`npm` / `crates.io`). Only `SEMVER` and `ECOSYSTEM` ranges. |

`version` must be a patched version over `evidence.affected` (spec Context, read as in research R-02).

## Linked entry (extra fields)

| Field | Type | Rule |
|---|---|---|
| `parent` | `{package, version}` | An advisory entry with the same `ecosystem` exists for it; `advisory` equals the parent's. |

The linked entry's package and version must be in the lockfile closure of the parent's version (`pnpm-lock.yaml`
`snapshots` for npm, `Cargo.lock` `dependencies` for cargo). A linked entry has no `evidence` and no `fixes`.

## Derived: pnpm exclusion items

For each npm package with entries: `"<package>@<v1>||<v2>…"`, versions in ascending semver order. The set of items in
`pnpm-workspace.yaml` `minimumReleaseAgeExclude` must equal the derived set exactly (order of items free). With no npm
entries the key is absent or `[]`.

## Defects (offline rule, finding rule `security-age-exception`)

| Code | Condition |
|---|---|
| `malformed` | file missing, not JSON, wrong `version`, unknown field, missing field, wrong type |
| `advisory` | `advisory` not one of the three id shapes |
| `version` | `version` not one exact semver version, or `package` has `*` |
| `duplicate` | two entries with one identity |
| `not affected` | `evidence.affected` empty or for another package/ecosystem |
| `advisory mismatch` | `advisory` neither `evidence.osv_id` nor in `evidence.aliases` |
| `withdrawn` | `evidence.withdrawn` not null |
| `unsupported range` | a range type other than `SEMVER`/`ECOSYSTEM` for the package |
| `not a fix` | `version` not a patched version |
| `fixes mismatch` | `fixes` not an interval of the evidence, or not one that patches `version` |
| `expiry` | `expires` ≠ `published` + 14 days, or `added` after today |
| `expired` | now ≥ `expires` ("expired: remove the entry") |
| `no parent` | linked entry: no such advisory entry, or a different `advisory` |
| `not in closure` | linked entry: not in the parent version's lockfile closure |
| `unused entry` | `package@version` not in `pnpm-lock.yaml` packages (npm) or `Cargo.lock` (cargo) |
| `exclusion` | a `minimumReleaseAgeExclude` item that is a bare name, has `*`, a range, an unmatched package, a different version set, or a package split over two items; or an npm package with entries and no item |

## Online check results

| Result | Exit |
|---|---|
| `0 entries` (no OSV call) and cargo age check passed | 0 |
| every entry supported by the live record; differences printed (Q6 B) | 0 |
| live record missing (404), withdrawn, package not listed, version not patched, entry id neither `id` nor alias, publish time differs | 1 |
| a locked crate younger than 14 days with no valid entry, or no `pubtime` | 1 |
| network error, HTTP error other than 404, malformed or non-OSV JSON | 1 (fail closed) |
