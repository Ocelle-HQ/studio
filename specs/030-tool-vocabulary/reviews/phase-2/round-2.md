---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: approved
base: cca77198ce19070368ee13e9695bc67375c2f276
head: db3abf54bf9457de6c13f12e10dfb9ed1ba882f5
tdd_check: pass
lenses: [contract, rust-host]
architecture_receipt: architecture-2.json
architecture_digest: sha256:ce3feeaede028d3147efb6de90b24d835345bcad1fb7cf2947a59be9b6c4a679
---

# Phase 2 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | test-quality | contract | specs/030-tool-vocabulary/reviews/phase-2/round-1-fixes.md:7; specs/030-tool-vocabulary/reviews/phase-2/red-commits | Round 1 asked for R1-01 to be fixed in a `fix-1` red commit, and `red-commits` has no `fix-1` entry. I accept the reason given in the fix note. R1-01 was a test-quality finding against a writer that was already correct, and no source file changed (`git diff 50f09946..HEAD -- crates/studio-core/src` is empty). So no test of the writer could be red at the phase head. The step-3 rule ("a behavioural fix came with a red test") does not apply. In its place, the tests are shown to fail against the scaffold (`check-final-tests-on-scaffold.log`, all 11 panic in `unimplemented!` bodies), and the fixer's mutations plus my own (below) show that they can fail. | None. |
| R2-02 | note | docs-hygiene | contract | specs/030-tool-vocabulary/reviews/phase-2/evidence.md:5 | R1-02 is still open, deferred as a note: the evidence still names `df372862` as the base, but `base.sha` holds `cca77198`. | As in R1-02, fix it if evidence.md is touched again. |
| ARCH-011 | note | contract-fidelity | architecture | crates/studio-core/src/settings/canonical.rs:62-65; contracts/studio/settings/README.md lines 346-357 | (Andy) The README's Canonical form does not state how strings are escaped. The Rust writer hands strings to `serde_json::to_string`, which leaves non-ASCII text and `/` unescaped. The phase 3 writer must not use a different escaper, or canonical strings that hold non-ASCII text would differ between the runtimes. | (Andy) Phase 3 writes strings exactly as JSON.stringify does, and its evidence confirms that the Rust and TypeScript writers agree on the `settings_canonical.rs` literals. Pinning escapes with a fixture is a contracts/ change for the operator to schedule. |

Receipt `architecture-2.json`: 0 blocking findings, none overruled, nothing marked remediate.
`architecture-check.sh phase-status 2` exits 0 with `ready: true` at head `db3abf54`. Receipt 1's note ARCH-010 still
applies to phase 3 (see round 1).

## Contract fidelity

Since round 1 (`50f09946`), the only source-tree change is the new test file
`crates/studio-core/tests/settings_canonical.rs` (commit `5216e2ee`). No file under `crates/studio-core/src/`,
`contracts/`, `Cargo.toml`, `Cargo.lock` or `tasks.md` changed. The round 1 contract-fidelity review of every
mechanism (decode order, patch, snapshot, observation and inventory, result validator, health, capabilities, D5
purity) therefore still holds for this candidate unchanged.

The new tests pin the canonical writer (contract § Canonical form, plan D4, T012) to literal bytes, so the
byte-equality that defines agreement between the runtimes is now checked on the Rust side without going through the
harness's shared writer. I checked that the literals are independent of the Rust writer. Python
`json.dumps(sort_keys=True, separators=(",", ":"), ensure_ascii=False)` over the `expect.canonical` (or
`expect.outcome.canonical`) of `desktop`, `capabilities-schema-version-float`, `inventory-desktop`,
`snapshot-desktop`, `patch-theme` and `result-test-ok` gives byte-identical strings to the literals at
`settings_canonical.rs:139-140, 151, 162-177, 189-194, 204, 231-234`. The test's insertion-ordered maps reach the
writer's sort, not a map's ordering, because `preserve_order` is on (`settings_canonical.rs:34-42`; Andy confirmed it
with `cargo tree -e features`).

## Test quality

- **New tests** (`settings_canonical.rs`, 11 tests). Each one makes an `assert_eq!` against a literal string, with no
  conditional assertion, no `skip`/`#[ignore]`, no swallowed error and no mock. Each requirement of R1-01 is covered:
  - no whitespace, empty containers included (`:47-58`);
  - code-point key order at three levels, with upper case before lower case and a prefix before its extension
    (`:61-87`);
  - U+1F600 after U+E000 and U+FFFD, at the top level and nested (`:90-111`);
  - `schemaVersion: 1.0` written as `1`, both direct and decoded (`:114-120`, `:146-153`);
  - array order kept (`:123-129`);
  - one decoded fixture per family (`:134-237`).
- **Fails for the right reason.** On the scaffold `d6da93a9`, all 11 fail by panicking in `unimplemented!` bodies
  (`canonical.rs:20`, `capabilities.rs:93`, `tools.rs:238`, `prefs.rs:177/182`), as
  `check-final-tests-on-scaffold.log` shows. On base they do not compile (E0433, `check-final-tests-on-base.log`).
- **Can fail (mutation).** The fixer's log (`fix-1-mutations.log`) shows that round 1's two mutations, (a) `", "`
  between object members and (b) reverse key order, each fail 11 of 11. It also shows (c) UTF-16 order failing 1 test
  and (d) no integer layout failing 1. I ran four more mutations of my own on HEAD, in a disposable worktree that I
  removed afterwards, with `cargo test -p studio-core --frozen --test settings_canonical`:
  - (e) array items written in reverse: 6 of 11 fail;
  - (f) object keys written without quotes: 11 of 11 fail;
  - (g) integer layout limited to magnitude 0.5: 1 of 11 fails (`writes_an_integral_schema_version_as_an_integer`);
  - (h) an empty `reset` omitted from the patch canonical form (`prefs.rs:729`): 1 of 11 fails
    (`patch_theme_has_its_literal_canonical_string`).
- **No weakening.** `git diff 2452c4e6..HEAD -- crates/studio-core/tests/settings_parity.rs
  crates/studio-core/tests/settings_health.rs` is empty. The new file only adds tests.
- **Remaining coverage** is unchanged from round 1. US1 to US5 are covered on the Rust side through the fixtures, and
  every FR-016 row through `settings_health.rs`.

## Checks run

Candidate `db3abf54bf9457de6c13f12e10dfb9ed1ba882f5` (HEAD, clean tree). The source tree is identical to `5216e2ee`;
later commits add only review evidence.

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run: the recorded `tdd-check.json` head was `ac43bc51`, not HEAD) | db3abf54 | `pass`: red exit 1, scaffold exit 1, base exit 2 (compile-red in `settings_canonical.rs`), head exit 0, no problems. The refreshed `tdd-check.json` and `check-*.log` files are committed with this round |
| `cargo fmt --all --check` | db3abf54 | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | db3abf54 | exit 0 |
| `cargo test --workspace --frozen` with a fresh `CARGO_TARGET_DIR` in the session scratchpad | db3abf54 | exit 0, every target `0 failed`: settings_canonical 11, settings_parity 7, settings_health 9 passed, studio-stub included |
| `npm run hygiene` | db3abf54 | exit 0, sync-check in sync, 0 findings |
| `architecture-check.sh phase-status 2` | db3abf54 | exit 0, ready, 0 blocking, digest as in the frontmatter |
| Mutation probes (e) to (h), disposable worktree | db3abf54 plus each mutation | each caught (see Test quality) |
| Independent canonical strings (Python `json.dumps`) of the six pinned fixtures | db3abf54 | byte-equal to the test literals |

Not run: CI itself, and any TypeScript check. This phase changes no TypeScript input.

## Earlier findings

- **R1-01 (blocking): resolved.** `settings_canonical.rs` (commit `5216e2ee`) asserts exact canonical strings from
  `canonical_string` and from `Canonical::canonical_string` of decoded values. It covers every case the required
  change listed, and it fails with both of round 1's mutations (`fix-1-mutations.log`). I confirmed that it is
  independent of the writer and can fail with four further mutations of my own. It carries no `fix-1` red commit,
  for the reason given in R2-01.
- R1-02 (note): still deferred (R2-02).
- ARCH-010 (note): addressed to phase 3; nothing to check in phase 2.
