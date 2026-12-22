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
checked against. It reads no Spec Kit files at run time. Under constitution II, that waits for the amendment in
triage 021.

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

---

### User Story 2 - A client port and a stub that serves every resource (Priority: P2)

A screen developer builds and tests a Spec Kit screen in Storybook and in unit tests through a client port in the
mission shell, with no reader and no host. A stub adapter serves every resource of the model from fixtures and plays
a scripted change sequence.

**Why this priority**: The screens (#36–#39) start on the stub before the reader exists. The port is also where the
shell meets the hosts later, so its shape has to be decided once.

**Independent Test**: Mount the stub in a test, request every resource, and check each response against the schema.
Then subscribe to the change stream and see the scripted sequence arrive in order. Separately, add a resource to the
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

---

### User Story 3 - Base fixtures that look like a customer's repository (Priority: P3)

A maintainer regenerates the base fixture corpus from a real `specify init` at a pinned Spec Kit version, followed by
the stock commands. The output is scrubbed and stored with a record of where it came from. The fixtures look like a
customer's repository, not like Studio's own.

**Why this priority**: The stub (P2) and the future reader (019) both need realistic inputs. Without a pinned,
recorded source, the fixtures drift silently and nobody can reproduce them.

**Independent Test**: Read the provenance record and confirm that it names the pinned version, the source commit and
the command sequence. Run the hygiene gate over the corpus and see it pass. Search the corpus and find none of
Studio's own feature names or paths.

**Acceptance Scenarios**:

1. **Given** the fixture corpus, **When** a maintainer reads its provenance record, **Then** the record names:
   - the Spec Kit version and source commit used;
   - the integration chosen at init;
   - the ordered list of commands run;
   - the date of generation;
   - the scrub step applied.
2. **Given** the corpus, **When** the hygiene gate runs, **Then** it passes: no absolute home, user or temporary
   paths, no OS usernames, no tokens.
3. **Given** the corpus, **When** it is compared with this repository's own `specs/`, `ops/` and `triage/` trees,
   **Then** no feature directory, feature name or document body was copied from them.
4. **Given** the raw generated project trees, **When** this mission's code runs, **Then** nothing parses them. They
   are stored as input for 019's reader tests. The stub serves only contract-shaped JSON derived for this mission.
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
  through the model's unknown form, carrying its location and raw kind, and is never dropped. The stage derivation
  treats it as evidence of uncertainty, not as absence.
- **No evidence for a stage.** No evidence supports any stage. The stage value is `unknown` with an empty evidence
  list. The model never emits a known stage without at least one evidence item.
- **Spec Kit version not known.** The project resource carries the version as an explicit unknown, not as an empty
  string or an omitted field.
- **Large documents.** Document content beyond a stated size is returned truncated, with an explicit truncation
  marker and the original size, never cut silently.
- **Change stream gaps.** A consumer misses sequence numbers. The model defines a reset event that tells it to
  re-read, so a gap is never papered over.
- **Schema version mismatch.** A consumer receives a document with an unsupported major version. The version field
  lets it detect that and report it, rather than misread the data.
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
  `unknown`, whose list may be empty.
- **FR-004**: Unknown files, sections and task formats MUST be representable as values that carry their location and
  raw kind. The schema MUST NOT allow a consumer to tell "absent" from "unknown" only by a missing field.
- **FR-005**: The schema MUST use only constructs that a Rust serialization of the same data can express without
  custom code:
  - every union has an explicit discriminator field;
  - every integer has a stated range;
  - no field accepts more than one primitive type;
  - optional and nullable are not mixed on the same field.

  A check MUST fail when a construct outside this set is added.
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
- **FR-013**: The port and the stub MUST perform no I/O, as constitution I defines it. They MUST pass the no-I/O gate.
- **FR-014**: Existing consumers of the Mission Status client port MUST keep working unchanged. If the recorded
  decision changes that port, every consumer MUST be updated in this mission and covered by its existing tests.

**Fixtures**

- **FR-015**: The base fixture corpus MUST be generated by a real `specify init` and the stock commands at a pinned
  Spec Kit version. A provenance record MUST name the version, the source commit, the integration, the commands, the
  date and the scrub step.
- **FR-016**: The corpus MUST be scrubbed with the repository's redaction step and MUST pass the hygiene gate.
- **FR-017**: The corpus MUST NOT contain feature directories, feature names or document bodies copied from this
  repository's own `specs/`, `ops/` or `triage/`.
- **FR-018**: The corpus MUST cover the situations listed in User Story 3, scenario 5.
- **FR-019**: The raw generated trees MUST be stored for 019's reader tests, and nothing in this mission MUST parse
  them at run time.

**Out of scope**

- **FR-020**: This mission MUST NOT add a reader, parser, watcher, project-kind detection, host route or crate, and
  MUST NOT change `contracts/spec-kitty/`.

### Key Entities

- **Project**: one Spec Kit repository as Studio sees it: its kind, the Spec Kit version (or unknown), whether a
  constitution is present, the feature directory, and the integration (or unknown).
- **Feature**: one feature directory: an identifier, a title, a derived stage with its evidence, and counts of
  documents and tasks.
- **Stage**: a value from a closed set that includes `unknown`, together with its evidence list.
- **Evidence**: a fact a stage was derived from, made of a kind (a document present, a task count, a checklist
  state, a workflow run) and a source reference.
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
- **Fixture provenance**: the record of how the base corpus was produced.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All seven resource kinds and the change stream are defined in one versioned schema. The contract gates
  validate 100% of the Spec Kit examples and fixtures against it on every change.
- **SC-002**: A screen developer can render every Spec Kit resource in Storybook from the stub, with no reader and no
  host running.
- **SC-003**: Adding a resource to the schema without exposing it on the port makes the test suite fail: 1 of 1
  seeded mutations is caught.
- **SC-004**: Every known stage in the fixtures has at least one evidence item. Zero stages are emitted without
  evidence.
- **SC-005**: The base corpus can be regenerated by following its provenance record alone, and produces the same set
  of fixture situations.
- **SC-006**: The hygiene gate and the no-I/O gate pass on every commit of this mission. The vendored spec-kitty
  checks report no Spec Kit files.

## Assumptions

- **Format.** The schema format follows how `contracts/` is already checked: JSON Schema documents, together with
  examples and fixtures in the same layout the Mission Status contract uses. The plan confirms this against
  mission 008's rewrite of the contract scripts.
- **Pinned version.** The pinned Spec Kit version is the one Studio itself is developed with (1.4.8), unless the plan
  finds a reason to pick another and records it.
- **Order with other work.** Mission 008 (contract scripts) and mission 009 (mission-shell) land on main before this
  mission's implementation starts, and 014 lands before both. This mission's design does not wait for them. Its plan
  lists every path it shares with them.
- **Rust names.** Any Rust names this mission documents for 019 follow mission 005's naming (the `studio-` prefix,
  `studio-core`).
- **Fixture growth.** #40 extends the corpus later with a version range and a scheduled job. This mission owns only
  the base corpus.
- **Truncation size.** The document truncation size is a contract constant chosen in the plan. The default
  expectation is a size that keeps a typical `tasks.md` whole.
- **Stage set.** The closed stage set mirrors the stock Spec Kit flow (specified, clarified, planned, tasked,
  implementing, done) plus `unknown`. The plan confirms the set against the pinned templates.
