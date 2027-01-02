# Research: Spec Kit read model, contract and client port (018)

Each entry has a decision, the rationale, and the alternatives considered. The spec check notes that this plan
settles are named in brackets (for example SPEC-2-02). Plan squad round 1 fixes are recorded in
`reviews/plan/round-1/fixes-1.md`.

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

Operator decision on PLAN-CONTRACT-1-002, option (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-22.

- **Decision.**
  - `info.version` starts at `0.1.0`. Every document carries `schemaVersion: "0.1"` (major.minor), required, with
    the pattern `^0\.[0-9]+$` for the 0.x series. "Every document" includes each change event and the `NotFound`
    refusal body (data-model.md § Version field).
  - **While the major is 0, every schema change is breaking** and raises the minor: adding, removing or renaming a
    field, an operation, an enum value or a change-event resource type; changing optionality; changing a type or a
    range; changing the derivation table. There is no non-breaking class in 0.x, because every object is closed
    (`additionalProperties: false` in the schema, `deny_unknown_fields` in Rust), so a consumer built for an older
    version rejects any addition as `malformed`.
  - From 1.0 on, a breaking change raises the major. Which changes are non-breaking from 1.0 on, and what tolerance
    consumers then need, is decided when 1.0 is declared, as a contract change.
  - **Consumer rule.** A consumer compares `schemaVersion` exactly with the `major.minor` it was built for. On a
    mismatch, the port returns `{ ok: false, unavailable: 'unsupported-version', received }` and never the data
    (US2 scenario 6). On the stream, it delivers `failed` with reason `unsupported-version`, and the stream ends.
  - `contracts/spec-kit/read-model/CHANGELOG.md` records every version.
- **Rationale.** The 0.x rule lets the model change while 019 and the screens settle, without pretending to be
  stable, and without a tolerance rule that the closed objects would contradict.
- **Alternatives.**
  - A date version was rejected, because it says nothing about compatibility.
  - Additive changes as non-breaking, with open response objects and `#[serde(other)]` fallbacks (option b), was not
    chosen by the operator.

## R3. Port shape: a separate `SpecKitClient` (FR-010)

Decision record: [adr/0001-spec-kit-client-port.md](adr/0001-spec-kit-client-port.md). In short:

- a new `SpecKitClient` port beside `MissionStatusClient`;
- the same conventions: a read never rejects, a result is ok / refusal / unavailable, and the connection state
  stays as it is;
- only `ConnectionState` is imported from `client/port.ts`; `SpecKitResult`, `SpecKitParams`, `SpecKitRefusal` and
  `SpecKitChange` are derived from the generated Spec Kit types;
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
  - The evidence list is tied to the feature's own detail (documents, task count, checklists), so a fixture cannot
    drop evidence and derive an earlier stage (stage-derivation.md, invariants 6 to 8).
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

Operator decision on PLAN-CORRECTNESS-1-008, option (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-22.

- **Decision.**
  - Every event carries `seq`, an integer from 1 to 9007199254740991, which a JavaScript number holds exactly. ajv
    checks the range in the contract gate; the Rust side checks shape only (R9).
  - **`seq` is scoped to one subscription.** Every subscription opens with a `reset` at `seq` 1, a new subscription
    after a provider restart included. Within a subscription, `seq` increases by exactly 1 per event and never
    restarts, a mid-stream `reset` included. A provider restart ends every subscription; nothing persists `seq`.
  - Event kinds:
    - `changed`, with a resource reference;
    - `reset`, with a reason: `opened` (a new subscription), `provider-restart` (a new subscription that replaces one
      the provider's restart ended), `gap` or `overflow` (the provider lost events, for example its watcher, 019).
  - Each event carries `schemaVersion` (R2).
  - A consumer reads everything again on any `reset`, and treats `seq` ≠ previous + 1 as a gap, which it handles like
    a reset. `createSeqTracker` in the port module is this rule as code (contracts/client-port.md).
  - A `changed` event covers every read its change can alter, not only the read of the resource it names
    (data-model.md § Change stream, Reads a change covers); a consumer reads all of them again.
  - The stub moves through its scripted sequence only when the test calls `advance()` (one event) or `drain()` (all
    remaining events). It never schedules anything: no timers and no scheduler (FR-013). Each `subscribe` gets its own
    sequence, starting with the opening `reset`.
  - The scripted sequence opens with `reset` (`opened`), includes one mid-stream `reset` (`overflow`), and a stub
    option `skipSeq` delivers an event with a gap.
- **Rationale.** Within a subscription, monotonic numbering makes gap detection a single comparison. Scoping it to the
  subscription means no provider has to persist a counter, and a late event from an older subscription cannot reach
  the new one's listener. Stepping by explicit calls keeps the stub inside constitution I and makes the stream tests
  deterministic.
- **Alternatives.**
  - A global `seq` that 019's provider persists across restarts (option b) was not chosen by the operator.
  - An injectable scheduler, like the Mission Status fixture adapter, was rejected as unnecessary: nothing in this
    mission needs time.

## R6. Project kind and identity (SPEC-1-09, SPEC-2-04)

- **Decision.**
  - `project.kind` is a string enum with one value today, `spec-kit`. Adding a value is a schema change and, in 0.x,
    raises the minor (R2).
  - The version, the integration and a feature's title share one discriminated form:
    - `KnownString`: `{ state: 'known', value: string(1..128) }`
    - `UnknownValue`: `{ state: 'unknown', reason: 'no-marker' | 'unreadable' | 'not-recorded' }`
  - The reasons that apply to each field (data-model.md § Project):
    - `specKitVersion`: `no-marker` (the project has no version file), `unreadable` (the version file cannot be
      read);
    - `integration`: `not-recorded`, `unreadable`;
    - `title`: `not-recorded`, `unreadable`.

    The coherence check rejects a reason outside its field's set.
- **Rationale.**
  - 020 and #84 need one field to switch on. A later provider adds its kind under the version rules of R2.
  - The model never carries `spec-kitty`: spec-kitty has its own contract.
  - One shared `UnknownValue` keeps the Rust and TypeScript types small; the per-field reasons are a documented rule
    with a check.
- **Alternatives.** A free string was rejected, because it can't be switched on exhaustively. One `UnknownValue`
  component per field was rejected as three near-identical types.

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

- **Decision.** Two JSON texts are equivalent when they parse to equal `serde_json::Value` trees, compared with
  `Value ==`:
  - object member order is ignored, because `Value` equality on objects does not depend on order. The workspace
    enables serde_json's `preserve_order`, so a `Map` keeps insertion order; serialized text is therefore never
    compared;
  - arrays keep their order;
  - integers compare by value;
  - strings compare exactly, Unicode normalization included.

  No `null` appears in this contract, so there is no null-or-absent question (R9). The round trip is
  document → struct → `Value`, compared with the document's own `Value`.
- **Rationale.** This is the strictest comparison that ignores only what JSON itself leaves undefined.
- **Alternatives.** A byte or text comparison was rejected: key order and whitespace aren't contract.

## R9. Constructs the Rust side can express (FR-005)

- **Decision.** The construct check, `rust-safe` in R10, fails on:
  - `oneOf`/`anyOf` without a `discriminator` whose property is required and has a **string** `const` in each branch
    (a boolean or number `const` fails: ajv's `discriminator` and serde's internal tags accept string tags only);
    the plan-review probe behind this rule (PLAN-CONTRACT-1-001) checked ajv and serde on a boolean discriminator
    only; it did not check the tag literals openapi-typescript generates, which R19 covers;
  - an `integer` without both `minimum` and `maximum`;
  - a `type` array, or `nullable`/`null`, anywhere;
  - `additionalProperties` other than `false` on an object;
  - `allOf`, `not` or `if/then/else`;
  - `patternProperties`;
  - a `number` that is not an integer.

  Every object has `additionalProperties: false`. Optional means "may be absent", and never null.
- **Rust mapping.**
  - Each object becomes a struct with `#[serde(deny_unknown_fields, rename_all = "camelCase")]`.
  - A discriminated union becomes an enum with `#[serde(tag = "<prop>", rename_all = "kebab-case",
    rename_all_fields = "camelCase", deny_unknown_fields)]`: the tags are kebab-case on the wire
    (`document-present`, `feature-list`, `provider-restart`) and the variant fields camelCase (`unknownLines`,
    `runId`, `featureId`). `rename_all_fields` is available in the pinned serde 1.0.229.
  - Each variant is a newtype variant over a named struct (for example `Stage::Known(StageKnown)`), which carries its
    own `deny_unknown_fields, rename_all = "camelCase"`. A variant with no field wraps an empty struct. Named variant
    structs are what lets the wire test read each variant's field set (below).
  - An optional field becomes `Option<T>` with `skip_serializing_if = "Option::is_none"`.
  - An integer becomes `u32` or `u64`, as its range needs. **The structs check shape only.** serde does not check a
    range, and a validating conversion would be the custom code FR-005 excludes. ajv in the contract gate is the
    range oracle for every example and fixture, and 019's provider validates a document against the schema before
    it serves it (operator decision on PLAN-CONTRACT-1-008, option (a), relayed by orchestrator
    session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22).
- **One side only (FR-005a).** The Rust wire test derives each struct's field set from serde itself, not from a
  hand-written constant:
  - a capturing `Deserializer`, written in `tests/spec_kit_wire.rs`, records the `fields` list that serde's derive
    passes to `deserialize_struct` and then stops. It runs once per struct and once per variant struct, so the
    discriminator, which is not a variant-struct field, is excluded;
  - each set is compared with the `properties` keys of the matching component schema, or of the matching `oneOf`
    branch minus the discriminator property;
  - a field on one side only fails and names the struct, the schema and the field. A Rust-only `Option` field with
    `skip_serializing_if` round-trips unchanged, so only this comparison catches it.
- **Inputs of the Rust test.** It reads JSON only, never YAML and never a Spec Kit file:
  - `contracts/fixtures/spec-kit.openapi.json`: the dereferenced bundle that `generate.mjs` writes and `check.mjs`
    byte-checks. The split `schemas/*.yaml` sources are never read from Rust, as the Mission Status tests in the
    core crate read only `mission-status.openapi.json`;
  - `contracts/fixtures/spec-kit.examples.json` and `contracts/fixtures/spec-kit.fixtures.json`.
- **Zero floor.** `generate.mjs` writes a `count` into each of these files: the number of examples, of fixture
  documents (situations and replacements), and of component schemas and variants. The Rust test asserts, per class,
  that the number it round-tripped or compared equals that `count`, and that the `count` is at least 1. A moved or
  emptied input therefore fails, and never passes a loop that ran zero times. The fixtures class joins in phase 3,
  with the fixtures.
- **Red tests in `tests/spec_kit_wire.rs`:** the per-class floor helper fails on zero documents and on a count
  mismatch; the field-set comparison fails on a Rust-only field and on a schema-only field, each built from literal
  lists in the test.
- **Gate-proof plant.** A `rust` plant adds a Rust-only `pub plant_only_field: Option<u32>` with
  `skip_serializing_if` to one struct; the wire test must fail and name `plantOnlyField`.

## R10. Scripts and gate wiring (FR-007 to FR-009)

- **Decision.**
  - A new directory, `scripts/spec-kit-contract/`, holds:
    - `generate.mjs`. It writes:
      - the types;
      - the runtime constants;
      - `contracts/fixtures/spec-kit.openapi.json` (dereferenced bundle);
      - the examples, routes, fixtures and changes JSON, each with its `count`.
    - `check.mjs`. It:
      - regenerates in memory and byte-compares;
      - validates every example and model fixture with ajv, and the change script (client-port.md);
      - runs the construct check, the derivation check and the coherence check;
      - counts the documents it validates, and fails at 0.
    - `rust-safe.mjs`, `derivation.mjs`, `coherence.mjs`;
    - `no-copy.mjs`, `no-parse.mjs`;
    - a test file for each, with the red cases below, and `wiring.test.mjs` and `layout.test.mjs`.
  - Red cases, one failing test each:
    - `check.test.mjs`:
      - zero documents (prints `validated 0 documents` and exits non-zero);
      - an example missing a required field, with the file and the rule named;
      - a stale generated file;
      - a change script that names an unknown situation or replacement.
    - `rust-safe.test.mjs`, one schema per R9 construct:
      - `oneOf` without `discriminator`;
      - a discriminator property that is not required;
      - a boolean `const` discriminator;
      - an integer without `minimum`, and one without `maximum`;
      - a `type` array; `nullable`; `type: null`;
      - `additionalProperties: true`, absent, and a schema;
      - `allOf`; `not`; `if`/`then`/`else`; `patternProperties`;
      - a non-integer `number`.
    - `derivation.test.mjs`: the list in [contracts/stage-derivation.md](contracts/stage-derivation.md) § Red cases.
    - `coherence.test.mjs`, one mutation per rule of data-model.md § Coherence:
      - a summary title that differs from the detail;
      - `featureCount` off by one;
      - `documentCount` off by one;
      - `listDocuments` not equal to `documents`;
      - `taskCount` not equal to the `getTasks` recount;
      - a `no-marker` reason on `integration`;
      - rule 6, completeness: a listed feature with no `getTasks` read; a listed feature with no `getFeature` read; a
        listed document with no `getDocumentContent` read; a `getTasks` read for a feature id not in `listFeatures`;
        a `getDocumentContent` read for a path its feature does not list.
    - `coherence.test.mjs`, the change script's steps (data-model.md § Coherence, The change script's steps), each
      failure naming the step's `seq`:
      - a `changed` `tasks` step that replaces only `getTasks` (the view after it breaks rule 4);
      - a `changed` `documents` step that replaces `listDocuments` and `getFeature` but not `listFeatures` (rule 1);
      - a `changed` `feature-list` step that replaces only `listFeatures` (rule 2);
      - a `changed` `feature-list` step that adds a feature's `getFeature` and `listDocuments` but not its `getTasks`
        (rule 6);
      - a `changed` `documents` step that adds a document to `listDocuments` without its `getDocumentContent`
        (rule 6);
      - a replacement whose read the step's event does not cover (a `changed` `workflow-runs` step replacing
        `getTasks`);
      - a step whose replacements leave a `getFeature` document whose stage no longer derives from its evidence.
    - `no-copy.test.mjs` and `no-parse.test.mjs`: [contracts/no-copy.md](contracts/no-copy.md) § Tests and R13.
  - `package.json` chains the existing scripts:
    - `contract:generate` = existing `&& node scripts/spec-kit-contract/generate.mjs`
    - `contract:check` = existing `&& node scripts/spec-kit-contract/check.mjs && node scripts/spec-kit-contract/no-copy.mjs && node scripts/spec-kit-contract/no-parse.mjs`
    - `test:contract` adds `scripts/spec-kit-contract/*.test.mjs`.
  - CI's contract job already runs `pnpm contract:check && pnpm test:contract`, so `.github/workflows/ci.yml` does
    not change.
  - A wiring test asserts that `package.json`'s `contract:check` contains the three spec-kit commands. Dropping them
    is also caught outside this test: each spec-kit plant would then exit 0, and the contract proof leg fails.
  - Gate-proof plants appended to `gates/plants/contract/plant.json`. Each is an anchored `edits` overlay on a
    tracked file, and each stops inside `contract:check`, before `test:contract` runs:
    1. an example that violates the schema (phase 1);
    2. a construct the Rust side can't express: `type: [string, "null"]` (phase 1);
    3. a **stage flip**: one example feature's stage value changed so it disagrees with the table (phase 1);
    4. a **seeded copy**: an edit of `contracts/spec-kit/fixtures/PROVENANCE.md` that adds a paragraph of at least
       250 characters from a Studio `specs/` document. The pattern is `text copied from` (phase 3). The target is never
       a raw-tree file, because a plant entry naming that path would be a no-parse finding (R13). The name copy
       cannot be planted, since a plant cannot add a tracked path, so `no-copy.test.mjs` proves it on a scratch tree.

    No plant pattern occurs in the clean output (`scripts/gate-proof/lib.mjs` fails the leg if one does).
  - A `rust` plant (R9) and a `mission-shell` plant (plan, phase 4) prove the other two sides run in CI.
- **Layout test.** `layout.test.mjs` asserts two things:
  - no value of `scripts/contract/common.mjs`'s `LAYOUT` and no entry of `UPSTREAM_PATHS` lies under
    `contracts/spec-kit/`. The comparison uses the trailing `/`, because `contracts/spec-kit` is a string prefix of
    `contracts/spec-kitty`;
  - the vendored scripts never name `contracts/spec-kit/`.

  `LAYOUT` also names `packages/mission-ui` and `scripts/contract` paths, so the test does not claim that every
  `LAYOUT` path is under `contracts/spec-kitty/`.
- **Shared `typesDir`.** The generated `spec-kit.types.generated.ts` lands in `packages/mission-ui/src/contract/`,
  which is `LAYOUT.typesDir`. The only use of `typesDir` in `scripts/contract/` is the `git status` listing that
  `update.mjs` prints after an update. That listing shows the Spec Kit file only when it has uncommitted changes. No
  vendored check reads it. This overlap is accepted and recorded here; `common.mjs` stays untouched.
- **Rationale.**
  - A separate directory keeps every file of 008's rewrite of `scripts/contract/` untouched (FR-008), and the
    vendored pin, drift and verify-remote code never learns the path `contracts/spec-kit/`.
- **Alternatives.**
  - Extending `scripts/contract/check.mjs` directly was rejected: it is in 008's rewrite set, and it would tie the
    Studio schema to the pin's code path.
  - A new CI job was rejected: it would change `ci.yml`, which both 008 and 009 change.

## R11. Fixture corpus and pinned Spec Kit (FR-015 to FR-019, SPEC-2-05)

- **Decision.**
  - The pinned version is Spec Kit **1.4.8**, the one this repository is developed with
    (`.specify/init-options.json`). The source commit is the one in `tooling/speckit/COMMIT`.
  - Generation runs in a scratch directory outside the repository, with the 1.4.8 command line:

    ```sh
    specify init <name> --integration generic --integration-options="--commands-dir .agent-commands" --script sh --non-interactive --ignore-agent-tools
    ```

    - 1.4.8 has no `--ai`, `--ai-commands-dir` or `--no-git` option. This form was checked in a scratch directory:
      it succeeds and writes only `.agent-commands/` and `.specify/`, with no `.git/` and no `.claude/`.
    - PROVENANCE.md records the exact command and its exit status for each situation.
    - The generic integration writes no `.claude/`, `.github/` or other agent-discovery directory. A nested
      `.claude/` would be picked up as skills or settings by tools working in this repository.
  - An AI coding agent runs the stock commands from `.agent-commands/` against fixed arguments. The provenance record
    names that agent by product and version, not by person or profile.
  - The situations, one raw tree each, cover US3 scenario 5:

    | Situation | Content |
    |---|---|
    | `empty-project` | a project with no features |
    | `spec-only` | a feature with only a spec |
    | `tasks-in-progress` | a feature with spec, plan and tasks, some tasks checked, and a tasked feature with none checked (the change script's base) |
    | `with-checklists` | a feature with checklists |
    | `with-workflow-run` | a project with a recorded workflow run |
    | `unknown-content` | a document and a task line the model reports as unknown |

  - **Per-situation generation** (analysis U9 and C12; operator decision relayed by orchestrator
    session_01PdRUzLLMTUsYhrGHpfXHck, tasks approval: "C12/U9 fixed first in phase 3"). Each tree starts with the
    1.4.8 command line above, `<name>` being the situation. The commands after it run in the order given, with
    exactly these arguments; a slash command runs the stock prompt of the same name in `.agent-commands/`, and
    `/speckit.tasks` takes no argument. No other command runs, and no hand edit other than those listed is made.

    | Situation | Commands after `specify init`, in order, with their fixed arguments | Feature directories | Hand edits |
    |---|---|---|---|
    | `empty-project` | none | none | none |
    | `spec-only` | `/speckit.specify Let members of a community garden book a weekly watering slot and see who waters on which day` | `specs/001-watering-rota` | none |
    | `tasks-in-progress` | `/speckit.specify Compress and rotate the log files of one application server every night, keeping fourteen days`; `/speckit.plan Bash with gzip, run nightly by cron on one Debian server; no other dependencies`; `/speckit.tasks`; `/speckit.specify Email the operator a weekly summary of the backup jobs that failed`; `/speckit.plan Python 3.12 standard library only; reads the backup tool's JSON log; sends mail through the local SMTP relay`; `/speckit.tasks` | `specs/001-log-rotation` (some tasks checked), `specs/002-backup-report` (F of the change script) | E1, E2 |
    | `with-checklists` | `/speckit.specify Let library members renew the books they have on loan from the library website`; `/speckit.plan An addition to the library's existing Django 5 site, with server-rendered pages and PostgreSQL`; `/speckit.checklist accessibility` | `specs/001-loan-renewals` | none |
    | `with-workflow-run` | `specify workflow run speckit --input "spec=Keep a shared rota of household chores"` (the stock `speckit` workflow) | none | none |
    | `unknown-content` | `/speckit.specify Track the sourdough starters a small bakery keeps and when each was last fed`; `/speckit.plan A single-page web app that keeps its data in the browser's IndexedDB; no server`; `/speckit.tasks` | `specs/001-starter-log` | E3, E4, E5 |

    The slash commands pick the short name of each feature directory; the table fixes the one expected, and
    PROVENANCE.md records the one produced. The hand edits, each one only where stock output cannot produce the
    situation (FR-015):

    - **E1** (`tasks-in-progress`, checked tasks): in `specs/001-log-rotation/tasks.md`, the first three task lines
      (`T001` to `T003`) change from `- [ ]` to `- [x]`.
    - **E2** (`tasks-in-progress`, the change script's base): `specs/002-backup-report/research.md`, written by
      `/speckit.plan`, is deleted, because step 3 of the change script adds a `research.md` to F. Its replacement
      document, `getDocumentContent` of that path, carries the deleted file's text, so the view after step 3 mirrors
      the tree as `/speckit.plan` left it.
    - **E3** (`unknown-content`, an unknown task line): in `specs/001-starter-log/tasks.md`, the checkbox of one task
      line changes from `- [ ]` to `- [~]`, a marker the stock template does not define. The model reports that line
      as an unknown task line.
    - **E4** (`unknown-content`, an unknown document): a one-line text file, `specs/001-starter-log/handover.txt`, is
      added. The model lists it with the kind `unknown` and reports it as an unknown file.
    - **E5** (`unknown-content`, a document over `DOCUMENT_TEXT_CAP`; analysis C12): `specs/001-starter-log/research.md`
      grows past 262144 bytes, because no stock command writes a file that large. The edit appends a heading and
      6000 generated table rows with exactly these two commands, run from the tree's root:

      ```sh
      printf '\n## Appendix: feeding log\n\n| Row | Entry | Status |\n|---|---|---|\n' >> specs/001-starter-log/research.md
      for i in $(seq 1 6000); do printf '| F%04d | feeding log row %04d | pending review |\n' "$i" "$i"; done >> specs/001-starter-log/research.md
      ```

      This raw file is the one behind the truncated fixture: the model's `getDocumentContent` of
      `specs/001-starter-log/research.md` in `unknown-content` has `truncated: true`, its first 262144 bytes as
      `text`, and the raw file's size as `size`.

    **How the `with-workflow-run` run is produced.** `specify workflow run` of the stock `speckit` workflow records a
    run under `.specify/workflows/runs/<run id>/` (`inputs.json`, `log.jsonl`, `state.json`, `workflow.yml`). Its
    first step dispatches `speckit.specify` to the integration's CLI, and the `generic` integration has none, so the
    command exits 1 and the run ends `failed` at that step. That failed run is the recorded run: stock output, with
    no hand edit. Its `state.json` holds the absolute path of the scratch directory, which the redaction step
    rewrites.

    **The change script's new feature G** (step 4, a spec-only feature) mirrors no raw tree of its own. It is the
    directory the next `/speckit.specify` in `tasks-in-progress` would create, `specs/003-pantry-stock`, at the
    moment that command has written the stock spec template to its `spec.md` and nothing else (its step 3). Its
    `getDocumentContent` text is therefore the tree's own `.specify/templates/spec-template.md`.
  - Raw trees live in `contracts/spec-kit/fixtures/raw/<situation>/`.
  - Hand-authored contract-shaped documents live in `contracts/spec-kit/fixtures/model/<situation>/*.yaml`. The
    change script's replacement documents live in `contracts/spec-kit/fixtures/model/<base situation>/steps/`.
    - Each situation is a complete view (data-model.md § Coherence, rule 6): for each listed feature a `getFeature`,
      `listDocuments` and `getTasks` document (`absent` when it has no tasks document), and a `getDocumentContent`
      document for each listed document.
    - `generate.mjs` writes all of them as `contracts/fixtures/spec-kit.fixtures.json`:
      `{ count, situations: { <name>: [{ op, params, document }] }, replacements: { <id>: { op, params, document } } }`.
    - It is byte-checked like the other generated files.
  - **What lands from a raw tree.** The agent run can leave local state that the root `.gitignore` does not cover
    under a nested path. For example, `raw/<situation>/.claude/settings.local.json` and
    `raw/<situation>/.specify/.workflow-install.lock` are not ignored there.
    - The scrub step removes every such file before the commit.
    - `no-parse.mjs` lists the tracked paths under each raw tree. It compares their top-level entries, and the
      entries directly under `.specify/`, with a closed allow-list. This is a path listing only; no file is read.
    - The allow-list is the set the 1.4.8 tree and the stock commands produce: `.agent-commands/`, `.specify/` and
      the feature directory. The scrub step and PROVENANCE.md record the exact entries.
    - Any other entry fails. That includes `.claude/`, `.codex/`, `.env*` and a lock file.
  - **The nested `.specify/.gitignore`.** The 1.4.8 tree ships `.specify/.gitignore` (`feature.json`,
    `integrations/packages/`). It is committed as generated, because it is stock output. Its rules then apply inside
    that raw tree. PROVENANCE.md lists the files those rules leave untracked, so the committed tree is known to
    differ from the generated one by exactly that list.
  - The record is `contracts/spec-kit/fixtures/PROVENANCE.md`:
    - version and source commit;
    - integration and agent;
    - each command with its arguments and exit status;
    - each hand edit, with file and change (E1 to E5 above);
    - how the `with-workflow-run` run was produced (above), with the command's exit status and the run's id;
    - the model-to-raw mapping table, the replacement documents included;
    - the top-level entries of each raw tree, and the files left untracked by the nested `.gitignore`;
    - the measured size of each raw tree and the total (one empty 1.4.8 tree is about 356 KiB and 30 files, so the
      six trees exceed 2 MiB before feature documents);
    - date and scrub step;
    - a pointer to the Spec Kit section of `NOTICE`.
  - **Third-party notice.** The raw trees commit Spec Kit's installed `.specify/` and `.agent-commands/` files
    verbatim, six times, and those files carry no licence text of their own. `NOTICE` gains a Spec Kit section:
    - the upstream, `github/spec-kit`;
    - the version 1.4.8 and the commit from `tooling/speckit/COMMIT`;
    - the paths `contracts/spec-kit/fixtures/raw/*/.specify/` and `.../.agent-commands/`;
    - the licence text, read from the pinned source commit, not written from memory.
  - `tooling/speckit/bin/redact-sandbox-paths.sh` runs over the raw trees before they are committed.
  - SC-005 is a **manual** check: a maintainer regenerates by following the record, and the reviewer compares the
    situations. A command line can't do it, because an agent runs the slash commands. The phase review checklist
    names it.
- **Rationale.** Generating outside Studio's tree and committing the scrubbed result keeps the run's sandbox paths
  out of git. The generic integration avoids nested agent directories. The top-level allow-list turns "no agent
  state is committed" into a check that can fail.
- **Alternatives.** The `claude` integration was rejected because of the nested `.claude/` it writes. Ignoring raw
  trees' agent state with new root `.gitignore` rules was rejected: an ignore hides a file silently, while the
  allow-list fails.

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

- **Decision.** `scripts/spec-kit-contract/no-parse.mjs` does two things.
  1. **References.** It lists tracked files (`git ls-files`) outside `contracts/spec-kit/fixtures/raw/`, which it
     never opens, searches them as text for the path fragment
     `spec-kit/fixtures/raw`, and fails on any file outside a closed allow-list:
     - `scripts/spec-kit-contract/no-copy.mjs` and its test;
     - `scripts/spec-kit-contract/no-parse.mjs` and its test;
     - `contracts/spec-kit/fixtures/PROVENANCE.md`;
     - `contracts/spec-kit/README.md`;
     - `NOTICE` (the Spec Kit section names the raw-tree paths);
     - files under `specs/018-spec-kit-read-model/`;
     - `eslint.config.mjs`, as an ignore entry (R14).

     Gate-proof plant entries never name a raw-tree path: the seeded-copy plant targets `PROVENANCE.md` (R10).
     `README.md` and `docs/ci.md` refer to `contracts/spec-kit/fixtures/` without the raw-tree fragment.
  2. **Raw-tree entries.** It checks the top-level entries of each raw tree against the allow-list of R11, from the
     path listing alone.

  The hygiene gate scans every tracked file without naming the path, so it needs no entry. A seeded reference, and
  a raw tree with a `.claude/` entry, each make the test fail.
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
  2. an extra `kind` in the `ChangeEvent` discriminator of the generated bundle.

  Each must fail and name what is missing. The tasks carry SC-003 as "2 of 2 seeded mutations are caught".
- **Note.** The spec's SC-003 now reads "2 of 2 seeded mutations" (operator decision after analysis 1).

## R16. Paths shared with other missions, and names from 005

**Mission 008 (PR #72), contract scripts:**

- `package.json`: three script lines; 008 does not list it;
- `gates/plants/contract/plant.json`: append only; 008 edits it;
- `scripts/check-hygiene.mjs`: not touched by 018; 008 and 009 both touch it;
- `docs/ci.md`: the `contract` gate row and the performance table rows; 008 may change the same rows.

018 adds no file under `scripts/contract/`, and does not change `contracts/spec-kitty/` or `PIN.json`.

**Mission 009 (PR #68), mission-shell follow-ups:**

- `packages/mission-shell/src/index.ts`: one export line;
- `packages/mission-shell/src/testing.ts`: one export line;
- `packages/mission-shell/src/contract/`: two new files;
- `packages/mission-shell/README.md`: the Entries table;
- `packages/mission-shell/test/port-coverage.test.ts`: the two entry key lists;
- `gates/plants/mission-shell/plant.json`: one appended plant;
- `packages/mission-ui/src/contract/`: new generated file `spec-kit.types.generated.ts`; 009 changes other files of
  mission-ui.

018 does not touch `shell.ts`, `ui/options.ts`, `ui/mount.ts`, `controller/*`, `core/host.ts` or `intents/table.ts`.

**Mission 005 (PR #95), Rust names:**

- Structs go in `crates/studio-core/src/spec_kit.rs`, module `spec_kit`, re-exported from `lib.rs` with one
  `pub mod spec_kit;` line.
- The test is `crates/studio-core/tests/spec_kit_wire.rs`.
- The `rust` plant in `gates/plants/rust/plant.json` targets `crates/studio-core/src/spec_kit.rs`; 005's rename has
  already moved the existing rust plants' targets to `crates/studio-core/`.
- The crate is `studio-core`, library path `studio_core`: 005 is on main, and the branch merged main (ab9a9b1)
  before phase 1.
- No new crate. No `X-Studio-*` header or `STUDIO_*` variable is added.
- Mission 006 changes other modules of the same crate (`sse`, `routes`, `forward`); 018 touches none of them.

**Order.** 014, then 008 and 009, then 005, all on main before 018's implementation. Met: all are on main, and
the branch merged main at ab9a9b1.

## R17. Data-driven gate and the Spec Kit port (FR-013)

Operator decision on PLAN-FRONTEND-1-004, option (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-22. Operator clarification of fork F6, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22:
"a, confirmed. Schema-derived lists are generated. The port's own lists stay hand-written in the allow-listed
src/contract/spec-kit-port.ts, as the independent side of the FR-011 coverage test."

- **Rule.** Two kinds of Spec Kit runtime list exist, and each has one home:
  - **Schema-derived lists are generated.** Every runtime value list whose source is the schema (the supported
    `schemaVersion` and the schema's value lists the port uses) is written by `generate.mjs` into
    `packages/mission-shell/src/contract/spec-kit.generated.ts` and byte-checked. None of them is written by hand.
  - **The port's own lists are hand-written.** The lists the port declares (named below) are written by hand in
    `packages/mission-shell/src/contract/spec-kit-port.ts`, which `ALLOW_LIST` covers. They are the independent side
    of the FR-011 coverage test, whose other side is generated from the schema. None of them is generated.
  - No Spec Kit vocabulary list lives anywhere else.
- **Decision.**
  - `packages/mission-shell/src/client/spec-kit/` holds no Spec Kit vocabulary literal. It compares against named
    constants from `packages/mission-shell/src/contract/`, a path that `ALLOW_LIST` of
    `eslint.data-driven.config.mjs` already covers. That config and its self-test do not change.
  - The constants derived from the schema are generated into `src/contract/spec-kit.generated.ts` by `generate.mjs`
    and byte-checked: the supported `schemaVersion`, and the schema's value lists the port uses.
  - The port's own lists (`SPEC_KIT_CLIENT_OPERATIONS`, `SPEC_KIT_CHANGE_KINDS` with `failed`,
    `SPEC_KIT_RESOURCE_TYPES`, `SPEC_KIT_FAILURE_KINDS`, `SPEC_KIT_READ_OPS`, `SPEC_KIT_NOT_FOUND_OPS`) are written by
    hand in `src/contract/spec-kit-port.ts`. Generating them would make FR-011's coverage test compare the schema with
    itself, so it could never fail.
  - `pnpm lint:data-driven` runs in the quickstart and in the phase-4 checks.
- **Rationale.** The gate guards vocabulary in screen and shell sources. Keeping it unchanged, and keeping vocabulary
  in the path it already allows, needs no recorded exception.
- **Alternatives.** An `ALLOW_LIST` entry for `**/src/client/spec-kit/**` (option b) was not chosen by the operator.

## R18. C-009 and Spec Kit's upstream term

Found during phase 1: `scripts/terminology.mjs` (rule C-009) forbids the whole word "feature" (case-insensitive) in
`packages/*/src`, in `.rs` files under `crates/*/src` and `crates/*/tests`, and in the mission quickstart. The contract
uses Spec Kit's own term at the boundary (`FeatureSummary`, `featureId`, `listFeatures`, the resource types `feature`
and `feature-list`), so the two generated phase-1 files gave 44 findings, and "the real tree has no finding" in
`scripts/terminology.test.mjs` failed. Phases 2 and 4 would add more. Operator decision, option A, typed in session
session_01PdRUzGZ2MN9Y3wkMF2MBmg.

- **Decision.** A narrow C-009 exception that lists the exact paths of the Spec Kit read-model sources 018 creates in
  the rule's scanned scope. Findings in a listed path are not reported. The list is an exported constant of
  `scripts/terminology.mjs` (`SPEC_KIT_UPSTREAM_TERM_PATHS`) with a comment citing this entry. Every entry is a file,
  except the one directory below, which 018 owns and which holds Spec Kit code only. No glob is widened:
  - `packages/mission-ui/src/contract/spec-kit.types.generated.ts` (phase 1);
  - `packages/mission-shell/src/contract/spec-kit.generated.ts` (phase 1);
  - `packages/mission-shell/src/contract/spec-kit-port.ts` (phase 4);
  - `packages/mission-shell/src/client/spec-kit/` (directory, phase 4);
  - `crates/studio-core/src/spec_kit.rs` (phase 2);
  - `crates/studio-core/tests/spec_kit_wire.rs` (phase 2).
- **Scope.** The rule scans no file under `packages/*/test/`, so the phase-4 tests in
  `packages/mission-shell/test/logic/spec-kit/` need no entry and get none. The rule never scans `contracts/` or
  `scripts/`. The one-line edits to `packages/mission-shell/src/index.ts`, `packages/mission-shell/src/testing.ts` and
  `crates/studio-core/src/lib.rs` are not listed and must stay clean. The exception covers no UI component and no
  story: the UI still says "mission".
- **Rationale.**
  - Spec Kit names its units features. The contract mirrors Spec Kit's upstream vocabulary at the boundary, and
    renaming it would make the read model diverge from upstream.
  - Renaming to "mission" would collide with 008's Mission Status vocabulary (`MissionStatusClient` and its types),
    which is a different model.
  - Avoiding the word only in identifiers does not work: wire literals such as the resource types `feature` and
    `feature-list` are values the contract fixes, and they appear in the generated files and in the Rust structs that
    serialize them.
- **Alternatives rejected.**
  - **B, rename** the contract's terms to "mission" or another word: diverges from upstream and collides with 008.
  - **C, identifier-only avoidance** (rename identifiers, keep wire values): fails on the wire literals and on the
    generated doc comments, so findings remain.
  - A glob such as `**/spec-kit*` or a per-package exception: wider than the operator allowed.
- **Enforcement.** `scripts/terminology.test.mjs` asserts the exact list, that each listed path is exempt, that an
  unlisted sibling (for example `packages/mission-shell/src/contract/other.ts`) holding the word still fails, and that
  the real tree has no finding (tasks.md T015a).
- **Exception record** (constitution § Governance: scope, rationale and sunset criteria, with operator approval; the
  pull request description repeats this block):
  - **Scope.** Rule C-009 of `scripts/terminology.mjs` only, and only the word "feature". It is exempt in the six
    entries of `SPEC_KIT_UPSTREAM_TERM_PATHS` listed under Decision, and nowhere else. No glob is widened, no UI
    component or story is covered, and the three one-line edits (`crates/studio-core/src/lib.rs`,
    `packages/mission-shell/src/index.ts`, `packages/mission-shell/src/testing.ts`) stay under the rule.
  - **Rationale.** "Feature" is Spec Kit's upstream name for its unit, and the contract mirrors it at the boundary,
    wire literals included. Renaming diverges from upstream and collides with 008's Mission Status vocabulary, and
    identifier-only avoidance leaves the wire literals (see Rationale and Alternatives rejected above).
  - **Sunset.** The exception, the constant and its test cases are removed when any of these happens:
    1. C-009 is retired, or rewritten to allow named upstream vocabularies generally;
    2. Spec Kit renames "feature" upstream: the contract follows the rename, and the list shrinks to the paths that
       still hold the old term (none, once the contract and the generated files follow);
    3. a Studio-side mapping layer replaces Spec Kit's term at the boundary, so no listed path holds it.
  - **Review.** The exception is reviewed again at mission 019's design. The 019 reader adds files: each new path
    needs its own operator decision recorded the same way, never a silent extension of the list.
  - **Approval.** The operator chose option A in session. The operator's id was recorded in `approvals.md` by
    `tooling/speckit/bin/record-gate.sh` at the re-approval gate (the `c009-exception` row, approvals.md:L13); this
    entry records no operator id itself.

## R19. Generated union tags equal the wire `const`

Found at the start of phase 4: `packages/mission-ui/src/contract/spec-kit.types.generated.ts`, which
`scripts/spec-kit-contract/generate.mjs` writes with openapi-typescript 7.13.0, gives each union branch's tag the
branch's schema name as its literal, not the branch's `const`. For example, it writes
`ChangeEventChanged.kind: "ChangeEventChanged"`, where the schema has `const: changed`. openapi-typescript does this
when a discriminator has no `mapping`. It happens in all 8 unions, at 25 branches: 23 of them have the comment
"discriminator enum property added by openapi-typescript", and the two `DocumentContent` branches have "enum property
replaced by openapi-typescript". The bundle, ajv and the Rust structs all use the `const`s, so only the TypeScript
types disagree with the wire. The phase-4 port derives its union types from them (contracts/client-port.md § Port).
The plan-review probe for PLAN-CONTRACT-1-001 (R9) checked only a boolean discriminator, in ajv and serde. Operator
decision, option A, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.

- **Decision.** Before `generate.mjs` calls `openapiTS`, it gives each discriminator in an in-memory copy of the input
  a `mapping` built from each branch's `const`. The types are then regenerated. The schema YAML, the bundle
  `contracts/fixtures/spec-kit.openapi.json`, the ajv options and the Rust code do not change.
- **Enforcement.** `scripts/spec-kit-contract/discriminator.test.mjs` asserts that every generated discriminator
  literal equals its branch's `const`, in both the in-memory output and the committed file. It has a floor of 8
  unions and 25 branches, and a negative case (tasks.md T038a).
- **Rationale.** The contract's TypeScript types must say what the wire says (FR-007). Keeping the mapping in memory
  leaves the contract sources, and everything already checked against them, as they are.
