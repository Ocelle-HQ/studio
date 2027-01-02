# Research: Spec Kit reader and file watcher (Rust)

Decisions for [plan.md](plan.md). Each entry gives the decision, the rationale and the alternatives. "Operator
decision" marks a choice that is the operator's, not the plan's. Those choices are recorded with
`record-gate.sh` and never assumed.

## R1. Crate, name and dependency direction (FR-001, FR-002)

- **Decision.** A new crate `crates/studio-spec-kit` (package `studio-spec-kit`, library `studio_spec_kit`), listed in
  the root `Cargo.toml` `members`, with `publish = false` from `[workspace.package]`. The root manifest has no
  `default-members` on main, so every member is a default member. If 034-apps-story-suites lands `default-members`
  first, the crate is added to that list at the merge (see plan § Paths shared with other missions).
  - Its dependencies are:
    - `studio-core` (path) for `studio_core::spec_kit`;
    - `serde` and `serde_json` (workspace);
    - the watcher of R8.
  - `studio-core` gains no dependency on it. The hosts will depend on both, later (#35).
- **Rationale.** Constitution VI needs the `studio-` prefix. A separate crate keeps principle II's single reader
  adapter physically separate: every file read of a Spec Kit project is in one crate that a reviewer can scan. The
  structs stay where 018 put them, so the wire test and the structs keep one home, and the dependency runs one way
  (adapter → core).
- **Alternatives.**
  - A module inside `studio-core`. Rejected: it mixes the core's contract types with file I/O and a watcher
    dependency, and makes "only the reader reads" a convention instead of a crate boundary.
  - Moving the structs into the reader crate. Rejected: it moves a contract home that 018 settled, and the hosts and
    the stub tooling would then depend on an I/O crate for types.

## R2. Rust API shape (FR-003)

- **Decision.** The API is synchronous and uses std threads and channels only. It needs no async runtime: the hosts
  run tokio, and they call the reads from `spawn_blocking` and bridge the subscription channel (#35). It has:
  - `Reader::open(root, Limits) -> Result<Reader, ReaderError>`, which canonicalizes the root once;
  - one method per read;
  - `Reader::subscribe() -> Subscription`;
  - `Reader::diagnostics()`.

  The API is listed in [contracts/reader-api.md](contracts/reader-api.md).
  - A read that declares a 404 returns `Result<Found<T>, ReaderError>`, where `Found` is `Ok(T)` or
    `NotFound(NotFound)`. The four reads that declare no refusal return `Result<T, ReaderError>`, so the types
    forbid a 404 there.
  - `ReaderError` is `Unavailable { reason }` (root missing or unreadable) or `Malformed { operation, field }` (a
    document failed R7's check, a reader defect). These map one to one to the port's `unavailable` and `malformed`.
  - Reads are stateless: each walks the files again and caches nothing. Agreement between reads made at the same
    moment comes from computing every document from the same files. The change stream tells a consumer when to read
    again.
- **Rationale.** The crate stays free of a runtime choice, tests stay deterministic, and 016 and 017's hosts keep
  their own runtime. Statelessness removes cache invalidation as a source of stale data, and the caps (R4) bound the
  cost of each read.
- **Alternatives.** An async API on tokio. Rejected: it adds a runtime to a library that does blocking file I/O
  anyway. A cached model invalidated by the watcher. Rejected for this mission as premature; the hosts can cache
  above the API.

## R3. Path safety: the file actually opened (FR-017, FR-018)

- **Decision.** Every path the reader opens goes through one function, `safe_open(root, rel)`:
  1. `rel` is a `RelPath` (no leading `/`, no `..` segment, no backslash), else not present.
  2. The joined path is canonicalized. If the result is not under the canonical root, the entry is not present and
     a diagnostic `symlink-outside-root` is recorded. A canonicalization error from a loop is `symlink-loop`.
  3. The file is opened with `File::open` (read-only).
  4. On Unix, the opened handle's `(dev, ino)` must equal the canonical path's. A mismatch means the path changed
     between the check and the open. The entry is then not present, and `changed-during-read` is recorded. On
     Windows, std exposes no stable file id, so step 4 is skipped. That leaves a check-to-open window there, and it
     is recorded as a known limit in the crate README.

  Directory walks use `symlink_metadata` and apply steps 1 and 2 to every symlinked entry before descending. No
  function in the crate opens a file for writing, creates a directory, or starts a `Command`. A source-scan test
  fails on `OpenOptions`, `write`, `create`, `remove_`, `rename`, `set_permissions` and `std::process` in the
  crate's `src/` (R11, test `boundary.rs`).
- **Rationale.** Checking the path alone leaves a swap window; checking the opened handle closes it where the
  platform allows. One choke point makes it reviewable.
- **Alternatives.** `openat2` with `RESOLVE_BENEATH`. Rejected: Linux-only, needs `libc` FFI and unsafe code. The
  `cap-std` crate. Rejected: a large dependency for one function.

## R4. Caps (FR-019)

- **Decision.** The values are fields of `Limits`, and `Limits::default()` holds them:

  | Cap | Default | Past the cap |
  |---|---|---|
  | Per-file read | 1 MiB (4 × `DOCUMENT_TEXT_CAP`) | Only the first 1 MiB is read. Document text is cut at `DOCUMENT_TEXT_CAP`, as the contract says. A tasks document or checklist is parsed from that prefix only, and the rest gives one `section` unknown entry at the first line not read. A JSON file larger than the cap is unreadable. |
  | Features | 1000 | The first 1000 ids in ascending order. |
  | Documents per feature | 200 | The first 200 paths in byte order. |
  | Workflow runs | 200 | The first 200 run ids in ascending order. |
  | Steps per run | 200 | The first 200, in `state.json` order. |
  | Depth below a feature folder | 2 (`checklists/x.md`, `contracts/x`) | Deeper entries are not listed. |
  | Events queued per subscriber | 1024 | R9's `reset` `overflow`. |

  Every cap hit records a `cap` diagnostic naming the cap and the directory. Tests exercise each cap at its bound
  (exactly the cap, cap + 1) with small `Limits` values passed in, so the suite builds no 1000-folder trees.
- **Rationale.** Spec Kit repositories hold tens of features. The caps are two orders of magnitude above that, and
  low enough that one read stays within a few MiB of memory. The `Count` range (0..1000000) admits them all.
- **Alternatives.** No caps, with streaming. Rejected: #34 requires caps.

## R5. Feature location and folder names (FR-004, FR-005)

- **Decision.**
  - `.specify/feature.json` is read through `safe_open`, parsed as JSON, and its `feature_directory` is taken if it
    is a string, a `RelPath`, and a directory under the root.
  - Otherwise the feature directory is `specs`. If `specs` does not exist, the list is empty and `featureDirectory`
    is still `specs`, as `empty-project` shows.
  - A direct subfolder whose name matches `^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$` is a feature. Features are ordered by
    `id` ascending, byte order (data-model § Feature list).
  - A non-matching folder records `not-a-feature-id`. A plain file directly in the feature directory is ignored.
- **Rationale.** This is the contract's rule, and it covers sequential, timestamped and unnumbered names alike.

## R6. Parsing (FR-006 to FR-009)

- **Decision.** The parsing is hand-written and line-based, with no Markdown or YAML crate:
  - **Text.** UTF-8 is checked on the bytes served (the whole file, or the prefix cut at `DOCUMENT_TEXT_CAP` on a
    code-point boundary; an incomplete trailing sequence is cut, not treated as invalid). Invalid UTF-8 in those
    bytes gives `binary`. `size` is the file's metadata size when cut, and the byte length of the text otherwise. If
    the file changed between the metadata read and the read (R3), `size` is the count of bytes actually read.
  - **Headings.** ATX headings outside fenced code blocks. The spec title is the first level-1 heading's text. The
    `Clarifications` section is a level-2 heading with exactly that text (stage-derivation `section-present`).
  - **Tasks.** The groups are the level-2 and deeper headings, in order, with an untitled group for tasks before the
    first heading. A task line is `- [ ]` or `- [x]`/`- [X]`, then the optional `T\d{3,4}`, the optional `[P]`, the
    optional `[US\d{1,3}]` and the text, as the stock template and the fixtures show. A line that starts like a task
    but does not parse is an unknown `task-line`. The exact recognition rules are the ones the six fixture
    situations fix, and the snapshot test (R10) is their oracle.
  - **Checklists.** `checklists/*.md`: every task-shaped line counts toward `total`, a ticked one toward `checked`.
    An unparseable checkbox line is not counted.
  - **Front matter.** A leading `---` block in a document is an unknown `front-matter` entry (line 1), not parsed.
  - **Document kinds.** From the exact stock file names (`spec.md`, `plan.md`, `tasks.md`, `research.md`,
    `data-model.md`, `quickstart.md`), `checklists/*.md` as `checklist`, and `contracts/*` as `contract`. Other UTF-8
    files are `other`, and files the fixtures show as `unknown` are `unknown`, as `unknown-content` defines it.
    Matching is case-sensitive, lower case (spec § Edge cases). Entries whose name starts with `.`, ends with `~` or
    equals `4913` are ignored by the reads and by the watcher alike
    ([contracts/event-mapping.md](contracts/event-mapping.md) § Ignored names). Ignoring them in both places keeps
    the reads and the events consistent.
  - **Project fields.** `specKitVersion` and `integration` come from `.specify/init-options.json`
    (`speckit_version`) and `.specify/integration.json`, under PROVENANCE.md's mapping. `constitution` is present
    when `.specify/memory/constitution.md` is a file. Reasons for `unknown` come only from each field's reason set
    (coherence rule 5).
  - **Stage.** The evidence list is built first. The stage is then computed from the evidence list by the rows of
    `contracts/spec-kit/read-model/stage-derivation.md`, in order, in one function with one match arm per row. No
    other code path sets a stage.
- **Rationale.** The inputs are line-oriented templates. A general Markdown parser would add a dependency without
  adding recognition the fixtures need. A table-shaped function maps one to one to the normative table.
- **Alternatives.** `pulldown-cmark`. Rejected: dependency weight. Reading the stage table's YAML at run time.
  Rejected: the reader would need a YAML parser and the table is versioned with the contract; the derivation test
  (R10) compares the function's answers with `stage-derivation.yaml`'s cases through the generated fixtures instead.

## R7. Schema check before serving (FR-012)

- **Decision.** The crate embeds the generated bundle `contracts/fixtures/spec-kit.openapi.json` (`include_str!`)
  and validates each document against its component before it is returned. The validator is a small in-crate
  walker for exactly the constructs `rust-safe.mjs` admits:
  - `type`, `const` and `enum`;
  - `required` and `additionalProperties: false`;
  - `minLength`, `maxLength`, `minimum`, `maximum`, `minItems` and `items`;
  - a discriminated `oneOf`;
  - `format: date-time` (RFC 3339, checked by hand);
  - `pattern`, by a fixed table keyed by the exact pattern string. There are five on main: `RelPath`, the schema
    version, the feature id, the task id and the story id. They are written by hand, because the `RelPath` pattern
    uses look-ahead, which Rust's `regex` has no support for.
  - `x-document-text-cap`, as the byte rule.

  An unknown keyword or an unknown pattern is a validator error, so a contract change that adds a construct fails
  the reader's tests until the validator learns it (fail closed). A test walks the whole bundle and asserts that the
  validator knows every keyword and every pattern in it.
- The `Malformed` path is reached in tests through the public `schema::validate(component, &Value)` with seeded
  bad documents. The reader's own output over every fixture and damaged tree must never produce it.
- **Rationale.** The Rust structs check shape only (018 R9). Ranges, patterns and the text cap live in the schema.
  Validating against the generated bundle keeps one source of truth, and the fail-closed keyword table keeps the
  validator honest as the contract moves.
- **Alternatives.**
  - The `jsonschema` crate. Rejected: large dependency tree, and the `RelPath` look-ahead needs `fancy-regex`.
  - Hand checks per struct. Rejected: a second copy of the schema that drifts.

## R8. File watcher backend (FR-013, FR-016, FR-027)

- **Decision.** `notify` `=9.0.0` (published 2026-11-21) with its default features: inotify on Linux, FSEvents on
  macOS, `ReadDirectoryChangesW` on Windows. No `notify-debouncer-*` crate. Debouncing and coalescing are R9's own
  code, because the reader maps settled paths to resources anyway.
  - The crates this adds to `Cargo.lock` are listed with their versions and publish dates as phase 5's first task,
    and checked by `node scripts/supply-chain/check.mjs`. All versions the plan found were at least 14 days old on
    2027-01-02. Among them:
    - `notify-types` 2.3.1 (2026-11-15), `inotify` 0.11.5 and `inotify-sys` 0.1.8 (not the newer 0.1.9, published
      2026-12-31);
    - `walkdir` 2.5.1, `bitflags` 2.13.2 (not the newer 2.13.3 and 2.13.4), `log` 0.4.35, `xxhash-rust` 0.8.19;
    - the `objc2-core-foundation` and `objc2-core-services` 0.3.2 chain.

    `windows-sys` 0.61.2 and `mio` 1.2.3 are already locked. Where the resolver picks a version younger than 14 days,
    it is pinned down with `cargo update --precise` in the same commit.
  - If no version passes the age rule, the phase stops for the operator. No exception is added by the implementer.
- **Rationale.** A native backend gives event latency far below the 250 ms target on all three desktop platforms
  without polling cost. `notify` is the de-facto standard, and pinning `=9.0.0` rather than 9.0.1 (2026-12-19) keeps
  margin on the age rule for the phase's lock commit.
- **Alternatives.**
  - A stdlib polling watcher (stat the capped tree every 100 ms). No new crate, identical on every platform. But
    the CPU cost grows with the tree (up to 200 000 stats a tick at the caps), and edits inside one tick coalesce by
    accident. Kept as the fallback if the operator rejects new crates: see plan § Operator decisions.
  - Linux inotify over `libc` plus polling elsewhere. Rejected: unsafe FFI and two code paths.

## R9. Debounce, mapping and the change stream (FR-013 to FR-015)

- **Decision.**
  - **Watch set.** The watcher watches the project root non-recursively, `.specify/` non-recursively, the feature
    directory recursively to depth 3, `.specify/memory/` and `.specify/workflows/runs/` recursively. Raw events are
    filtered to the paths in [contracts/event-mapping.md](contracts/event-mapping.md), which drops editor temporary
    files. When `feature.json` changes, the feature directory is resolved again and, if it moved, re-watched.
  - **Debounce.** A path settles 50 ms after its last raw event. Because of the quiet period, a write, a temporary
    file plus a rename, and a burst of writes each settle as one change of the final path. The window is a `Limits`
    field, and the tests run with a fake clock.
  - **Mapping.** Each settled path maps to one `ResourceRef` by the table in
    [contracts/event-mapping.md](contracts/event-mapping.md), which follows the spec's US3 scenarios and 018's "Reads
    a change covers". The resources of one settled window are deduplicated and emitted in a fixed order (project,
    feature-list, then by feature id, then workflow-runs).
  - **Stream.** Each `Subscription` has its own `seq` counter and a bounded queue of `Limits.queue` events. Its first
    event is `reset` `opened` at 1.
    - When the queue is full, the queued events are dropped and one `reset` `overflow` is queued with the next
      `seq`.
    - When notify reports an error, `Rescan` or a queue overflow of its own, every subscription gets `reset` `gap`.
    - This mission never emits `provider-restart` (spec FR-015).
    - When the root disappears or becomes unreadable, the watcher stops, and each subscription yields
      `StreamItem::Ended(EndReason::RootUnavailable)` after its queued events. Nothing follows that.
  - **Architecture.** One watcher thread per `Reader` owns the notify watcher and the debouncer, and fans settled
    events out to the subscriptions through their bounded queues. The debounce and mapping logic is a pure state
    machine (`Debouncer::push(path, now)`, `Debouncer::settle(now) -> Vec<ResourceRef>`), tested without the file
    system. The real-file tests cover only the notify integration: atomic save, the directory appearing, the root
    vanishing, and latency.
- **Rationale.** A pure state machine makes the seq, reset, overflow and coalescing rules exhaustively testable and
  deterministic. A 50 ms window leaves about 200 ms of the budget for the backend and scheduling.

## R10. Tests and oracles (FR-021, FR-022, FR-025)

- **Decision.** Every test is an integration test under `crates/studio-spec-kit/tests/` (constitution VIII), red
  first. The oracles:
  - **Snapshot (`snapshot.rs`).** For each situation of the generated `contracts/fixtures/spec-kit.fixtures.json`,
    the reader opens the situation's raw tree under `contracts/spec-kit/fixtures/`, answers every listed
    `{ op, params }`, and compares with `document` as a `serde_json::Value`. An expected difference must be listed
    in the test's exception table with the PROVENANCE.md hand edit that causes it, for example a feature that exists
    only as a model replacement. The table starts empty. Any entry needs review, and no exception is open-ended.
    The test also fails if a situation yields zero reads.
  - **Coherence (`coherence.rs`).** Over each situation's reader output: rules 1 to 4 and 6 of 018's data-model §
    Coherence, and derivation invariants 1 to 8, re-stated in Rust from the normative text. The JS checks are not
    called.
  - **Damaged (`damaged.rs`), limits (`limits.rs`), trust (`trust.rs`).** The trees are built in a temporary
    directory from a copy of a fixture tree, plus one change per case. The cases are US2 and US4 and spec FR-022's
    list. Each asserts the answer, the schema validity (R7) and the diagnostics.
  - **Schema (`schema.rs`).** The validator's keyword and pattern coverage over the bundle, and one seeded
    violation per keyword.
  - **Watcher logic (`stream.rs`).** The pure debouncer and stream: seq, opening reset, overflow, gap, ended,
    coalescing, the mapping table row by row, and no `provider-restart`.
  - **Watcher on disk (`watch.rs`).** Atomic save gives exactly one event, then US3 scenarios 2 to 4 and 10 and the
    root vanishing, on real temporary trees. It waits for each event with a timeout (2 s) and never sleeps to assert
    absence longer than the debounce window plus 100 ms.
  - **Latency (`latency.rs`).** 100 single-file edits, spaced 120 ms apart. The time is measured from just before
    each write to the event's arrival at the subscriber. The test asserts p95 ≤ 250 ms and prints the p50, p95 and
    max for the phase evidence. It runs in the normal `cargo test` (no `#[ignore]`), so the `rust` gate enforces it.
  - **Boundary (`boundary.rs`).** The source scan of R3.
- **Temporary trees.** Tests use `std::env::temp_dir()` with a per-test unique folder and remove it, with no
  `tempfile` crate. Paths in assertion messages are relative to the tree, so logs carry no absolute path
  (constitution VII).

## R11. Guards: no-parse allow-list and the C-009 term (FR-023)

- **Decision.** Two hygiene lists gain exactly one entry each, test-first:
  - `scripts/spec-kit-contract/no-parse.mjs` `REFERENCE_ALLOW_LIST` gains `crates/studio-spec-kit/tests/`.
    `no-parse.test.mjs` asserts the exact list, that a file under `crates/studio-spec-kit/src/` naming the raw-tree
    path still fails, and that the real tree passes. The crate's `src/` never names the raw trees: the path reaches
    the reader only as a test argument.
  - `scripts/terminology.mjs` `SPEC_KIT_UPSTREAM_TERM_PATHS`: the reader crate uses Spec Kit's term "feature" at the
    boundary, as 018's structs do. 018 R18 requires each new path to get **its own operator decision**, recorded as
    a `c009-exception` row. The plan proposes the entry `crates/studio-spec-kit/`, a directory entry covering its
    `src/` and `tests/`. It is not applied without that row. See plan § Operator decisions, D-1.
  - Spec Kit's raw-tree path fragment does not appear in this feature's own documents (`specs/037-spec-kit-reader/`),
    so that directory needs no allow-list entry. The documents name the trees as "018's raw fixture trees" and the
    directory `contracts/spec-kit/fixtures/`.
- **Rationale.** Both guards were designed in 018 to open exactly for this reader, and the openings stay as narrow
  as the crate's test directory and the crate.

## R12. Wire test drift: enums and requiredness (#236, FR-024)

- **Decision.** `crates/studio-core/tests/spec_kit_wire.rs` gains two comparisons over the bundle and the structs:
  - **Enum value sets.** For every schema enum (and `const` in a union branch), the set of values must equal the
    values the Rust type serializes. The values are collected by serializing every variant, from a per-type variant
    list the test declares. Next to each list, a helper with an exhaustive `match` over the enum and no wildcard arm
    fails to compile when a variant is added but not listed.
  - **Requiredness.** For every object field, whether it is required in the schema must equal whether the struct
    accepts a document without it. This is probed by deserializing a minimal valid example with that one field
    removed. A required field must fail, an optional one must pass.

  The red cases are seeded schema copies in the test (an extra enum value, a field made optional) and fail with the
  component, the field and the difference. This lands as phase 1, before anything else in the mission.
- **Rationale.** Serde attributes are the ground truth of what Rust accepts, so probing behaviour catches
  `#[serde(default)]` and `Option` drift alike.
- **Alternatives.** Parsing the struct source. Rejected: fragile.

## R13. CI cost (SC-006, #233)

- **Decision.** The budgets are relative to main's CI at the phase-1 base, as in 018:
  - the `rust` gate step grows by at most 45 s;
  - the `proof (rust)` leg by at most 60 s;
  - the `contract` and hygiene legs by at most 10 s each. They only see the two list entries (R11) and their tests.

  Phase 1 records the base figures from main's CI run at the phase-1 base. The last phase records the figures and
  their growth in `docs/ci.md` § Performance budgets. If a budget is exceeded, the phase stops for the operator, and
  this plan picks no mitigation in advance. Expected costs: the latency test about 14 s, the watcher tests about 5 s,
  and the new crate's compile about 15 s cold. No plant is added: the existing rust plants already prove the
  `cargo test --workspace` command that runs the new tests.
- **Rationale.** `#233` tracks main's existing overrun. This mission is held to its own growth.
