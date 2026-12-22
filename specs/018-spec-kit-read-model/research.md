# Research: Spec Kit read model, contract and client port (018)

Each entry has a decision, the rationale, and the alternatives considered. The spec check notes that this plan
settles are named in brackets (for example SPEC-2-02).

## R1. Contract format: OpenAPI 3.1 with JSON Schema components

- **Decision.** `contracts/spec-kit/read-model/openapi.yaml` is an OpenAPI 3.1 document:
  - every resource is one operation with an `operationId`;
  - every payload is a component schema;
  - examples sit beside the schemas, in the same layout as `contracts/spec-kitty/mission-status/`;
  - the change stream is the `streamChanges` operation, whose event payloads are component schemas.
- **Rationale.**
  - The repository already generates frontend types from OpenAPI (`openapi-typescript`) and validates examples with
    `ajv`, and port coverage already works by `operationId` (`client/coverage.ts`). Reusing that shape means a new
    resource is a new `operationId` the coverage test sees (FR-011).
  - It also gives 019's dashboard API (#21) routes it can serve as they are.
  - JSON Schema 2020-12 components inside OpenAPI 3.1 are what ajv already validates here.
- **Alternatives.**
  - A bare JSON Schema with no operations was rejected: the coverage test would need its own notion of a
    "resource", and 019 would have to invent routes.
  - Reusing the spec-kitty layout under `contracts/spec-kitty/` was rejected by FR-008 and triage 018: that tree is
    vendored and pinned.

## R2. Version and change rules (FR-006)

- **Decision.**
  - `info.version` starts at `0.1.0`. Every document carries `schemaVersion: "0.1"` (major.minor), required, with
    the pattern `^0\.[0-9]+$` for the 0.x series.
  - **Breaking** means removing or renaming a field, an operation or an enum value; making an optional field
    required; or narrowing a type or a range. While the major is 0, a breaking change raises the minor. From 1.0 on,
    it raises the major.
  - **Non-breaking** means adding an optional field, an operation, an enum value, or a change-event resource type.
    Consumers must treat an enum value they do not know as the unknown form where the schema offers one.
  - **Consumer rule.** A consumer compares the major (for 0.x, the major and the minor) with the version it was
    built for. On a mismatch, the port returns `{ ok: false, unavailable: 'unsupported-version', received }` and
    never the data (US2 scenario 6).
  - `contracts/spec-kit/read-model/CHANGELOG.md` records every version.
- **Rationale.** The 0.x rule lets the model change while 019 and the screens settle, without pretending to be
  stable.
- **Alternatives.** A date version was rejected, because it says nothing about compatibility.

## R3. Port shape: a separate `SpecKitClient` (FR-010)

Decision record: [adr/0001-spec-kit-client-port.md](adr/0001-spec-kit-client-port.md). In short:

- a new `SpecKitClient` port beside `MissionStatusClient`;
- the same conventions: a read never rejects, `Result` is ok / refusal / unavailable, and the connection state
  stays as it is;
- no change to `MissionStatusClient` or its consumers (FR-014).

## R4. Stage set and derivation table (FR-003, FR-003a)

- **Decision.**
  - The stages, in flow order, are `specified`, `clarified`, `planned`, `tasked`, `implementing` and `done`, plus
    `unknown`.
  - The table in [contracts/stage-derivation.md](contracts/stage-derivation.md) is normative. Its rows are tried top
    to bottom, and the first match wins.
  - Unknown content never makes a stage more advanced. It blocks `done`, which falls back to `implementing`, and it
    is always listed as evidence.
  - Checklists and workflow runs are listed as evidence but never change the stage.
- **Rationale.**
  - The stages mirror the stock Spec Kit commands of the pinned version: `/speckit.specify`, `.clarify`, `.plan`,
    `.tasks` and `.implement`.
  - Each condition is a fact that 019 can observe without interpretation: a file is present, a heading is present,
    or task counts.
  - "First match wins" makes every fixture's stage a function of its evidence, so a test can recompute it
    (US1 scenario 6).
- **Alternatives.**
  - A stage from workflow-run state was rejected: runs are optional in a Spec Kit project, and the stage would
    disappear without them.
  - An `analyzed` stage (`/speckit.analyze`) was rejected: the command writes no file in the stock flow.

## R5. Change stream: numbering, reset and stepping (SPEC-1-07, SPEC-2-03)

- **Decision.**
  - Every event carries `seq`, an integer from 1 to 9007199254740991, which a JavaScript number holds exactly. In
    Rust it is a `u64` that is checked against that range.
  - `seq` increases by exactly 1 per event within one stream and never restarts, a reset included.
  - Event kinds:
    - `changed`, with a resource reference;
    - `reset`, with a reason: `gap`, `provider-restart` or `overflow`.
  - A consumer that sees `seq` ≠ previous + 1 treats it as a reset: it reads everything again.
  - `reset` is also emitted by the provider itself, for example when its watcher lost events (019).
  - The stub moves through its scripted sequence only when the test calls `advance()` (one event) or `drain()` (all
    remaining events). It never schedules anything: no timers and no scheduler (FR-013).
  - The scripted sequence includes one `reset`, and a stub option `skipSeq` delivers an event with a gap.
- **Rationale.** Monotonic numbering that survives resets makes gap detection a single comparison. Stepping by
  explicit calls keeps the stub inside constitution I and makes the stream tests deterministic.
- **Alternatives.**
  - Restarting the numbering at 1 after a reset was rejected: a late event from before the reset would then look
    valid.
  - An injectable scheduler, like the Mission Status fixture adapter, was rejected as unnecessary: nothing in this
    mission needs time.

## R6. Project kind and identity (SPEC-1-09, SPEC-2-04)

- **Decision.**
  - `project.kind` is a string enum with one value today, `spec-kit`.
  - The version is a discriminated value:
    - `{ state: 'known', value: '<semver>' }`
    - `{ state: 'unknown', reason: 'no-marker' | 'unreadable' }`
  - The integration takes the same form: `{ state: 'known', value: '<integration id>' }` or
    `{ state: 'unknown' }`.
- **Rationale.**
  - 020 and #84 need one field to switch on. Keeping the enum open (R2: adding a value is non-breaking) lets a
    future provider add its kind.
  - The model never carries `spec-kitty`: spec-kitty has its own contract.
- **Alternatives.** A free string was rejected, because it can't be switched on exhaustively.

## R7. Document truncation (SPEC-1-10, SPEC-2-02)

- **Decision.**
  - The contract constant is `DOCUMENT_TEXT_CAP = 262144` bytes of UTF-8 (256 KiB).
  - Document content is `{ encoding: 'utf-8', text, size, truncated }`:
    - `size` is the original size in bytes, an integer from 0 to 2^53−1;
    - when `truncated` is true, `text` holds at most `DOCUMENT_TEXT_CAP` bytes, cut at a code-point boundary.
  - A document that is not valid UTF-8 is `{ encoding: 'binary', size }`, with no text.
  - One example and one fixture are truncated, which gives FR coverage through US1 scenario 1, and the stub test
    asserts the marker.
- **Rationale.** Stock `tasks.md` files run from 5 to 60 KiB, so 256 KiB keeps any realistic one whole, while it
  still bounds what 019 sends over IPC.
- **Alternatives.** 64 KiB was rejected: large generated plans would be cut.

## R8. "Equivalent JSON" in the Rust round trip (SPEC-2-07)

- **Decision.** Two JSON texts are equivalent when they parse to equal `serde_json::Value` trees:
  - object member order is ignored (the default `Map` is ordered by key);
  - arrays keep their order;
  - integers compare by value;
  - strings compare exactly, Unicode normalization included.

  No `null` appears in this contract, so there is no null-or-absent question (R9). The round trip is
  fixture → struct → JSON, compared with the fixture.
- **Rationale.** This is the strictest comparison that ignores only what JSON itself leaves undefined.
- **Alternatives.** A byte comparison was rejected: key order and whitespace aren't contract.

## R9. Constructs the Rust side can express (FR-005)

- **Decision.** The construct check, `rust-safe` in R10, fails on:
  - `oneOf`/`anyOf` without a `discriminator` whose property is required and `const` in each branch;
  - an `integer` without both `minimum` and `maximum`;
  - a `type` array, or `nullable`/`null`, anywhere;
  - `additionalProperties` other than `false` on an object;
  - `allOf`, `not` or `if/then/else`;
  - `patternProperties`;
  - a `number` that is not an integer.

  Every object has `additionalProperties: false`. Optional means "may be absent", and never null.
- **Rust mapping.**
  - Each object becomes a struct with `#[serde(deny_unknown_fields, rename_all = "camelCase")]`.
  - A discriminated union becomes an enum with `#[serde(tag = "<prop>")]`.
  - An optional field becomes `Option<T>` with `skip_serializing_if = "Option::is_none"`.
  - An integer becomes `u32` or `u64`, as its range needs.
- **One side only (FR-005a).** Each struct exposes `const FIELDS: &[&str]`, and the Rust wire test compares it with
  the component schema's `properties` keys. It reads Studio's own `openapi.yaml` with the crate's existing
  `yaml_serde`; it reads no Spec Kit file. The TypeScript side is generated, so it can't drift.

## R10. Scripts and gate wiring (FR-007 to FR-009)

- **Decision.**
  - A new directory, `scripts/spec-kit-contract/`, holds:
    - `generate.mjs`: types, plus the examples, routes and changes JSON;
    - `check.mjs`: it regenerates in memory and byte-compares; validates every example and model fixture with ajv;
      runs the construct check and the derivation-table check; counts the documents it validates; and fails at 0;
    - `no-copy.mjs`;
    - `no-parse.mjs`;
    - a test file for each.
  - `package.json` chains the existing scripts:
    - `contract:generate` = existing `&& node scripts/spec-kit-contract/generate.mjs`
    - `contract:check` = existing `&& node scripts/spec-kit-contract/check.mjs && node scripts/spec-kit-contract/no-copy.mjs && node scripts/spec-kit-contract/no-parse.mjs`
    - `test:contract` adds `scripts/spec-kit-contract/*.test.mjs`.
  - CI's contract job already runs `pnpm contract:check && pnpm test:contract`, so `.github/workflows/ci.yml` does
    not change.
  - A wiring test asserts that `package.json`'s `contract:check` contains the three spec-kit commands, so they can't
    be dropped while still passing (FR-009).
  - Gate-proof plants are appended to `gates/plants/contract/plant.json`:
    1. an example that violates the schema;
    2. a construct the Rust side can't express;
    3. a seeded copy.
- **Rationale.**
  - A separate directory keeps every file of 008's rewrite of `scripts/contract/` untouched (FR-008), and the
    vendored pin, drift and verify-remote code never learns the path `contracts/spec-kit/`.
  - A test asserts that `scripts/contract/common.mjs`'s `LAYOUT` resolves only under `contracts/spec-kitty/`.
- **Alternatives.**
  - Extending `scripts/contract/check.mjs` directly was rejected: it is in 008's rewrite set, and it would tie the
    Studio schema to the pin's code path.
  - A new CI job was rejected: it would change `ci.yml`, which both 008 and 009 change.

## R11. Fixture corpus and pinned Spec Kit (FR-015 to FR-019, SPEC-2-05)

- **Decision.**
  - The pinned version is Spec Kit **1.4.8**, the one this repository is developed with
    (`.specify/init-options.json`).
  - Generation uses `specify init <name> --ai generic --ai-commands-dir .agent-commands --script sh --no-git` in a
    scratch directory.
    - The generic integration writes no `.claude/`, `.github/` or other agent-discovery directory into Studio's tree.
    - A nested `.claude/` would be picked up as skills or settings by tools working in this repository, so it is
      avoided.
  - An AI coding agent runs the stock commands from `.agent-commands/` against fixed arguments. The provenance record
    names that agent by product and version, not by person or profile.
  - Raw trees live in `contracts/spec-kit/fixtures/raw/<situation>/`, one per situation in US3 scenario 5.
  - Hand-authored contract-shaped documents live in `contracts/spec-kit/fixtures/model/<situation>/*.yaml`.
  - The record is `contracts/spec-kit/fixtures/PROVENANCE.md`:
    - version and source commit;
    - integration and agent;
    - each command with its arguments;
    - each hand edit, with file and change;
    - the model-to-raw mapping table;
    - date and scrub step.
  - `tooling/speckit/bin/redact-sandbox-paths.sh` runs over the raw trees before they are committed.
  - SC-005 is a **manual** check: a maintainer regenerates by following the record, and the reviewer compares the
    situations. A command line can't do it, because an agent runs the slash commands. The phase review checklist
    names it.
- **Rationale.** Generating outside Studio's tree and committing the scrubbed result keeps the run's sandbox paths
  out of git. The generic integration avoids nested agent directories.
- **Alternatives.** The `claude` integration was rejected because of the nested `.claude/` it writes.

## R12. "Copied" for the no-copy check (FR-017, SPEC-3-01)

The definition is normative; [contracts/no-copy.md](contracts/no-copy.md) holds the full rule. In short, a corpus
file is a copy of Studio's material when either of these holds:

- **(a) Name copy.** Its feature directory slug matches a feature slug in Studio's own `specs/`, `ops/` or `triage/`.
  The slug is the directory name without its leading `NNN-` or timestamp prefix.
- **(b) Body copy.** It shares a run of at least **200 characters** with a file in those trees, after normalizing
  both sides (whitespace runs collapsed to one space, line endings unified).

Runs found in the **stock set** are excluded:

- every file under the raw tree's own `.specify/` and `.agent-commands/` directories;
- Studio's `.specify/templates/`.

These are the templates and prompts the pinned version installs, so the quality checklist text that every
`/speckit.specify` writes is never a finding. The check reads all sides as plain text: it tokenizes no Markdown and
finds no headings or tasks.

## R13. Enforcing "nothing parses the raw trees" (FR-019, SPEC-3-03)

- **Decision.** `scripts/spec-kit-contract/no-parse.mjs` lists tracked files (`git ls-files`), searches them as text
  for the path fragment `spec-kit/fixtures/raw`, and fails on any file outside a closed allow-list:
  - `scripts/spec-kit-contract/no-copy.mjs` and its test;
  - `scripts/spec-kit-contract/no-parse.mjs` and its test;
  - `contracts/spec-kit/fixtures/PROVENANCE.md`;
  - `contracts/spec-kit/README.md`;
  - files under `specs/018-spec-kit-read-model/`;
  - `eslint.config.mjs`, as an ignore entry (R14).

  The hygiene gate scans every tracked file without naming the path, so it needs no entry. A seeded reference makes
  the test fail.
- **Rationale.** This turns the rule into a check that can fail. It can't detect a parser that builds the path
  dynamically; the phase review covers that, and the review checklist says so.
- **Alternatives.** Review alone was rejected under principle VIII.

## R14. Keeping the raw trees out of the other linters

- **Decision.** Add `contracts/spec-kit/fixtures/raw/**` to the ESLint `ignores`. Stylelint needs nothing, because
  `lint:styles` covers only `packages/*/src`. The raw trees hold shell scripts and Markdown, not lint targets.
- **Rationale.** Studio's linters must not report on, or rewrite, another tool's output.

## R15. SC-003 also covers a new change-event kind (SPEC-2-06)

- **Decision.** The port-coverage test has two seeded mutations:
  1. an extra `operationId` in the routes;
  2. an extra `kind` in the `ChangeEvent` discriminator.

  Each must fail and name what is missing. The tasks carry SC-003 as "2 of 2 seeded mutations are caught".
- **Note.** The spec text says "1 of 1". This plan tightens it, and analysis checks the spec against it.

## R16. Paths shared with other missions, and names from 005

**Mission 008 (PR #72), contract scripts:**

- `package.json`: three script lines; 008 does not list it;
- `gates/plants/contract/plant.json`: append only; 008 edits it;
- `scripts/check-hygiene.mjs`: not touched by 018; 008 and 009 both touch it.

018 adds no file under `scripts/contract/`, and does not change `contracts/spec-kitty/` or `PIN.json`.

**Mission 009 (PR #68), mission-shell follow-ups:**

- `packages/mission-shell/src/index.ts`: one export line;
- `packages/mission-ui/src/contract/`: new generated file `spec-kit.types.generated.ts`; 009 changes other files of
  mission-ui.

018 does not touch `shell.ts`, `ui/options.ts`, `ui/mount.ts`, `controller/*`, `core/host.ts` or `intents/table.ts`.

**Mission 005 (PR #95), Rust names:**

- Structs go in `crates/<core>/src/spec_kit.rs`, module `spec_kit`, re-exported from `lib.rs` with one
  `pub mod spec_kit;` line.
- The test is `crates/<core>/tests/spec_kit_wire.rs`.
- `<core>` is `studio-core` and the library path `studio_core` once 005 is on main, which is expected before this
  implementation starts. If it isn't, the same files go under `kitty-core`/`kitty_core`, and 005's rename moves
  them.
- No new crate. No `X-Studio-*` header or `STUDIO_*` variable is added.
- Mission 006 changes other modules of the same crate (`sse`, `routes`, `forward`); 018 touches none of them.

**Order.** 014, then 008 and 009, then 005, all on main before 018's implementation. Design doesn't wait for them.
