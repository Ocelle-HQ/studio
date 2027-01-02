# Mission Control (Studio)

Mission Control (Studio) is a viewer for Spec Kitty missions and, next, GitHub Spec Kit projects: Lit web-component
screens, with Storybook as the workbench and the visual source of truth, for a desktop host and a loopback dashboard
host over the Mission Status service. Status: pre-release. Phase 0 (the hosts) and Phase 1 (the read-only viewer
screens) are in progress, and the screens are moving from the former Spec Kitty design library to Ocelle. Package
names are unchanged for now (the screens package is still `@moes-media/mission-ui`). To run it, see
[Run the workbench](#run-the-workbench) for Storybook and [Host workspace](#host-workspace) for the hosts. Epics:
[studio#1](https://github.com/Ocelle-HQ/studio/issues/1) (repository setup),
[studio#7](https://github.com/Ocelle-HQ/studio/issues/7) (Ocelle theming),
[studio#18](https://github.com/Ocelle-HQ/studio/issues/18) (Phase 0 hosts),
[studio#19](https://github.com/Ocelle-HQ/studio/issues/19) (Phase 1 viewer screens),
[studio#32](https://github.com/Ocelle-HQ/studio/issues/32) (GitHub Spec Kit projects). To contribute, read
[CONTRIBUTING.md](CONTRIBUTING.md); to report a vulnerability, [SECURITY.md](SECURITY.md).

## Setup

> **Note:** the private Spec Kitty design library (`@spec-kitty/*`) no longer exists. Studio#8 removed it from every
> `package.json` and the lockfile and vendored the built Ocelle packages instead (see below), so `pnpm install` works
> with no token. `packages/mission-ui` still imports `@spec-kitty/*` until each screen moves to Ocelle (studio#9 to
> studio#14), so Storybook, the workspace-wide typecheck and unit tests, and the visual gate wait on those.

Prerequisites (one-time):

- Node 22.22.2, as pinned in `.nvmrc` (for example `nvm install` or `fnm use`).
- pnpm 11.18.0, installed directly (for example `npm install -g pnpm@11.18.0`). corepack is not used.
- For the visual gate only: podman or docker.

```bash
pnpm install --frozen-lockfile
```

Everything comes from the public npm registry; there is no `.npmrc` and no credential. `pnpm-workspace.yaml` refuses
any package version younger than 14 days (`minimumReleaseAge`). A security fix may skip that rule only through a
verified, expiring entry in `.github/security-age-exceptions.json` (normally empty) with its exact
`minimumReleaseAgeExclude` item, and nothing else may; crates follow the same file ([docs/ci.md](docs/ci.md),
"Supply chain").

### Vendored Ocelle packages

`@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements` are not on npm yet, so they are vendored as workspace
packages under `vendor/ocelle/` (studio#8; studio#50 swaps them for the npm packages once they are published). Each
directory is exactly what `pnpm pack` produced from [Ocelle-HQ/ocelle-components](https://github.com/Ocelle-HQ/ocelle-components)
at commit `ca11119` (Apache-2.0), built with that repository's own toolchain (Node 26.13.0, pnpm 12.16.1,
`pnpm install --frozen-lockfile`). `vendor/ocelle/VENDOR.json` records the repository, the commit, the toolchain, each
tarball's sha512 and the sha256 of every file.

- Never edit a file under `vendor/ocelle/`. The hygiene gate (rule `vendor-integrity`) fails on any hand edit, extra
  file or missing file.
- To move to another commit: `pnpm vendor:ocelle --commit <sha>`. It clones upstream into a temporary directory outside
  the repository, fetches upstream's Node (checked against nodejs.org's SHASUMS256.txt) and pnpm (checked against the
  registry's sha512), refuses either if it is younger than 14 days, builds and packs each package, and rewrites
  `vendor/ocelle/` and `VENDOR.json`. `pnpm vendor:ocelle --commit <sha> --check` does the same rebuild and only
  compares it with what is committed.
- `lit` is installed once, at 3.3.3, for `@ocelle/elements`, `packages/mission-ui` and `packages/studio-rules` alike.

## Run the workbench

```bash
pnpm install
pnpm storybook
```

Storybook serves on port 6006. The four stories (`Ready`, `Empty`, `Loading`, `Error`) of the sample element are
under "Mission / Sample", plus an autodocs page.

## The screen contract

Every screen element in `packages/mission-ui/src/elements/` follows the charter:

- Data in as properties; a `status` property carries the view state `loading`, `error`, `empty` or `ready`. The Work Package
  screen adds `not-found` and `nothing-selected`, and a separate `detailStatus` for its detail regions.
- User intents out as `sk-*` CustomEvents with `bubbles` and `composed`, dispatched as
  `this.dispatchEvent(new CustomEvent('<string literal>', ...))` so the manifest can see them.
- No I/O: no fetch, XHR, WebSocket, Tauri API or browser storage. Hosts own fetching, routing and refresh.
- Every public property and event is declared in `packages/mission-ui/custom-elements.json`.

`packages/studio-rules` follows the same contract, with its own prefix and manifest. The manifest gate has the table
(`PACKAGES` in `scripts/manifest-packages.mjs`):

| Package | Events | Manifest |
|---|---|---|
| `packages/mission-ui` | `sk-*`, `studio-*` | `packages/mission-ui/custom-elements.json` |
| `packages/studio-rules` | `studio-*` | `packages/studio-rules/custom-elements.json` |

### Elements over CSS

- Every primitive `@spec-kitty/elements` provides (card, notice, pill tag, status indicator, button, ...) is rendered
  with its `sk-*` element. No raw `<button>`, `<input>`, `<select>`, `<textarea>`, no `class=`, no inline `style=`,
  no `styleMap` or `unsafeCSS` in element templates (ESLint).
- Project CSS is layout only (grid, flex, gaps) and uses `--sk-*` tokens. Stylelint rejects colour and font literals and
  any unit except `%` and `fr`.
- A primitive the library lacks is a component gap for the design library, not something to hand-roll. A temporary
  stand-in needs an exception recorded in the PR.
- Visible text of an `sk-*` element goes in its default slot. For `sk-button`, the `label` attribute is only the
  accessible name: `<sk-button label="Open">` alone renders a blank button. `sk-status-indicator` likewise colours
  its slotted text, so text placed in a sibling span loses its colour. Check the element's slots in the
  `@spec-kitty/elements` custom-elements manifest before using it.

## The Work Package screen

`sk-work-package-screen` shows one Work Package of a Mission: the header, facts, lane history, review summary and cycles,
the evidence and dependency chains, subtasks, owned files, workspace and links to the spec and prompt. A host passes
contract-shaped data only. Ten properties: `status` (`loading`, `error`, `empty`, `ready`, `not-found`,
`nothing-selected`), `detailStatus` (`loading`, `ready`, `error`, `not-found`), `detailRefusalCode`, `workPackage`,
`detail`, `mission`, `wpId`, `now`, `labels` (optional lane-word hooks) and `errorMessage`. Four events, each with
`bubbles` and `composed` true: `sk-select-work-package` (a dependency node), `sk-open-mission` (the Mission crumb or
"Return to Pipeline"), `sk-open-artifact` (the spec, prompt or a review cycle) and `sk-retry-load` (Retry, for the whole
screen or for a refused detail). The screen performs no I/O and draws every status and lane word from the tables in
`src/defaults/`. Its 56 stories are under `Screens/Work Package/` (five titles), with one visual baseline each. The
walkthrough is `kitty-specs/work-package-screen-01M44DSJ/quickstart.md`.

Lane words come in two kinds, and a host that rewords a lane sets both hooks of `labels`: `state` (a word and a tone) draws
the state badge, the dependency and subtask lane words and the cancellation badge, while `lane` (a word) draws the lane
history's "from" and "to" words. Setting one leaves the other kind on its defaults.

Retry ownership: the shell owns a whole-page failure (`sk-shell-retry`); a screen owns the failure of its own regions
(`sk-retry-load`). The `sk-retry-load` payload is a union keyed on `target`; this screen's members are `'work-package'` and
`'detail'`, and a later screen adds its own member to the union instead of declaring the event again.

## Running the tests

`pnpm test` runs two Vitest projects in the same Chromium setup, one after the other and never together: `unit` (every test file except `*.perf.test.ts`) and then `perf` (only `*.perf.test.ts`, with `fileParallelism: false`, so one file at a time). Run one project with `pnpm --filter @moes-media/mission-ui exec vitest run --project unit` (or `--project perf`).

A test that measures wall-clock time against a ceiling (`within 200 ms`, an NFR budget) belongs in a sibling `<name>.perf.test.ts`, so that it is not timed while other test files share the browser. The ceilings are not loosened by this. `scripts/perf-split.test.mjs` (part of `pnpm test:scripts`) fails when a file that calls `performance.now()` and asserts a ceiling is not a `*.perf.test.ts`, and when a `*.perf.test.ts` has none. Helpers that a unit file and its perf sibling both need live in `packages/mission-ui/test/support/`.

## The Projects screen

`sk-projects-screen` lists the projects a host knows about and reports which one to open. The optional widget
`sk-open-project-dialog` is a host-placed modal folder picker. The host does the real folder picking, listing and
routing; both elements only draw and report, and neither performs I/O. Every health and time word comes from
`src/defaults/`, and the host's order is the display order.

`sk-projects-screen`:

| Property | Attribute | Type | Default | Notes |
|---|---|---|---|---|
| `status` | `status` | `ViewState` | `loading` | an unknown value collapses to `empty` |
| `entries` | none | `ProjectEntry[]` | `[]` | `{ key, location, project }`, never sorted or filtered |
| `now` | `now` | `string \| null` | `null` | ISO instant for relative times |
| `labels` | none | `ProjectLabelHooks \| null` | `null` | optional `time` and `health` hooks |
| `errorMessage` | `error-message` | `string` | `''` | overrides the default list-error body |

| Event | Detail | When |
|---|---|---|
| `sk-open-project` | `{ key }` | an openable row is activated (click, Enter, Space) |
| `sk-request-open-project` | none | the header "Open project" button, which is also the empty state's action (one button, shown once) |
| `sk-retry-load` | `{ target: 'project', key }` or `{ target: 'projects' }` | retry of a failed row or a failed list |

`sk-open-project-dialog`:

| Property | Attribute | Type | Default | Notes |
|---|---|---|---|---|
| `open` | `open` | `boolean` | `false` | the element sets it false on Cancel, Escape and a backdrop click |
| `location` | `location` | `string` | `''` | shown in the read-only folder field |
| `folders` | none | `FolderEntry[]` | `[]` | host order |
| `selected` | none | `string \| null` | `null` | the `location` of the selected folder, controlled by the host |
| `status` | `status` | `ViewState` | `ready` | the folder listing |

| Event | Detail | When |
|---|---|---|
| `sk-browse-folder` | `{ location }` | a folder option is selected |
| `sk-confirm-open-project` | `{ location }` | Open, only when the selected folder is valid |
| `sk-retry-load` | `{ target: 'folders' }` | retry of a failed listing |

All events have `bubbles` and `composed` true. The `sk-retry-load` payload stays one union keyed on `target`; this
mission adds the members `'project'`, `'projects'` and `'folders'`.

The shell gains a third layout, `picker`: `sk-mission-shell layout="picker"` draws the skip link, the top bar and the
content slot only, with no sidebar, rail, hamburger or drawer at any tier, and ignores the navigation properties. Any
other unknown layout still falls back to `project`.

```html
<sk-mission-shell layout="picker" status="ready">
  <sk-projects-screen status="ready"></sk-projects-screen>
</sk-mission-shell>
<sk-open-project-dialog></sk-open-project-dialog>
```

```js
screen.entries = [{ key: 'a1', location: '<folder>', project: { name: 'example-app' /* the GET /project body */ } }];
screen.addEventListener('sk-open-project', (e) => route(e.detail.key));
screen.addEventListener('sk-request-open-project', () => (dialog.open = true));
```

Its stories are under `Screens/Projects/Screen`, `Screens/Projects/Tiers` and `Screens/Projects/Open project dialog`.
## The Artifact screen

`sk-artifact-screen` shows the artifacts of one Mission: the file tree (carried by the shell's own tree), one document in a
Rendered or Raw tab, and an inspector with the file facts, the Mission facts and the linked Work Packages. A host passes
contract-shaped data only. Thirteen properties: `status` (`loading`, `error`, `empty`, `ready`, `not-found`,
`nothing-selected`), `contentStatus` (`loading`, `ready`, `refused`, `error`), `listing`, `content`, `refusalCode`,
`selectedPath`, `mission`, `workPackages`, `view`, `now`, `labels`, `errorMessage` and `vocabulary`. Five events, each with
`bubbles` and `composed` true: `sk-select-artifact`, `sk-open-link`, `sk-select-work-package`, `sk-open-mission` and
`sk-retry-load` (target `'listing'` or `'content'`, a member added to the union in `src/retry-types.ts`). The screen performs no
I/O. Markdown is rendered by a closed-allow-list renderer over `markdown-it` (15.0.2, pinned, no raw HTML, no remote
image, no script URL; the lint rules R1 to R5 and the hostile corpus guard it); a document over the size or block budget
falls back to its escaped source with a notice. Its 45 stories are under `Document`, `Refusals and states`,
`Inspector and tree` and `Tiers and edge cases`, with one visual baseline each. The walkthrough and every ruling are in
`kitty-specs/artifact-viewer-screen-01M47VP5/`.

## The Drift screen

`sk-drift-screen` lists the findings of a Mission Status drift scan and shows the chosen finding in a detail pane: kicker,
title, explanation, authority panel, lane comparison table, suggested resolution with a Copy button, and facts. The screen
is read-only: it asks the host to scan again, to retry, to open a Mission or to copy a command, and does nothing else. A
host passes contract-shaped data only. Eleven properties: `status` (`loading`, `ready`, `empty`, `error`, `not-found`),
`report` (the contract's `DriftReport`), `selectedFinding` (host-owned; an incoming change is never re-emitted),
`missionId` (the scope of a scoped scan), `missions` (the host's Mission names, by id), `rescanning`, `copyResult`
(`copied` or `manual`, the host's answer to a copy), `refusalCode`, `now`, `labels` (optional label hooks: `kind`, `severity`, `authority`, `derivedSide`, `refusal`, `lane` and `time`) and
`errorMessage`. Six events, each with `bubbles` and `composed` true and `cancelable` false: `sk-select-finding`
(`{ missionId, kind, artifactPath }`), `sk-rescan-drift` (`{ missionId }`, `null` for the whole project), `sk-copy-command`
(`{ text, missionId, remedy }`; the host owns the clipboard), `sk-open-mission`, `sk-open-missions` and `sk-retry-load`.
The `sk-retry-load` payload is the shared union keyed on `target`; this screen's member is `'drift-report'`.

The screen performs no I/O and draws every kind, severity, authority and remedy word from `src/defaults/`. An unknown
kind, severity, authority, derived side or source code is drawn neutrally with its raw word; an unknown remedy shows no
command. Its 38 stories are under `Screens/Drift/` (four titles), one
visual baseline each: the 33 rows of the specification's state matrix, with DR-07a and DR-07b counted separately and DR-09
dropped, make 32, and six rows carry a second story. All of them sit in the project shell with `nav-drift` current and
`flush` set. The walkthrough is `kitty-specs/drift-screen-01M4C93T/quickstart.md`.

Exceptions to the layout-only rule, each recorded in `stylelint.config.mjs` with token values only: E-35 (the 420 px list
track and the one-column tier; sunset spec-kitty/spec-kitty-design#530), E-36 (the raw `role="option"` finding button, as in the prototype; sunset spec-kitty/spec-kitty-design#527), E-37 (the prototype's
type, colour and pill grants G-1 to G-10 (G-9: the busy Rescan start padding; G-10: the authority pill wraps, `white-space: normal` on that one pill's part) and the 44 px height of Rescan and Copy; sunsets spec-kitty/spec-kitty-design#531, spec-kitty/spec-kitty-design#509, spec-kitty/spec-kitty-design#526, spec-kitty/spec-kitty-design#529, spec-kitty/spec-kitty-design#516, spec-kitty/spec-kitty-design#532, spec-kitty/spec-kitty-design#523, spec-kitty/spec-kitty-design#535 and spec-kitty/spec-kitty-design#533 for the data-table family), E-38 (the command field wraps, a library
gap; sunset spec-kitty/spec-kitty-design#534) and E-39 (`overflow-wrap: anywhere` on slugs and facts; sunset spec-kitty/spec-kitty-design#535), plus the E-18 scope extension to `panel-parts.ts` (sunset spec-kitty/spec-kitty-design#516).

## The Ops screen

`sk-ops-screen` shows the invocation records (Ops) of a project, newest first, read only. A host passes contract-shaped data
only: `status` (`loading`, `error`, `empty`, `ready`), `project`, `items`, `pageInfo`, `totalCount`, `skippedCount`,
`profile`, `loadingMore`, `loadMoreError`, `refusalCode`, `labels` (optional word hooks) and `errorMessage`. Two events, each
with `bubbles` and `composed` true: `sk-load-more` (Load more, once per cursor) and `sk-retry-load` (Try again, or Refresh
from the newest after a refused cursor). The screen performs no I/O, never turns a value of a record into a link, and draws
every word from the tables in `src/defaults/`. Its exceptions are E-40, E-42 and E-43 (row paint and typography, words-only
wrapping, `overflow-wrap: anywhere` on the id and the evidence) and the grants Ops G-1 to Ops G-7 (the fact dividers, the badge
line height, the page badges, the state card, the profile wrap, the empty-look typography and the badge width cap; named "Ops G-n" so they are not
confused with other screens' grants). Its 37 stories are under `Screens/Ops/` (four titles), with
one visual baseline each; a node test (`scripts/ops-story-catalogue.test.mjs`) ties the stories to the specification's state
matrix and pins which baselines may be byte-identical.

## Host workspace

The repository also holds the ground for the two hosts, Ocelle Studio (desktop) and Ocelle Studio (dashboard) (Phase 0, laid by the bootstrap mission in
`kitty-specs/phase0-bootstrap-01M4V5KK`): a
Svelte 5 shell over the screens, a Rust workspace, a local stub of the Mission Status service, one shared set of contract
data, and a scheduled upstream drift alert. The shell came with the mission-shell mission and the Rust core with the kitty-core mission; real host behaviour arrives in #20
and #21, the real service in #22.

### Prerequisites

On top of the [Setup](#setup) prerequisites (Node 22.22.2, pnpm 11.18.0 and the registry credential):

- rustup. `rust-toolchain.toml` pins Rust **1.98.1** with the `rustfmt` and `clippy` components (minimal profile, never a
  floating channel). rustup installs that toolchain on first use, or explicitly with `rustup toolchain install` (with no
  arguments it reads `rust-toolchain.toml`).
- Nothing else: the stub and the placeholders need no system libraries, and there is no Tauri dependency yet (`#20`).

```bash
pnpm install
rustup toolchain install # the toolchain pinned in rust-toolchain.toml
cargo fetch --locked # the crates locked in Cargo.lock (the only network step of the Rust gate)
cargo build --workspace --locked
```

### Layout

| Path | What it is |
|---|---|
| `packages/studio-rules` | `@ocelle/studio-rules`, the Rules screens as one Lit element, with a gallery and tests of its own. No I/O ([its README](packages/studio-rules/README.md)). |
| `packages/mission-shell` | `@moes-media/mission-shell`, the Svelte 5 shell: the `MissionStatusClient` port, its fixture adapter, the `SpecKitClient` port of the Spec Kit read model and its stub (`createSpecKitStub`, on the `./testing` entry), the generated element typings, the permanent binding check and, on the `./shell` entry, the mountable shell (`mountShell`, `MissionShell`) that hosts use for routing, layout, refresh and connection banners. No I/O ([its README](packages/mission-shell/README.md)). |
| `crates/studio-core` | the shared Rust core (the kitty-core mission, `kitty-specs/kitty-core-01M50D10`): it finds, starts, supervises and talks to the Mission Status service for both hosts ([Studio core](#studio-core)). Its `tests/workspace.rs` asserts the exact set of workspace members. |
| `crates/studio-stub` | `studio-stub`, the loopback HTTP and SSE stand-in for the Mission Status service. `publish = false`. |
| `apps/desktop/src-tauri` | the Ocelle Studio (desktop) placeholder: a compile-only binary crate in Tauri's layout, so `#20` adds Tauri without moving files. |
| `apps/dashboard/server` | the Ocelle Studio (dashboard) placeholder: a compile-only binary crate (`#21`), below the app root so the dashboard's web frontend can live at `apps/dashboard/`. |
| `contracts/fixtures/` | the contract data that the shell's fixture adapter and the stub both read (below). |

`Cargo.toml` at the root is the workspace (`crates/*`, `apps/desktop/src-tauri`, `apps/dashboard/server`). Every
dependency is pinned exactly (`=x.y.z`) in `[workspace.dependencies]`, and `Cargo.lock` is committed. The hygiene gate's
`cargo-pins` check rejects a range in any `Cargo.toml`. I/O is allowed only under `apps/*` and `crates/*`, never under
`packages/*`.

### Shared contract data

`contracts/fixtures/` holds two sets of JSON files. The `mission-status.*` files are derived only from the pinned
contract under `contracts/spec-kitty/`; the `spec-kit.*` files are generated from Studio's own Spec Kit read model under
`contracts/spec-kit/read-model/` and its model fixtures under `contracts/spec-kit/fixtures/model/`
(`contracts/spec-kit/README.md`):

| File | Source | Content |
|---|---|---|
| `mission-status.examples.json` | generated | every vendored example, keyed `<Schema>.<name>`, read straight from the YAML |
| `mission-status.fixtures.json` | generated | the `valid` fixtures of `scripts/contract/registry.mjs` |
| `mission-status.routes.json` | generated | one entry per contract operation: path, kind, success schema, default example and the allowed refusal statuses per schema |
| `mission-status.changes.json` | hand-authored | the scripted change sequence: a status transition, a lifecycle event and a log-truncated marker, in a fixed order, on one Mission |
| `spec-kit.openapi.json` | generated | the Spec Kit read model with every `$ref` inlined, and its count of component schemas under `x-count` |
| `spec-kit.examples.json` | generated | every Spec Kit example, keyed `<Schema>.<name>`, with their `count` |
| `spec-kit.routes.json` | generated | one entry per Spec Kit operation: path, kind, success schema and the refusal statuses per schema, with their `count` |
| `spec-kit.fixtures.json` | generated | the Spec Kit model fixtures, one complete view per situation and the change script's replacement reads, with their `count` |
| `spec-kit.changes.json` | generated | the Spec Kit stub's scripted change sequence: its base situation and steps, with their `count` |

Never edit the generated files by hand: run `pnpm contract:generate`. `Gate: contract` fails when they are stale,
checks `examples.json` against an independent parse of the YAML, and validates every item of `changes.json` against the
contract. For the Spec Kit files it validates every example against its schema and runs the construct, stage-derivation
and coherence checks (`scripts/spec-kit-contract/`).

### Run the stub

```bash
cargo run -p studio-stub -- --fixtures contracts/fixtures --port 0
# first line on stdout: listening 127.0.0.1:<port>
curl -s http://127.0.0.1:<port>/api/v1/project
curl -s -H 'X-Studio-Stub-Example: Project.<name>' http://127.0.0.1:<port>/api/v1/project
curl -sN http://127.0.0.1:<port>/api/v1/events # the scripted sequence, then heartbeats
curl -s http://127.0.0.1:<port>/__stub/last-request
```

- Options: `--fixtures <dir>` (required; the `contracts/fixtures` directory), `--port <n>` (0 picks a free port), `--heartbeat-ms <ms>` (default 30000), `--time-scale <f>` (scales the
  delays of the scripted sequence; 0 plays it at once) and `--header-timeout-ms <ms>` (default 10000). SIGINT or SIGTERM
  stops it.
- **Header-read timeout.** A connection that has not sent a complete request header within `--header-timeout-ms` is
  closed, so a half-sent header cannot hold a connection forever. It covers the header only; an open event stream is
  not cut. There is no connection cap.
- **Options added by the kitty-core mission.** `--openapi <file>` serves a different contract document at `GET /api/v1/openapi.yaml`
  (the default is `<fixtures>/mission-status.openapi.json`); `--select <operationId>=<Schema.name>` and
  `--select-fixture <operationId>=<fixture>` (both repeatable) pick the example or fixture a route serves without any
  `X-Studio-Stub-*` header; `--mission-status.port=<n>` and `--mission-status.project-root=<dir>` are the two launch
  options of the real service, so Studio core can start the stub as it would start the service (`--port` and
  `--mission-status.port` cannot be combined). Without `--fixtures`, the stub reads `<project-root>/.studio-stub/fixtures`
  when that directory exists, and otherwise the workspace's `contracts/fixtures`, whose path is fixed when the stub is built (the files are not embedded, so a copied binary does not find them). A selection that does not
  fit exits 2; an unreadable `--openapi` file exits 1.
- It binds `127.0.0.1` only; no option changes the address.
- **Host rule.** Like the real service, every route answers 403 with `{"code": ...}` when the `Host` header is not exactly
  one `127.0.0.1:<port>` or `localhost:<port>` (`host`), when an `Origin` is repeated or present and not the stub's own
  origin, `http://127.0.0.1:<port>` or `http://localhost:<port>` (`origin`),
  or when any `Forwarded` or `X-Forwarded-*` header is present (`forwarded`).
- **Selection headers.** A read serves its route's default example. `X-Studio-Stub-Example: <Schema>.<name>` selects a
  vendored example and `X-Studio-Stub-Fixture: <name>` a valid fixture (the fixture header wins when both are sent). A
  selection of the route's success schema is served `200 application/json`; one of the route's refusal schemas is served
  as `application/problem+json` with the example's own `status`, which must be one the route allows. Anything else is a
  400 `schema-mismatch`; an unknown name is a 404 (`no-example`, `no-fixture`), and a read with no default example is a
  501 `no-example`. Only `GET` is served: any other method, HEAD included, is a 405 with `Allow: GET`.
- `GET /api/v1/events` replays `changes.json`, byte for byte the same on every run. A stream scoped with `missionId`
  carries `id:` lines on status transitions and lifecycle events; an unscoped stream carries none, and a log-truncated
  marker never does. A scoped request that carries `streamCursor` (query) or `Last-Event-ID` (header) resumes: a cursor
  equal to an item's `id:` value resumes after that item, and any other non-empty cursor resumes after the last
  `log-truncated` item. An unscoped request ignores the cursor. The stub never refuses a cursor (no 409).
- `GET /__stub/last-request` returns the method, path and headers of the most recent `/api/v1` request. The values of
  `authorization`, `proxy-authorization`, `cookie` and `set-cookie` are reported as `"[redacted]"`; the names are kept.

### Studio core

`crates/studio-core` is the one place that talks to the Mission Status service for both hosts. For each project it
finds the service binary, starts it, restarts it when it crashes, checks that it serves the pinned contract, and
relays reads and the change stream. A host gets a status to show and a way to read; it never learns how the process is
run. Studio core does not interpret what the service says: it adds no refetch, no reconnect and no cursor store.

Impact for host authors:

- A service that serves a different contract than the pin is never read from. Reads and streams answer
  `ContractMismatch` without sending a request, and the status stays `Stopped`.
- Studio core talks to `127.0.0.1` only, and sends only a `Host` and an `Accept` header.
- Dropping the last `Core` clone kills the service's process group at once. Call `stop().await` for a graceful stop.

**Find the service.** The lookup order is fixed, and an explicit choice never falls back:

1. the host's configured path, which must be absolute;
2. otherwise the `STUDIO_MISSION_STATUS_SERVICE` environment variable, which must be absolute;
3. otherwise a `PATH` search for the binary name (default `mission-status-api`), over absolute `PATH` entries only.

A configured path or variable that is invalid gives `Stopped` with `service-missing`, and no later step is tried.
Discovery runs at the first start, on `retry()` and at every restart after a crash, so a binary removed while the
service was crashing gives `service-missing` at the next restart.

The service variable is `STUDIO_MISSION_STATUS_SERVICE`, the stub's selection headers are `X-Studio-Stub-Example`
and `X-Studio-Stub-Fixture`, and its default fixtures directory is `<project-root>/.studio-stub/fixtures`. Names
that began `KITTY_`, `X-Kitty-` or `.kitty-` were removed without an alias and are no longer read. A service
variable that began `KITTY_` is ignored: with only that set, the core searches `PATH` for `mission-status-api`.
Rename a local fixtures directory to `.studio-stub/fixtures`.

**Start Studio core.** `CoreConfig::new(project_root)` fills every field with the value in the second column below, so a
host writes `CoreConfig { timings, ..CoreConfig::new(root) }` to change one. `CoreConfig` has no `Default`, no builder and
is not `#[non_exhaustive]`. The ten fields and their defaults:

| Field | Default from `CoreConfig::new` |
|---|---|
| `project_root` | the project directory (canonicalised at start) |
| `discovery` | `Arc::new(DefaultDiscovery::from_process(None, DEFAULT_BINARY_NAME))`; pass your own `configured_path` or binary name by building a `DefaultDiscovery` |
| `contract` | `ContractPin::embedded()` |
| `timings` | `Timings::default()` |
| `policy` | `RestartPolicy::default()` (restart after 0.5, 1, 2 and 4 s; give up at the 5th crash in 300 s; the count resets after 60 s of `Ready`) |
| `ports` | `Arc::new(LoopbackPortPicker)` |
| `clock` | `Arc::new(MonotonicClock)` |
| `sleeper` | `Arc::new(TokioSleeper)` |
| `runtime` | `None` to use the runtime the caller is in |
| `env_passthrough` | `Vec::new()`; add the extra variable names the service needs |

`Core::start` returns `Err(StartError::NoRuntime)` outside a runtime. It never panics.

**Match on the outcomes with a wildcard arm.** These enums are `#[non_exhaustive]`, so a host's `match` needs a `_ =>`
arm: `ReadOutcome`, `StreamOpenError`, `SupervisionState`, `DegradedReason`, `Actual`, `MissingReason`,
`TransportFailure`, `UnavailableReason`, `StreamEvent`, `StreamDiagnostic` and `RouteMatch`. A later release can add a variant without
breaking a host that has the arm. The plain structs (`CoreStatus`, `Mismatch`, `ServiceMissing`) stay exhaustive. `StreamOpenError` is no longer `Copy`: it carries a `CoreStatus` or a `Mismatch`, so clone it
or take it by reference.

**Recover from a lagging subscriber.** `Subscription.receiver` is a `tokio::sync::broadcast` receiver. When it returns
`Lagged`, it has dropped transitions, so call `core.status()` to read the current status again and carry on from there.

**Resume a forwarded stream with `streamCursor`.** `forward()` sends only `Host` and `Accept`, never `Last-Event-ID`. A
proxy, as in `#21`, resumes by putting the last `streamCursor` it saw in the request target. `streamCursor` resumes only
a stream scoped by `missionId`; an unscoped stream ignores it.

**Classify a proxied request with `classify`.** `classify(target)` returns `RouteMatch::Read { operation_id }`,
`RouteMatch::Stream` or `RouteMatch::NoMatch` from the core's own route table; every target `forward()` refuses is
`NoMatch`. Forward only `Read` and `Stream`, and answer `NoMatch` locally. The rules are in
[`crates/studio-core/README.md`](crates/studio-core/README.md) (Studio #31).

**Know what a timeout covers.** `TransportFailure::Timeout` also covers a connect or response-head timeout, not only a
slow read. `TransportFailure` carries no HTTP status, because no answer arrived. (On the change stream, the same failure
reaches a host as `StreamEvent::Unavailable` with status `None`.)

**Map the status to the shell.** `connection_state_hint(&status)` returns one of the five strings of
`ConnectionState` in `packages/mission-shell/src/client/port.ts`, or `None` when there is nothing to show (a stop the
host asked for):

| Status | Hint |
|---|---|
| starting, crashed or backing off, before the first `Ready` or `Stopped` | `connecting` |
| starting, crashed or backing off, after that (this includes a `retry()`) | `reconnecting` |
| `Ready` | `connected` |
| `Stopped` with a missing service | `degraded: service-missing` |
| `Stopped` with a contract mismatch | `degraded: contract-mismatch` |
| `Stopped` after a supervisor panic (`DegradedReason::SupervisorPanicked`) | `degraded: service-missing` |

The hint never goes back to `connecting`, not even after `retry()`. A supervisor panic is terminal: restart the host's
core, and tell it apart from a missing service by `CoreStatus::degraded` (see
[`crates/studio-core/README.md`](crates/studio-core/README.md), Studio #31).

**A broken pin.** If the pinned contract itself cannot be parsed, Studio core launches nothing and the status is
`Stopped` with `ContractMismatch`. This is the only status that case produces. Its `Mismatch.actual` is
`Actual::PinUnreadable { detail }`, and its `Mismatch.expected` is an all-zero placeholder digest for which
`Digest::is_unavailable()` is true. Treat it as a broken installation, not as an incompatible service (that one is
`Actual::Unparseable`, a served contract that could not be parsed). Do not display the placeholder or compare it with a
real digest: no document hashes to it. Show the `detail` instead. `ContractPin::embedded()` is the pin hosts use. See
[`crates/studio-core/README.md`](crates/studio-core/README.md), "Handling contract mismatches" (Studio #31).

**Check a stream's generation.** `stream.generation()` and `stream.endpoint()` name the service generation and
endpoint a `ChangeStream` was opened against, also for a stream that ended at once. After a restart, drop a stream whose
generation is older than `core.status().generation` (see [`crates/studio-core/README.md`](crates/studio-core/README.md),
Studio #31).

**Run the stub as the service.** The stub accepts the service's two launch options, so it can stand in for the service
under supervision:

```bash
cargo build -p studio-stub
target/debug/studio-stub --mission-status.project-root=<project-dir> --mission-status.port=0
```

A host started with `STUDIO_MISSION_STATUS_SERVICE` set to the absolute path of `target/debug/studio-stub` runs the
stub as its service (the hosts read it from #20). It serves the pinned contract document, so the digest check passes.
The supervised test in `crates/studio-stub/tests/supervised.rs` is the pattern for a host's own tests.

**Platform limits.**

- On Linux the service dies with its parent (`PR_SET_PDEATHSIG`), even when the host is killed. macOS has no equivalent.
  There, the service ends only when the host calls `stop().await`, or when the last `Core` clone is dropped while the
  runtime is still running. A host that ends with `std::process::exit`, is killed, or crashes leaves the service
  running. Tauri's app exit ends the process that way, so call `stop().await` before exiting (`#20`).
- `PR_SET_PDEATHSIG` reaches only the direct child. If the host dies hard, grandchildren of the service can survive.
- The check that the listening socket belongs to the service runs on Linux only. It also fails open: when
  `/proc/net/tcp` cannot be read, the start goes on without the check.
- The contract digest shows that the service serves the pinned document. It is not authentication: another local
  process that serves the same document passes it.
- On macOS, an app started by launchd gets a minimal `PATH`, so give the host a configured path. Windows `PATHEXT`
  and Job Objects are not handled yet (`#20`).
- On Windows, `stop()` ends the service process at once: there is no process-group kill and no grace period yet, so
  child processes of the service can survive. Job Objects follow in `#20`.

**The contract document.** The stub and the digest check use `contracts/fixtures/mission-status.openapi.json`, a
bundle that `pnpm contract:generate` writes from the vendored contract. Never edit it by hand: `Gate: contract` fails
when it is stale.

### Upstream drift alert

`.github/workflows/contract-drift.yml` runs once a day and on demand (`workflow_dispatch`). It is not a gate and never
runs on pull requests. It runs `node scripts/contract/drift.mjs` (also `pnpm contract:drift`), which fetches upstream
`open-kitty/spec-kitty-events` with Node built-ins and the `git` binary, and compares each file below the pinned contract
paths with its sha256 in `contracts/spec-kitty/PIN.json`, reporting added, removed and changed files. What it fetches
follows the pin: for a release-tag pin (`provenance: "tag"`, as now) it fetches the newest `service-v*` release tag, so
commits on upstream `main` between releases never alert, and it says so when a stable (non-rc) release exists while
the pin is a release candidate; for a `main` pin it fetches upstream `main`. Exit codes: 0 in sync, 1 drift (the files
are listed), 2 upstream unreachable (never reported as "no drift"), 3 any other error, 4 the pinned tree removed or
relocated (every pinned file is gone upstream; all are listed, and the summary names the new location when upstream's
`pins/read-service.source.yaml` records one; a rename of every file within the same paths also lands here, with the
new names listed as added), 5 a stable release is newer than the release-candidate pin while the contract bytes are
unchanged (exits 1 to 4 take precedence; the run stays red until the re-pin). Exit 1 to 5 turn the run red, so GitHub
notifies. It needs no install and no secret and has a read-only token.

GitHub disables scheduled workflows in a public repository after 60 days without repository activity. If the repository
goes quiet, re-enable the workflow from the Actions tab (or run it by hand), or the alert silently stops.

### The Rust gate

`Gate: rust` runs `rustup toolchain install` and `cargo fetch --locked` as separate steps, then the gate step, which
downloads nothing:

```bash
cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen
```

There is no Cargo build cache in CI. Its three plants under `gates/plants/rust/` are an unformatted line
(`plant_fmt_rust`), a clippy `bool_comparison` (`plant_clippy_rust`) and a failing test (token
`test plant_test_rust ... FAILED`, a line cargo prints only when that test fails), each an anchored edit of, or a test
file in, `crates/studio-core`, so none can be skipped by the compiler.

The existing gates reach the new code too: `typecheck` runs `svelte-check` over the shell, `eslint`, `stylelint`,
`no-io` and `data-driven` read `.svelte` files, `manifest` checks the generated element typings, `contract` checks the
shared JSON files, `unit-tests` runs every workspace package's tests, and `hygiene` checks Cargo pins, the exact
toolchain pin (the `rust-toolchain.toml` `channel` is an `x.y.z` release, never `stable`) and the action pins,
permissions and checkout credentials of every workflow. Each extension has its own plant: 24 new plants in all.

## Gates

One workflow, `.github/workflows/ci.yml`; the job ids are the gate ids and the check names are `Gate: <id>`. The table
below describes every gate the code base defines; the active ones are the job ids in `ci.yml`, and the others are
dormant, listed with their reason in `gates/dormant.json` (`docs/ci.md`). Today the active gates are `hygiene`, `rust`,
`contract`, `mission-shell`, `eslint`, `stylelint`, `no-io`, `data-driven`, `manifest`, `vendor`, `supply-chain` and
`studio-rules`;
`typecheck`, `storybook-build`, `unit-tests` and `visual` wait on mission-ui's move to Ocelle (studio#9 to studio#14).
Every gate evaluates whole packages, never only the changed files.

| Gate (CI job) | Local command | What it checks |
|---|---|---|
| `Gate: typecheck` | `pnpm typecheck` | strict TypeScript over every workspace package; `svelte-check` over `packages/mission-shell`, against the generated element typings, including the intent coverage check types (every `sk-*` event maps to an intent or is explicitly ignored) |
| `Gate: eslint` | `pnpm lint` | `vendor/**` is ignored; elements-over-CSS template rules, Lit rules, no warnings allowed. The shell's `.svelte` sources get the typed TypeScript rules, the template and markdown-renderer rules and `noInlineConfig`, as `.ts` sources do. The shell also gets blocks for I/O globals, markup and layering (the core, controller and intents code may not import Svelte) |
| `Gate: mission-shell` | `pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic` | the `svelte-check` typecheck of the `typecheck` gate and the Node `logic` vitest project of the `unit-tests` gate, over `packages/mission-shell` only, with the shell's plants from those two gates; active while those workspace-wide gates are dormant |
| `Gate: vendor` | `pnpm vendor:check` | rebuilds `@ocelle/*` from the commit `vendor/ocelle/VENDOR.json` records, with upstream's own Node and pnpm (checksums and release age verified), and compares the result with `vendor/ocelle/` byte for byte |
| `Gate: supply-chain` | `node scripts/supply-chain/check.mjs --online` | the security age exceptions in `.github/security-age-exceptions.json`, each listed in the job summary and as a warning, then re-checked against api.osv.dev and its registry (advisory, publish time, necessity; fails closed); and every crate in `Cargo.lock` at least 14 days old by index.crates.io unless a valid entry covers it ([docs/ci.md](docs/ci.md), "Supply chain") |
| `Gate: studio-rules` | `pnpm --filter @ocelle/studio-rules check` | the types, the logic tests and the browser tests of the Rules screens, with the accessibility check of every story in light and dark; no pixel comparison ([docs/ci.md](docs/ci.md), "The gate `studio-rules`") |
| `Gate: stylelint` | `pnpm lint:styles` | layout-only CSS, `--sk-*` tokens, no colour, font or size literals; the operator-approved exceptions E-04 and E-08 to E-16 are scoped to named element files in `stylelint.config.mjs`, token values only (each sunsets on a spec-kitty-design issue); E-47 allows two `white-space` and `overflow-wrap` values in the one file of `packages/studio-rules` that shows literal text |
| `Gate: no-io` | `pnpm lint:no-io` and `pnpm test:no-io` | no network, desktop-bridge or browser-storage I/O in `packages/*/src`; the self-test asserts one fixture per rule |
| `Gate: manifest` | `pnpm manifest:check` | for each package with a manifest (`packages/mission-ui`, `packages/studio-rules`): `custom-elements.json` equals a fresh regeneration and declares every property and event, and each event has a prefix that its package allows (mission-ui `sk-` and `studio-`, studio-rules only `studio-`); then the shell's element typings and the tests of the rule for literal event names |
| `Gate: hygiene` | `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`: the two detectors run with node before any pnpm command, as in `.github/workflows/ci.yml` | no token, no absolute user path (CLI state files included), no agent scratchpad path, no tooling-ledger id, no username of the running account, no e-mail address in the contract, fixture, story, snapshot or record paths, and none at all, reserved domains and noreply included, in the community files (`CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`), no agent sandbox path, private hostname, further credential shape, former private repository name or bare legacy issue reference ([docs/hygiene.md](docs/hygiene.md)), no committed `.npmrc`, no committed symbolic link but a Spec Kit skill link (`.claude/skills/speckit-*/SKILL.md`) to a tracked file inside the repository, a lockfile (with no YAML anchor, alias or merge key) that resolves everything from the default registry with integrity and links `@ocelle/*` to `vendor/ocelle/`, vendored files equal to `vendor/ocelle/VENDOR.json`, pinned dependencies and actions, the Dependabot `@playwright/test` ignore (`dependabot-playwright-ignore`), an exact `x.y.z` Rust toolchain channel, the licence field of every first-party `package.json` and `Cargo.toml` (exactly `Apache-2.0`, `licence-field`), safe workflow triggers, baseline PNG checks; then the `node:test` suites of the gate scripts (hygiene, gate-proof, the vendored-package integrity check and `vendor:ocelle`, manifest-screen, settle, the stylelint exception scope proofs, the story-catalogue and visual-tag tests and the terminology scan: the word "feature" never appears in the source files of `packages/*/src`, the `.rs` files under `crates/*/src` and `crates/*/tests`, or the mission quickstart, the canonical term is "mission"; the one exception, 018 research R18, allows Spec Kit's upstream term only in the paths of `SPEC_KIT_UPSTREAM_TERM_PATHS` in `scripts/terminology.mjs`) |
| `Gate: contract` | `pnpm contract:check` and `pnpm test:contract` | the vendored Mission Status contract equals its pin, the generated types and fixtures are fresh, every fixture is a valid and coherent contract document (closed shapes), no event-stream identifier in `packages/*/src` |
| `Gate: data-driven` | `pnpm lint:data-driven` and `pnpm test:data-driven` | no phase name, status lane or other contract status word (`pending`, `complete`, `draft`, `discarded`) hard-coded in `packages/*/src` outside `src/defaults/`, `src/contract/`, stories, fixtures and `src/story-support/`; the selector list is `SELECTOR_ENTRIES` in `eslint.data-driven.config.mjs` (it reads the phase, lane, review, change-state, staleness, project health, artifact, Drift and Ops vocabularies from the vendored schemas), with a self-test over positive fixtures in `gates/fixtures/data-driven/` and inline `eslint-disable` comments ignored |
| `Gate: storybook-build` | `pnpm build-storybook` | the static Storybook builds (341 stories, 11 of them the shell's), then the output is scanned for tokens |
| `Gate: unit-tests` | `pnpm test` | every workspace package's `test`, one package at a time and without stopping at the first failing package (`pnpm -r --no-bail --workspace-concurrency=1 test`; any failure still fails the gate). mission-ui: Vitest browser-mode tests in two projects run one after the other, `unit` and then `perf` (the wall-clock ceiling tests, one file at a time; see below): one test per emitted event and payload, plus the host composition test (both screens rendered from contract-shaped data with no I/O). mission-shell: the binding check, the port coverage test and the fixture-client tests, plus the `logic` project (Node: routes, the refresh engine, the controller and the host wrappers) and the Chromium shell tests (mounted routing, banners and bindings) |
| `Gate: visual` | `pnpm visual` | screenshots of every story (341) against the committed baselines (341, one per story), inside the pinned Playwright container |
| `Gate: rust` | the canonical Rust command (see [The Rust gate](#the-rust-gate)) | `cargo fmt`, `clippy -D warnings` and `cargo test` over the Rust workspace, offline (`--frozen`) after separate toolchain-install and fetch steps |
| `Gate: proof (<gate>)` | `pnpm gate-proof` | one leg per gate: passes clean, fails with the plant (see below) |
| `Gate: proof` | (CI only) | checks coverage, assembles and schema-validates the proof record |
| `Gate: all` | (CI only) | fails unless every job above succeeded; skipped or cancelled counts as failed |

`Gate: all` is the one required check (`docs/ci.md`, "`main` ruleset"). The registry-credential `preflight` gate was
removed with the private registry (studio#8).

### Visual baselines

Baselines live in `apps/storybook/tests/visual/__snapshots__/` and are produced and compared only inside the
digest-pinned Playwright image. `pnpm visual` builds Storybook then runs `scripts/visual.sh`, which FAILS (never
skips) if podman or docker cannot start the container. After an intentional visual change run `pnpm visual:update`
and review the PNG diff in the PR. CI repeats each screenshot 5 times to catch flakiness.

CI timeouts for the visual gate are derived from measured runs. A run on `main` at 293 stories (in the former private repository) took
973 s for the `visual` job and 2102 s for `proof (visual)`. Scaled to the 330 stories of the merged set (x 330/293) that is
about 1096 s for the job (973 x 330/293) and about 2367 s for the proof leg (2102 x 330/293). The 28-minute job timeout
leaves the job estimate at about 65% of the limit (1096 s of 1680 s), and the 60-minute proof leg timeout leaves its
estimate at about 66% (2367 s of 3600 s). `unit-tests` (150 s, 396 s in the same run) keeps its job timeout of 8 minutes. Its proof leg rises from 10 to 11 minutes for the merged suite: a pull-request run took 435 s, which is 72.5% of the old 600 s limit and 66% of the new 660 s (435 / 660).

Proof-leg timeouts of the gates that the Phase 0 bootstrap mission extended follow the formula (1 + the plants in the leg) x the
measured gate time + 2 minutes, rounded up, and never drop below their value before that mission. The gate times are the
job times of the first CI run of that mission's pull request (in the former private repository; the run is not public): `eslint` 34 s (9 plants) gives 8 minutes,
`stylelint` 29 s (14) 10, `hygiene` 58 s (7) 10, `contract` 113 s (8) 19, `unit-tests` 185 s (8) 30 and the new `rust`
leg 43 s (3) 5. `typecheck`, `no-io`, `manifest` and `data-driven` compute at or below their earlier 6 minutes and keep
it. On that run the slowest legs used under half their new limit: `unit-tests` 802 s of 1800 s (45%) and `eslint` 213 s
of 480 s (44%). Every gate job stayed within 8 minutes (NFR-002); the slowest was `unit-tests` at 185 s.

The mission-shell mission adds shell plants to five legs: two to `unit-tests` (10 in all), one to `typecheck` (5), three to `eslint` (12)
and one to `storybook-build` (2); the `visual` plant moves to a shell banner story (1). Its timeouts are
**provisional**: they were set before that mission's pull request had a CI run, so they are projections, not measurements. Only the
`unit-tests` proof leg rises, from 30 to 32 minutes (the formula gives 31.7 from the plan's CI projection: the bootstrap run's
2.15 minute gate step, projected to about 2.7 for the new plants).
The `eslint` proof leg rises from 8 to 10 minutes: 13 legs (12 plants and the clean run) x the bootstrap run's 34 s
`eslint` gate time + 2 minutes is 9.4, rounded up to 10. `typecheck`, `storybook-build` and `visual` keep their values,
and `visual` stays at 60 because a timeout never drops. A `(landing)` change re-derives all of them from the pull request's first CI run.

### Installs are frozen

CI installs with `pnpm install --frozen-lockfile` from the public registry, with no credential. `pnpm gate-proof` runs
an offline frozen install inside its throwaway worktrees, so run one online install in the main checkout first.

## Add an element

These steps are for `packages/mission-ui`. In `packages/studio-rules` the tag and the events begin with `studio-`, and
stories and tests work differently: see [its README](packages/studio-rules/README.md).

1. Copy `packages/mission-ui/src/elements/sk-mission-sample/` to a new folder and rename tag, class and files.
2. Keep the screen contract and elements-over-CSS rules above. The manifest gate requires a `status` property only
   for screens: modules under `packages/*/src/screens/`, or any element whose class JSDoc has a line `@screen`
   (the sample carries it). Reusable widgets under `src/elements/` need neither.
3. Register the tag in `packages/mission-ui/src/index.ts`
   (`if (!customElements.get('sk-new')) customElements.define('sk-new', SkNew)`) and export the class and its event
   detail types. Element modules must not use `@customElement`: they never self-register, so a test, story or other
   package can import them without a duplicate-definition error. Put `@element <tag>` and `@fires {CustomEvent<Detail>}
   <name>` in the class JSDoc so the manifest carries the tag and the typed events. Stories import `../../index.js`.
4. Write one story per view state with synthetic fixtures (no real data, no absolute paths, no usernames) tagged
   `autodocs`, and one test per emitted event asserting its payload.
5. Add a line under "Unreleased" in `packages/mission-ui/CHANGELOG.md` (and in the root `CHANGELOG.md` for any
   user-visible change).
6. Run `pnpm manifest:generate`, which writes the manifest of both packages and the shell's typings, and commit what changed.
7. Run `pnpm visual:update` to create baselines and review the new PNGs.
8. Run the gates from the table before opening the PR.

## Verify the gates are not vacuous

A gate that never fails proves nothing. Each gate has a plant under `gates/plants/<gate>/`: a known violation stored
as a non-source file (`*.ts.plant`, `*.css.plant`, `*.json.plant`), an anchored `{find, replace}` edit of a real file
(fails if the anchor text is gone or no longer unique, never because the file changed elsewhere), or generated at run time, with a
unique token in the failure output.

```bash
pnpm gate-proof # every gate, in a throwaway git worktree of HEAD
node scripts/gate-proof.mjs local --only hygiene # one gate
```

For each gate the harness checks coverage (the `Gate: <id>` job ids in `ci.yml`, the proof matrix and the plant
directories minus the dormant ones in `gates/dormant.json` must agree (`docs/ci.md`); `Gate: all` must need every gate, `proof-leg` and `proof`; each plant's `ciCommand` must equal
the `run:` of the `id: gate` step of that job, which has no `if:`; the proof runs that same command), runs the gate clean (must pass, token absent), applies the plant, runs it again (must fail,
token present), restores and checks the tree is clean. The result is a `proof-record.json` and `PROOF.md` in
`proof-output/` (git-ignored).

In CI, evidence for SC-002 is the green `Gate: proof (<gate>)` legs and `Gate: proof` on the PR head, plus the
uploaded, sanitised `proof-record` artifact of that run (retained one day). A record committed to the repo, if any, is
a snapshot of its parent commit, not proof of the current head.

### The Mission Status contract

The screens are typed from a pinned copy of the Spec Kitty Mission Status contract (upstream
[open-kitty/spec-kitty-events](https://github.com/open-kitty/spec-kitty-events); it moved there from
[open-kitty/spec-kitty](https://github.com/open-kitty/spec-kitty), formerly `spec-kitty/spec-kitty`), vendored byte for byte under
`contracts/spec-kitty/` with a `PIN.json` record. `pnpm contract:generate` writes `types.generated.ts` and
`fixtures.generated.ts` under `packages/mission-ui/src/contract/`; never edit either by hand. `pnpm contract:update --tag
<release tag> --sha <sha>` re-pins to a release (network; the tag must resolve upstream to that sha). It records the Spec
Kitty core commit as `coreSha` (core HEAD, or `--core-sha <sha>`), compares the producer lane weights there and refuses
on a mismatch; the `--from-repo` form needs `--core-from-repo <dir> --core-sha <sha>`. `pnpm
contract:verify-remote` confirms the vendored bytes equal upstream (network). Fixtures
are valid contract documents; the only deviations are the two named relaxations in `scripts/contract/registry.mjs`.

The pin is the release tag `service-v0.1.0-rc.5` (`provenance: "tag"` in `PIN.json`; the contract file is still
versioned `1.0.0-SNAPSHOT`). `PIN.json` `repo` must equal the upstream the tooling fetches (C1). `pnpm contract:check
--require-main` accepts a tag or main pin and refuses a pin taken from a branch, and a pin from a local checkout
(`contract:update --from-repo`) is always a branch pin, so a tag or main pin is taken over the network. C8 also requires,
offline and with or without `--require-main`, that a tag pin's `tag` is a release name
`service-v<major>.<minor>.<patch>[-rc.<n>]` (each number 1 to 4 digits); any other tag fails under `pin provenance`.

### Timed clean-clone check (NFR-001, SC-001)

The accepting reviewer, on a machine with the prerequisites done, starts a stopwatch at
`git clone <repo>`, runs `pnpm install` then `pnpm storybook`, and stops when the preview answers. It must take under 5
minutes and all four Sample stories must render. The measured time goes in the PR description.

## Known limitations

No lint gate is complete. These are documented, not gated; reviewers must catch them.

- **`data-driven`** (`eslint.data-driven.config.mjs`): a value assembled at run time (`'in_' + 'progress'`,
  `['in', 'progress'].join('_')`), a lane counts object aliased before a named read (`const c = m.statusLaneCounts;
  c.done`) or destructured under a name other than the eight lanes, the lifecycle value `active` and any other value
  outside the 14 phase and lane words and `pending`, `complete`, `draft`, `discarded`, a lone object key `plan`, `review`
  or `done`, `phases.at(-1)` and `phases.slice(i)` with a negative or non-literal argument (legitimate, not flagged),
  class-name fragments such as `is-blocked`, padded literals (`' blocked'`, `'blocked '`), vocabulary in `.d.ts` or JSON, and code under `packages/*/test` are not
  seen. A foreign-vocabulary behavioural test of each element is the backstop. Inline `eslint-disable` comments are
  ignored by this gate and by `no-io`.
- **`no-io`** (`eslint.no-io.config.mjs`): Lit template attributes that load URLs (`<img src=${url}>`, `<link href>`,
  `<iframe>`) and `@import` or `url()` inside `css` text are not analysed (stylelint owns CSS). `setAttribute` is only
  checked for a literal `src`, `href`, `srcdoc`, `action`, `formaction` or `data` name. Aliases of objects other than
  `navigator`, `document` and `Reflect`, and objects reached through helper functions or other modules, are not
  followed (no data-flow analysis). Computed keys and property descriptors, for example
  `Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')`, can reach a banned API unseen. Identifier rules
  assume no local shadowing of the banned names (shadowing is itself reported). Only `packages/*/src` is linted.
- **`manifest`** (`scripts/check-manifest.mjs`): events dispatched outside `packages/*/src` or from `.d.ts` files are
  not seen; `class X extends Event` or `extends CustomEvent` subclasses and Event factories in other packages are not
  followed; only `Event` and `CustomEvent` are policed (not `MessageEvent`, `KeyboardEvent`, ...); a `@fires` tag with
  no matching dispatch is accepted.
- **`eslint` and `stylelint`** (`eslint-rules/index.mjs`, `stylelint.config.mjs`): markup assembled from plain
  strings at run time (`document.createElement('button')`, `innerHTML = ...`), a second template library imported
  under another name, and CSS built from run-time strings are invisible to static rules. ESLint bans `unsafeCSS` and
  `styleMap` to close the CSS route at its source.
- **`terminology`** (`scripts/terminology.mjs`, run by `pnpm test:scripts` inside the `hygiene` gate): matches the whole
  word `feature` case-insensitively, line by line, in the source files of `packages/*/src`, in the `.rs` files under
  `crates/*/src` and `crates/*/tests` (`target/` skipped), and in the mission `quickstart.md`. Under 018 research R18,
  Spec Kit's upstream term is allowed only in the exact paths of `SPEC_KIT_UPSTREAM_TERM_PATHS` (five files and the
  `packages/mission-shell/src/client/spec-kit/` directory); a finding there is dropped, anywhere else it stands. The
  plural, other documents (README, changelogs, mission artifacts) and text assembled at run time are not scanned.
- **`hygiene`** (`scripts/hygiene/rules.mjs`): the token and path rules work line by line, so a token split across
  lines is not matched, and a quoted value containing an escaped quote is only read up to the quote. Token-shaped
  values are matched by prefix and length, so a differently shaped credential is not recognised.
- **`hygiene` e-mail rule** (`scripts/hygiene/rules.mjs`): path scoped to `contracts/`, `packages/*/src/contract/`,
  `fixtures.ts`, `*.fixtures.ts` and `*.stories.ts` under `packages/*/src`, and any story (`*.stories.*`), fixture
  (`*.fixture(s).*`, `fixtures/`, `__fixtures__/`) or snapshot (`__snapshots__/`, `*.snap`) elsewhere; there only
  `example.com`, `example.org`, `example.net` (and subdomains) and the `.invalid` top-level domain are allowed. In
  `kitty-specs/` and `.kittify/` a noreply address is allowed too. An address anywhere else is not reported.
- **`contract`** (`scripts/contract/check.mjs`): the username leg of C6 detects only the username of the account that
  runs the gate (read at run time, skipped under 4 characters), not another person's login; the vendored YAML is not
  scanned for it. C1 compares `PIN.json` with the files, so editing both together passes C1; the comparison with
  upstream is `pnpm contract:verify-remote`, which needs the network and is not a CI gate. The producer's lane weights
  are the one value copied from spec-kitty (`PRODUCER_LANE_WEIGHTS`); `contract:verify-remote` re-verifies them at
  the `PIN.json` `coreSha` (not core HEAD), after checking that coreSha is on core `main`, and reports a core HEAD
  that has moved past it as information only.
- **CLI state files are scanned like everything else.** The spec-kitty CLI writes absolute paths into its own records
  (the charter's `source_path:` line, and the review `feedback_path` and retrospective `record_path` values in
  `kitty-specs/*/status.json` and `status.events.jsonl`). Hygiene exempts none of them: scrub such a value (for example
  to `~/...`) before committing. `pnpm hygiene --list-allowed` prints the two exceptions there are: the vendored README
  path entry and the `private-repo-ref` record exception (the bare operator id in markdown flow records and governance
  approvals files); see [docs/hygiene.md](docs/hygiene.md#allow-list-policy).
- **`hygiene` private-workspace rules**: an agent scratchpad path (`/tmp/claude-<uid>/...`), a three-or-more-digit
  `SK-` tooling-ledger id (two-digit `SK-NN` finding codes pass), and the username of the account running the gate
  (whole word, case-insensitive, 4 characters or more; shared accounts such as `runner` and `root` are skipped) are
  reported in every tracked and untracked file. In CI the runner's own account name is not the one that leaks, so set
  `HYGIENE_FORBIDDEN_NAMES` (comma separated) to cover other names; without it CI checks only paths, scratchpads and
  ledger ids. A username glued to other letters (`<name>dev`) is not matched.
- **`hygiene` public-repository rules** (Studio #5): agent sandbox and per-user temp paths, URLs on private hostnames or
  RFC 1918 addresses, further credential shapes (private keys, cloud and chat API keys), former private repository
  names (extend with `HYGIENE_PRIVATE_REPOS`) and bare `#N` issue references in `kitty-specs/` and `.kittify/`, which
  point at the former private tracker (`kitty-specs/LEGACY-REFERENCES.md`; `node scripts/hygiene/legacy-refs.mjs`
  rewrites them). They match line by line and by shape, so a value split across lines or shaped differently is not
  recognised. Before committing an agent-written record or log, redact it as
  [docs/hygiene.md](docs/hygiene.md#redacting-an-agent-generated-record-before-committing-it) describes.

## Licence

This repository, including every package, app and crate in it, is licensed under the Apache License, Version 2.0
(SPDX: `Apache-2.0`); the code was relicensed from AGPL-3.0-or-later when it was imported here. The full text is in
[`LICENSE`](LICENSE). Every first-party manifest, outside `vendor/ocelle/`, declares Apache-2.0, enforced by the
hygiene gate's `licence-field` rule.

The Mission Status contract vendored under `contracts/spec-kitty/` comes from Spec Kitty, its maintainer's project
([open-kitty/spec-kitty](https://github.com/open-kitty/spec-kitty), formerly `spec-kitty/spec-kitty`), and is copied
from [open-kitty/spec-kitty-events](https://github.com/open-kitty/spec-kitty-events) at tag `service-v0.1.0-rc.5`. It
stays under that repository's MIT License (Copyright (c) 2026 Open Kitty Community); the full notice is in
[`NOTICE`](NOTICE).

The built `@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements` packages vendored under `vendor/ocelle/` come from
[Ocelle-HQ/ocelle-components](https://github.com/Ocelle-HQ/ocelle-components) and stay under its Apache License 2.0,
with its NOTICE. They carry two third-party parts: the Schibsted Grotesk font (SIL Open Font License 1.1) and, in the
browser bundle, Lit (BSD-3-Clause). All three are listed in [`NOTICE`](NOTICE), with the licence files that ship in
`vendor/ocelle/`.

The former Spec Kitty design library (`@spec-kitty/*`) is no longer a dependency (studio#8); `packages/mission-ui`
still names it in imports until its screens move to Ocelle.
