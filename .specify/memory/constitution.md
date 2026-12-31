# Ocelle Studio Constitution

Ocelle Studio is one set of mission screens (Lit web components) and the hosts that render them: a desktop host
(Tauri 2) and a dashboard host (a loopback web server). Both share one Svelte 5 shell and one Rust core. This
constitution is what every spec, plan, task list and review in this repository is checked against. The Spec Kit
flow that applies it is described in [`docs/development-workflow.md`](../../docs/development-workflow.md).

## Core principles

### I. Screens perform no I/O

Screens and pattern elements take **data in through properties** (typed from the published contracts) and the view
state in as a property (`loading`, `error`, `empty`, `ready`). They send **user intents out as CustomEvents**
(`bubbles`, `composed`). They perform no I/O: no fetch, XHR, WebSocket, Tauri APIs, timers that poll, or browser
storage. Fetching, routing and refresh belong to the hosts. Every package under `packages/*` is held to this rule,
the shell included, which depends only on a client port. The no-I/O gate enforces it; a review that finds I/O in a
screen blocks.

### II. Explicit host and app boundaries

I/O lives only in adapters under `apps/*` and `crates/*`. The hosts read Spec Kitty state only through published
contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs. Spec Kit,
which has no status service, is the one tool whose files a host may read: only the Spec Kit reader adapter reads,
watches and calls the `specify` CLI's documented `--json` verbs for a project's `.specify/` directory and feature
folders, read-only, and never executes the project's content. Every host server binds `127.0.0.1` only and enforces
its own Host and Origin checks; the desktop webview makes no network requests, and credentials never reach a
webview. Only the Kiblet adapter in `studio-core` talks to Kiblet, only through Kiblet's published owner interface
and only over HTTPS with a checked certificate. It changes a rule or a question there only after an explicit act of
the person for exactly that one item, never by itself and never for an agent. The Kiblet password is typed only in
a window of the desktop host that holds no webview. The decision record in
`specs/029-constitution-kiblet-boundary/spec.md` lists the allowed actions and hosts and is binding. A change that
moves a responsibility across the screen, shell, host or core boundary is an **architectural** change and says so
in its plan. The read rules above bind the product hosts and their adapters, not Studio's own development flow
tooling.

### III. Rust and frontend contracts stay compatible

The types under `contracts/` and the Rust structs that serialize the same data are one contract. A change to either
side updates both sides, their fixtures and the tests that pin the wire format in the same change; a field is never
added, renamed or removed on one side only. Event names and payloads are a contract between the screens, the shell's
intent table and every host. A change that touches a contract is a **cross-runtime contract** change and is reviewed
from the Rust, the frontend and the contract side.

### IV. Accessibility, keyboard and visual regression

Every interactive element is reachable and operable by keyboard, with a visible focus indicator and an accessible
name. Screens have a story per view state with synthetic fixtures; interaction tests assert every emitted event and
its payload. Visual regression runs against the approved baselines; a baseline is only updated deliberately, with
the reason in the change.

### V. Ocelle design-system conventions

Every UI primitive the design library provides is rendered with that library's element, never re-implemented with
hand-written CSS or copied classes. Project CSS is limited to layout (positioning, grid, flex, gaps) and uses design
tokens only. A primitive the library lacks is recorded as a component gap for the design library; a temporary local
stand-in needs an operator-approved exception with scope and a sunset.

### VI. Naming (issue #6, ADR-0089)

Packages use the `@ocelle/studio-*` scope, custom elements and events the `studio-` prefix (`studio-missions-screen`,
`studio-open-mission`), crates the `studio-` prefix. The `ocelle-` prefix belongs to the component library and is
never used for Studio's own elements. New code uses the new names; existing names change in the rename PR, not
piecemeal. During the Ocelle migration (#9 to #14), the custom elements and events that issue #6 (ADR-0089) renames
may instead be renamed screen by screen, each with the screen being migrated; every other rename still happens in the
rename PR.

### VII. Public-repository hygiene

This repository is public. No secrets or tokens are committed; no absolute home, user or temporary paths, OS
usernames, or real user data appear in code, fixtures, logs, evidence or docs. Evidence recorded by the flow is
redacted before it is committed (`tooling/speckit/bin/redact-sandbox-paths.sh`). The hygiene gate
(`npm run hygiene`) must pass on every commit that lands.

### VIII. Test-first, evidence-based acceptance

Behaviour changes start with a failing test committed on its own (red), then the implementation (green). Acceptance
is judged on evidence recorded in the repository: test output on a named commit, review files with verdicts bound
to what they judged, and operator decisions with the operator's id. A check that did not run is reported as not
run, never as a pass. In Rust, an inline `#[cfg(test)]` module lives in the same file as the code it tests, so a
red commit cannot contain it alone: **red tests go in `tests/`, or the phase records `tdd-exempt.md` with the
reason** (kind `rust-inline`).

### IX. Independent review; the operator decides

Every code change is reviewed by an agent that did not write it; the implementer never approves its own work. The
depth of review follows the change class (docs-only, bounded op, bug fix, feature, architectural, cross-runtime
contract, governance-security). Loop bounds come from `tooling/speckit/governance/bounds.json`, not from prose.
Decisions that belong to the operator stay with the operator: approving a triage, a spec, a plan, tasks, a phase
accepted without approval, and every merge. **Agents never merge; the operator merges.** Quality and security
standards are not relaxed without explicit operator approval.

The separation of roles is procedural, not a sandbox. Agent profiles limit tools (no read-only role has Edit), but
every profile has Write and Bash, and the review identity is the `reviewer` string in a review file's frontmatter.
The scripts catch a review that was changed or deleted after it was committed, a stale review and a failing
recorded `tdd-check.json`; they cannot prove which agent wrote a review. That is enforced by the procedure (the
orchestrator spawns the reviewer profile, never the implementer) and by the operator's check before merge.

### X. Signed-off, conventional commits

Every commit is signed off (`git commit -s`, DCO) and uses a conventional-commit subject. History is not rewritten
on a branch someone else owns. Pull requests go into `main`; checks are never skipped or disabled to get a green run.

## Quality gates (before merge)

The active gate set: every gate job in `.github/workflows/ci.yml`, each proven by its plant, and the `all` aggregate
that needs them. The gates listed in `gates/dormant.json` are not required while dormant; they return one by one
with their plant, as `docs/ci.md` ("Dormant gates") describes. Neither list is repeated here, so the constitution
never goes stale when a gate returns. Rust code passes `cargo fmt --check`, `cargo clippy -- -D warnings` and
`cargo test`. The governance tooling passes `node tooling/speckit/bin/sync-check.mjs` and its tests, which run inside
the hygiene gate.

## What this replaces

This constitution replaces the Spec Kitty charter (`.kittify/charter/`) as the governing document for development in
this repository. It carries over the charter's decisions that still apply: the screen contract (I), the host
boundaries and risk boundaries (II, VII; II now also allows the Spec Kit reader and sets the limits for Kiblet),
elements over CSS (V), the quality gates, independent review of every work package, the adversarial squad after the
plan phase only (not after specify), the operator merging, and amendments needing operator approval. The Spec Kitty
mission flow (`kitty-specs/`, `.kittify/`) is replaced by the Spec Kit flow (`specs/`, `ops/`, `triage/`,
`.specify/`); existing `kitty-specs/` missions are history and are not migrated. Removing `.kittify/` itself is
left to the change that owns it.

## Governance

This constitution supersedes other development guidance in the repository where they conflict. Amendments go
through a pull request labelled as a governance-security change and need operator approval. Exceptions are recorded
in the pull request with scope, rationale and sunset criteria, and need operator approval.

**Version**: 1.2.0 | **Ratified**: pending operator approval | **Last Amended**: 2026-12-30
