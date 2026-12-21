# Quickstart: validating the crate rename

Run from a clean checkout of the mission branch after `pnpm install --frozen-lockfile`. `BASE` is the commit the
branch was cut from (or last merged `main` at).

## 1. Preconditions (before implementation)

```sh
test -d ops/004-supervisor-exit-race && ! git grep -q 'Known flake' docs/ci.md && echo ok   # research R8
```

## 2. Workspace (US1)

```sh
cargo metadata --no-deps --format-version 1 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).packages.map(p=>p.name).sort().join(" ")))'
# expect: studio-core studio-dashboard studio-desktop studio-stub
cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen
```

## 3. Tests kept (SC-002)

List test names on `BASE` and on the head (`cargo test --workspace --frozen -- --list`, names only), map the old
names to the new ones per [data-model.md](data-model.md), and compare: every base test is present on the head; the
only additions are the old-name tests (research R6). `git grep -nE '#\[ignore' -- crates` shows no new entry.

## 4. Owned names (US2)

Covered by the rust gate: `studio-stub/tests/select.rs` (headers), `studio-stub/tests/binary.rs` (default directory),
`studio-core/tests/discovery.rs` (variable), and the core's integration tests starting `studio-fake-service`.

## 5. The old-name check and plants (US3)

```sh
pnpm hygiene && pnpm test:scripts && pnpm test:terminology     # green, no [old-crate-name] line
node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/fragments   # every leg red under its plant, tree green
node scripts/gate-proof.mjs leg --gate rust --out proof-output/fragments
```

These are the commands the CI proof job runs (`.github/workflows/ci.yml`). Expect the new leg to fail with
`[old-crate-name] plant-hygiene-crate-name.txt`.

## 6. History and untouched trees (Edge Cases, SC-004)

```sh
git diff --find-renames --name-status BASE HEAD -- crates | grep -v '^R'     # only new files (A) under crates/studio-*
git diff --quiet BASE HEAD -- kitty-specs .kittify vendor && echo unchanged
```

## 7. README commands (US4, SC-005)

Run the README's stub and service commands verbatim (build the stub, start it with a project root and port 0, point
a host command at it with `STUDIO_MISSION_STATUS_SERVICE`); each exits 0 and a `GET /api/v1/project` against the
printed port answers.

Record the outputs of 3, 5, 6 and 7 under `specs/005-rust-crate-rename/evidence/`.
