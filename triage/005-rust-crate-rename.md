---
triage: 005
issues: [6]
decision: mission
class: governance-security
areas: [rust-host, security, ci-perf, docs-hygiene, frontend]
target: "rust-crate-rename"
in_scope: [6]
out_of_scope: [20, 21, 27, 31]
semver: major
spec_prompt: "Rename the Rust crates kitty-core to studio-core and kitty-stub to studio-stub, with the Kitty names they own (library name, fake-service binary, KITTY_* environment variables, X-Kitty-Stub-* headers, the .kitty-stub default directory), and every path that refers to them (workspace, plants, hygiene lists, docs); the crate part of #6 only, per triage 005."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:42:53Z
---
# Triage 005: rename the Rust crates to the studio- prefix

Unit 2 of 4 in the wave 1 Rust lane. Landing order: **004 → 005 (this) → 006 → 007**.

## Issues read

- Studio #6 (Naming), open, labels `question`, `setup`. Decided 2026-12-07: "the crates become `studio-core` and
  `studio-stub`"; "No Kitty names survive; the exact package names are settled in the rename PR". Its other decisions
  (package scope, `studio-` element prefix, event names) are not part of this unit; #6 stays open.
- Constitution VI: crates use the `studio-` prefix; "existing names change in the rename PR, not piecemeal".
- Studio #20 and #21 (hosts) depend on `kitty-core` by name; #27 and #31 touch the same crate.

Footprint found on this branch (outside `kitty-specs/`, which is history and not migrated):

- `crates/kitty-core`, `crates/kitty-stub` (33 files), root `Cargo.toml` `members`, `Cargo.lock`.
- Names the crates own: library `kitty_core`, binary `kitty-fake-service`, environment variables
  `KITTY_MISSION_STATUS_SERVICE` and `KITTY_SUPERVISION_TEST_HOST_ROOT`, stub headers `X-Kitty-Stub-Example` and
  `X-Kitty-Stub-Fixture`, the default `<project-root>/.kitty-stub/fixtures`, temp-dir and thread name prefixes.
- `crates/kitty-core/tests/workspace.rs` (expected member names and manifest paths).
- Gate plants: `gates/plants/rust/plant.json` and `gates/plants/hygiene/plant.json` target `crates/kitty-core/...`.
- Hygiene tooling: `scripts/hygiene/legacy-refs.mjs` `CODE_FILES` lists `crates/kitty-core/...` and
  `crates/kitty-stub/...` paths.
- Prose and comments: `README.md`, `docs/ci.md`, `.gitattributes`, `scripts/contract/generate.mjs`,
  `packages/mission-shell/README.md`, `packages/mission-shell/src/client/fixture.ts`.
- No reference in `.github/workflows/`; `.kittify/charter/charter.md` mentions the old name (left to the change that
  removes `.kittify/`).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| Studio #6 | issue (open) | source, partly in scope | Only the crate rename; the packages, elements, events and terminology gate follow later. |
| Triage 004 | record | lands before | The exit-race fix touches `crates/kitty-core/src/supervisor`; the rename starts after it is merged. |
| Studio #20, #21 | issues (open) | land after | The hosts must build on `studio-core`, not on a name about to change. |
| Studio #31 (triage 006) | issue (open) | lands after | Its many edits in the crate would collide with a directory move. |
| Studio #27 (triage 007) | issue (open) | lands after | It moves `tests/workspace.rs` and adds `default-members` by path; both depend on the new paths. |
| `kitty-specs/kitty-core-01M50D10` | history | not migrated | Constitution: `kitty-specs/` is history. |
| PR 53 | pull request (merged) | precedent | A breaking rename-like change landed as `feat(...)!`. |

## Decision and class

**mission, class `governance-security`.** A pure rename looks like an op, but this one cannot be bounded to product
code: it must edit the hygiene gate's tooling (`scripts/hygiene/legacy-refs.mjs`) and two gate plants
(`gates/plants/rust`, `gates/plants/hygiene`), which decide what may merge, so the governance-security rule applies.
It also renames interfaces the hosts and their docs consume (the service-path environment variable, the stub's
selection headers, the binary names), and the exact new names are an open design question #6 explicitly leaves to the
rename. When in doubt, the heavier class.

Areas: `rust-host` (crates, Cargo), `security` (hygiene tooling), `ci-perf` (gate plants and the rust gate's proof
legs), `docs-hygiene` (README, `docs/ci.md`), `frontend` (comments and README in `packages/mission-shell`; no
behaviour change there).

Semver `major`: crate names, an environment variable and HTTP headers change incompatibly. Nothing is published
(`publish = false`), so the impact is internal.

## Scope

In scope:

- `git mv` of `crates/kitty-core` → `crates/studio-core` and `crates/kitty-stub` → `crates/studio-stub`; package and
  library names; every `use`, `-p` and path reference; `Cargo.lock`.
- The Kitty names those two crates own (binary, environment variables, headers, default directory, prefixes), renamed
  in the same change so the crates are not renamed piecemeal; the exact names are fixed in the spec.
- `tests/workspace.rs` expected names and paths, gate plants, `legacy-refs.mjs` paths, prose and comments listed
  above. Gate proofs (plants) must still go red and green after the move.

Out of scope: the screens, packages, elements, events and terminology-gate parts of #6; `kitty-specs/` history;
`.kittify/`; any behaviour change in the crates; #27 (triage 007); #31 (triage 006); the hosts #20 and #21.

Cross-record order: **after 004 is merged; before 006, 007, #20 and #21.** Nothing else in the lane may edit
`crates/kitty-*` while 005 is open.

## Risks and open questions

- **Host placeholder crates (operator decision).** `apps/desktop/src-tauri` is the package `kitty-desktop` and
  `apps/dashboard/server` is `kitty-dashboard`. The note scopes this unit to the two library crates. Options:
  (a) rename them here too (for example `studio-desktop`, `studio-dashboard`), so all Rust crates change in one
  rename as constitution VI asks; (b) leave them to #20 and #21, which then rename them in their first change.
  Recommendation: (a). Scope stays as noted until the operator decides.
- **Constitution VI "not piecemeal".** Renaming crates now and the screens later "screen by screen" reads as
  piecemeal. This record does not decide that; the screen renames need their own triage, and possibly an operator
  ruling or a constitution amendment, before they start.
- Renamed headers and the environment variable break any local scripts using the old names; the README must state
  the new names (no compatibility alias unless the spec decides one).
- Git rename detection: keep the move and the content edits in separate commits so history and review stay readable.
- The hygiene gate could not be run during triage (no `node_modules`); the spec must name the gates to run.
