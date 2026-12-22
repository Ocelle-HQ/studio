# Quickstart: validating mission 018

**Prerequisites:**

- a checkout of the feature branch, with 014, 008, 009 and 005 on main and merged in by `/ocelle-land`, never
  mid-run;
- `pnpm install --frozen-lockfile`;
- a Rust toolchain at the workspace pin.

## 1. The contract gate (US1, FR-007 to FR-009)

```sh
pnpm contract:check && pnpm test:contract
```

**Expected:**

- the existing spec-kitty check passes;
- `spec-kit-contract: validated <n> documents` is printed, with n > 0;
- the construct check and the derivation-table check pass;
- `no-copy: 0 findings`;
- `no-parse: 0 findings`.

The gate-proof plants make the gate fail on:

- an example that violates the schema;
- a `type: [string, "null"]` construct;
- a seeded corpus copy.

Run them with `pnpm gate-proof`.

The vendored checks stay clean of `contracts/spec-kit/` (FR-008): `pnpm contract:drift` (or its 008 successor)
prints no path under `contracts/spec-kit/`.

## 2. The Rust side (FR-005a, SC-007)

```sh
cargo test -p studio-core --test spec_kit_wire
```

If 005 is not yet on main, use `-p kitty-core`.

**Expected:**

- every example and fixture round-trips to equivalent JSON (research R8);
- every struct's `FIELDS` equals the properties of its component schema.

## 3. The port and the stub (US2)

```sh
pnpm --filter @moes-media/mission-shell test -- spec-kit
pnpm lint:no-io && pnpm test:no-io
```

**Expected:** every row of the test table in [contracts/client-port.md](contracts/client-port.md) passes, and no-I/O
is clean.

## 4. Fixtures (US3)

- `pnpm hygiene` reports 0 findings.
- Open `contracts/spec-kit/fixtures/PROVENANCE.md` and confirm that it lists:
  - the version (1.4.8) and its commit;
  - the `generic` integration and the agent;
  - each command with its arguments;
  - each hand edit;
  - the model-to-raw mapping;
  - the date and the scrub step.
- **SC-005 is a manual check.** In a scratch directory outside the repository, follow the record from `specify init`
  through the hand edits. Compare the resulting situations with US3 scenario 5. The bytes may differ, because an
  agent runs the slash commands. The phase review records the outcome.
