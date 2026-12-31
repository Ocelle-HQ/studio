# Phase 4, review round 4: fixes

Review: `round-4.md` (operator round, landing fold, changes_requested). The SonarCloud quality gate on PR #91 failed
at the landing candidate a9efbf01 on `new_reliability_rating` (rust:S7488) and `new_duplicated_lines_density` (6.8%).
The operator chose options 1B and 2A. tasks.md has no round 4 tasks, so no task is ticked.

**No red commit.** Both findings are non-behavioural (a comment, and a SonarCloud analysis setting), so the procedure
skips red (step 3) and `red-commits` gains no entry. No test is weakened, skipped or deleted, and no behaviour
changes.

Fix commits: a0393b66 (OP-03), 236ba27a (OP-04). Tested candidate: 236ba27a.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-03 | fixed: option 1B, an in-code `// NOSONAR S7488: ...` comment on the line of the issue, giving the reason | none: comment only, no behaviour change | `crates/studio-core/tests/owner_scan_blocking.rs:86` (a0393b66) |
| OP-04 | fixed: option 2A, D3 kept; a new root `.sonarcloud.properties` excludes `crates/studio-core/examples/support/**` from copy/paste detection, with a comment citing D3 and FR-014 | none: analysis setting, no behaviour change | `.sonarcloud.properties` (236ba27a) |

## OP-03

Line 86 now reads:

```rust
            std::thread::sleep(SCAN); // NOSONAR S7488: deliberate; supervisor moves it off the runtime (FR-008, SC-004)
```

SonarCloud ignores an issue when a comment containing `NOSONAR` sits on the issue's primary line. S7488 is reported on
the `std::thread::sleep` call, at line 86. No line was added above it, so the issue stays at line 86. The line is 120
columns long, like the repository's other NOSONAR comments (`scripts/check-hygiene.mjs:41`,
`scripts/hygiene/fixture-repo.mjs`). `cargo fmt --all --check` accepts it.

The rest of the test is unchanged: the diff of a0393b66 is that one line, and the sleep is still a blocking
`std::thread::sleep`. The finding gives the reason: an async sleep, or a `spawn_blocking` inside the test, would let
the test pass even if the supervisor ran the probe on the runtime thread.

## OP-04

`.sonarcloud.properties` sets `sonar.cpd.exclusions=crates/studio-core/examples/support/**`. SonarCloud reads this file
from the repository root when it runs automatic analysis. Its comment says why the exclusion exists:
`examples/support/claims.rs` is a deliberate byte-identical copy of `tests/common/claims.rs` (`cmp` confirms it at
236ba27a), kept by operator decision D3 (plan.md, Operator decisions D1 to D3), because FR-014 forbids the fake service
from depending on anything under the crate's `tests/` directory. The exclusion covers only that directory. It
excludes nothing from analysis or from issues, only from duplication counting.

`tooling/speckit/bin/scope-check.sh implement fa36b40c` accepts the root file (`{"role":"implement","ok":true,
"outside":[]}`), and `npm run hygiene` reports 0 findings.

Whether the quality gate actually passes can only be seen once CI and SonarCloud run again on the pushed head, as the
finding says. Nothing here claims that it passes.

## Evidence

All of these were run at 236ba27a, in a fresh target directory:

- `evidence-round-4-fmt.log`: `cargo fmt --all --check`, exit 0.
- `evidence-round-4-clippy.log`: `cargo clippy --workspace --all-targets --frozen -- -D warnings`, exit 0.
- `evidence-round-4-owner_scan_blocking.log`: `cargo build -p studio-core --examples`, then
  `cargo test -p studio-core --test owner_scan_blocking`. 1 passed.
- `evidence-round-4-test.log`: `cargo test --workspace --frozen`. 39 test binaries, all ok, exit 0.
- `evidence-round-4-lint.log`: `pnpm lint`, exit 0.
- `evidence-round-4-hygiene.log`: `npm run hygiene`, `node scripts/check-hygiene.mjs` (0 findings) and the scope check.

A first filtered run, made before the examples were built in the fresh target directory, was refused by the
documented fake-service check ("run `cargo build -p studio-core --examples` at this revision first"). That is the
quickstart's expected order, not a failure of the fix. The recorded run builds the examples first.
