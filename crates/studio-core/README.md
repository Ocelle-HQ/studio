# studio-core

The shared host core of Ocelle Studio (desktop and dashboard): it finds, starts and supervises the Mission Status
service of one project, checks its contract and relays its reads and change stream. The root `README.md` (section
"Studio core") describes the API for host authors; this file holds the guidance added by the Studio #31 follow-ups.

## Host guidance

**Classify every proxied request with `classify`.** `studio_core::classify(target)` takes a request target as the
browser sent it (`/api/v1/...`, optionally followed by `?` and a query string) and returns a `RouteMatch`:

- `RouteMatch::Read { operation_id }`: one of the read routes of the embedded route table, named by its operation id;
- `RouteMatch::Stream`: the change stream (`streamEvents`);
- `RouteMatch::NoMatch`: anything else.

Forward only `Read` and `Stream` with `ContractClient::forward`, and answer `NoMatch` locally, without a request
upstream. `classify` uses the same route table the core builds its own request targets from, so a host keeps no second
copy. Every route is a `GET`: classify only `GET` requests.

The rules, in order:

1. A target that `forward` refuses, for any reason, is `NoMatch`: one without the `/api/v1/` prefix, with `//`, a
   literal `;`, an encoded `/`, `\` or `;` (`%2F`, `%5C`, `%3B`, any case) or a `.`/`..` segment (also as `%2e`) in the
   path, with a `#`, a literal backslash or a non-ASCII byte anywhere (the query string included), or one that does
   not parse as an HTTP request target. Conversely, every target that classifies as `Read` or `Stream` is accepted by
   `forward`.
2. Otherwise the query string does not affect the result.
3. Path segments are compared as sent, without percent-decoding: a literal segment matches only its exact,
   case-sensitive text (`/api/v1/Project` and `/api/v1/pr%6Fject` are `NoMatch`), and a placeholder matches any one
   non-empty segment (`/api/v1/missions/a%20b` is the mission read). A trailing slash, or an extra or a missing
   segment, is `NoMatch`.

There is no looser matcher. `RouteMatch` is `#[non_exhaustive]`: match it with a wildcard arm.

**Restart the core after `DegradedReason::SupervisorPanicked`.** If the supervisor task panics, the core publishes one
last status, `Stopped` with `DegradedReason::SupervisorPanicked` (the last generation, `attempt: 0`), and publishes
nothing after it. The core cannot recover from it: `retry()` does nothing and `stop()` returns `Err(SupervisorPanicked)`.
Drop the `Core` and start a new one. `connection_state_hint` maps the status to `degraded: service-missing`.

**Drop a stream whose generation is older.** A `ChangeStream` reports the endpoint and the service generation it was
opened against: `stream.endpoint()` and `stream.generation()`. A stream that never connected, whose only item is
`StreamEvent::Unavailable` or `StreamEvent::Refused`, reports them as well. After a restart the core's generation moves
on, so compare `stream.generation()` with `core.status().generation`: a stream with an older generation belongs to a
service that has since been replaced. Drop it and open a new one; a stream opened after the restart has the current
generation. An endpoint built with `ServiceEndpoint::loopback` has generation 0.

**`TransportFailure::Timeout` during the start check also covers a slow contract parse.** The start check applies
one deadline, the remaining start budget, to fetching the served contract and to parsing it (Studio #31). A served
contract whose parse outlives that deadline is reported as `Actual::Transport(TransportFailure::Timeout)`, exactly as a
fetch that outlives it: the core keeps polling until the budget is spent, and the attempt ends as budget spent (a
crash under the restart policy), not as a contract mismatch. `Actual::Unparseable` still means that the served document
could not be parsed, including one the parse bound refuses (below).

**A YAML-led served contract can be refused before its value is built.** It is refused as `Actual::Unparseable`, a
final mismatch, when it nests collections deeper than 128, as the YAML parser reads them (`"nesting deeper than 128"`),
when it has a `%TAG` directive (`"%TAG directive"`; the parser would copy the directive's prefix into every node that
uses its handle), when its aliases expand to more than 6,291,456 YAML parser events in total
(`"alias expansion over 6291456 events"`; each alias counts the events of its anchor's node, including the expansion of
aliases inside it, and an alias to its own enclosing anchor is refused the same way) or to more than 4,194,304 bytes of
scalar values, keys included (`"alias expansion over 4194304 bytes"`, counted the same way), or when a reused anchor
name lets a later anchor take over the node an earlier alias resolved to
(`"alias expansion through a reused anchor name"`). A `%TAG` directive in the first two documents is checked first and
decides, unless 129 open collections come before it; otherwise the first of these in document order decides. A contract
that shares objects through anchors and aliases is admitted within that budget, which is as many events as the densest
document within the 4 MiB size cap holds and as many scalar bytes as that cap. A JSON-led document (first byte `{` or
`[`) is parsed as JSON only and is not affected.

**Stopping the service on each OS (Studio #20).** On Linux the service is in its own process group and dies with the
host (parent-death signal); `stop()` ends the whole group. On macOS there is no parent-death signal: await
`core.stop()` in the host's exit hook (for a Tauri host, before the event loop exits), or the service and its children
outlive the host. On Windows the core places the service in a Job Object before it runs (created suspended, assigned,
then resumed): `stop()` and the reap after an exit terminate the job, which ends the whole process tree, and dropping
the core closes the job handle, which ends it too.

**Locating the service on each OS (Studio #20).** A GUI host on macOS is launched by launchd with a minimal `PATH`, so
prefer `STUDIO_MISSION_STATUS_SERVICE` (or a configured path) there over the `PATH` search. On Windows a configured
path, the variable or a `PATH` name without an extension is resolved through `PATHEXT` (default
`.COM;.EXE;.BAT;.CMD`), in `PATHEXT` order, the first existing regular file winning; a name with an extension is tried
as it is first.

**Ask a reopened stream whether it is live.** `ChangeStream::is_live()` is true for a stream opened with a
`200 text/event-stream` head, before any item arrives, and false for a stream that ended at open (a refused
connection, a timeout, any answer that is not a stream, whose first item is `Unavailable` or `Refused`). A host that
reopens a subscription uses it to know at once whether the reopen succeeded, without waiting for a first item, which
a quiet stream may never send.

## Handling contract mismatches

`Actual`, the `actual` of a `Mismatch`, is `#[non_exhaustive]`: match it with a wildcard arm, so a later variant does
not break the host.

**`Actual::PinUnreadable { detail }` is a broken installation.** The contract the host was built with (its
`ContractPin`, normally `ContractPin::embedded()`) cannot be parsed, so nothing was compared. Tell the user that this
installation is broken and needs reinstalling, not that the service is incompatible. Studio core launches nothing in
this case and publishes `Stopped` with `DegradedReason::ContractMismatch`; the low-level supervisor
(`spawn_supervisor`) reports the same mismatch.

The `expected` digest of that mismatch is an all-zero placeholder: `Digest::is_unavailable()` is true for it, and false
for the digest of any document. Do not display that digest or compare it with a real one; show the `detail` instead.

`Actual::Unparseable { detail }` keeps its meaning: the pin was read, and the contract the *service* served could not be
parsed. That one is an incompatible or broken service.

## Known limits

- **A panic and a missing service share one hint value.** `connection_state_hint` returns `degraded: service-missing`
  for a supervisor panic as well as for a missing service, because the shell's `ConnectionState` strings are a
  contract with `packages/mission-shell/src/client/port.ts` and gain no new value. Tell the two apart by
  `CoreStatus::degraded`: `DegradedReason::SupervisorPanicked` against `DegradedReason::ServiceMissing(_)`.
- **The Windows and macOS process handling is not run in CI (Studio #20).** The Job Object (the tree kill, the
  suspended start and the resume of its main thread) and the `PATHEXT` search run only on Windows, and the macOS exit
  path only on macOS; CI has Linux runners only. The cross-target checks of `Gate: rust` prove that the code compiles
  warning-free for `x86_64-pc-windows-msvc` and `aarch64-apple-darwin`, and the logic that does not need the OS is
  tested on Linux: the stop/finish decision table (`tests/reap_actions.rs`) and the `PATHEXT` resolution over an
  injected file set (`tests/pathext.rs`). Their behaviour on a real Windows or macOS system is a residual risk.
- **A contract parse cut off by the start budget keeps running.** The parse runs on the host runtime's blocking pool
  and cannot be cancelled, so after a `TransportFailure::Timeout` it finishes in the background: at most one leftover
  parse per contract check (one per readiness poll; with the default timings, where `read_timeout` is longer than
  `start_timeout`, one per start). The attempt then ends as budget spent, a crash under the restart policy, and each
  restart the policy makes can leave one more leftover parse, so several can run at once (up to `give_up_at` starts
  before the policy gives up, and more after a `retry()`). Dropping a tokio `Runtime` waits for its blocking threads,
  so a host that drops its runtime right after such a check waits for those parses to finish.
- **The leftover parse is bounded, and slower for some admitted documents.** The document is capped at 4 MiB, a
  JSON-led document fails in `serde_json` at depth 128, and any other document passes a pre-pass over the YAML parser's
  own tokens and events before `yaml_serde` sees it (Studio #31). Nesting is bounded by real collection depth, counted
  on the parser's own events: more than 128 levels are refused (`"nesting deeper than 128"`). A few deep documents the
  earlier textual count admitted are now refused, such as compact indicators carried onto deeper-indented lines. The
  pre-pass also refuses any `%TAG` directive (`"%TAG directive"`): the parser copies the directive's prefix into every
  node that uses its handle, so one directive in a few hundred kilobytes can allocate gigabytes. It is refused at its
  token, in a first scan that runs before the parser compares any `%TAG` handles, so a stream of hundreds of thousands
  of directives is refused in milliseconds (318,915 directives in 4 MiB: 0.14 ms in a release build), where the
  parser's own duplicate check would have taken minutes (465 s at 4 MiB in release). Alias expansion is refused over
  6,291,456 parser events (`"alias expansion over 6291456 events"`) or over 4,194,304 replayed scalar bytes
  (`"alias expansion over 4194304 bytes"`), and so is an alias rebound through a reused anchor name
  (`"alias expansion through a reused anchor name"`). The event cap is as many events as the densest document within
  the 4 MiB size cap holds, and the byte cap is that size cap, so a bundle that shares objects through aliases is
  admitted within the budget. The leftover parse is bounded by the largest of the nesting worst case and the largest
  admitted expansions, each including the parser scans the checks add (a YAML-led document is now scanned three
  times). The slowest admitted 4 MiB shape measured, content held at flow depth 127, took 6.33 s in a release build and
  32.0 s unoptimised (worst of 5, unloaded, on one machine; the release figure ranges by machine from about 5.8 to
  6.8 s); flow nesting held at 128 took 3.00 s and 26.6 s. The largest admitted alias expansions took 0.64 s in
  release (7.56 s unoptimised) with a peak of about 0.5 GB; admitted alias-free 4 MiB documents peak higher, at about
  0.9 GB (833 to 965 MB measured), so the alias caps do not set the parse's worst-case memory. The densest admitted
  default-handle tag shape took 1.05 s with 0.21 GB. The start budget still bounds the start itself, not the leftover parse
  such a document leaves. The figures come from the `leftover_parse` example
  (`cargo run -p studio-core --example leftover_parse --frozen`, with `--release` for the release figures).

## Testing

- **The fake service is an example.** The integration tests supervise `studio-fake-service`, a test-only stand-in
  that is an `[[example]]` of this crate (Studio #31), so `cargo build --release` never builds it. `cargo test` builds
  the examples before it runs any test, so `cargo test --workspace` needs nothing more.
- **Filtered runs need the examples first.** A filtered run (`cargo test -p studio-core --test <name>`) does not build
  the examples: run `cargo build -p studio-core --examples` at the same revision first. The tests find the fake in
  `<target>/<profile>/examples/` next to their own executable and compare it with the dep-info file cargo writes
  beside it, `<target>/<profile>/examples/studio-fake-service.d`, which lists the inputs cargo compiled the fake from,
  including the contract fixtures and `crates/studio-stub/src/lib.rs` the fake embeds. They refuse, naming that
  command, a fake that is missing, one whose dep-info file is missing or cannot be read, and one older than any file
  that dep-info file lists. A change to a file it does not list (another example, a non-source file, anything under
  `tests/`) is not compared, because cargo does not rebuild the fake for it. The named command clears a refusal
  whenever the examples build succeeds; a listed input deleted while something still references it makes that build
  fail, naming the input.
- **Known limits of the staleness check.** `Cargo.toml` and `Cargo.lock` are not in the dep-info file, so a manifest
  or lockfile change alone is not compared; after such a change, rebuild the examples before a filtered run (the full
  `cargo test --workspace` always rebuilds them). The listed paths are read as cargo writes them, absolute, so a
  `build.dep-info-basedir` setting, which makes them relative, is not supported.
- **Port claims are per user.** Test processes running side by side claim their ports below the ephemeral range
  through `<tmp>/studio-core-test-ports-<euid>`, one directory per effective user. It is created with mode 0700 when
  missing and refused, by name, when it is a symbolic link, not a directory, owned by another user, or writable by its
  group or by others. Two users on one machine share no claims, so their test runs can race for the same port
  (SPEC-3-02).
- **Scratch directories** are created fresh with mode 0700 under an unpredictable name (64 random bits, no process
  id); an existing path fails the test instead of being reused.
