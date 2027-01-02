# Phase 2: `Cargo.lock` packages added by `windows-sys` (T024, research R4)

Phase date 2026-12-31; the 14-day rule's cutoff is 2026-12-17. Publish dates are the crates.io `created_at` of each
version (`https://crates.io/api/v1/crates/<name>/versions`), read on the phase date.

| Package | Version | Published | Age on 2026-12-31 | Change |
|---|---|---|---|---|
| `windows-sys` | 0.101.0 | 2026-11-30 | 31 days | added (direct, `crates/studio-core/Cargo.toml`, `cfg(windows)` only) |
| `windows-link` | 0.101.0 | 2026-11-30 | 31 days | added (dependency of `windows-sys 0.101.0`) |

No other package was added or changed: the existing `windows-sys 0.61.2` and `windows-link 0.2.1` (pulled in by
`tokio` and others) stay as they were, and `Cargo.lock` now names them by version where two versions coexist.
`windows-sys 0.101.0` is the newest release (the index lists none after it), so no newer eligible release exists;
both packages declare `rust-version` 1.85, below the pinned toolchain.

`node scripts/supply-chain/check.mjs --online` after the lockfile update:

```text
supply-chain: 0 entries (no advisory lookup)
supply-chain: cargo: 65 crates at least 14 days old
supply-chain: pass (0 entries)
```

Exit 0.
