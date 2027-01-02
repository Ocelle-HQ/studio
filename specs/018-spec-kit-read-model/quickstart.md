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
- the construct, derivation and coherence checks pass;
- `no-copy: 0 findings`;
- `no-parse: 0 findings`.

The gate-proof plants make the gate fail on:

- an example that violates the schema;
- a `type: [string, "null"]` construct;
- a stage flipped against the derivation table;
- a seeded body copy in `contracts/spec-kit/fixtures/PROVENANCE.md` (`text copied from`). The name copy is proven by
  `no-copy.test.mjs`.

Run them with `pnpm gate-proof`. The contract proof leg's time is compared with the budget in plan.md § Technical
Context.

The vendored checks stay clean of `contracts/spec-kit/` (FR-008): `pnpm contract:drift` (or its 008 successor)
prints no path under `contracts/spec-kit/`.

## 2. The Rust side (FR-005a, SC-007)

```sh
cargo test -p studio-core --test spec_kit_wire
```

If 005 is not yet on main, use `-p kitty-core`.

**Expected:**

- every example and fixture in `contracts/fixtures/spec-kit.{examples,fixtures}.json` round-trips to equivalent JSON
  (research R8);
- every struct's and variant struct's field set, read from serde, equals the properties of its component schema or
  `oneOf` branch in `contracts/fixtures/spec-kit.openapi.json`, the discriminator excluded;
- per class (examples, fixtures, compared schemas), the number processed equals the `count` that `generate.mjs`
  wrote, and is at least 1. A zero or a mismatch fails.

The rust plant (a Rust-only `Option` field) makes this test fail.

## 3. The port and the stub (US2)

```sh
pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic
pnpm lint:no-io && pnpm test:no-io
pnpm lint:data-driven
```

**Expected:**

- every row of the test table in [contracts/client-port.md](contracts/client-port.md) passes, in the `logic`
  project under `test/logic/spec-kit/`;
- no-I/O is clean;
- the data-driven gate is clean, without any change to its allow-list.

The mission-shell plant (`plantExtraOperation` added to the routes JSON) makes `test:logic` fail.

## 4. Fixtures (US3)

- `pnpm hygiene` reports 0 findings.
- Open `contracts/spec-kit/fixtures/PROVENANCE.md` and confirm that it lists:
  - the version (1.4.8) and its commit;
  - the `generic` integration and the agent;
  - each command with its arguments and exit status, starting with
    `specify init <name> --integration generic --integration-options="--commands-dir .agent-commands" --script sh --non-interactive --ignore-agent-tools`;
  - each hand edit;
  - the model-to-raw mapping, the replacement documents included;
  - the top-level entries of each raw tree, and the files the nested `.specify/.gitignore` leaves untracked;
  - the measured sizes;
  - the date and the scrub step;
  - the pointer to the Spec Kit section of `NOTICE`.
- Open `NOTICE` and confirm the Spec Kit section: upstream, version, commit, paths, and the licence text from the
  pinned source.
- **SC-005 is a manual check.** In a scratch directory outside the repository, follow the record from `specify init`
  through the hand edits. Compare the resulting situations with US3 scenario 5. The bytes may differ, because an
  agent runs the slash commands. The phase review records the outcome.
