---
triage: 030
issues: [73]
decision: mission
class: cross-runtime-contract
areas: [contract, rust-host, svelte, lit, security]
target: "tool-vocabulary"
in_scope: [73]
out_of_scope: [70, 77, 78, 75, 76, 79, 80, 81, 20, 21, 69]
semver: minor
spec_prompt: "Mission tool-vocabulary per triage 030 for #73: define the Studio-owned, host-neutral contract for a preferences snapshot with scoped patch/reset (application, device, project ownership, defaults and absent values), tool observations (identity, purpose, source, optional version, availability, reason, last check, permitted actions; optional CLI versus required service, untested versus success, contract mismatch versus missing binary) and explicit host capabilities on ShellHost (desktop, loopback dashboard, fixture; absent capabilities keep existing callers working with a safe fallback), with project and request identity for late-result rejection and named screen intents with payload ownership and failure mapping; pair Rust (studio-core or a new owning crate) and TypeScript types with one set of serialized fixtures under contracts/ and parity tests that fail on a changed fixture or renamed field; fixtures only through testing entries; no screens, storage, process spawning, host wiring or vendored Mission Status schema edits, so that mission 029 (#77, #78) can consume the vocabulary."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T11:59:25Z
---
# Triage 030: Typed Studio preferences, tool status and host capabilities

## Issues read

- **#73** "Define typed Studio preferences, tool status and host capabilities" (open; labels enhancement, hosts;
  part of epic #70, P0; no comments, no sub-issues, no linked pull request). It asks for one Studio-owned vocabulary
  that both hosts and the fixture stories share before any settings screen depends on an implementation:
  - a preferences snapshot with a scoped patch and reset, covering application appearance and startup, per-checkout
    provider and dashboard preferences and local executable overrides, with the owner of each field (host, device
    or project), defaults and absent values documented;
  - tool observations that model identity, purpose, source, optional version, availability, reason, last check and
    permitted actions separately, and tell an optional CLI from a required service, an untested result from
    success, and a contract mismatch from a missing binary;
  - explicit capabilities for the desktop, loopback and fixture hosts; project identity and request identity so a
    consumer can reject late results; existing callers keep working when capabilities are absent;
  - paired Rust and TypeScript representations with one set of serialized fixtures and compatibility tests; screen
    intent names, payload ownership and failure mapping documented; fixtures kept out of public runtime entries.
  - Boundary: no screens, no production storage, no process spawning, no edits to vendored Mission Status schemas;
    a Studio preferences type must not extend the upstream API.
  - Acceptance: both runtimes agree on desktop, dashboard, degraded, optional-only and no-capabilities examples;
    dashboard samples hold no editable paths or process actions; invalid scope, unknown tool and malformed patch
    fail deterministically; an older host without settings support still mounts a mission; a changed fixture or
    renamed field fails a parity test; the tests need no external tool installed.
- **#70** (closed epic tracker). Its pickup order starts with #73; #75, #76 and #77 follow it and can be planned
  independently; #78 follows #73 and #77. Dashboard stays read-only for host operations.
- **#77** and **#78** (open; part of #70). Both list #73 as a prerequisite. #77 mounts settings actions according to
  host capabilities; #78 suppresses edit, browse and probe controls from host-supplied capabilities and rejects
  stale tool-test results.
- Also read: the titles and states of #20, #21, #30, #68, #69, #75, #76, #79, #80, #81, PR #127 (016 desktop host
  design) and PR #128 (017 dashboard host design); triage 029 on `origin/claude/029-shell-settings-tools`;
  `.specify/memory/constitution.md` (I, II, III); `tooling/speckit/governance/classes.json`;
  `packages/mission-shell/src/core/host.ts`, `src/testing.ts` and the `exports` of `package.json`;
  `packages/mission-ui/src/contract/`; `crates/studio-core/src/{discovery,status}.rs`; `contracts/` (only the
  vendored `spec-kitty/` schemas and `fixtures/mission-status.*`).

The issue names `crates/kitty-core`; the crate is now `crates/studio-core` (mission 005). The paths otherwise match
the base (`d4d0650`).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #77, #78 / triage 029 | open issues, proposed record (decision-needed) | downstream consumers, out of scope | Triage 029 asked the operator to sequence #73 first (its Q1 option A). The operator has done so. Mission 029 will consume this mission's capabilities on `ShellHost`, tool observations and intent names; if it needs a member or field this mission does not define, it is re-triaged as `cross-runtime-contract`. |
| #70 | closed epic | parent | Sets the order: #73 first. |
| #30, #68 / triage 009 | closed issue, merged PR | foundation | Typed shell surface and the optional-member `ShellHost` with a fallback per member (`host.ts`). Capabilities must follow the same rule: absent means a safe fallback, never a throw. |
| `crates/studio-core` `discovery.rs`, `status.rs` | existing code | input | `MissingReason` (`NotFound`, `CannotExecute`, `Crashing`) and `DegradedReason` (`ServiceMissing`, `ContractMismatch`) already describe the Mission Status service only. The new tool observation must map these, not duplicate or change their meaning. |
| `packages/mission-ui/src/contract/` | existing code | likely TS home | Screens take data typed from published contracts (constitution I); the settings types screens consume belong next to the existing contract types, not in the shell only. |
| `packages/mission-shell` `./testing` entry | existing code | pattern | Fixture adapter already lives in a separate entry so `.` never pulls fixture JSON (CODE-BOUNDARY-003). The new fixtures follow it. |
| #75 | open issue | out of scope | Persists preferences and resolves application versus checkout overrides. Uses this snapshot and patch shape; no storage here. |
| #76 | open issue | out of scope | Discovers Git, Spec Kitty, Mission Status and `specify`. Produces the tool observations; no discovery or spawning here. |
| #79, #80 / #20, #21 / PR #127, PR #128 | open issues, open design PRs | out of scope | Desktop and dashboard host wiring. Missions 016 and 017 are designed, not built. The contract must stay host-neutral: it names desktop, loopback and fixture capability sets as data, and no type depends on Tauri or axum. |
| #81 | open issue | out of scope | Diagnostics screen; consumes tool observations later. |
| #69 / triage 014 | open issue | test-coverage risk | Mission-shell's browser-mode vitest project is dormant. This mission's parity tests are logic tests and should not depend on it; report which suites actually ran. |

## Decision and class

**Decision: `mission`.** It adds public surface on both runtimes (new serialized types, `ShellHost` capabilities,
intent names and payloads), carries open design questions (field ownership, capability shape, identity for late
results, failure mapping) and spans Rust and TypeScript.

**Class: `cross-runtime-contract`.** Constitution III: the types under `contracts/` and the Rust structs that
serialize the same data are one contract, and intent names and payloads are a contract with every host. This change
creates such a contract on both sides. The operator has also decided this class.

**Areas:** `contract` (new schemas and fixtures under `contracts/`, parity tests), `rust-host` (Rust types in
`crates/studio-core` or a new owning crate), `svelte` (`ShellHost` capabilities and fallbacks in
`packages/mission-shell`), `lit` (contract types in `packages/mission-ui/src/contract/` that screens consume), and
`security` (heavier choice: the capability vocabulary is what keeps dashboard samples free of editable paths and
process actions, and local executable overrides name binaries a host will later run; the lens should check that the
contract cannot express a dashboard write or an arbitrary command).

**Not architectural (FR-018):** it moves no responsibility across the screen, shell, host or core boundary and
changes no dependency direction. Screens still take data in and send intents out; hosts stay the only I/O. If the
plan finds that a new owning crate or a new dependency between units is needed (for example `mission-shell`
importing from a new package), the plan must say so, and that part gets Architect Andy's review, which this class
already includes.

**Semver: minor.** All additions; existing `ShellHost` members and callers are unchanged and absent capabilities
fall back safely.

## Scope

In scope (#73 only):

- Preferences snapshot, scoped patch and reset types with a field ownership table (host, device, project),
  defaults and absent values; deterministic rejection of invalid scope, unknown tool and malformed patch.
- Tool observation types with the distinctions #73 lists, mapped from the existing `MissingReason` and
  `DegradedReason` without changing those types' meaning.
- Host capability types and an optional `ShellHost` capabilities member, with named desktop, loopback dashboard
  and fixture sets as fixture data, and a documented fallback when absent (an older host still mounts a mission).
- Project identity and request identity on results so consumers can drop late results.
- Screen intent names, payload ownership and failure mapping, documented; no screen or element implements them.
- One set of serialized fixtures (desktop, dashboard, degraded, optional-only, no-capabilities) read by both
  runtimes' tests; a controlled failure (changed fixture or renamed field) shown failing a parity test.
- Fixtures reachable only through testing entries, never the public runtime entries.

Out of scope: screens and navigation (#77, #78, mission 029), persistence (#75), discovery and process spawning
(#76), host wiring and Tauri or axum code (#79, #80, #20, #21, missions 016 and 017), Diagnostics (#81), turning on
#69's browser project, and any edit to `contracts/spec-kitty/` or other vendored Mission Status schemas.

## Risks and open questions

- **Host neutrality.** Missions 016 and 017 (PR #127, PR #128) are not built and may refine `ShellHost`
  expectations. The capability set should be data a host supplies, not a type per host, so either host can adopt it
  unchanged. Recheck those PRs at spec time.
- **Where the schema lives.** `contracts/` today holds only vendored upstream material. The spec must choose a
  Studio-owned location that is clearly separate from `contracts/spec-kitty/` so no Studio type extends the
  upstream API, and decide whether TS types are generated (as `types.generated.ts` is) or hand-written with parity
  tests.
- **Owning crate.** Whether the Rust types live in `studio-core` or a new crate is a plan decision; a new crate
  joins the `cargo fmt`, `clippy -D warnings` and `cargo test` checks #73 lists.
- **Consumer fit.** Mission 029 (#77, #78) must be able to build on this without adding members. The spec should
  check the vocabulary against #78's states (empty, pending, partial, permission-denied, untested) and #77's
  capability-driven mounting so that 029 is not forced into a re-triage.
- **Dormant browser tests (#69).** Report which suites ran; parity tests should be plain logic tests in both
  runtimes.
