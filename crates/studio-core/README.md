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
could not be parsed, including one nested deeper than 128 levels.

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
- **A contract parse cut off by the start budget keeps running.** The parse runs on the host runtime's blocking pool
  and cannot be cancelled, so after a `TransportFailure::Timeout` it finishes in the background: at most one leftover
  parse per contract check (one per readiness poll; with the default timings, where `read_timeout` is longer than
  `start_timeout`, one per start). The attempt then ends as budget spent, a crash under the restart policy, and each
  restart the policy makes can leave one more leftover parse, so several can run at once (up to `give_up_at` starts
  before the policy gives up, and more after a `retry()`). Dropping a tokio `Runtime` waits for its blocking threads,
  so a host that drops its runtime right after such a check waits for those parses to finish.
- **The leftover parse is bounded for nesting, not for every document.** The document is capped at 4 MiB, a JSON-led
  document fails in `serde_json` at depth 128, and any other document passes a linear nesting pre-pass before
  `yaml_serde` sees it (Studio #31). The slowest admitted 4 MiB nesting shape measured took 1.68 s in a release build
  and 7.91 s unoptimised (worst of 5, unloaded; flow nesting held at the pre-pass limit, also behind a document
  marker). The pre-pass does not bound two other shapes, whose `yaml_serde` time grows with the square of their size:
  `%TAG` directives (8,000 in 151 kB took 0.13 s in release and 1.47 s unoptimised; about 190,000 fit in 4 MiB, which
  extrapolates to over a minute in release) and aliases to an anchor (2,000 aliases to a 2,000-item anchor in 10 kB
  took 0.59 s in release and 3.70 s unoptimised; every alias materialises a copy, 4 million items here, so a document
  of about 100 kB yields hundreds of millions and can exhaust memory). The start budget still bounds the start
  itself, not the leftover parse such a document leaves. The figures come from the `leftover_parse` example
  (`cargo run -p studio-core --example leftover_parse --frozen`, with `--release` for the release figures).
