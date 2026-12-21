# Data model: Contract remote hardening

## Pin record (`contracts/spec-kitty/PIN.json`)

| Field | Type | Rule (C1/C8) | Change |
|---|---|---|---|
| `repo` | string | `open-kitty/spec-kitty-events` | — |
| `sha` | 40 hex | contract commit | — |
| `committerDate`, `retrievedAt` | ISO time | — | `retrievedAt` changes on re-pin |
| `provenance` | `main` \| `tag` \| `branch` | as today | — |
| `tag` | string, tag pins only | must match `service-v<maj>.<min>.<patch>[-rc.<n>]` | **new rule** |
| `branch`, `reason` | branch pins only | as today | — |
| `coreSha` | 40 lowercase hex, every pin | required, shape checked by C8 and by verify-remote on every provenance; an ancestor of Spec Kitty core `main` (update's network path, verify-remote for main and tag pins) | **new field** |
| `paths`, `infoVersion`, `changelogTopVersion`, `files` | — | as today | — |

## Release tag

`service-v` + `major.minor.patch`, optional `-rc.n`; ordered by `releaseOrder` (stable after its rcs). One definition
in `common.mjs`.

## Drift outcome

| Exit | Meaning | Precedence |
|---|---|---|
| 0 | in sync, no newer stable over an rc pin | — |
| 1 | drift | over 5 |
| 2 | upstream unreachable | over 5 |
| 3 | other error | over 5 |
| 4 | pinned tree removed or relocated | over 5 |
| 5 | in sync, but a stable release is newer than the rc pin | lowest non-zero |
