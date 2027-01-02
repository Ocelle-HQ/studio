# Feature Specification: Spec Kit read model, contract and client port

**Feature Branch**: `claude/w2-design-speckit-018`

**Created**: 2026-12-21

**Status**: Draft

**Input**: Triage 018 (`triage/018-spec-kit-model-reader-detection.md`, approved), issue #33, part of epic #32. The
operator's answers were relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck:

- principle II is amended first, in a separate lane (triage 021, #99);
- 018 starts design now.

Mission 018 covers #33 alone. #34 (reader and watcher, mission 019) and #35 (project-kind detection, mission 020) are
reserved and out of scope.

## Context

Studio shows a spec-kitty project through the Mission Status contract, which is vendored from upstream and pinned. A
GitHub Spec Kit project has no status service and no published contract. Studio therefore needs a read model of its
own: a contract between a future reader (019) and the screens (#36–#39). It plays the role the Mission Status contract
plays for spec-kitty.

This mission defines that model, a shell client port for it, a stub that serves it, and the base fixtures it is
checked against. Under constitution III it also adds the Rust side of the same contract: serialization-only Rust
structs in the existing core crate, with a wire-format round-trip test against the same examples and fixtures. That
Rust side has no reader and no file access. No code in this mission reads Spec Kit files. Amended principle II
lets only the Spec Kit reader adapter read a project's Spec Kit files, and its read rules bind the product hosts and
their adapters; that reader is mission 019's. Principle III holds for this mission without an exception (operator
answer relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One versioned Spec Kit read model, gated like every contract (Priority: P1)

A contributor working on the reader (019) or on a screen (#36–#39) opens one versioned schema. It defines everything
Studio can show about a Spec Kit project:

- the project;
- the feature list;
- feature detail;
- document listing and content;
- tasks;
- workflow runs;
- a change stream.

The contract gates validate it on every change, so neither side can drift from it.

**Why this priority**: Everything downstream (reader, detection, screens, fixtures) is typed from this model. Without
it, none of the other Spec Kit issues can start.

**Independent Test**: Run the contract gates on a clean checkout and see them pass. Then break the schema in a
scratch copy, or make an example violate it, and see the gate fail with the file and the rule named.

**Acceptance Scenarios**:

1. **Given** a clean checkout, **When** the contract gates run, **Then** they validate the Spec Kit schema and every
   Spec Kit example and fixture against it, and they pass.
2. **Given** an example document that violates the schema (a missing required field, an unknown stage value without
   the unknown form, a wrong type), **When** the gates run, **Then** they fail, naming the file and the violated rule.
3. **Given** the Spec Kit schema, **When** the upstream pin, drift or remote-verification checks for the vendored
   spec-kitty contract run, **Then** those checks neither read nor report the Spec Kit schema, and the Spec Kit check
   runs as its own gate.
4. **Given** the Spec Kit check is not run, or finds nothing to check, **When** CI evaluates the gate, **Then** the
   gate fails. Running zero checks never counts as a pass.
5. **Given** a feature detail in the model, **When** a consumer reads its stage, **Then** the stage comes with the
   list of evidence it was derived from. Each evidence item names its kind and its source, for example "`plan.md`
   present" or "12 of 30 tasks checked".
6. **Given** the contract's documented stage-derivation table, **When** the tests run, **Then** each feature's stage
   and evidence in every example and fixture agree with the table, and a feature whose stage disagrees makes a test
   fail, naming the file and the feature.
7. **Given** every Spec Kit example and fixture, **When** the Rust wire-format test runs, **Then** each document
   deserializes into the Rust structs and serializes back to equivalent JSON. A field present on one side only makes
   the test or the contract gate fail.

---

### User Story 2 - A client port and a stub that serves every resource (Priority: P2)

A screen developer builds and tests a Spec Kit screen in Storybook and in unit tests through a client port in the
mission shell, with no reader and no host. A stub adapter serves every resource of the model from fixtures and plays
a scripted change sequence.

**Why this priority**: The screens (#36–#39) start on the stub before the reader exists. The port is also where the
shell meets the hosts later, so its shape has to be decided once.

**Independent Test**: Mount the stub in a test, request every resource, and check each response against the schema.
Then subscribe to the change stream and see the scripted sequence arrive in order. Configure the stub for each failure
kind and for a pending request, and see the port return each one. Separately, add a resource to the
schema in a scratch copy and see the port-coverage test fail.

**Acceptance Scenarios**:

1. **Given** the stub adapter over the base fixtures, **When** a consumer requests each resource the schema defines,
   **Then** every response validates against the schema, and no resource is missing.
2. **Given** the stub, **When** a consumer subscribes to the change stream, **Then** it receives the scripted change
   sequence:
   - in a fixed order;
   - with monotonically increasing sequence numbers;
   - each event valid against the schema;
   - and, after each event, resource reads that reflect it.
3. **Given** the schema gains a resource or a change-event kind that the port does not expose, **When** the tests
   run, **Then** a test fails and names the missing resource.
4. **Given** the port, **When** the no-I/O gate runs over the mission-shell package, **Then** it passes. The port and
   the stub perform no fetch, socket, file, timer-polling or storage I/O.
5. **Given** the choice between a separate Spec Kit client port and a provider-neutral subset of the existing Mission
   Status client port, **When** the plan is approved, **Then** an architectural decision record states the choice, the
   alternatives and the consequences for the existing port and its consumers.
6. **Given** the stub configured to fail a request, **When** a consumer requests a resource, **Then** the port returns
   the configured failure result, valid against the port's failure shape, for each of these cases:
   - **not found**: an unknown feature identifier or document path;
   - **unavailable**: the provider cannot serve the resource;
   - **malformed**: the data does not validate against the schema;
   - **unsupported version**: the document carries an unsupported major schema version. The port reports it and
     does not return the document's data.
7. **Given** the stub configured to hold a request pending, **When** a consumer requests a resource, **Then** the
   request stays pending until the test releases it, so a consumer can show a loading state without a timer.
8. **Given** the stub configured to break the change stream, **When** a consumer is subscribed, **Then** the consumer
   receives a failure result on the stream rather than silence.

---

### User Story 3 - Base fixtures that look like a customer's repository (Priority: P3)

A maintainer regenerates the base fixture corpus from a real `specify init` at a pinned Spec Kit version, followed by
the stock commands. A few recorded hand edits add what stock commands cannot produce, such as checked tasks or an
unknown task line. The output is scrubbed and stored with a record of where it came from. The contract-shaped JSON
the stub serves is authored by hand to mirror those trees, and the record maps each JSON file to its tree. The
fixtures look like a customer's repository, not like Studio's own.

**Why this priority**: The stub (P2) and the future reader (019) both need realistic inputs. Without a pinned,
recorded source, the fixtures drift silently and nobody can reproduce them.

**Independent Test**: Read the provenance record and confirm that it names the pinned version, the source commit,
the agent, the command sequence with its arguments, every hand edit and the JSON-to-tree mapping. Run the hygiene
gate over the corpus and see it pass. Run the no-copy check over the corpus and see it pass; then copy one of
Studio's own feature directories into a scratch copy of the corpus and see the check fail, naming the copied file.

**Acceptance Scenarios**:

1. **Given** the fixture corpus, **When** a maintainer reads its provenance record, **Then** the record names:
   - the Spec Kit version and source commit used;
   - the integration chosen at init, and the agent that ran the slash commands;
   - the ordered list of commands run, each with its arguments (for example the feature description given);
   - every hand edit made after generation, with its file and what it changed (for example tasks checked, an unknown
     task line added);
   - for each contract-shaped JSON fixture, the raw tree and files it mirrors, and that it was authored by hand;
   - the date of generation;
   - the scrub step applied.
2. **Given** the corpus, **When** the hygiene gate runs, **Then** it passes: no absolute home, user or temporary
   paths, no OS usernames, no tokens.
3. **Given** the corpus, **When** the no-copy check compares it, as plain text, with this repository's own
   `specs/`, `ops/` and `triage/` trees, **Then** it finds no feature directory, feature name or document body
   copied from them and passes. **Given** a corpus with such a copy, **Then** the check fails, naming the copied
   file and its source.
4. **Given** the raw generated project trees, **When** any code or tooling in this mission runs, including the
   gates, the tests and any generation-time script, **Then** nothing parses them or reads them as Spec Kit content;
   only the hygiene gate and the no-copy check scan them, as plain text. No script converts them to JSON. They are stored as input
   for 019's reader tests. The stub serves only the hand-authored contract-shaped JSON, and the contract gate
   validates that JSON against the schema.
5. **Given** the corpus, **When** it is inspected, **Then** it covers at least these situations:
   - a project with no features;
   - a feature with only a spec;
   - a feature with spec, plan and tasks, some tasks checked;
   - a feature with checklists;
   - a project with a recorded workflow run;
   - at least one document or task line the model must report as unknown.

---

### Edge Cases

- **Unknown content.** A document, section or task line has a form the model does not recognize. It is reported
  through the model's unknown form, carrying its location and raw kind, and is never dropped. A feature that holds
  unknown content lists it in its stage evidence as an item of kind "unknown content", pointing at that location, so
  a consumer sees the uncertainty instead of an absence. The derivation table states how such an item affects the
  stage, and the fixture with an unknown task line shows it.
- **No evidence for a stage.** No evidence supports any stage. The stage value is `unknown` with an empty evidence
  list. The model never emits a known stage without at least one evidence item.
- **Spec Kit version not known.** The project resource carries the version as an explicit unknown, not as an empty
  string or an omitted field.
- **Large documents.** Document content beyond a stated size is returned truncated, with an explicit truncation
  marker and the original size, never cut silently.
- **Change stream gaps.** A consumer misses sequence numbers. The model defines a reset event that tells it to
  re-read, so a gap is never papered over.
- **Schema version mismatch.** A consumer receives a document with an unsupported major version. The version field
  lets it detect that and report it, rather than misread the data. The port returns it as the "unsupported version"
  failure (User Story 2, scenario 6).
- **Provider failures.** A requested feature or document does not exist, the provider cannot serve a resource, the
  data is malformed, or the change stream breaks. The port returns a typed failure result for each, never an empty
  success, so a screen can show its error state.
- **Project kind.** The project resource carries a kind and a version that 020 and #84 build on. This mission defines
  the field and does no detection.

## Requirements *(mandatory)*

### Functional Requirements

**Schema**

- **FR-001**: The repository MUST contain a versioned Spec Kit read-model schema under `contracts/spec-kit/`, owned
  by Studio. It is neither vendored nor pinned to an upstream contract. Every document it defines carries its schema
  version.
- **FR-002**: The schema MUST define these resources:
  - **project**: the kind; the Spec Kit version or an explicit unknown; whether a constitution is present; the
    feature directory; and the integration, or an explicit unknown.
  - **feature list**.
  - **feature detail**.
  - **document listing** and **document content**.
  - **tasks**, grouped as the source groups them, each with its checked state.
  - **workflow runs**.
  - a **change stream** with sequence numbers and a reset event.
- **FR-003**: Each feature MUST carry a derived stage, taken from a closed set that includes `unknown`. Each derived
  stage MUST carry a non-empty list of evidence items, each with a kind and a source reference. The exception is
  `unknown`, whose list may be empty. The evidence kinds MUST include one for unknown content.
- **FR-003a**: The rules that map evidence to a stage are normative contract content, owned by this mission and
  binding on 019's reader. The contract MUST document them as a derivation table, and a test MUST fail when a feature
  in any example or fixture carries a stage or evidence that disagrees with the table. Changing the table is a
  contract change under constitution III.
- **FR-004**: Unknown files, sections and task formats MUST be representable as values that carry their location and
  raw kind. The schema MUST NOT allow a consumer to tell "absent" from "unknown" only by a missing field.
- **FR-005**: The schema MUST use only constructs that the Rust structs of FR-005a can express without custom
  code:
  - every union has an explicit discriminator field;
  - every integer has a stated range;
  - no field accepts more than one primitive type;
  - optional and nullable are not mixed on the same field.

  A check MUST fail when a construct outside this set is added.
- **FR-005a**: The existing core crate (`kitty-core` on main, renamed `studio-core` by mission 005) MUST gain
  serialization-only Rust structs for every document the schema defines. They read no files, hold no reader and add
  no crate. A wire-format round-trip test MUST deserialize every Spec Kit example and fixture into them and serialize
  it back to equivalent JSON, and MUST fail when either side has a field the other lacks. Schema, structs, examples,
  fixtures and this test change together, as constitution III requires.
- **FR-006**: The schema MUST state its rules for changing versions: what counts as a breaking change, and how a
  consumer reacts to an unsupported major version.

**Gates**

- **FR-007**: The contract gates (generate and check) MUST cover the Spec Kit schema, its examples and its fixtures:
  they generate the frontend types from it and validate every example and fixture against it.
- **FR-008**: The Spec Kit check MUST be separate from the vendored spec-kitty contract's pin, drift and
  remote-verification checks. Those checks MUST neither read nor report anything under `contracts/spec-kit/`.
- **FR-009**: The Spec Kit check MUST fail when it is not run, or when it validates zero documents.

**Port and stub**

- **FR-010**: The mission shell MUST expose a client port for the Spec Kit read model. It is either a separate Spec
  Kit client or a provider-neutral subset of the existing Mission Status client. The choice MUST be recorded as an
  architectural decision record before tasks are generated.
- **FR-011**: A test MUST fail when the schema defines a resource or change-event kind that the port does not
  expose.
- **FR-012**: A stub adapter MUST serve every resource of the model from contract-shaped JSON fixtures, and MUST play
  a scripted change sequence, in order, through the port's change stream.
- **FR-012a**: The port MUST define a typed failure result, returned instead of data, for at least: not found
  (unknown feature identifier or document path), unavailable, malformed data, and unsupported major schema version.
  The change stream MUST be able to deliver a failure. The stub MUST be configurable, per request, to return each
  failure, to hold a request pending until the test releases it, and to break the change stream. A test MUST cover
  each case.
- **FR-013**: The port and the stub MUST perform no I/O, as constitution I defines it. They MUST pass the no-I/O gate.
- **FR-014**: Existing consumers of the Mission Status client port MUST keep working unchanged. If the recorded
  decision changes that port, every consumer MUST be updated in this mission and covered by its existing tests.

**Fixtures**

- **FR-015**: The raw trees of the base fixture corpus MUST be generated by a real `specify init` and the stock
  commands at a pinned Spec Kit version. Hand edits after generation are allowed only where stock output cannot
  produce a required situation (for example checked tasks, an unknown task line). A provenance record MUST name:
  - the version and the source commit;
  - the integration and the agent that ran the slash commands;
  - each command in order, with its arguments;
  - each hand edit, with its file and what it changed;
  - the date and the scrub step.
- **FR-015a**: The contract-shaped JSON fixtures the stub serves MUST be authored by hand to mirror the raw trees.
  No script, at generation time or at run time, converts the trees to JSON. The provenance record MUST map each JSON
  fixture to the raw tree and files it mirrors. The contract gate validates these JSON fixtures against the schema
  (FR-007).
- **FR-016**: The corpus MUST be scrubbed with the repository's redaction step and MUST pass the hygiene gate.
- **FR-017**: The corpus MUST NOT contain feature directories, feature names or document bodies copied from this
  repository's own `specs/`, `ops/` or `triage/`. A no-copy check, run with the gates, MUST compare the corpus with
  those trees as plain text, without parsing either side as Spec Kit content, and MUST fail, naming the copied file
  and its source, when it finds such a copy. A test MUST show it failing on a seeded copy.
- **FR-018**: The corpus MUST cover the situations listed in User Story 3, scenario 5.
- **FR-019**: The raw generated trees MUST be stored for 019's reader tests. No code or tooling in this mission,
  including gates, tests and generation-time scripts, MAY parse them or read them as Spec Kit content. The only
  exceptions are two plain-text scans: the hygiene gate (FR-016) and the no-copy check (FR-017).

**Out of scope**

- **FR-020**: This mission MUST NOT add a reader, parser, watcher, project-kind detection, host route or crate, and
  MUST NOT change `contracts/spec-kitty/`. The serialization-only structs and the round-trip test of FR-005a, in the
  existing core crate, are allowed: they read no Spec Kit files and add no crate.

### Key Entities

- **Project**: one Spec Kit repository as Studio sees it: its kind, the Spec Kit version (or unknown), whether a
  constitution is present, the feature directory, and the integration (or unknown).
- **Feature**: one feature directory: an identifier, a title, a derived stage with its evidence, and counts of
  documents and tasks.
- **Stage**: a value from a closed set that includes `unknown`, together with its evidence list.
- **Evidence**: a fact a stage was derived from, made of a kind (a document present, a task count, a checklist
  state, a workflow run, unknown content) and a source reference.
- **Stage derivation table**: the normative rules, part of the contract, that map a feature's evidence to its stage.
- **Document**: a file that belongs to a feature: its kind (spec, plan, tasks, research, data model, checklist,
  contract, other or unknown), its path relative to the project, its size, and its content (possibly truncated, with a
  marker).
- **Task**: one task line: an identifier if present, its text, its checked state, its group, and any markers the
  stock templates define (for example parallel or story tags). Unknown line forms are kept as unknown entries.
- **Workflow run**: one recorded run: an identifier, a workflow name, a state, timestamps where known, and steps with
  their states.
- **Change event**: one entry in the change stream: a sequence number, a kind (resource changed or reset), and the
  affected resource reference.
- **Unknown entry**: a value for something the model does not recognize: its location and its raw kind.
- **Port failure**: a typed result the port returns instead of data: not found, unavailable, malformed, or
  unsupported version.
- **Fixture provenance**: the record of how the base corpus was produced: version, source commit, integration,
  agent, commands with arguments, hand edits, the mapping from each contract-shaped JSON fixture to its raw tree,
  date and scrub step.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All seven resource kinds and the change stream are defined in one versioned schema. The contract gates
  validate 100% of the Spec Kit examples and fixtures against it on every change.
- **SC-002**: A test in the mission-shell package obtains every resource, the change stream, each failure result
  and the pending state through the stub, with no reader and no host loaded: 100% of the schema's resources and
  failure kinds are exercised.
- **SC-003**: Adding a resource or a change-event kind to the schema without exposing it on the port makes the
  test suite fail: 2 of 2 seeded mutations (a resource and a change-event kind) are caught.
- **SC-004**: Every known stage in the examples and fixtures has at least one evidence item and agrees with the
  derivation table. Zero stages are emitted without evidence.
- **SC-005**: Following the provenance record alone (commands with their arguments, then the recorded hand edits)
  reproduces the same set of fixture situations, not necessarily the same bytes, since the slash commands are run by
  an agent.
- **SC-006**: The hygiene gate and the no-I/O gate pass on every commit that lands (the squash commit) and on every
  phase's final commit. The vendored spec-kitty checks report no Spec Kit files.
- **SC-007**: 100% of the Spec Kit examples and fixtures round-trip through the Rust structs, and a field added to
  one side only is caught.

## Assumptions

- **Format.** The schema format follows how `contracts/` is already checked: JSON Schema documents, together with
  examples and fixtures in the same layout the Mission Status contract uses. The plan confirms this against
  mission 008's rewrite of the contract scripts.
- **Pinned version.** The pinned Spec Kit version is the one Studio itself is developed with (1.4.8), unless the plan
  finds a reason to pick another and records it.
- **Order with other work.** Mission 008 (contract scripts) and mission 009 (mission-shell) land on main before this
  mission's implementation starts, and 014 lands before both. This mission's design does not wait for them. Its plan
  lists every path it shares with them.
- **Rust names.** The structs of FR-005a live in the core crate under whichever name it has when this mission is
  implemented (`kitty-core` on main, `studio-core` after mission 005). Any Rust names this mission documents for 019
  follow mission 005's naming (the `studio-` prefix, `studio-core`).
- **Fixture growth.** #40 extends the corpus later with a version range and a scheduled job. This mission owns only
  the base corpus.
- **Truncation size.** The document truncation size is a contract constant chosen in the plan. The default
  expectation is a size that keeps a typical `tasks.md` whole.
- **Stage set.** The closed stage set mirrors the stock Spec Kit flow (specified, clarified, planned, tasked,
  implementing, done) plus `unknown`. The plan confirms the set against the pinned templates and writes the
  derivation table (FR-003a).
