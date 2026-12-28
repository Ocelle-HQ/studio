# Contributing to Mission Control (Studio)

Thank you for helping. This file tells you how to set up, which rules a change follows, how to run the gates locally,
and how commits and changes flow.

## The governing document

[`.specify/memory/constitution.md`](.specify/memory/constitution.md) governs this repository and supersedes other
development guidance where they conflict. It replaces the Spec Kitty charter (`.kittify/charter/`); the charter and
the missions under `kitty-specs/` are history from the imported code base, not rules for new code.

## Setup

The toolchain versions are pinned in files; read them there rather than from any copy in prose:

- **Node**: [`.nvmrc`](.nvmrc) (for example `nvm install` or `fnm use` in the repository root).
- **pnpm**: the `packageManager` field of [`package.json`](package.json). Install that exact version directly (for
  example `npm install -g pnpm@<version>`); corepack is not used.
- **Rust**: [`rust-toolchain.toml`](rust-toolchain.toml). With `rustup` installed, `cargo` in this repository picks
  that toolchain and its components up by itself.

Then, from the repository root:

```bash
pnpm install --frozen-lockfile
cargo fetch --locked
```

Everything comes from the public npm registry and crates.io; no credential is needed. The dependency age gate refuses
any package version younger than the `minimumReleaseAge` set in
[`pnpm-workspace.yaml`](pnpm-workspace.yaml); the only way around it is a verified, expiring entry in
`.github/security-age-exceptions.json` ([`docs/ci.md`, "Supply chain"](docs/ci.md#supply-chain)).

## Running the gates locally

The active gates are the gate jobs of [`.github/workflows/ci.yml`](.github/workflows/ci.yml); the gates listed in
[`gates/dormant.json`](gates/dormant.json) are dormant and do not run. The local command of every active gate is in
[`docs/ci.md`, "Running the gates locally"](docs/ci.md#running-the-gates-locally). The two every change runs:

```bash
pnpm hygiene && pnpm test:scripts && pnpm test:terminology                      # Gate: hygiene
cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen   # Gate: rust
```

The hygiene gate also checks that no personal path, private host, credential or e-mail address is committed; in this
file, `SECURITY.md`, `CODE_OF_CONDUCT.md` and the issue and pull request templates, no address passes at all
([`docs/hygiene.md`](docs/hygiene.md)).

## Rules for a change

Screens and elements (constitution principles I, V and VI):

- Data comes in through properties, typed from the published contracts, and the view state (`loading`, `error`,
  `empty`, `ready`) comes in as a property.
- User intents go out as `studio-*` CustomEvents (`bubbles`, `composed`).
- Screens perform no I/O: no fetch, XHR, WebSocket, Tauri APIs, polling timers or browser storage. Fetching, routing
  and refresh belong to the hosts.
- Render every primitive the Ocelle design system provides with its Ocelle element, never with hand-written CSS or
  copied classes; project CSS is layout only and uses design tokens.
- New custom elements and events use the `studio-` prefix, new crates the `studio-` prefix and new packages the
  `@ocelle/studio-*` scope. Existing `sk-*` names change in the rename PR, not piecemeal; do not copy them into new
  code.

Changes are test-first: the failing tests are committed alone before the code that makes them pass (constitution
principle VIII).

## Commits

Every commit uses a [conventional-commit](https://www.conventionalcommits.org/) subject (`feat(scope): ...`,
`fix(scope): ...`, `docs: ...`) and is signed off under the Developer Certificate of Origin with `git commit -s`,
which adds a trailer like this:

```
Signed-off-by: Your Name <your-address>
```

Pull requests go into `main`; checks are never skipped or disabled to get a green run.

## How a change flows

Work is planned with GitHub Spec Kit. Every change starts as an issue and is triaged first: the triage record
(`triage/NNN-*.md`) decides whether it is a mission, an op or nothing, and its change class. The operator approves it;
then `/ocelle-run` runs the flow (specification, plan, tasks, test-first implementation phases and independent
review). [`docs/development-workflow.md`](docs/development-workflow.md) describes each step.

## Supply chain

New dependencies follow the dependency age gate above and are installed with `pnpm install --frozen-lockfile` from a
committed lockfile; GitHub Actions are pinned to a full commit SHA. The rest of the supply-chain policy is described
in [`docs/ci.md`, "Supply chain"](docs/ci.md#supply-chain) and will be extended here by
[studio#4](https://github.com/Ocelle-HQ/studio/issues/4).

## Reporting a vulnerability

Do not open a public issue; follow [`SECURITY.md`](SECURITY.md).
