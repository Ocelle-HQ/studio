# Research: Spec Kit reader and file watcher (Rust)

Decisions for [plan.md](plan.md). Each entry gives the decision, the rationale and the alternatives. "Operator
decision" marks a choice that is the operator's, not the plan's. Those choices are recorded with
`record-gate.sh` and never assumed. Squad round 1 (`reviews/plan/round-1/refute.md`) changed R2 to R14; its fork
answers are cited where they apply.

## R1. Crate, name and dependency direction (FR-001, FR-002)

- **Decision.** A new crate `crates/studio-spec-kit` (package `studio-spec-kit`, library `studio_spec_kit`), listed in
  the root `Cargo.toml` `members`, with `publish = false` from `[workspace.package]`. The root manifest has no
  `default-members` on main, so every member is a default member. If 034-apps-story-suites lands `default-members`
  first, the crate is added to that list at the merge (see plan § Paths shared with other missions).
  - Its dependencies are:
    - `studio-core` (path) for `studio_core::spec_kit`, and only that module (R3 § Boundary scan);
    - `serde` and `serde_json` (workspace);
    - `libc` (workspace pin `=0.2.191`, already locked) for the `O_NONBLOCK` constant in `safe.rs` only (R3);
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
  - `Reader::open(root, Limits) -> Result<Reader, OpenError>`, which validates the `Limits` (R4) and canonicalizes
    the root once;
  - one method per read;
  - `Reader::subscribe() -> Result<Subscription, ReaderError>`;
  - `Reader::diagnostics()`.

  The API is listed in [contracts/reader-api.md](contracts/reader-api.md).
  - A read that declares a 404 returns `Result<Found<T>, ReaderError>`, where `Found` is `Ok(T)` or
    `NotFound(NotFound)`. The three reads that declare no refusal (`getProject`, `listFeatures`,
    `listWorkflowRuns`) return `Result<T, ReaderError>`, so the types forbid a 404 there. The fourth operation 018
    lists without a refusal, `streamChanges`, is `subscribe`, typed as `Result<Subscription, ReaderError>`.
  - `ReaderError` is `Unavailable { reason }` (`root-missing`, `root-unreadable`, or `watcher-start` from
    `subscribe` only) or `Malformed { operation, field }` (a document failed R7's check, a reader defect).
  - **Mapping to the port, the input #35 implements without changing the port.** The port (`SpecKitClient`,
    `packages/mission-shell/src/contract/spec-kit-port.ts`) has read failure kinds `service-missing`, `transport`,
    `malformed`, `unsupported-version` and `not-found`, and a stream `failed` change with reason `unavailable`. The
    intended mapping is: a read's `Unavailable` → `transport`; `Malformed` → `malformed`; `Found::NotFound` → the
    404 body (`not-found`); `subscribe`'s `Err(Unavailable)` and every `StreamItem::Ended(_)` → a stream `failed`
    with reason `unavailable`. `service-missing` (no reader behind the host) and `unsupported-version` stay #35's.
    It is not a one-to-one mapping, and #35 owns the final choice.
  - `OpenError` is `Unavailable(UnavailableReason)` or `InvalidLimits { field }`. An invalid `Limits` is the
    host's programming error, kept apart from the port-mapped `ReaderError`.
  - Reads are stateless: each walks the files again and caches nothing. Agreement between reads made at the same
    moment comes from computing every document from the same files. The change stream tells a consumer when to read
    again. Reads never start the watcher; only the first `subscribe` does.
  - `Reader: Send + Sync` and `Subscription: Send`, so a host can share an `Arc<Reader>` across `spawn_blocking`
    calls while a subscription is open. A compile-time assertion in `tests/api.rs` pins both.
  - A doc-hidden test surface (`studio_spec_kit::testing`, contracts/reader-api.md § Test surface) exposes the pure
    debouncer, an injectable event source, the `safe_open` hooks and the pre-validation hook. The tests reach
    `gap`, `overflow`, the watcher failure, the check-to-open swap and `Malformed` only through it.
- **Rationale.** The crate stays free of a runtime choice, tests stay deterministic, and 016 and 017's hosts keep
  their own runtime. Statelessness removes cache invalidation as a source of stale data, and the caps (R4) bound the
  cost of each read.
- **Alternatives.** An async API on tokio. Rejected: it adds a runtime to a library that does blocking file I/O
  anyway. A cached model invalidated by the watcher. Rejected for this mission as premature; the hosts can cache
  above the API. An infallible `subscribe` that reports a start failure as its first item. Rejected: the port maps a
  failed subscription directly, and a `Result` makes the failure impossible to miss.

## R3. Path safety: the file actually opened (FR-017, FR-018)

- **Decision.** Every file the reader opens goes through one function, `safe_open(root, rel)`, in `safe.rs`:
  1. `rel` is a `RelPath` (no leading `/`, no `..` segment, no backslash), else not present.
  2. The joined path is canonicalized. If the result is not under the canonical root, the entry is not present and
     a diagnostic `symlink-outside-root` is recorded. A canonicalization error from a loop is `symlink-loop`.
  3. The canonical path's metadata must say regular file. A directory is handled by the walk; a FIFO, socket or
     device is not present, with the diagnostic `not-a-regular-file`.
  4. The file is opened read-only through `OpenOptions::new().read(true)`, with `custom_flags(libc::O_NONBLOCK)` on
     Unix, so a FIFO swapped in after step 3 cannot block the open. No `write`, `append`, `create`, `truncate` or
     `create_new` call appears on it. The handle's own `metadata()` must again say regular file (else
     `not-a-regular-file`).
  5. The handle itself is verified:
     - **Linux.** `std::fs::read_link("/proc/self/fd/<n>")`, with `<n>` from `AsRawFd` (no `unsafe`), must equal the
       canonical path of step 2. A path outside the canonical root is `symlink-outside-root`; another path inside it
       is `changed-during-read`; either way the entry is not present. If `/proc/self/fd` cannot be read, the entry is
       not present and `handle-unverified` is recorded (fail closed; `/proc` is mounted on every supported Linux
       desktop and on the CI runner).
     - **macOS and other Unix.** std exposes no handle-to-path call. The handle's `(dev, ino)` is compared with the
       canonical path's; this narrows the check-to-open window but does not close it, because the comparison follows
       the path again. It is a documented limit in the crate README.
     - **Windows.** std exposes no stable file id, so step 5 is skipped. The check-to-open window is a documented
       limit in the crate README.

     (Operator answer (a) to PLAN-RUST-HOST-1-001: std only, `/proc/self/fd` on Linux, the other platforms a
     documented limit.)
  6. At most `Limits.read_cap` bytes are read through `Read::take`. If the byte count read differs from the
     metadata size, the bytes read are served and `size` follows them (R6).

  A doc-hidden hook (`testing::Hooks`, contracts/reader-api.md) runs between steps 2 and 4 and between the metadata
  read and the read of step 6. `trust.rs` uses it to swap a path component for a symlink out of the root after the
  check (Linux: not present, `symlink-outside-root` or `changed-during-read`) and to grow a file during a read
  (`size` equals the bytes served).

  Directory walks use `symlink_metadata` and apply steps 1 and 2 to every symlinked entry before descending. The
  watcher applies steps 1 and 2 to every directory before watching it (R9).
- **Boundary scan (`tests/boundary.rs`).** The scan reads the crate's `src/` with comments and string literals
  removed and matches word-bounded API paths, not substrings:
  - banned everywhere: `std::process`, `Command`, `File::create`, `File::options`, `fs::write`, `fs::copy`,
    `hard_link`, the symlink-creating calls (`os::unix::fs::symlink`, `symlink_file`, `symlink_dir`; the
    read-only `symlink_metadata` stays allowed), `DirBuilder`, `create_dir`, `fs::remove_`, `fs::rename`, `set_permissions`, `set_times`,
    `set_modified`, `unsafe`, `extern`;
  - `OpenOptions` and `libc::` are allowed in `safe.rs` only, and there only as `OpenOptions::new().read(true)`
    with `custom_flags(libc::O_NONBLOCK)`; any `.write(`, `.append(`, `.create(`, `.create_new(` or `.truncate(` in
    `safe.rs` fails;
  - every `studio_core::` path in `src/` is under `studio_core::spec_kit` (studio-core has tokio `process` and
    `Command` in its supervisor, which the reader must not reach);
  - `src/lib.rs` carries `#![forbid(unsafe_code)]`;
  - `EvidenceWorkflowRun` does not appear in `src/` (R13: the rust plant's target);
  - the scanner function has seeded samples: allowed ones (`write!` in a `Display` impl, `#[serde(rename = "x")]`,
    the allowed read-only `OpenOptions` in a `safe.rs` sample) must pass, and one prohibited sample per banned path
    must fail.
- **Tree check.** `trust.rs` and `damaged.rs` snapshot every tree they build (relative paths, sizes, modification
  times and content hashes) before and after the reads and subscriptions of each case, and assert equality (SC-004).
- **Rationale.** Checking the path alone leaves a swap window; verifying the opened handle closes it where std
  allows. One choke point makes it reviewable.
- **Alternatives.**
  - Per-component opens with `O_NOFOLLOW` (`openat`, or `openat2` with `RESOLVE_BENEATH` on Linux) through the pinned
    `libc`. It covers every Unix but needs `unsafe` FFI; not chosen by the operator (option (b)).
  - Keeping the path-based `(dev, ino)` check on every platform and downgrading FR-018 to a documented limit. Not
    chosen (option (c)).
  - The `cap-std` crate. Rejected: a large dependency for one function.

## R4. Caps and `Limits` (FR-019)

- **Decision.** The values are fields of `Limits`, and `Limits::default()` holds them:

  | Cap | Default | Past the cap |
  |---|---|---|
  | Per-file read (`read_cap`) | 1 MiB (4 × `DOCUMENT_TEXT_CAP`) | Only the first 1 MiB is read. Document text is cut at `DOCUMENT_TEXT_CAP`, as the contract says. A tasks document or checklist is parsed from that prefix only, and the rest gives one `section` unknown entry at the first line not read. A JSON file larger than the cap is unreadable. |
  | Features (`max_features`) | 1000 | The first 1000 ids in ascending order. |
  | Documents per feature (`max_documents`) | 200 | The first 200 paths in byte order. |
  | Workflow runs (`max_runs`) | 200 | The first 200 run ids in ascending order. |
  | Steps per run (`max_steps`) | 200 | The first 200, in `state.json` order (R14). |
  | Depth below a feature folder (`max_depth`) | 2 (`checklists/x.md`, `contracts/x`) | Deeper entries are not listed and not watched. |
  | Events queued per subscriber (`queue`) | 1024 | R9's `reset` `overflow`. |
  | Directory watches (`max_watches`) | 4096 | The directory is not watched; `cap watches` and one `reset` `gap` (R9). |
  | Pending unsettled paths (`max_pending`) | 4096 | The pending set is dropped, the index rebuilt, `reset` `gap` (R9). |
  | Raw events between the backend and the watcher thread (`raw_queue`) | 4096 | As `max_pending`. |

  Every cap hit records a `cap` diagnostic naming the cap and the directory. Tests exercise each cap at its bound
  (exactly the cap, cap + 1) with small `Limits` values passed in, so the suite builds no 1000-folder trees. The
  per-file cap also gets a sparse-file case (`File::set_len` to 8 GiB) as `tasks.md`, as a document and as a JSON
  file: each read returns within 2 s with the capped answer and a `cap read` diagnostic, which only a reader that
  stops at the cap can do.
- **Validation: one behaviour in every build.** `Reader::open` calls `Limits::validate()`; a field outside its range
  (data-model § Limits) gives `OpenError::InvalidLimits { field }` in debug and release alike. Nothing is clamped.
  `limits.rs` tests each field at its bound: the bound is accepted, one past it is refused with that field's name.
- **Rationale.** Spec Kit repositories hold tens of features. The caps are two orders of magnitude above that, and
  low enough that one read stays within a few MiB of memory. The `Count` range (0..1000000) admits them all. The
  watch cap covers the fixed targets, 1000 feature folders with their subfolders and 200 run folders in the usual
  case, and stays below Linux's default inotify watch limit.
- **Alternatives.** No caps, with streaming. Rejected: #34 requires caps. Clamping an invalid `Limits`. Rejected: a
  silent change of a caller's value hides a programming error.

## R5. Feature location and folder names (FR-004, FR-005)

- **Decision.**
  - The feature directory is always `specs` at the root, Spec Kit 1.4.8's `SPECS_DIR`
    (`create-new-feature.sh`). If `specs` does not exist, the list is empty and `featureDirectory` is still
    `specs`, as `empty-project` shows.
  - `.specify/feature.json` is neither read nor watched. In 1.4.8 it persists `FEATURE_DIR=specs/<branch>`, the one
    active feature's folder, and `common.sh` reads it back as that folder; this repository's own copy names
    `specs/037-spec-kit-reader`. Reading it as the folder that holds the features would list a feature's
    `checklists/` and `contracts/` as features. (Operator answer (a) to PLAN-CORRECTNESS-1-001; PLAN-CORRECTNESS-1-006
    is moot under it.)
  - A direct subfolder of `specs` whose name matches `^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$` is a feature. Features
    are ordered by `id` ascending, byte order (data-model § Feature list).
  - A non-matching folder records `not-a-feature-id`. A plain file directly in `specs` is ignored.
- **Test.** `trust.rs` builds copies of a fixture tree with a `.specify/feature.json` naming `specs/<F>`, another
  directory, an absolute path, a `..` path and invalid JSON, and asserts that every read equals the read of the same
  tree without the file and that the file is never opened (the `Hooks` open log). `watch.rs` writes it during a
  subscription and proves no event with the sentinel rule of R10.
- **Rationale.** This is what 1.4.8 writes and the contract's feature id rule; it covers sequential, timestamped and
  unnumbered names alike.
- **Alternatives.** The parent of a valid `feature_directory`, `specs` as fallback (option (b) of the fork). Not
  chosen by the operator.

## R6. Parsing (FR-006 to FR-009)

- **Decision.** The parsing is hand-written and line-based, with no Markdown or YAML crate:
  - **Text.** If the file is at most `DOCUMENT_TEXT_CAP` bytes, the whole file must be valid UTF-8, or it is
    `binary` with its size; a file whose last code point is incomplete is `binary` too. Only when the file exceeds
    `DOCUMENT_TEXT_CAP` is the prefix cut on a code-point boundary: an incomplete sequence straddling the cut is
    dropped from the served text, and the result is `truncated: true` with the original size. Invalid UTF-8 anywhere
    in the served bytes gives `binary`. `size` is the file's metadata size when cut, and the byte length of the text
    otherwise. If the file changed between the metadata read and the read (R3), `size` is the count of bytes
    actually read. `damaged.rs` covers both sides: under the cap with an incomplete last code point (`binary`), and
    over the cap with a code point split at the cut (text, `truncated`, the partial code point dropped).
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
  - **Document kinds: the one rule.** From the exact stock file names at depth 1 (`spec.md`, `plan.md`, `tasks.md`,
    `research.md`, `data-model.md`, `quickstart.md`), `checklists/*.md` as `checklist`, and `contracts/*` as
    `contract`. Every other non-ignored file at depth 1 or 2 is `unknown`, with an `UnknownEntry` of `rawKind`
    `file` and an `unknown-content` evidence item, as the `unknown-content` fixture lists `handover.txt`. The reader
    never emits `other`. Matching is case-sensitive, lower case (spec § Edge cases). `damaged.rs` covers a `.txt`, a
    `.md` with a non-stock name, a binary file and a non-`.md` file under `checklists/`. (Operator answer (a) to
    PLAN-CONTRACT-1-003: a plan-level rule inside the contract as it stands, no contract change.)
  - **Ignored names.** Entries whose name starts with `.`, ends with `~` or equals `4913` are ignored by the reads
    and by the watcher alike ([contracts/event-mapping.md](contracts/event-mapping.md) § Ignored names). Ignoring
    them in both places keeps the reads and the events consistent.
  - **Document paths.** Every `DocumentRef.path`, every `document` resource path (reads and events) and the
    `path` parameter of `document_content` are root-relative, `/`-separated: `specs/<F>/<q>`.
  - **Project fields.** `specKitVersion` and `integration` come from `.specify/init-options.json`
    (`speckit_version`) and `.specify/integration.json`, under PROVENANCE.md's mapping. `constitution` is present
    when `.specify/memory/constitution.md` is a file. Reasons for `unknown` come only from each field's reason set
    (coherence rule 5): `specKitVersion` `no-marker` or `unreadable`; `integration` and the title `not-recorded` or
    `unreadable`.
  - **Stage.** The evidence list is built first. The stage is then computed from the evidence list by the rows of
    `contracts/spec-kit/read-model/stage-derivation.md`, in order, in one function with one match arm per row. No
    other code path sets a stage. `tests/derivation.rs` builds one tree per row (R10).
- **Rationale.** The inputs are line-oriented templates. A general Markdown parser would add a dependency without
  adding recognition the fixtures need. A table-shaped function maps one to one to the normative table.
- **Alternatives.** `pulldown-cmark`. Rejected: dependency weight. Reading the stage table's YAML at run time.
  Rejected: the reader would need a YAML parser and the table is versioned with the contract. A kind rule that
  separates `other` from `unknown` in the read model (option (b) of the fork). Not chosen by the operator.

## R7. Schema check before serving (FR-012)

- **Decision.** The crate embeds the generated bundle `contracts/fixtures/spec-kit.openapi.json` (`include_str!`)
  and validates each document against its component before it is returned. The validator is a small in-crate
  walker over the keywords present in the bundle:
  - validated: `type`, `const`, `enum`, `properties`, `required`, `additionalProperties: false`, `minLength`,
    `maxLength`, `minimum`, `maximum`, `minItems`, `items`, `$ref`, `oneOf` with `discriminator.propertyName`,
    `format: date-time` (RFC 3339, checked by hand), `pattern` and `x-document-text-cap` (the byte rule);
  - `pattern` by a fixed table keyed by the exact pattern string. There are five on main: `RelPath`, the schema
    version, the feature id, the task id and the story id. They are written by hand, because the `RelPath` pattern
    uses look-ahead, which Rust's `regex` has no support for;
  - ignored annotations: `description`, `title` and `discriminator.mapping` if present.

  The walker reads keywords only at schema positions, never as names inside a `properties` map. An unknown keyword
  or an unknown pattern is a validator error, so a contract change that adds a construct fails the reader's tests
  until the validator learns it (fail closed). `schema.rs` walks the whole bundle and asserts that the validator
  knows every keyword and every pattern in it.
- **Single-read coherence.** The pre-serve check also applies what one document can show on its own: coherence
  rule 5 (each `UnknownValue` reason is in its field's set), and the derivation invariants that one `FeatureDetail`
  or `FeatureSummary` can show (invariants 1 to 3 and 5 to 8 of 018's stage-derivation text). A violation returns
  `Malformed` like a schema violation.
- **`Malformed` on the read path.** Every read passes its built document through one function before serving it.
  The doc-hidden pre-validation hook (`testing::Hooks`) can corrupt the document there. `schema.rs` uses it to
  assert, for each of the seven reads, that the read returns `ReaderError::Malformed` naming its operation and the
  field's JSON pointer, and returns no document. `schema::validate(component, &Value)` stays public for the
  per-keyword seeded violations. The reader's own output over every fixture and damaged tree must never produce
  `Malformed`.
- **Rationale.** The Rust structs check shape only (018 R9). Ranges, patterns and the text cap live in the schema.
  Validating against the generated bundle keeps one source of truth, and the fail-closed keyword table keeps the
  validator honest as the contract moves.
- **Alternatives.**
  - The `jsonschema` crate. Rejected: large dependency tree, and the `RelPath` look-ahead needs `fancy-regex`.
  - Hand checks per struct. Rejected: a second copy of the schema that drifts.

## R8. File watcher backend (FR-013, FR-016, FR-027)

- **Decision (operator decision D-2, option a, recorded in `approvals.md` as `watcher-backend`).** `notify`
  `=9.0.0` (published 2026-11-21) with its default features: inotify on Linux, FSEvents on macOS,
  `ReadDirectoryChangesW` on Windows. No `notify-debouncer-*` crate. Debouncing and coalescing are R9's own code,
  because the reader maps settled paths to resources anyway.
  - The backend is built with an explicit `Config`: `with_follow_symlinks(false)`, and `event_kinds` set to create,
    modify (data, metadata, name) and remove, with no access kinds (the default mask includes `ACCESS_OPEN`, which
    would turn every read into an event). Only `RecursiveMode::NonRecursive` is used (R9).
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
    accident. Not chosen (D-2 option b).
  - Linux inotify over `libc` plus polling elsewhere. Rejected: unsafe FFI and two code paths.

## R9. Watch set, debounce, mapping and the change stream (FR-013 to FR-015)

- **Decision.**
  - **Watch set: reader-managed, non-recursive, inside the root.** The watcher adds one `NonRecursive` watch per
    directory it needs, never a recursive one. The targets are root-relative directories:
    - the root itself (to see `.specify/` and `specs/` appear or go), `.specify`, `.specify/memory`,
      `.specify/workflows`, `.specify/workflows/runs`, and each run folder `runs/<id>` up to `max_runs`;
    - `specs`, each feature folder `specs/<F>` up to `max_features`, and each subfolder of a feature folder down to
      `max_depth` (with the default 2, the folders at depth 1 such as `checklists/` and `contracts/`).

    Before each watch is added, R3 steps 1 and 2 are applied to the directory: a symlinked directory is never
    watched (outside the root it records `symlink-outside-root`; inside, its target is seen only where the target is
    itself a target, a limit in the crate README). A raw event whose path lies under a symlinked entry is dropped.
    `.specify/feature.json` is never a target, and its events map to nothing (R5).
  - **Targets that appear and disappear.** A target that does not exist is seen through its nearest existing
    ancestor, which is itself a target (the chain runs from the root). When a directory settles as added, the watcher
    adds its watch, lists it (capped), adds watches for its sub-targets and treats each entry found as added, so
    content created before the watch was in place is not missed. When a directory settles as removed, its watch and
    the watches below it are dropped.
  - **A failed watch add.** `PathNotFound` means the directory vanished in between: it is treated as removed and
    stays visible through its ancestor. Any other error (the OS watch limit, I/O) records `watch-failed` and sends
    `reset` `gap` to every subscription; the watcher keeps running with the watches it has. Reaching `max_watches`
    records `cap watches` and sends one `reset` `gap`.
  - **Bounded input.** The notify handler feeds a bounded `sync_channel` of `Limits.raw_queue` events with
    `try_send`; the pending map holds at most `Limits.max_pending` paths. When either is full, the watcher drops the
    pending set, rebuilds its index from a capped scan and sends `reset` `gap` to every subscription.
  - **Debounce.** A path settles 50 ms after its last raw event. Because of the quiet period, a write, a temporary
    file plus a rename, and a burst of writes each settle as one change of the final path. Access-kind events are
    dropped before they reach the pending map. The window is a `Limits` field, and the tests run with a fake clock.
  - **Settling.** The pure debouncer is `Debouncer::push(RawEvent, now)` and
    `Debouncer::settle(now, probe: &dyn Probe) -> Settled`. `Probe` is injected: `kind(path)` answers `File`, `Dir`
    or `Absent`, and `list(dir)` answers a capped listing. `Settled` holds the `ResourceRef`s to emit and the
    watches to add and drop. The index holds the files and the directories the watch set covers (feature subfolders
    included). A settled directory expands to its entries (added: the listing; removed: the index entries under it),
    each mapped by the table, except under `specs` and `specs/<F>`, whose `feature-list` already covers every read
    of each feature added or removed. This signature is the one in data-model.md and contracts/reader-api.md.
  - **Mapping.** Each settled path maps to resources by the table in
    [contracts/event-mapping.md](contracts/event-mapping.md), which follows the spec's US3 scenarios and 018's "Reads
    a change covers". A `document` resource carries the root-relative path `listDocuments` serves. The resources of
    one settled window are deduplicated and emitted in a fixed order (project, feature-list, then by feature id,
    then workflow-runs).
  - **Stream.** Each `Subscription` has a bounded queue of `Limits.queue` items. Items are queued without a `seq`;
    the `seq` is assigned when an item is delivered to the subscriber, as the last delivered `seq` + 1. Its first
    item is `reset` `opened`, delivered at 1.
    - When the queue is full, the queued items are dropped and one `reset` `overflow` is queued; it is delivered with
      the last delivered `seq` + 1, so no number is consumed by a dropped event.
    - When notify reports an error, a `Rescan` flag or lost events of its own, or R9's bounded input fills, every
      subscription gets `reset` `gap`.
    - This mission never emits `provider-restart` (spec FR-015).
    - **End.** When the root disappears or becomes unreadable (the root watch reports it removed, moved or changed
      in metadata, and `read_dir` of the root then fails), the watcher stops, and each subscription yields
      `StreamItem::Ended(EndReason::RootUnavailable)` after its queued items. A panic in the watcher loop is caught
      (`catch_unwind` around the loop) and ends every subscription with `Ended(EndReason::WatcherFailed)`. Dropping
      the `Reader` stops the thread and ends every subscription with `Ended(EndReason::ReaderDropped)`. Nothing
      follows `Ended`.
    - **Start.** The first `subscribe` builds the backend and spawns the thread with `std::thread::Builder`. A
      backend that fails to start, or a thread that fails to spawn, returns
      `Err(ReaderError::Unavailable { reason: watcher-start })`; an unreadable root returns `root-unreadable`.
  - **Architecture.** One watcher thread per `Reader` owns the notify watcher and the debouncer, and fans settled
    events out to the subscriptions through their bounded queues. The debounce and mapping logic is a pure state
    machine, tested without the file system through the test surface. The real-file tests cover the notify
    integration only.
- **Rationale.** A pure state machine makes the seq, reset, overflow and coalescing rules exhaustively testable and
  deterministic. A 50 ms window leaves about 200 ms of the budget for the backend and scheduling. Non-recursive
  watches managed by the reader are the only way to keep the watch set inside the root and within the depth and
  count caps, because notify's recursive mode has no depth and follows a symlinked root.

## R10. Tests and oracles (FR-021, FR-022, FR-025)

- **Decision.** Every test is an integration test under `crates/studio-spec-kit/tests/` (constitution VIII), red
  first, after the phase's scaffold commit (plan § Phases). The oracles:
  - **Snapshot (`snapshot.rs`).** For each situation of the generated `contracts/fixtures/spec-kit.fixtures.json`,
    the reader opens the situation's raw tree under `contracts/spec-kit/fixtures/`, answers every listed
    `{ op, params }`, and compares with `document` as a `serde_json::Value`. An expected difference must be listed
    in the test's exception table with the PROVENANCE.md hand edit that causes it, for example a feature that exists
    only as a model replacement. The table starts empty. Any entry needs review, and no exception is open-ended.
    The test also fails if a situation yields zero reads.
  - **Coherence (`coherence.rs`).** Over each situation's reader output: rules 1 to 6 of 018's data-model §
    Coherence (rule 5, the reason set per field, included), and derivation invariants 1 to 8, re-stated in Rust from
    the normative text. The JS checks are not called. `damaged.rs` and `trust.rs` apply rule 5 to every document they
    get.
  - **Derivation (`derivation.rs`).** One built tree per stage-derivation row 1 to 8, plus the boundary cases (all
    tasks checked with `unknownLines` > 0 gives `implementing`; a `tasks.md` with zero tasks gives row 5). It
    asserts the stage and the required evidence, and fails if a row is not exercised. The fixtures reach only rows
    3, 4, 6 and 8.
  - **Damaged (`damaged.rs`), limits (`limits.rs`), trust (`trust.rs`).** The trees are built in a temporary
    directory from a copy of a fixture tree, plus one change per case. The cases are US2 and US4 and spec FR-022's
    list, and these named ones:
    - damaged: the UTF-8 cases of R6 on both sides of the cap; the kind-rule files of R6; no, unreadable and invalid
      `init-options.json` and `integration.json`, and a spec with no level-1 heading, each asserting its reason;
      the run cases of R14;
    - limits: each cap at its bound; the sparse file of R4; each `Limits` field at its bound (R4);
    - trust: the symlink, loop and cap cases; the `feature.json` cases of R5; a FIFO as a document (Unix; the read
      returns within 2 s, `not-a-regular-file`); the check-to-open swap and the growing file through the hooks
      (R3); `document_content` NotFound without opening the file for a root-level `.env`, `.git/config`, a dotfile
      in the feature folder, a file deeper than `max_depth`, a path under another feature, the document past
      `max_documents` and a feature-relative path (contracts/reader-api.md);
    - every case asserts the answer, the schema validity (R7), the diagnostics and the unchanged tree (R3 § Tree
      check).
  - **Schema (`schema.rs`).** The validator's keyword and pattern coverage over the bundle, one seeded violation
    per keyword, and `Malformed` on each of the seven reads through the pre-validation hook (R7).
  - **API (`api.rs`).** The compile-time `Send + Sync` assertion for `Reader` (phase 3), then `Send` for
    `Subscription` and two threads reading from one `Arc<Reader>` while a subscription is open (phase 5).
  - **Watcher logic (`stream.rs`).** Through the test surface: seq assigned at delivery, the opening reset,
    overflow with a queue of 2 and a burst (including the queue filling again right after the reset), gap from an
    injected error, `Rescan`, lost events and a full `max_pending` or `raw_queue`, each `EndReason` (root gone, an
    injected backend start error returning `Err`, an injected panic in the loop, the `Reader` dropped), coalescing,
    the mapping table row by row with the exact resource JSON (root-relative `document` paths), directory expansion,
    dropped access events, and no `provider-restart`.
  - **Watcher on disk (`watch.rs`).** On real temporary trees: an atomic save gives exactly one event; US3 scenarios
    2 to 4 and 10 (`feature.json` written: no event); a `checklists/` folder moved as a whole (`documents` F); the
    first run in a tree without `.specify/workflows/runs/`; `specs/` created, then an edit under it; `memory/`
    created; a symlinked feature folder, feature subfolder, `.specify/memory` and `.specify/workflows/runs` pointing
    outside the root, with a write outside the root giving no event and no watch outside it; reading every document
    while subscribed giving no event; the root removed; the root becoming unreadable.
    - **Waiting and absence.** It waits for each event with a 2 s timeout. Absence is proven with a sentinel, never
      with a sleep: after the operation under test, the test writes `.specify/memory/constitution.md`, and the next
      items must be exactly the expected events followed by the sentinel's `project` event, with consecutive `seq`.
    - **Unreadable root.** A root-independent trigger always runs: the root directory is replaced by a regular file
      of the same name, which reads report as `root-unreadable` and which ends a subscription with
      `RootUnavailable`. The `chmod 000` case also runs when the effective uid is not 0 (read as the owner of
      `/proc/self`); the CI runner (ubuntu-24.04, non-root) gives its evidence in the `rust` job log. Under uid 0,
      where the story flow runs, a directory stays readable after `chmod 000`, so that case prints
      `chmod case not run: uid 0` and the phase evidence cites the CI job instead.
  - **Latency (`latency.rs`).** 100 single-file edits, spaced 120 ms apart. The time is measured from just before
    each write to the event's arrival at the subscriber. The test asserts p95 ≤ 250 ms and prints the count, p50,
    p95 and max on success and in its failure message, so a flake reads differently from a regression in the job
    log. It runs in the normal `cargo test` (no `#[ignore]`). That command runs in two required jobs per CI run: the
    `rust` gate step and the clean-tree run of the `proof (rust)` leg (docs/ci.md). The rerun rule is in plan §
    Risks.
  - **Boundary (`boundary.rs`).** The source scan of R3.
- **Temporary trees.** Tests use `std::env::temp_dir()` with a per-test unique folder and remove it, with no
  `tempfile` crate. Paths in assertion messages are relative to the tree, so logs carry no absolute path
  (constitution VII).

## R11. Guards: no-parse allow-list, the C-009 term and the contract prose (FR-023)

- **Decision.** Two hygiene lists gain exactly one entry each, test-first:
  - `scripts/spec-kit-contract/no-parse.mjs` `REFERENCE_ALLOW_LIST` gains `crates/studio-spec-kit/tests/`.
    `no-parse.test.mjs` asserts the exact list, that a file under `crates/studio-spec-kit/src/` naming the raw-tree
    path still fails, and that the real tree passes. The crate's `src/` never names the raw trees: the path reaches
    the reader only as a test argument.
  - `scripts/terminology.mjs` `SPEC_KIT_UPSTREAM_TERM_PATHS` gains the directory entry `crates/studio-spec-kit/`.
    The reader crate uses Spec Kit's term "feature" at the boundary, as 018's structs do. 018 R18 § Decision admits
    a directory entry that holds Spec Kit code only, and R18 § Review requires each new path to get its own operator
    decision. That decision is recorded: D-1, option a, `approvals.md` row `c009-exception`.
  - Spec Kit's raw-tree path fragment does not appear in this feature's own documents (`specs/037-spec-kit-reader/`),
    so that directory needs no allow-list entry. The documents name the trees as "018's raw fixture trees" and the
    directory `contracts/spec-kit/fixtures/`.
- **Contract prose.** `contracts/spec-kit/README.md` and `contracts/spec-kit/fixtures/PROVENANCE.md` say today that
  nothing in Studio reads the raw trees. Phase 2 adds one line to each: only `crates/studio-spec-kit/tests/` reads
  them, as the snapshot oracle, and a raw-tree change is a fixture change reviewed with the model. Both files are
  already in the no-parse allow-list. This is prose only: no schema, example or fixture changes, so no version
  change (FR-026 does not apply).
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

  Four seeded cases, each a schema copy in the test, cover both directions of both drifts: an extra schema enum
  value; a schema enum value removed, so a Rust variant has no schema value; a schema-required field removed from
  `required`, so Rust requires what the schema makes optional; and an existing `Option` field (for example
  `Task.id`) added to `required`, so the schema requires what Rust makes optional. Each asserts that the comparison
  fails with a message naming the component, the field and the difference. On the unchanged contract the test
  passes.
- **Red evidence (operator answer (a) to PLAN-TESTABILITY-1-001).** Phase 1 changes only a test file, so
  `tdd-check.sh` check 2 (the final tests on base) cannot fail. The phase records
  `reviews/phase-1/tdd-exempt.md` with kind `no-behaviour`, and the reviewer judges it. The seeded cases are still
  committed first against an accept-all comparator stub, so that commit fails by assertion and its log is phase
  evidence. It is not recorded with `red.sh`, because a recorded red commit makes `tdd-check.sh` ignore the
  exemption.
- **Rationale.** Serde attributes are the ground truth of what Rust accepts, so probing behaviour catches
  `#[serde(default)]` and `Option` drift alike.
- **Alternatives.** Parsing the struct source. Rejected: fragile. Keeping `red.sh` evidence and taking an operator
  acceptance of check 2 after the first review round, as 005 did (option (b)). Not chosen.

## R13. CI cost (SC-006, #233)

- **Decision.** The budgets are relative to main's CI at the phase-1 base, as in 018:
  - the `rust` gate step grows by at most 45 s;
  - the `proof (rust)` leg by at most 60 s;
  - the `contract` and `hygiene` legs by at most 10 s each. They only see the list entries, the two prose lines
    (R11) and their tests.

  Runner variance is up to about 30% (docs/ci.md), about 25-29 s on the rust job and proof leg, so one run per side
  cannot decide a budget. Phase 2 records the base as the median of at least three main runs at the phase-1 base,
  with their run and job ids, and writes the budgets and the base into `docs/ci.md` § Performance budgets. Phase 6
  records the branch figures as the median of at least three runs at the final head, with their ids, and the growth
  of each median. If a budget is exceeded, the phase stops for the operator, and this plan picks no mitigation in
  advance. Expected costs: the latency test about 14 s, counted on both the `rust` step and the `proof (rust)` leg
  because both run it (R10); the watcher tests about 5 s; the new crate's compile about 15 s cold.
- **The rust plant (operator answer (a) to PLAN-CI-PERF-1-001).** `gates/plants/rust/plant.json` inserts
  `pub plant_only_field: Option<u32>` into `TaskCount`, which has no `Default`. The reader builds `TaskCount` by
  struct literal, so from phase 3 on the planted workspace would stop compiling (E0063) before the wire test prints
  the plant's expected text, and `proof (rust)` would fail. Phase 2, before the crate exists, retargets that overlay
  to `EvidenceWorkflowRun` (find `pub struct EvidenceWorkflowRun {\n`), with the same expected text
  ``field `plantOnlyField` is in Rust only``. The reader never builds `EvidenceWorkflowRun` (R14: no run names a
  feature, so no `workflow-run` evidence), no other workspace code builds it by literal, and `boundary.rs` pins its
  absence from the crate's `src/` (R3). The evidence is `node scripts/gate-proof.mjs leg --gate rust --jobs 1` run
  locally after the retarget, and again at the end of phase 3. No plant is added.
- **Rationale.** `#233` tracks main's existing overrun. This mission is held to its own growth, measured above the
  noise.

## R14. Workflow runs from files (FR-010, 018 data-model § Workflow runs)

- **Decision.** A run is a folder `.specify/workflows/runs/<run_id>/`, read through `safe_open` as its
  `state.json` only (`inputs.json`, `log.jsonl` and `workflow.yml` are not opened). The mapping to `WorkflowRun`:

  | `WorkflowRun` | From `state.json` | Rule |
  |---|---|---|
  | `id` | `run_id` | Must be a `Name` (1..128) and equal the folder name; otherwise the folder name if it is a `Name`. A folder that gives no id is skipped with `unreadable-run`. |
  | `workflow` | `workflow_id` | Used when it is a `Name`. `workflow` is required and has no unknown form; what a run without a valid `workflow_id` gives is open question Q-1 (plan § Operator decisions). |
  | `state` | `status` | `running`, `completed`, `failed` and `paused` map to themselves by exact string. Every other value (a 1.4.8 status with no model counterpart, a later status, a non-string, a missing field) is `unknown`. |
  | `startedAt` | `created_at` | Set when it is an RFC 3339 date-time (R7's check); otherwise omitted. |
  | `endedAt` | `updated_at` | Set only when `state` is `completed` or `failed` and the value is RFC 3339; otherwise omitted. |
  | `steps` | `step_results` | One step per key, in the file's key order (`serde_json` keeps it: workspace feature `preserve_order`), up to `max_steps`. `id` is the key if it is a `Name` (else the step is skipped); `state` maps the step's `status` by the `state` rule. |
  | `featureId` | none | Never set. 1.4.8's `state.json` holds no field that names a feature (the spec text sits in free-text `inputs`, which the reader never copies), so this mission produces no `workflow-run` evidence, and a `workflow-runs` event covers no feature read. |

  - Runs are listed by `id` ascending, byte order, up to `max_runs`. Invalid JSON, a file over `read_cap`, a missing
    `state.json` or a `state.json` that is not an object records `unreadable-json` or `unreadable-run`. The spec's
    edge case lists such a run with `state` `unknown` "where its id is known", but the schema requires a
    `workflow` `Name` the file does not give; the outcome is open question Q-1, and phase 3 implements the
    operator's answer. A folder whose name is not a `Name` and whose `run_id` is unusable is always skipped.
  - No other field of `state.json` (`workflow_dir`, `error`, `inputs`, `execution`) is copied into the model or the
    diagnostics (spec § Assumptions).
  - **The 1.4.8 status set.** The pinned Spec Kit source (`tooling/speckit/VERSION` 1.4.8, commit in
    `tooling/speckit/COMMIT`) could not be read while this plan was written. Phase 3's first task reads it, records
    the exact set of run and step statuses 1.4.8 writes, with the source file and line, in this entry, and adds one
    `damaged.rs` case per status with no model counterpart. The rule above does not depend on that set: anything
    but the four exact strings is `unknown`.
  - `damaged.rs` cases: a running run (no `endedAt`), a paused run, an unknown status, a non-RFC-3339 `created_at`,
    invalid JSON, a missing `state.json`, a `run_id` that differs from the folder name, a folder name that is not a
    `Name`, a step with an unknown status, and `max_steps` + 1 steps (in `limits.rs`).
- **Rationale.** The fixture holds one failed one-step run; the rules above decide every other case the 1.4.8 file
  can hold, without copying machine-local text.
- **Alternatives.** Deriving `featureId` from the spec text or the run's inputs. Rejected: free text, and the
  spec forbids copying it.
