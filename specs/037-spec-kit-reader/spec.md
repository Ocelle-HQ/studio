# Feature Specification: Spec Kit reader and file watcher (Rust)

**Feature Branch**: `claude/037-spec-kit-reader`

**Created**: 2027-01-02

**Status**: Draft

**Input**: Triage 037 (`triage/037-spec-kit-reader.md`, approved by the operator on 2027-01-02), issue #34 with #236,
part of epic #32. The operator's answer, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck: mission, the
crate and its tests only; host and dashboard wiring move to #35. The pull request says "Refs #34", not "Closes #34".

## Context

Mission 018 (#33, landed as `b6ac2c72`) defined what Studio can show about a GitHub Spec Kit project. That includes:

- the read model in `contracts/spec-kit/read-model/` (schema 0.1, eight operations, a change stream with `seq` and
  `reset` rules, the normative stage-derivation table);
- the serialization-only structs in `studio_core::spec_kit` and the wire test `spec_kit_wire.rs`;
- six fixture situations, each a raw Spec Kit 1.4.8 tree with the model documents it must produce;
- the `SpecKitClient` port and its stub.

Nothing in Studio reads a Spec Kit project yet. 018's FR-020 ruled out any reader, watcher or crate.

Constitution principle II, as amended by 021, allows exactly one component to read and watch a project's `.specify/`
directory and feature folders: the Spec Kit reader adapter. It reads only and never executes the project's content.
This mission builds that adapter as a Rust crate. It turns a Spec Kit repository on disk into documents of the read
model and emits the model's change events when the files change. It exposes a Rust API that the hosts will call
later. No host, IPC channel, dashboard route, project-kind detection or screen is built here; those follow 016, 017
and #35.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read a Spec Kit repository into the read model (Priority: P1)

A contributor who later wires a host (#35) points the reader at the root of a Spec Kit repository. They get, for each
of the seven read operations, the document the contract defines:

- the project;
- the feature list;
- each feature;
- each feature's documents and their content;
- each feature's tasks;
- the workflow runs.

Each document carries the contract's `schemaVersion` and satisfies its schema. Each feature's stage is derived only
by the stage-derivation table.

**Why this priority**: Every Spec Kit screen (#36–#39) and the host wiring (#35) depend on real documents. Without
the reads, nothing can show a customer's repository.

**Independent Test**: Run the reader over each of 018's six raw fixture trees. Compare each read with the committed
model fixture of the same situation and operation. Also compare the stage of each feature with the derivation table's
answer.

**Acceptance Scenarios**:

1. **Given** the raw tree of each of the six situations (`empty-project`, `spec-only`, `tasks-in-progress`,
   `with-checklists`, `with-workflow-run`, `unknown-content`), **When** the reader answers every read the model
   fixtures of that situation list, **Then** each answer equals the committed model document as a JSON value. The
   only exceptions are differences recorded in the fixtures' mapping table (`PROVENANCE.md`) as not derivable from
   the raw tree, each with its reason.
2. **Given** a situation with no features (`empty-project`), **When** the reader lists the features, **Then** it
   returns an empty list, and the project's `featureCount` is 0.
3. **Given** a feature whose tasks document does not exist (`spec-only`), **When** the reader reads its tasks,
   **Then** it returns `state: absent`, not an error, and `taskCount` is `{ total: 0, checked: 0 }`.
4. **Given** a feature id or a document path the repository does not hold, **When** a read that declares a 404 is
   asked for it, **Then** the reader returns the contract's `NotFound` with a `feature` or `document` resource. The
   three reads that declare no refusal (`getProject`, `listFeatures`, `listWorkflowRuns`) never return it, and
   neither does the change stream (`streamChanges`, the fourth operation 018 lists without a 404).
5. **Given** the reads of one situation, **When** they are checked against the contract's coherence rules 1 to 6 and
   the derivation invariants, **Then** every rule holds.

---

### User Story 2 - Damaged or unexpected content gives partial results, never a failure (Priority: P1)

A customer's repository is not always tidy. It can have a half-edited `tasks.md`, a checklist with lines the template
never produces, a binary file in a feature folder, a document larger than the cap, or a file Spec Kit does not know.
The reader still answers. It returns what it recognizes, and reports the rest as unknown entries, never as an error.

**Why this priority**: A reader that fails on one bad line would blank a whole screen. Partial results are the
contract's design (FR-004 of 018): "unknown" is an entry, never a missing field.

**Independent Test**: Run the reader over damaged copies of the fixture trees, built by the tests. Cases: a tasks
document with broken lines and headings, a truncated UTF-8 file, a binary file, a file over the cap, and
unrecognized front matter. Check that every read succeeds and that its answer validates against the schema.

**Acceptance Scenarios**:

1. **Given** a `tasks.md` with lines that are not valid task lines, **When** the reader reads its tasks, **Then** the
   valid tasks are returned in their groups. Each invalid line appears as an `UnknownEntry` with `rawKind` `task-line`
   and its line number. The raw text is never copied.
2. **Given** a feature document that is not valid UTF-8, **When** the reader reads its content, **Then** it returns
   `encoding: binary` with the file's size.
3. **Given** a UTF-8 document larger than `DOCUMENT_TEXT_CAP` (262144 bytes), **When** the reader reads its content,
   **Then** it returns `truncated: true`, at most 262144 bytes of text cut at a code-point boundary, and the original
   size.
4. **Given** a file in a feature folder that matches no known document kind, **When** the reader lists the feature's
   documents, **Then** the file is listed with kind `unknown`, by the kind rule of research R6: every non-ignored
   file at depth 1 or 2 that is not a stock document, a `checklists/*.md` or a `contracts/*` entry is `unknown`, with
   a `file` `UnknownEntry` and an `unknown-content` evidence item, as the `unknown-content` fixture shows. The reader
   never emits kind `other`. (Operator answer (a) to PLAN-CONTRACT-1-003.)
5. **Given** a checklist with unrecognized lines, **When** the reader summarizes it, **Then** `total` and `checked`
   count only the recognized items.
6. **Given** any damaged case, **When** any read is asked, **Then** the reader returns a document that satisfies the
   schema, and never panics.

---

### User Story 3 - Changes arrive as feature-scoped events within 250 ms (Priority: P2)

A host subscribes to the reader's change stream. When a contributor saves `tasks.md` in a feature, the subscriber
receives one `changed` event that covers the reads the edit altered, within 250 ms at p95. Editors that save
atomically (write a temporary file, then rename it over the original) produce the same single event.

**Why this priority**: Live screens need the stream, but the reads are useful on their own first, for example to
render a snapshot.

**Independent Test**: Subscribe to the stream over a temporary copy of a fixture tree. Make scripted edits: an
in-place write, an atomic rename, a new feature folder, a deleted document, a burst of writes, an edit to each
project file, a new `specs/` folder, a feature subfolder moved as a whole, and a `.specify/feature.json` written
with any content. Record the events and the time from each file operation to its event.

**Acceptance Scenarios**:

1. **Given** a new subscription, **When** it opens, **Then** the first event is `reset` with reason `opened` at
   `seq` 1. Each later event has `seq` equal to the previous plus 1.
2. **Given** an open subscription, **When** `specs/<F>/tasks.md` is rewritten in place or replaced by an atomic
   rename, **Then** exactly one `changed` event follows, for resource `document` with `featureId` F and `path`
   `specs/<F>/tasks.md`. A `document` resource's `path` is always the root-relative path `listDocuments` serves for
   that document, never a path relative to the feature folder. That resource covers the tasks, documents and
   feature reads the edit can alter.
3. **Given** an open subscription, **When** a new feature folder is created, or the feature directory itself appears
   (for example `specs/` created in a tree that had none), **Then** a `changed` event for `feature-list` follows.
   **When** a document other than `tasks.md` is added to or removed from a feature, or a subfolder of a feature
   (such as `checklists/`) is added, removed or renamed as a whole, **Then** a `changed` event for `documents` F
   follows. **When** `specs/<F>/tasks.md` is created or deleted, **Then** exactly one `changed` event follows, for
   resource `document` F `specs/<F>/tasks.md`, because only that resource covers both the document list and the
   tasks read (`absent` to `present` or back) the change alters (FR-014).
4. **Given** an open subscription, **When** a run's files under `.specify/workflows/runs/` change, **Then** a
   `changed` event for `workflow-runs` follows, including the first run of a tree that had no `runs/` folder.
   **When** `.specify/memory/constitution.md`,
   `.specify/init-options.json` or `.specify/integration.json` is created, changed or deleted, **Then** a `changed`
   event for `project` follows.
5. **Given** a burst of writes to one file within the debounce window, **When** the window closes, **Then** the
   subscriber receives one event for that file, not one per write.
6. **Given** a subscriber that does not take events fast enough, **When** the reader's bounded queue for it fills,
   **Then** the reader drops the queued events and delivers `reset` with reason `overflow`. **Given** an open
   subscription, **When** the watcher reports lost or unreliable notifications, **Then** the reader delivers `reset`
   with reason `gap`. In both cases
   `seq` continues; it never restarts within a subscription.
7. **Given** an open subscription, **When** the project root is removed or becomes unreadable, **Then** the
   subscription ends: the subscriber receives no further event, and the Rust API tells it that the subscription
   ended and that the reason is the root being unavailable. The end is not a wire event. A later subscription to the
   same root opens, once the root is readable again, with `reset` `opened` at `seq` 1.
8. **Given** any subscription in this mission, **When** its events are recorded, **Then** none is `reset` with reason
   `provider-restart` (FR-015).
9. **Given** 100 or more scripted single-file edits on the CI runner, **When** the time from each file operation to
   its emitted event is measured at the crate boundary, **Then** the p95 is at most 250 ms.
10. **Given** an open subscription, **When** `.specify/feature.json` is created, changed or deleted, whatever it
    names, **Then** no event follows: the feature directory is always `specs/` (FR-004), and no read depends on
    that file. (Operator answer (a) to PLAN-CORRECTNESS-1-001, which replaced the earlier `feature.json` move
    scenario.)

---

### User Story 4 - The reader cannot be turned against the machine (Priority: P1)

The reader opens repositories the user chose, and later the dashboard exposes them over the loopback network (#35). A
repository is untrusted input. The reader must not follow a symlink out of it, execute anything in it, write to it, or
be made to read or hold unbounded data.

**Why this priority**: This is the trust boundary of principle II. A breach here is a security defect, whatever the
screens do.

**Independent Test**: Run the reader over trees the tests build with hostile content:

- symlinked documents, feature folders, feature subfolders, `.specify/`, `.specify/memory/` and
  `.specify/workflows/runs/` pointing outside the root;
- a `.specify/feature.json` naming `specs/<F>`, another directory, a path outside the root or a path with `..`;
- a FIFO where a document would be;
- symlink loops;
- files and folders beyond every cap;
- an executable file where a script would be.

Check what is read, what is opened, and that nothing is written.

**Acceptance Scenarios**:

1. **Given** a symlink anywhere under the project root whose target resolves outside the root, **When** any read or
   the watcher reaches it, **Then** the reader does not read, list or watch its target. The entry is treated as not
   present, and the reader's diagnostics record it. On Linux the check applies to the file actually opened, not
   only to a path checked earlier; on macOS, other Unix and Windows the remaining check-to-open window is a
   documented limit (FR-018).
2. **Given** a `.specify/feature.json` with any content (naming `specs/<F>`, another directory, an absolute path,
   a path with a `..` segment or a path outside the root, or not JSON at all), **When** the reader locates
   features, **Then** it does not open that file: the feature directory is `specs/`, the project's
   `featureDirectory` is `specs`, and every read equals the same read of the tree without that file.
3. **Given** any repository, **When** the reader runs, **Then** it starts no process, loads no code from the
   repository, and opens every file read-only. It creates, changes or deletes nothing under the root.
4. **Given** a feature directory with more features, documents per feature or workflow runs than the reader's caps,
   or a file larger than its read cap, **When** the reader reads, **Then** it stops at the cap and serves a
   deterministic, schema-valid partial answer (the first entries in the contract's order). The reader's diagnostics
   record the cap that was hit. It reads at most the per-file read cap from any file, and holds at most the capped
   number of features, documents per feature and workflow runs.
5. **Given** a symlink loop inside the root, **When** the reader walks the tree, **Then** it terminates and treats
   the loop as not present.

---

### User Story 5 - The wire test catches enum and requiredness drift (Priority: P2)

A contributor changes the read model (as this mission may) or the Rust structs. Today `spec_kit_wire.rs` compares
only each schema's field set with its struct's. After this mission it also fails when an enum's value set differs
between the schema and the Rust type, or when a field is required on one side and optional on the other (#236).

**Why this priority**: The reader is the first producer of the 018 structs. A contract change is exactly where a
dropped enum value or a loosened field would slip through. This must land before any contract change in this
mission.

**Independent Test**: Give the wire test a schema with an extra enum value, and separately a struct field made
optional where the schema requires it. Each must fail with a message naming the component, the field and the
difference. On the unchanged contract the test passes.

**Acceptance Scenarios**:

1. **Given** an enum value present in the schema but not in the Rust type, or the reverse, **When** the wire test
   runs, **Then** it fails and names the schema component, the field and the missing value.
2. **Given** a field required in the schema and optional (or defaulted) in the Rust struct, or the reverse, **When**
   the wire test runs, **Then** it fails and names the component and the field.
3. **Given** the contract and structs as they stand on main, **When** the wire test runs, **Then** it passes.

### Edge Cases

- **Timestamped, unnumbered or oddly named feature folders** (`20260319-143022-name`, `name`, `0001-name`): each
  folder that the contract's feature id pattern admits is a feature. A folder it does not admit is not listed as a
  feature, and the reader's diagnostics record it.
- **`specs/` does not exist**: the feature list is empty and `featureDirectory` is still `specs`. A
  `.specify/feature.json`, whatever it holds, changes nothing (FR-004).
- **The feature directory itself disappears** while a subscription is open: a `changed` event for `feature-list`
  follows, and the reads then report zero features.
- **The feature directory appears** while a subscription is open (`specs/` created in a tree such as `empty-project`
  or `with-workflow-run`): a `changed` event for `feature-list` follows (US3 scenario 3), and later edits under it
  produce their events.
- **A watched folder appears later** (`.specify/workflows/runs/` for the first run, `.specify/memory/`, a feature
  folder): the reader sees it through its nearest existing ancestor and emits the events its content calls for.
- **The project root disappears or becomes unreadable**: the reads fail with the reader's `Unavailable` failure
  (which the port maps to `transport`, FR-003), not with a wire document. An open subscription ends as US3 scenario 7 states: no further event, and the Rust API
  reports the end and its reason to the subscriber.
- **A run folder without `state.json`, with invalid JSON, or with a status Spec Kit 1.4.8 does not write**: the run
  is listed with state `unknown` where its id is known. A run folder that gives no id is skipped, and the reader's
  diagnostics record it.
- **A file that changes while it is being read** (size differs between metadata and read): the reader serves the
  bytes it read, with `size` consistent with them. The next event covers the change.
- **Case-only renames and case-insensitive file systems** (macOS, Windows): document kinds are matched by the stock
  file names as Spec Kit writes them, lower case. Another case is kind `unknown` (research R6).
- **Editor temporary and swap files** (`.#tasks.md`, `tasks.md~`, `*.swp`, `4913`): they trigger no event of their
  own. The atomic rename that follows does.
- **Very many events for one feature in one window** (a `git checkout`): the reader coalesces them. If the queue
  bound is hit, it emits `reset` `overflow` instead of dropping events silently.

## Requirements *(mandatory)*

### Functional Requirements

**Crate and boundary**

- **FR-001**: The reader MUST be a new crate under `crates/`, named with the `studio-` prefix (constitution VI), a
  default member of the Cargo workspace, with `publish = false`. It is principle II's Spec Kit reader adapter: no
  other crate, app or package may read or watch a Spec Kit project's `.specify/` directory or feature folders.
- **FR-002**: The reader MUST produce its documents with the `studio_core::spec_kit` structs. `studio-core` MUST NOT
  depend on the reader crate. The plan records the crate name and any change to where the structs live. The new
  dependency edge is reviewed as an architectural change.
- **FR-003**: The reader MUST expose a Rust API with one call per read operation (`getProject`, `listFeatures`,
  `getFeature`, `listDocuments`, `getDocumentContent`, `getTasks`, `listWorkflowRuns`) and a subscription to the
  change stream (`streamChanges`). It takes the project root as input. The API returns the contract's documents,
  `NotFound` where the contract declares it, or a failure the port (`SpecKitClient`) can map to one of its failure
  kinds (a read's `Unavailable` to `transport`, `Malformed` to `malformed`; a subscription's failure or end to a
  stream `failed` with reason `unavailable`; plan research R2).

**Locating features**

- **FR-004**: The feature directory MUST be `specs/` at the project root, Spec Kit 1.4.8's `SPECS_DIR`. The reader
  MUST NOT read or watch `.specify/feature.json`: in 1.4.8 that file names the one active feature's folder
  (`specs/<branch>`), not the folder that holds the features. The project's `featureDirectory` is always `specs`.
  (Operator answer (a) to PLAN-CORRECTNESS-1-001, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on
  2027-01-02; it edits the approved spec, and the operator re-approves it at the plan gate.)
- **FR-005**: Every direct subfolder of the feature directory whose name matches the contract's feature id pattern is
  a feature, whatever its numbering: sequential, timestamped or none. Features are listed in the order the contract
  defines.

**Reading and parsing**

- **FR-006**: The reader MUST return document content under the contract's rules: UTF-8 text whole, or cut at
  `DOCUMENT_TEXT_CAP` at a code-point boundary with the original size; anything not valid UTF-8 as `binary` with its
  size.
- **FR-007**: The reader MUST parse `tasks.md` structurally into groups (headings) and tasks (checkbox lines with the
  stock template's optional `T###` id, `[P]` marker and `US#` story). It MUST parse each checklist into its total and
  checked items. A line or section it does not recognize becomes an `UnknownEntry` (`task-line`, `section` or
  `front-matter`, with its line number), never an error, and its raw text is never copied.
- **FR-008**: The reader MUST derive every feature's stage and evidence only through the stage-derivation table
  (`contracts/spec-kit/read-model/stage-derivation.md`). No other rule may decide a stage.
- **FR-009**: The reader MUST read the project fields (`specKitVersion`, `integration`, `constitution`) from the files
  Spec Kit 1.4.8 writes, as the fixtures' mapping table shows. A value it cannot read is `unknown` with a reason from
  that field's reason set.
- **FR-010**: The reader MUST read workflow runs from `.specify/workflows/runs/<run_id>/` files only. It MUST NOT
  start the `specify` CLI or any other process. (Constitution II allows the documented `--json` verbs. This mission
  does not use them: no evidence shows that `specify workflow status --json` is documented at 1.4.8, and resolving
  `specify` safely outside the repository is #76's concern. The CLI path is a follow-up.)
- **FR-011**: The reader MUST NOT serve a heading outline of a Markdown document, and schema 0.1 stays unchanged
  for it. Screen #37 derives headings from the text it already receives, with a pure function. The pull request's
  "Refs #34" text notes that #37 covers #34's outline bullet. (Operator answer B to SPEC-1-01, relayed by
  orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2027-01-02.)
- **FR-012**: Every document the reader serves MUST satisfy its schema component before it is returned, including
  ranges, patterns, formats, the text cap and the coherence a single read can check. A document that fails is never
  served: the read returns a `malformed` failure that names the operation and the field. For any repository content
  the reader serves a schema-valid document; `malformed` signals only a reader defect, and a test reaches it through
  a test seam.

**Watcher and change stream**

- **FR-013**: The reader MUST watch every file and folder any of its reads depends on, so that every change that
  alters a read produces an event (FR-014). This includes at least:
  - the feature directory `specs/` (FR-004), including its appearance and disappearance, each feature folder and
    its subfolders down to the depth cap;
  - `.specify/init-options.json` and `.specify/integration.json`;
  - `.specify/memory/`;
  - `.specify/workflows/runs/` and each run folder.
  A watched folder that does not exist yet is seen through its nearest existing ancestor inside the root and watched
  once it appears. Every watch stays inside the root (FR-018) and within the caps (FR-019), and reading a file is
  not a change. It uses a debounce window that fits the latency target of FR-016. It MUST survive atomic saves (a
  write to a temporary file followed by a rename) and editor temporary files.
- **FR-014**: The reader MUST map each settled file change to the narrowest `ResourceRef` whose covered reads include
  every read the change alters (data-model "Reads a change covers"), and emit one `changed` event per resource per
  settled window.
- **FR-015**: The reader MUST follow the contract's `seq` and `reset` rules per subscription:
  - every subscription opens with `reset` `opened` at `seq` 1;
  - `seq` increases by exactly 1 per event and never restarts within a subscription;
  - a full per-subscriber queue gives `reset` `overflow`;
  - lost or unreliable notifications from the watcher give `reset` `gap`;
  - the reader never emits `reset` `provider-restart` in this mission (US3 scenario 8); when a provider emits it is
    left to #35;
  - when the project root is removed or becomes unreadable, the subscription ends as US3 scenario 7 states; the end
    and its reason are reported through the Rust API, not as a wire event.
  Every event carries `schemaVersion`.
- **FR-016**: From a file operation to the emitted event, the p95 MUST be at most 250 ms, measured at the crate
  boundary over at least 100 single-file edits on the CI runner (ubuntu-24.04). The end-to-end latency to a screen is
  #35's to measure.

**Limits (trust boundary)**

- **FR-017**: The reader MUST open every file read-only, write nothing under the project root, start no process, and
  load or evaluate no content of the repository as code.
- **FR-018**: The reader MUST NOT read, list or watch through a symlink whose target resolves outside the project
  root. This covers documents, feature folders and their subfolders, `.specify/` itself and the folders under it.
  The check applies to the file actually opened: on Linux the opened handle itself is verified. On macOS, other Unix
  and Windows, std exposes no way to verify the handle's path, so a check-to-open window remains there; it is a
  documented limit in the crate README (operator answer (a) to PLAN-RUST-HOST-1-001). A symlink loop is treated as
  not present. Only regular files are opened; a FIFO, socket or device is not present.
- **FR-019**: The reader MUST enforce caps. The plan fixes their values and tests each at its bound:
  - a per-file read cap (at least `DOCUMENT_TEXT_CAP`);
  - the number of features;
  - documents per feature;
  - workflow runs;
  - the directory depth walked;
  - the per-subscriber event queue;
  - the watcher's directory watches and its pending, unsettled changes.
  Past a cap, it serves a deterministic, schema-valid partial answer and records the cap in its diagnostics.
- **FR-020**: The reader's diagnostics record every skipped item (symlink out of the root, loop, cap hit, folder not
  matching the feature id pattern, unreadable run) with its relative path and category. Diagnostics never contain
  file content, absolute paths or the user's home directory. They are available to the caller through the Rust API
  and are not part of the wire contract.

**Tests and gates**

- **FR-021**: Snapshot tests MUST run the reader over each of 018's six raw fixture trees and compare every read with
  the committed model fixture (US1 scenario 1). A difference is either a reader defect, or a fixture correction made
  as a contract change and recorded in `PROVENANCE.md`.
- **FR-022**: Tests MUST cover these cases of US2–US4:
  - damaged, binary, truncated, oversized, symlink, loop and cap;
  - atomic-save, burst, overflow, gap and subscription-end (root removed or unreadable);
  - `tasks.md` created or deleted;
  - a change to `init-options.json` or `integration.json` (US3 scenario 4);
  - the feature directory appearing (US3 scenario 3);
  - a feature subfolder added, removed or renamed as a whole, and the first workflow run of a tree without `runs/`;
  - a `.specify/feature.json` with any content, which changes no read and emits no event (US3 scenario 10, US4
    scenario 2);
  - the root becoming unreadable, for reads and for an open subscription;
  - no `provider-restart`.
  The tests build these trees in temporary directories and do not commit them, except for small, reviewed fixture
  files.
- **FR-023**: `scripts/spec-kit-contract/no-parse.mjs` MUST admit exactly the reader crate's test paths to its
  allow-list, and nothing else. The `contract` lens checks that the addition is that narrow.
- **FR-024**: The wire test `crates/studio-core/tests/spec_kit_wire.rs` MUST also compare each enum's value set and
  each field's requiredness between the schema and the Rust structs (#236). It gets a red case for each, committed
  before the change that makes them pass, and lands before any contract change of this mission.
- **FR-025**: Every test of this mission MUST be committed red first, with red shown by `red.sh`, then green
  (constitution VIII). One exception: the wire-test change of FR-024 (plan phase 1) touches only a test file, so
  `tdd-check.sh` check 2 cannot fail for it; that phase records `tdd-exempt.md` kind `no-behaviour` instead of a
  `red.sh` red commit, and its seeded cases are still shown failing against an accept-all stub as phase evidence.
  (Operator answer (a) to PLAN-TESTABILITY-1-001, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on
  2027-01-02; it edits the approved spec, and the operator re-approves it at the plan gate.)
- **FR-026**: Any change to the read model MUST update these together, in this pull request, with the version policy
  applied (0.x: every change raises the minor) (constitution III):
  - the schema, examples, fixtures, change script and CHANGELOG;
  - the Rust structs;
  - the generated TypeScript in `packages/mission-ui/src/contract/` and `packages/mission-shell/src/contract/`;
  - the stub.
- **FR-027**: Every new crate dependency (for example a file watcher and its platform back-ends) MUST be an exact pin
  at least 14 days old, or carry a valid entry in `.github/security-age-exceptions.json`. It MUST pass the
  supply-chain gate unchanged.

**Out of scope**

- **FR-028**: This mission MUST NOT add:
  - a host adapter, IPC command or channel;
  - a dashboard route;
  - project-kind detection or client selection;
  - a degraded banner or any screen change;
  - a change to `contracts/spec-kitty/`.
  It MUST NOT edit `apps/desktop/` or `apps/dashboard/`. Those belong to 016, 017 and #35. Generated contract files in
  `packages/` change only under FR-026.

### Key Entities

- **Project root**: the directory the caller names. Everything the reader serves is relative to it, and nothing
  outside it is read.
- **Feature directory**: the folder that holds the features, always `specs/` at the root (FR-004).
- **Feature**: a subfolder of the feature directory whose name matches the feature id pattern. Its documents, tasks,
  checklists, derived stage and evidence are the model's.
- **Workflow run**: a folder under `.specify/workflows/runs/` with its recorded state and steps.
- **Subscription**: one consumer of the change stream, with its own `seq` counter, starting at 1, and a bounded
  queue.
- **Diagnostics**: the reader's record of what it skipped or capped, by relative path and category. It is local to
  the caller, not part of the contract.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For all six fixture situations, 100% of the reads the model fixtures list are produced by the reader
  from the raw trees and equal the committed documents, apart from listed, reasoned exceptions.
- **SC-002**: 0 reads fail or panic across the damaged-input suite, and 100% of the answers validate against the
  schema.
- **SC-003**: The p95 from file operation to emitted event is at most 250 ms over at least 100 edits on the CI runner.
  An atomic save yields exactly 1 event in 100% of runs of the test.
- **SC-004**: 0 files are read through a symlink out of the root, 0 processes are started, and 0 files under the root
  are created, changed or deleted, across the hostile-input suite.
- **SC-005**: The wire test fails on each of the two seeded drifts (enum value, requiredness), and passes on the
  contract as merged.
- **SC-006**: The mission's CI growth over main at the phase-1 base stays within the budgets of research R13: the
  `rust` gate step, the `proof (rust)` leg, and the `contract` and hygiene legs. An early phase records those budgets
  and the base figures in `docs/ci.md` § Performance budgets; the measured growth of each is recorded there and
  reported in the pull request (#233 tracks the existing overrun).

## Assumptions

- Spec Kit 1.4.8, the version of 018's corpus, is the reference for file names and run state. The wider version
  range and the larger corpus are #40's. This mission's snapshot tests are the ones #40 re-runs.
- "Every fixture in #40" in #34's acceptance means every fixture on main at the phase-1 base.
- CI runs on ubuntu-24.04 only, so the latency target is enforced there. macOS and Windows watcher behaviour is
  covered by the watcher library's own guarantees and by the atomic-save tests wherever the suite runs. It is not a
  CI gate in this mission.
- The run source #34 mentions (files or CLI) needs no field, because this mission reads files only (FR-010).
- A separate "unparsed" note needs no field: `UnknownEntry` in tasks and the `unknown-content` evidence carry it.
- The hosts and the dashboard call this crate later, through the wiring mission (#35). Nothing in this mission
  depends on 016 or 017 landing first. It merges against their `Cargo.toml` and `Cargo.lock` edits, and against
  034-apps-story-suites' `default-members` rule if that lands first.
- Spec Kit's workflow-run `state.json` may hold paths from the machine that ran it. The reader never copies
  free-text fields of `state.json` into the model, beyond the fields `WorkflowRun` defines.
