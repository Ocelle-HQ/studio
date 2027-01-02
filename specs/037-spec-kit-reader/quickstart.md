# Quickstart: validate the Spec Kit reader

Prerequisites: the pinned toolchain (`rust-toolchain.toml`), the locked crates (`cargo fetch --locked`). No Node
install is needed for the Rust checks. The Node guards need `pnpm install --frozen-lockfile`.

## Rust gate (what CI runs)

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets --frozen -- -D warnings
cargo test --workspace --frozen
```

Expected: every test target of `studio-spec-kit` and `studio-core` passes, `latency` included. The latency test
prints its count, p50, p95 and max, with a p95 of at most 250 ms. The unreadable-root `chmod` case runs only when
the effective uid is not 0; under uid 0 it prints `chmod case not run: uid 0`, and the CI runner gives its evidence.

## By scenario

| Check | Command | Proves |
|---|---|---|
| #236 wire drift | `cargo test -p studio-core --test spec_kit_wire` | enum and requiredness comparisons and their four seeds (US5) |
| Snapshots | `cargo test -p studio-spec-kit --test snapshot` | the six situations against the model fixtures (US1, SC-001) |
| Coherence | `cargo test -p studio-spec-kit --test coherence` | rules 1 to 6 and the derivation invariants over the reader output (US1 scenario 5) |
| Derivation | `cargo test -p studio-spec-kit --test derivation` | one tree per stage row 1 to 8, plus boundary cases |
| API | `cargo test -p studio-spec-kit --test api` | `Reader: Send + Sync`, `Subscription: Send`, reads on two threads |
| Damaged input | `cargo test -p studio-spec-kit --test damaged` | partial results, the kind and UTF-8 rules, run cases, no panic, schema-valid (US2, SC-002) |
| Limits and trust | `cargo test -p studio-spec-kit --test limits --test trust --test boundary` | caps, `Limits` bounds, symlinks, loops, FIFO, the handle check, `document_content` NotFound, `feature.json` ignored, no writes or processes (US4, SC-004) |
| Schema check | `cargo test -p studio-spec-kit --test schema` | validator coverage, seeded violations, `Malformed` on each read (FR-012) |
| Stream logic | `cargo test -p studio-spec-kit --test stream` | seq at delivery, resets, end reasons, coalescing, the mapping table (US3) |
| Watcher on disk | `cargo test -p studio-spec-kit --test watch` | atomic save, folders appearing and moving, symlinked folders, `feature.json` ignored, root removed or unreadable (US3) |
| Latency | `cargo test -p studio-spec-kit --test latency -- --nocapture` | p95 ≤ 250 ms (SC-003) |
| Guards | `node --test scripts/spec-kit-contract/no-parse.test.mjs scripts/terminology.test.mjs` | the two list entries and their narrowness (FR-023, D-1) |
| Rust plant | `node scripts/gate-proof.mjs leg --gate rust --jobs 1` | every rust plant, the retargeted `plantOnlyField` included, is still refused (R13) |
| Supply chain | `node scripts/supply-chain/check.mjs` | new crates pinned and at least 14 days old (FR-027) |

## Manual look (optional)

A scratch binary is not part of the mission. To look at real output, write a throwaway test that prints
`Reader::open(<path to a fixture tree>, Limits::default())?.features()` as JSON. Do not commit it.
