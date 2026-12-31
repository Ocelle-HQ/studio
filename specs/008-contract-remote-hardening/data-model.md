# Data model: Contract remote hardening

## Pin record (`contracts/spec-kitty/PIN.json`)

| Field | Type | Rule (C1/C8) | Change |
|---|---|---|---|
| `repo` | string | `open-kitty/spec-kitty-events` | — |
| `sha` | 40 hex | contract commit | — |
| `committerDate`, `retrievedAt` | ISO time | — | `retrievedAt` changes on re-pin |
| `provenance` | `main` \| `tag` \| `branch` | as today | — |
| `tag` | string, tag pins only | must match `service-v<maj>.<min>.<patch>[-rc.<n>]`, each number 1 to 4 decimal digits (Release tag) | **new rule** |
| `branch`, `reason` | branch pins only | as today | — |
| `coreSha` | 40 lowercase hex, every pin | required, shape checked by C8 and by verify-remote on every provenance; an ancestor of Spec Kitty core `main` (update's network path, verify-remote for main and tag pins) | **new field** |
| `paths`, `infoVersion`, `changelogTopVersion`, `files` | — | as today | — |

## Core-main ancestry outcome (`ancestryOnMain`, R4)

| Outcome | verify-remote (main and tag pins) | update (network path) |
|---|---|---|
| core `main` fetched, `coreSha` in its history | continues | continues |
| core `main` fetched, `coreSha` not in its history | exit 1, `coreSha <sha> is not an ancestor of Spec Kitty core main` | exit 2, `fail closed: core <sha> is not an ancestor of Spec Kitty core main`, nothing written |
| core `main` cannot be fetched | exit 2, `fail closed: cannot fetch Spec Kitty core main` (as today for a failed fetch) | exit 2, `fail closed: cannot fetch Spec Kitty core main`, nothing written |

The contract's own main ancestry check (`isOnUpstreamMain`) is unchanged.

## Release tag

`service-v` + `major.minor.patch`, optional `-rc.n`; ordered by `releaseOrder` (stable after its rcs). One definition
in `common.mjs`. Each of `major`, `minor`, `patch` and `n` is 1 to 4 decimal digits: the bound of today's `RELEASE`
regex (`remote.mjs:23`, `\d{1,4}`), which moves unchanged, because `releaseOrder` packs the four numbers into one
base-10000 sort key. A wider number (for example `service-v10000.0.0`) is not a release tag: C8 rejects it as a tag pin,
and `releaseTags` ignores it. FR-009 requires rejecting every tag that does not match the pattern and states no width;
this bound is the data model's accepted limit.

## Drift outcome

| Exit | Meaning | Precedence |
|---|---|---|
| 0 | in sync, no newer stable over an rc pin | — |
| 1 | drift | over 5 |
| 2 | upstream unreachable | over 5 |
| 3 | other error | over 5 |
| 4 | pinned tree removed or relocated | over 5 |
| 5 | in sync, but a stable release is newer than the rc pin | lowest non-zero |
