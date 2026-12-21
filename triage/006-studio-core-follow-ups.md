---
triage: 006
issues: [31]
decision: mission
class: feature
areas: [rust-host, ci-perf, docs-hygiene]
target: "studio-core-follow-ups"
in_scope: [31]
out_of_scope: [6, 20, 21, 22, 27]
semver: minor
spec_prompt: "Deliver the #31 follow-ups in studio-core (renamed by triage 005): additive API (unavailable pin, stream generation, route matcher), terminal status after a supervisor panic, retry drain, parse deadline, blocking scan, transient spawn retry, port 0, and the test and packaging hygiene items, per triage 006."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:42:58Z
---
# Triage 006: studio-core follow-ups (#31)

Unit 3 of 4 in the wave 1 Rust lane. Landing order: **004 → 005 → 006 (this) → 007**.

## Issues read

- Studio #31 (kitty-core follow-ups), open, label `enhancement`, no comments. Fifteen items in three groups:
  - API (additive): `Digest::is_unavailable()` and later `Actual::PinUnreadable`; the generation or endpoint a
    `ChangeStream` is bound to (and possibly `Core::timings()`); a terminal `Stopped` after a supervisor panic; drain
    queued `Retry` on entering `stopped()`; a public `route_for(path)` or `stream_operation()` for the dashboard proxy.
  - Robustness: a deadline on contract parsing; the `/proc/net/tcp` scan on `spawn_blocking`; one retry of a
    transient `ETXTBSY`/`EAGAIN` at spawn; the `PinUnparseable` supervisor mapping; refuse port 0.
  - Tests and packaging: random 0700 scratch directories; the test-only `kitty-fake-service` out of release builds
    (`required-features` or a test-support crate, "see also #27"); move the shared code out of a `src` → `tests`
    `#[path]` include; the unread `requests-<n>.log` files; an integration test for the readiness race.
- Studio #20 and #21 cite #31 for the route matcher and the status after a panic.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| Triage 004 | record | separate, lands before | The supervisor exit-race flake is a production defect, not one of #31's items; #31's "readiness race" integration test stays here and must not duplicate 004's unit test. |
| Triage 005 | record | lands before | Every #31 item edits the crate that 005 moves. |
| Studio #21 | issue (open) | consumer | Needs the public route matcher; its kitty-core notes say so. |
| Studio #20 | issue (open) | consumer | Uses the status bridge; a frozen status after a panic would surface in the desktop. |
| Studio #27 (triage 007) | issue (open) | overlap | "Fake service in release" and #27's `default-members` solve the same build concern; they must agree. |
| Studio #22 | issue (open) | none | Real-service integration; not touched. |
| `kitty-specs/kitty-core-01M50D10` | history | origin | The kitty-core mission whose review produced these follow-ups. |

## Decision and class

**mission, class `feature`.** #31 adds public surface (`Digest::is_unavailable`, an `Actual` variant, stream
generation, a route matcher) and changes observable behaviour hosts rely on (status after a panic, retry, refusing
port 0), across many independent items: more than one user story and more than one phase. All of it is in one
runtime (Rust) and in one crate pair, and no contract file under `contracts/` changes, so not
`cross-runtime-contract`; no responsibility moves across the core/host boundary, so not `architectural`.

Areas: `rust-host` (core and stub), `ci-perf` (moving the fake service behind `required-features` or into a
test-support crate changes what the rust gate builds and how its plants run), `docs-hygiene` (README of the core).

## Scope

In scope: all fifteen items of #31, in `crates/studio-core` and `crates/studio-stub` after triage 005. The spec may
phase them; recommended first phase: the route matcher and the terminal status after a panic, which #21 and #20
consume.

Out of scope: the crate rename (005), the exit-race fix (004), workspace-level checks and `default-members` (#27,
triage 007), anything in `apps/*` (#20, #21), real-service wiring (#22).

Cross-record order: **after 005 is merged.** It may run alongside the design of #20 and #21, but its route-matcher
phase must land before #21's proxy implementation uses it, or the operator moves that item into #21.

## Risks and open questions

- **Route matcher placement (operator decision).** Keep `route_for`/`stream_operation` in this mission (recommended:
  it is core API) or move it into #21's spec.
- **Fake service packaging versus #27.** If this mission puts the fake service behind `required-features`, #20's
  `default-members` choice (triage 007) must not reintroduce it into release builds; the two specs must cite each
  other.
- `Actual` is `#[non_exhaustive]`, so a new variant is additive, but hosts matching on `Unparseable` for a broken pin
  will change behaviour; the spec must say how hosts learn of it.
- Scratch-directory hardening is test-only, but it touches a shared `/tmp`; the reviewer should treat it with the
  `rust-host` lens's error-path rigour.
