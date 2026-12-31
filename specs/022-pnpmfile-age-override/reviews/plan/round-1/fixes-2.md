# Squad round 1: fixes 2

Resolves the unresolved row of verify-1.md.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-005 | fixed | plan Design 9 and research R-01 Decision: the tripwire compares the part of `packageManager` before the first `+` (today `pnpm@11.18.0+sha512.<hash>`, a value with no `+` compared whole) with `pnpm@11.18.0`; the `+sha512.<hash>` suffix is not compared, with the reason; quickstart step 1 names the compared part |
