---
triage: 007
issues: [27]
decision: fold
areas: [rust-host, ci-perf, docs-hygiene]
target: "#20 desktop host mission"
in_scope: [27]
out_of_scope: [6, 21, 31]
semver: none
spec_prompt: "Fold #27 into the desktop host mission (#20): its spec gains the workspace-membership check moved out of studio-core, a Cargo default-members chosen with its rust-gate decision, and a README note on which packages join Gate: unit-tests, per triage 007."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:43:03Z
---
# Triage 007: workspace checks, default-members and pnpm -r tests fold into the desktop host (#27 → #20)

Unit 4 of 4 in the wave 1 Rust lane. Landing order: **004 → 005 → 006 → 007 (this, with #20)**.

## Issues read

- Studio #27 (workspace), open, label `enhancement`, no comments. "Best picked up with the desktop host (#20)."
  1. `crates/kitty-core/tests/workspace.rs` asserts the whole workspace's membership from inside the product crate;
     move it to a workspace-check crate or into `scripts/`.
  2. The root `Cargo.toml` has no `default-members`, so `cargo build --release` also builds the stub; add one, "or the
     variant without the desktop if #20 gives it its own gate".
  3. The root `test` script is `pnpm -r ... test`, so any `apps/*` package with a `test` script joins
     `Gate: unit-tests` implicitly; document it so #20 and #21 decide on purpose.
- Studio #20 (desktop host), open. Its design note "`Gate: rust` and Tauri" asks to choose, before Tauri lands,
  between a `build.rs` placeholder `dist` and "`default-members` without the desktop plus a separate desktop gate
  (see #27)", and to settle the cache policy at the same time.
- Studio #21 (dashboard host) adds an `apps/dashboard` web frontend that may carry a `test` script (item 3).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| Studio #20 | issue (open) | fold target | Item 2's exact list depends on #20's rust-gate decision; #20 already names #27 for it. |
| Studio #21 | issue (open) | consumer | Reads the item 3 decision for its own `test` script. |
| Triage 005 | record | lands before | Renames the crates and edits `tests/workspace.rs` and `members`; #27's paths must be the new ones. |
| Triage 006 (#31) | record | must agree | Its "fake service in release" item and `default-members` address the same release-build concern. |
| `README.md` crates table | docs | to update | States that `tests/workspace.rs` asserts the members. |

## Decision and class

**fold into the desktop host mission (#20).** #27 has no design of its own that can be settled before #20: the
`default-members` list depends on #20's rust-gate choice, item 3 is a decision #20 and #21 must make, and the issue
asks to be picked up with #20. As a separate op it would either guess #20's gate decision or be redone by it. The
three items are small and bounded, so they fit into #20's plan without changing its class (#20 will be a mission of
its own class, at least `architectural` or `cross-runtime-contract`, decided at its triage).

What #20's spec must gain:

- A requirement that adding a workspace member no longer edits `studio-core`'s tests: the membership check lives in
  a workspace-check crate or in `scripts/` (if in `scripts/`, the gate that runs it is named and it is added to that
  gate's plant).
- A `default-members` in the root `Cargo.toml` consistent with the rust-gate decision (with or without the desktop),
  and an acceptance check that `cargo build --release` builds no test binaries (agreeing with triage 006's fake
  service packaging).
- A README section stating which packages run in `Gate: unit-tests` and that an `apps/*` `test` script joins it.

Areas the folded work touches: `rust-host` (Cargo workspace), `ci-perf` (what the rust and unit-test gates build and
run), `docs-hygiene` (README). If the check moves under `scripts/hygiene/` or changes a workflow, add `security`.

## Scope

In scope: the three items and the acceptance of #27, delivered inside #20.

Out of scope: the crate rename (005), #31 (006), the dashboard host's own gate decisions (#21 reads item 3's README
note).

Cross-record order: **lands with #20, after 005 is merged** (and after 006 where #20 consumes its API). If #20 is
not started in this wave, the operator can instead run #27 as its own `bounded-op` after 005, choosing the
`default-members` variant that includes the desktop.

## Risks and open questions

- **Fold versus own op (operator decision).** Fold (recommended) couples #27 to #20's schedule; a separate
  `bounded-op` after 005 lands sooner but fixes `default-members` before #20's gate decision.
- Moving the workspace check into `scripts/` moves an enforcement from the rust gate to another gate; a check that
  stops running must not count as a pass (the plant must prove it).
