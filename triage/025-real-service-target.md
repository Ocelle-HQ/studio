---
triage: 025
issues: [22, 18]
decision: decision-needed
class: "-"
areas: [rust-host, contract, frontend, security, ci-perf, docs-hygiene]
target: "-"
in_scope: [22]
out_of_scope: [18, 20, 21, 23, 25, 51, 76]
semver: minor
spec_prompt: "Once the operator answers Q1-Q3 of triage 025: re-triage #22 as a cross-runtime-contract mission; under the recommended option C its first mission wires both hosts to the real Mission Status service pinned at open-kitty/spec-kitty-events service-v0.1.0-rc.5 (overview, events, artifact reads, discovery and supervision; detail, drift and ops shown as not served), after 016 and 017 land, and parks the Events 13 (v13) migration as a second mission."
status: proposed
---
# Triage 025: What #22 (real-service integration) should target now that the service left spec-kitty core

## Issues read

- **#22** "Real-service integration: wire the hosts to mission-status-api as upstream lands" (open; labels
  `blocked`, `hosts`; no comments; part of #18). Four work packages keyed to core issues: WP1 overview, events, real
  discovery and supervision (spec-kitty#5529); WP2 mission and WP detail (spec-kitty#957); WP3 artifacts
  (spec-kitty#5533); WP4 an exit run on the real mission corpus. Upstream asks: a port line or port file, an install
  or discovery convention, a liveness endpoint, and a service that exits on parent death, names its project and pid,
  runs in its own session and says whether its contract is bundled. Core changes it may need: `CoreConfig.env_set`,
  a liveness probe, a `Discovery::locate()` change for "interpreter plus args", keeping `;` refused in `forward()`.
- **#18** "Epic: Phase 0, desktop and dashboard hosts over the Mission Status service" (open; labels `epic`, `hosts`;
  no comments). Closes when both apps are done; four of its acceptance items are "blocked upstream (#22)". Its service
  facts (`--mission-status.project-root`, `--mission-status.port`, port never announced, binaries unsigned with no
  install location) describe the `rc.5` service.
- Orchestrator note (2026-12-27): triage #22 with #18 as related or in scope; verify the relayed upstream history;
  answer five questions (unblocked packages, current contract, release and install, restructuring and order with 016
  and 017, the WAVES.md parked row).
- Upstream was read from local clones with `git log`, `git show` and `git grep` only. The GitHub API for `open-kitty`
  answered 403 in this session, so no upstream issue or release **state** is claimed below; everything is cited by
  commit.

### Citation baseline

| Short name | Repository and commit | Date |
|---|---|---|
| `core` | `open-kitty/spec-kitty` default branch at `f1a7b37b20ef3bf884299c831ca66e88e617578f` | 2026-12-27 |
| `ev` | `open-kitty/spec-kitty-events` default branch at `21994b003b3d7669761df015b4cf4d693a7ebe0a` ("release: v13.0.0-rc.1") | 2026-12-27 |
| `rc.5` | `open-kitty/spec-kitty-events` tag `service-v0.1.0-rc.5`, commit `c4ae9879fb032518153be8c32b33fa591d7a1772` | 2026-12-17 |
| `pin` | studio `contracts/spec-kitty/` at `a27d6ae` (vendored from `rc.5`, `PIN.json`, re-pinned by #49) | 2026-12-21 |

`git ls-remote --tags` on 2026-12-27 lists `service-v0.1.0-rc.1` to `rc.5` and `v12.0.0` as the newest `v*` tag: the
`v13.0.0-rc.1` release commit exists on `ev` but its tag was not yet published.

### Relayed facts, verified

| Relayed fact | Verdict | Evidence |
|---|---|---|
| spec-kitty moved to `open-kitty/spec-kitty` | true | `core:pins/README.md` ("moved from the `spec-kitty` organization to `open-kitty` on 2026-12-15"); the clone's remote. |
| mission-status-api landed in core on 13 Oct in parts 1-5 | true, with two corrections | Authored 2026-10-13, committed 13-14 Oct: 1/5 `69d40a73bc47` (Gradle scaffold, supply chain, CI workflow, Mission record), 2/5 `2e75e5e7cdb7` (domain, projection, application layer), 3/5 `c5536896bba8` (Python oracle goldens, filesystem adapter), 4/5 `265ef5cb0f2d` (HTTP adapter, SSE, Host/Origin guard), 5/5 `1a9f8e92d182` (native smoke replay, performance gates, nightly compare, release job, docs). Part 1 is the scaffold and CI, not the domain; parts 2-5 were committed on 14 Oct. |
| Artifact reads followed on 18 Oct (#957, #5533) | true | `89ac13f958` and `ec2b9c5634e6` ("serve listArtifacts and getArtifactContent (#957)"); the spec and changelog commits `5e9811e92e`, `fbcf52e5bb` cite both #957 and #5533. |
| Removed from core on 1 Nov (`a212ccdf5`, #6915) | true | `a212ccdf550813eedd2517636db88cecc0a22e6a`, 2026-11-01, "refactor!: remove core's copies of the events service and contracts", `Refs #6915`, `Refs #6117`. |
| ADR 2026-10-29-1 puts the Java services and the contract in spec-kitty-events | true, and more | `core:docs/adr/4.x/2026-10-29-1-the-events-domain-and-its-java-services-live-in-spec-kitty-events.md`, D-1 and D-2. D-6: the read service is pinned by core "for CI conformance only", the CLI never launches it, consumers "fetch it from spec-kitty-events themselves". Amendment 2026-12-18 makes native builds optional (a Mac runs the jar on Java 25). |

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #18 | epic (open) | parent | Its "blocked upstream" acceptance list is #22's. Closing it needs an acceptance edit (see Scope), which is the operator's. |
| #20, #21 | issues (open) | prerequisite | The hosts #22 wires. Every #22 package runs inside them. |
| #127 (`specs/016-desktop-host`), #128 (`specs/017-dashboard-host`) | design PRs (open) | prerequisite | Branches `claude/w2-design-hosts-016` and `-017`. Both are stub-only by triage ("no real-service wiring (#22)") and build on `studio-core`. Their platform facts are the `rc.5` facts (016 spec US2: no macOS x64 native; 017 FR-009 macOS copy, citing research 025 §7). |
| #95 (mission 005 rename), #91 (mission 006 studio-core) | design PRs (open) | prerequisite | 016 and 017 depend on `studio-core` and on 006's `SupervisorHooks` and `Actual::PinUnreadable`. On `main` the crates are still `crates/kitty-core` and `crates/kitty-stub`; the 005 branch has the design only. |
| #49 | PR (merged) | baseline | Pinned `rc.5` (`contracts/spec-kitty/PIN.json`, `infoVersion` `1.0.0-SNAPSHOT`). |
| #51 | issue (open) | adjacent | Re-pin cue. Any re-pin past `rc.5` is a breaking contract change (below), not a #51 follow-up. |
| #67, `docs/research/025-phase-4-upstream-status.md` | research (merged) | superseded in part | Checked on 2026-12-20. Its §7 ("no `service-v*` tag after rc.5", "`ev` has changed `service/` but not `contracts/`", "#22 package 1 upstream half done") was true then; since 2026-12-25 `ev` changed the contract and the launch model (below). |
| #76 | issue (open) | coordinates | Tool discovery for settings; it defers the service launch convention to #22. |
| #25 | epic (open) | downstream | 4a splits once #22 package 1 works against the real service. |
| #23 | epic (open) | adjacent | WAVES.md parks it on spec-kitty#5533, which shipped (rc8, `rc.5`) and was then removed from the read service (`ev`, #380). Not decided here. |
| #102 | issue (open) | adjacent | Dashboard recovery without a restart (017 follow-up). |
| `docs/agent-state/WAVES.md` | plan (branch only) | evidence | Not on `main`; it exists only on `claude/confident-edison-38r95d` (`ec9fdd8`, 2026-12-21). |
| `core` `a212ccdf55`, ADR 2026-10-29-1, `pins/read-service.source.yaml` | upstream | evidence | The move out of core; core pins `rc.5` for CI only. |
| `ev` `8e3000d93ebd` (#380), `31746caeb953` (#436), `0d3168ac39eb` (one `v*` line), `4fbbb6b52457` (macOS jobs removed), `633436a387c7` (licence) | upstream | evidence | The unreleased Events 13 cut that changes the contract, the launch, the release line and the licence. |

## Findings

### 1. Which of #22's work packages are unblocked

| WP | Against `rc.5` (pinned, released) | Against `ev` (unreleased v13) | Verdict |
|---|---|---|---|
| 1 Overview, events, discovery, supervision | Served: `/project`, `/missions`, `/events`, `/openapi.yaml` (`rc.5:service/README.md`). Launch flags as `kitty-core` passes them (`crates/kitty-core/src/supervisor/process.rs:73-77`). Native assets for linux-x64, linux-arm64, macos-arm64, windows-x64 plus the jar (`core:pins/read-service.source.yaml`). | `/project` removed; new command line, endpoint file and bearer token (finding 2). | **Upstream unblocked at `rc.5`.** Studio-blocked on #20 and #21 (016, 017, and through them 005 and 006). |
| 2 Mission and WP detail | Not served: `getMission`, `getWorkPackage`, `/detail` answer 404 (`OutOfScopeRoutesTest`, `rc.5:service/README.md`). | `getMission` and `getWorkPackage` served, but as `WorkPackageState` from Events 13 ledgers; `/detail` gone (`ev:service/README.md`, "Routes and scope"). | **Blocked.** Never at `rc.5`; at v13 only after a v13 release **and** Core writing Events 13 ledgers, and with a different shape. spec-kitty#957 is no longer the right blocker. |
| 3 Artifacts | Served: `listArtifacts`, `getArtifactContent` (since core 18 Oct; in `rc.5`). | Removed: "`/project`, `/drift`, `/ops/invocations` and the artifact routes were removed (#380)" (`ev:service/README.md`). No successor route. | **Upstream unblocked at `rc.5` only.** A dead end after `rc.5`. |
| 4 Exit run on the real corpus | Possible for overview, events and artifacts on projects as spec-kitty 4.0rc writes them (`kitty-specs/`). | v13 reads no `kitty-specs/` and "judges nothing" (no lifecycle, progress, phases), so "matches `materialize()`" has no v13 meaning. | **Partly possible at `rc.5`** (WP1 and WP3 scope); its acceptance needs rewriting. |

### 2. What the contract serves now, against our vendored copy and the stub

| Aspect | `pin` (vendored, `rc.5`, `1.0.0-SNAPSHOT`) | `rc.5` service (what runs) | `ev` contract and service (`13.0.0-rc.1`, unreleased) |
|---|---|---|---|
| Paths | 10: `/project`, `/missions`, `/missions/{id}`, WP, WP `/detail`, artifacts, artifact content, `/events`, `/drift`, `/ops/invocations` (`contracts/spec-kitty/mission-status/openapi.yaml`) | 6 of them answer: project, missions, events, both artifact reads, plus `/openapi.yaml`; the other 4 answer 404 by design | 7: `/missions`, `/missions/{id}`, `/missions/{id}/history`, `/missions/{id}/work-packages/history`, WP, WP history, `/events`; plus the separate `service-launch` contract: `/handshake`, `/health`, `POST /shutdown` (`ev:contracts/mission-status/openapi.yaml`, `ev:contracts/service-launch/`) |
| Data | Overview with slug, type, lane counts, lifecycle, progress (`MissionOverview`, `MissionHead`) | as pinned | Ledger records and factual views only; no slug, name, type, branch, creation date, lifecycle or progress (`ev:service/README.md`, #418) |
| Source read | `kitty-specs/<mission>/` | `kitty-specs/<mission>/` | Only the write service's storage (`<root>/kitty-events/<mission_id>/`), Events 13 lines only; Events 12 ledgers are unparseable, no migration (`ev:contracts/service-launch/LAUNCHER.md`, "Missions in progress at the upgrade") |
| SSE | `/events`, scoped resume by stream cursor, unscoped live only, 503 over 128 streams | as pinned | Resume from an `event_id`; no `seq` or byte position (`ev` `4da2eb73`, `d364997a`); bearer token required on the stream |
| Auth | none | none; Host/Origin guard, `Sec-Fetch-Site` rule | Bearer token from `endpoint.json` on every route, `/openapi.yaml` and unknown paths included (401 `token_invalid`) |
| Versioning | `info.version` `1.0.0-SNAPSHOT`; studio checks a digest | as pinned | Full lockstep: every contract module's `info.version` equals the `v*` tag (`ev` `0d3168ac`); `endpoint.json` names the contract and version; a breaking-change check runs against the latest v13+ tag |
| Licence | MIT | MIT | EUPL-1.2-or-later from 2026-12-27; `v12.0.0` and `service-v0.1.0-rc.5` are named the last MIT tags (`ev` `633436a3`) |

**The stub overstates `rc.5`.** `crates/kitty-stub` serves every `GET` path of the vendored contract from its examples
(`contracts/fixtures/mission-status.routes.json`), including the four that `rc.5` answers with 404. Screens built and
tested on the stub will meet 404 for detail, drift and ops against the real service. Real-mode handling of "not served"
is new work for #22, not a property of the hosts today.

### 3. Release and install, and #22's upstream asks

- **`rc.5`**: a GitHub release with the jar and natives for linux-x64, linux-arm64, macos-arm64 and windows-x64, each
  with a `.sha256` file plus `SHA256SUMS` (`rc.5:service/README.md`, "released on this repository's `service-v*`
  line"; digests in `core:pins/read-service.source.yaml`). No macOS x64 native: an Intel Mac needs the jar on Java 25.
  No auto-update, no install location; assets carry no file mode (`chmod +x`).
- **After `rc.5`**: the `service-v*` line has ended. One `v*` line (`v13.0.0-rc.1` first) publishes natives for
  linux-x64, linux-arm64 and windows-x64 only, the jars, contract bundles, contract tools and client wheels, each with
  `.sha256` and a provenance attestation (`ev` `0d3168ac`). **No macOS native at all**: a Mac runs the jar on Java 25,
  and since 2026-12-25 CI no longer qualifies it there (`ev:docs/guides/running-the-service.md`, ADR-0009 amendment;
  `ev` `4fbbb6b5`).
- **Who runs it**: the upstream guide names this project's dashboard and Kitty Desktop as programs that start and read
  it (`ev:docs/guides/running-the-service.md`, "Who runs it"), and warns that a UI still passing the
  `mission-status.*` keys or calling without the token "breaks". Core's CLI does not launch it today (ADR D-6;
  Events services integration does not gate core 4.0.0, `core:CHANGELOG.md` rc9 summary, #8039).

| #22 ask | `rc.5` | `ev` (unreleased) |
|---|---|---|
| Port line or port file | no; port never announced | **done**: `<state-dir>/endpoint.json` with host, port, token, instance_id, pid, protocol_versions, contract, storage_dir, written atomically |
| Install or discovery convention | no | **no** for external UIs: download the asset and its checksum; the read service stays off core's user machines (ADR D-6, amendment text) |
| Liveness endpoint | no | **done**: `GET /health` (`ready` or `draining`) and `GET /handshake` |
| Exit when the parent dies | no | **not done**. Substitutes: `--idle-timeout` (default 1800 s; an open event stream counts as a request), `POST /shutdown`, `SIGTERM`. A host that holds the stream keeps an orphan alive until the stream's next heartbeat after the host dies. |
| Identify project and pid | no | **done**: `repositoryId` (SHA-256 of the root's real path) in the handshake, `pid` in `endpoint.json` |
| Own session | no | not found in the service code or the launcher contract |
| Say whether the contract is bundled | no | **done**: `contract` name and version in `endpoint.json`; `/openapi.yaml` is bundled at build time |

Every ask that is met is met **only** in the unreleased Events 13 service, which also brings the breaking contract,
the token, the new command line (`serve --root --state-dir`; the old keys exit 2), the Events 13 ledger requirement,
macOS-by-jar and the EUPL licence. They cannot be taken separately.

### 4. Does #22 need rewriting, splitting or a new order

**Yes, all three.** Its blockers (spec-kitty#5529, #957, #5533) point at core issues for a service core no longer
holds; WP1 and WP3 are upstream-unblocked at `rc.5`; WP2 has no `rc.5` path; WP3 has no post-`rc.5` path; and the
asks are answered in a release studio cannot adopt without a breaking migration that also depends on Core writing
Events 13 ledgers.

- **Order**: 005 (rename) → 006 (studio-core) → 016 ∥ 017 → #22 on `rc.5`. 016 and 017 stay stub-only; nothing in them
  has to change for an `rc.5` integration. Their assumptions (supervisor picks the port, `--mission-status.*` flags,
  one executable path from discovery, `forward()` with no auth header, macOS degraded copy "may publish no native
  binary") are correct for `rc.5` and **all become wrong at v13**: the v13 work must change `studio-core`'s launcher
  (command line, state directory, reading `endpoint.json`, handshake and health readiness), discovery (jar plus
  Java 25 on every Mac: the `locate()` trait and `env_set` changes #22 already lists), `forward()` and the dashboard
  proxy (inject the bearer token, never pass it to the webview or browser, principle II), and the screens (data shape).
  That is architectural as well as cross-runtime-contract work.
- **#18**: it becomes closable after #20, #21 and an `rc.5` #22 mission land **only if** its acceptance is edited: the
  item "the WP screens render real detail (spec-kitty#957)" can never pass at `rc.5`, and "matches upstream
  `materialize()`" must be restated. Its "Service facts" section and `kitty-core` names go stale at v13 and the
  rename. The edit is the operator's.

### 5. Is WAVES.md's "parked" row wrong

**Yes.** The row "#22 real-service integration (and so #18 Phase 0) | spec-kitty `mission-status-api` packages
upstream" was stale on the day it was drafted (2026-12-21): `rc.5` had been released on 2026-12-17 and pinned by #49
that day, and the "packages" no longer live in spec-kitty core (removed 2026-11-01). Under the recommendation below,
#22's `rc.5` mission belongs in a wave after #20 and #21 (wave 3), and only the v13 migration stays parked, waiting on
a v13 final release, Core writing Events 13 ledgers, and the licence check. The #23 row's "spec-kitty#5533" is stale
for the same reason. WAVES.md is not on `main`, so this record does not edit it.

## Decision and class

**Decision: `decision-needed`.** #22 cannot be scoped until the operator picks the service release it targets: the
pinned, released, MIT `rc.5` that reads today's projects but will serve no detail and is frozen, or the unreleased,
EUPL Events 13 service that answers #22's asks but breaks the contract, the launch, the screens' data and macOS, and
serves nothing for current projects until Core writes Events 13 ledgers. That is an upstream-strategy and licence
choice, not a design detail.

**Projected class once decided: `cross-runtime-contract`** (it touches `contracts/` handling and both the Rust core and
the shell's port), with areas `rust-host`, `contract`, `frontend`, `security`, `ci-perf`, `docs-hygiene`. A v13
mission is also `architectural` (launch and auth responsibilities move into the core and proxy); the heavier class
governs. Projected semver: minor. `review-plan.mjs plan cross-runtime-contract` with those areas gives at least 19
agent calls for a one-phase mission.

### Questions for the operator

**Q1. Which service does #22 target?**

- **A. `rc.5` only.** One mission: WP1 and WP3 on `rc.5`, detail, drift and ops shown as "not served", a reduced exit
  run. #22's v13 future is left unplanned.
- **B. v13 only.** #22 stays parked until a v13 final release and Core writes Events 13 ledgers; then one breaking
  migration mission (re-pin, launcher, token, screens, macOS jar).
- **C. Both, split (recommended).** Mission 1 now, after 016 and 017: real service on `rc.5` (WP1, WP3, reduced WP4,
  real-mode "not served" states, the `rc.5` asset checksum and platform limits). Mission 2 parked as a new issue:
  "Events 13 read service" (detail through `getMission`, `getWorkPackage` and history; `endpoint.json`, handshake and
  health readiness; token; jar launch on macOS; idle timeout instead of parent death), triggered by a v13 final release
  plus Core writing Events 13 ledgers plus Q3. Rewrite #22 to Mission 1 and edit #18's acceptance.
- **D. Close #22 as obsolete** and keep both hosts on the stub until upstream settles.

*Recommendation: C.* It delivers #18's real-service value on a release that exists and is MIT, keeps 016 and 017
unchanged, and leaves the moving upstream target to one later, well-bounded migration.

**Q2. What happens to the artifact viewer after `rc.5`?** (only for C, or B later)

- **a.** Keep it on `rc.5` and let it degrade to "not served" in the v13 mission.
- **b.** Ask upstream (`open-kitty/spec-kitty-events`) for an artifact read in the v13 line, and degrade until it lands
  (recommended).
- **c.** Amend constitution principle II so a host may read `kitty-specs/` files directly, as the Spec Kit reader
  does. This is a constitution change and needs its own triage.

**Q3. Licence of the post-`rc.5` contract.** Contracts and services after 2026-12-27 are EUPL-1.2-or-later; studio is
Apache-2.0 and vendors the contract under `contracts/`.

- **a.** Require a licence review before any re-pin past `rc.5`, and record the gate in #51 or Mission 2
  (recommended).
- **b.** Stop vendoring the contract text after `rc.5` and pin by digest only.
- **c.** Accept EUPL contract files in the repository with a NOTICE entry.

## Scope

If the operator approves option C, a new triage turns this into a mission:

- **In (Mission 1, #22 rewritten):** both hosts discover, start, supervise and contract-check the `rc.5` binary
  (native on Linux x64 and arm64, Apple silicon and Windows x64; the jar elsewhere is a documented limit); project,
  missions, events and artifact reads end to end; real-mode states for the four paths `rc.5` answers with 404; the
  stub gains an `rc.5`-faithful mode (or a fixture) so CI tests what the real service serves; the asset checksums are
  verified where studio fetches or documents the binary; an exit run over overview, events and artifacts on a real
  corpus with the 250 ms p95 latency check; `;` stays refused in `forward()`.
- **Out:** any re-pin past `rc.5`; mission and WP detail from the real service; the v13 launcher, token and data
  shape; editing #18, #22, WAVES.md or any issue (the operator's); #20 and #21's own scope; #23, #25, #51, #76.

## Risks and open questions

- **Moving target.** `ev` changed contract, launch, release line and licence between 2026-12-25 and 2026-12-27, and
  the `v13.0.0-rc.1` tag was not yet published at the check. Re-check `ev` before Mission 2 is triaged.
- **Drift alert noise.** Once a `v13*` tag is published, the scheduled drift check (#48, #51) will report a difference
  from `PIN.json`. Under C that is expected and must not trigger a re-pin.
- **Upstream ADR tension.** Core's ADR D-6 says the CLI never launches the read service; the `ev` guide says Core's
  launcher starts it from Events 13.0.0. If Core starts it, two launchers may contend for one state directory
  ("a second instance on the same state directory exits 0 without publishing"); Mission 2 must handle that.
- **`rc.5` is frozen.** Bugs in `rc.5` will not be fixed upstream on that line; Mission 1 accepts them as limits.
- **Orphans.** No release offers exit on parent death; 016's exit paths (its User Story 6) and the core
  supervisor's stop remain the only defence at `rc.5`.
- **Access.** This session could not reach the `open-kitty` GitHub API, so issue and release states (for example
  whether spec-kitty#957 or #5533 are closed) are not confirmed; the commit evidence above does not depend on them.
