# Research: what of #25 (Phase 4 epic) is still open upstream

Op 013, task T001. This report checks every claim in #25 against upstream code. It does not edit #25, re-pin the
contract or decide any open decision. Those choices stay with the operator.

## Baseline and how to read the citations

| Short name | Repository and commit | Date |
|---|---|---|
| `core` | `open-kitty/spec-kitty` at `eacde182c899cac434fd64e08293af5fe5b30e51` (default branch) | 2026-12-20 |
| `ev` | `open-kitty/spec-kitty-events` at `174aec1947fb68a7b236a0bdbd96b9b496f34fe8` (default branch) | 2026-12-20 |
| `rc.5` | `open-kitty/spec-kitty-events` tag `service-v0.1.0-rc.5`, commit `c4ae9879fb032518153be8c32b33fa591d7a1772` | 2026-12-17 |
| `pin` | studio `contracts/spec-kitty/` (vendored from `rc.5`, `PIN.json`) | 2026-12-21 |

- A citation `core:path:line` means that file at the `core` commit, `ev:` and `rc.5:` likewise.
- `CL` is `core:CHANGELOG.md`. The release a line belongs to is given with it: rc9 (2026-12-16) is lines 25 to 549,
  rc8 (2026-11-09) is 550 to 959, rc7 (2026-10-15) is 960 to 1070, rc6 (2026-10-08) is 1071 to 1220, and 3.2.6 is 1848
  to 2978. The rc10 section (Unreleased) is empty.
- **Issue numbers.** `spec-kitty#N` is an issue or pull request in `open-kitty/spec-kitty`, and `spec-kitty-events#N`
  one in `open-kitty/spec-kitty-events`. A bare `#N` is always a studio issue. Bare numbers inside a quoted table row
  are the numbers of that row's own tracker, as the text around them says.
- **Issue states.** The GitHub API for `open-kitty` could not be reached, so no current open or closed state is
  claimed. The one dated source is upstream's own index of 1,307 issues that were open on 2026-11-28
  (`core:docs/reports/architecture-recovery-assessment/2026-11-28/16-tracker-triage.md:10`, rows in `16-tracker-triage.csv`).
  "Open on 11-28" means the issue is in that index. "Not in the 11-28 index" means it is absent, which suggests it was
  closed by then but does not prove it.
- **Renamed references.** `spec-kitty/spec-kitty#N` is now `open-kitty/spec-kitty#N`. The organisation moved on 2026-12-15
  (`core:pins/README.md:22`), and issue numbers carried over: upstream cites `open-kitty/spec-kitty#8366` after the move
  (`ev:docs/changelog/unreleased-service/361-readme-core-resolution.md`). Service work on spec-kitty#957 and
  spec-kitty#5528 was split into `open-kitty/spec-kitty-events` (`ev:docs/guides/service-cutover-runbook.md:434-449`):

  - core 5528 maps to spec-kitty-events#157, core 957 to spec-kitty-events#158, and core 6409 (the remaining detail
    routes) to spec-kitty-events#169.
  - These mappings follow the position of each number in one table row, `6195, 6676, 5528, 957, 6609 (split)` to
    `#155, #156, #157, #158, #159` (runbook line 449). Two independent sources confirm the order of that row: core 6195
    (its Java half) moved to spec-kitty-events#155
    (`ev:kitty-specs/write-service-cutover-readiness-01M70THX/research/brownfield-scout.md:124`), and
    spec-kitty-events#156 is the native build of the write service, the `command-cli` asset
    (`ev:kitty-specs/events-domain-services-home-01M64MSB/contracts/service-release-assets.md:15`).
  - The core issues keep the consumer side and the Python reference.

## 1. "What changed since the original plan"

| #25 claim | Status | Evidence | Effect on #25 |
|---|---|---|---|
| `dispatch --dry-run --json` has no side effects and recommends a profile, not a mission type | done upstream | `core:src/specify_cli/invocation/executor.py:720-741`: `dry_run` "write[s] NOTHING", never calls `write_started` and suppresses the glossary write. The payload fields are listed at `executor.py:257-275`: `profile_id`, `router_confidence`, `alternatives` and `recommendation`. `recommendation` is an advisory *model-routing* recommendation (`executor.py:115-116`); none of the fields is a mission type. The change shipped in 3.2.6 (`CL:1898`, spec-kitty#3840). | Still holds. Keep it. |
| Routing can misfire (spec-kitty#4676) | still missing (likely) | `core:src/specify_cli/invocation/router.py:194-197` still splits the request on `[\s\W]+`, so the words of a path or compound word ("docs/design", "design-lead") become separate tokens. The 11-28 index marks spec-kitty#4676 "stale or unclear, PR spec-kitty#7707 changed the router, repro-needed" (csv row 350). No changelog entry. | Still needed: show the alternatives and the confidence. |
| `intake` has no `--json` | still missing | `core:src/specify_cli/cli/commands/intake.py:240-252` has only `path` (or `-` for stdin), `--force`, `--show`, `--auto` and `--clear`. | Still holds. |
| `interview-record` (contract 1.12.0) gives a structured clarifying-questions flow | done upstream | `CL:1086` (rc6, spec-kitty#5846); `core:src/specify_cli/orchestrator_api/design_context.py:31-53` (`--mission`, `--stage`, `--answers` JSON, `--actor`, `--policy` required); registered at `orchestrator_api/commands.py:646`. | Keep it. The contract is now far past 1.12.0 (see §6). |
| The fleet view reads `/api/v1/missions` (paged) plus SSE `/api/v1/events` | done upstream (served) | The `rc.5` service serves `/project`, `/missions`, `/events`, the two artifact reads and `/openapi.yaml` (`ev:service/README.md:5`). Core added the service first in rc7 (`CL:1067`, spec-kitty#5529). | Still holds. Studio must run the service itself (see §7). |
| `for_review` and `blocked` arrive as lane transitions | done upstream | `pin:mission-status/schemas/StatusLane.yaml` enum includes `for_review` and `blocked`; `StatusTransitionEvent.yaml:18-19` (`fromStatusLane`, `toStatusLane`). | Keep it. |
| Decision events are dropped from SSE | still missing | `pin:mission-status/paths/events.yaml:27-32` drops "decision-point rows". `ev` has no contract change since `rc.5` (`git diff rc.5..ev -- contracts` is empty). | Still holds. See §4 for the sources that do exist. |
| Retrospectives and mission-review reports should be readable through the artifact endpoints (spec-kitty#957), not tested | partial | Artifact list and content are served (`CL:607`, rc8, spec-kitty#957 and spec-kitty#5533; `ev:service/README.md:5`). Both files sit in the Mission directory: `core:src/specify_cli/retrospective/writer.py:129-133` (`kitty-specs/<slug>/retrospective.yaml`) and `core:src/specify_cli/cli/commands/review/_report.py:30`. Both names pass the name rule (`ev:service/src/main/java/org/speckitty/missionstatus/domain/readmodel/artifact/ArtifactNameRule.java:15`), and their kind is `other` (`pin:mission-status/schemas/ArtifactKind.yaml:4-10`). A legacy, gitignored `.kittify/missions/<id>/retrospective.yaml` is not served (`writer.py:160-181`). | Re-scope: the route exists, but studio has still not tested it against the service. |
| Cross-mission summary only as `retrospect summary --json` (CLI) | done upstream, CLI only | `core:src/specify_cli/retrospective/cli.py:186-215` (`--project`, `--json`, `--json-out`, `--limit`, `--since`); envelope `schema_version` "1" (`cli.py:55-62`). No read-API route. | Still holds. |
| Compatibility panel: mission-status digest | done (studio side) | Studio core compares a digest of `/api/v1/openapi.yaml` with the pin (#18, the kitty-core mission, marked done). The contract is still `1.0.0-SNAPSHOT` (`pin:mission-status/openapi.yaml:4`). | Keep it. |
| Compatibility panel: governance digest (Phase 2) | moved elsewhere | Governance stays out of the Read API and is served by CLI verbs (`core:kitty-specs/mission-status-artifact-reads-01M57KY3/route-inventory.md:12, 52-95`). Governance now comes from a separate Charter service (`core:docs/guides/how-to/governance/connect-to-a-charter-service.md:15-40`). A connected Mission records its governance fingerprint in `kitty-specs/<mission>/mission-type/provenance.yaml` (same guide, :104-106). | Re-scope: the source is the Charter service or that file, through #23. |
| Compatibility panel: orchestrator-api `contract-version` | done upstream | `core:src/specify_cli/orchestrator_api/commands.py:426`. The version is 1.40.0 in rc9 (`CL:42`) and 2.0.0 on the default branch, not yet released (`core:src/specify_cli/orchestrator_api/envelope.py:321-325`; `specify` drops `origin_binding`). | Keep it. Update the range (§6). |
| Compatibility panel: `charter context` schema version | done upstream | `core:src/charter/activation/context_contract.py:40` (`CONTEXT_SCHEMA_VERSION = "1.4.0"`). | Keep it. |
| SaaS and Team Kitty feature-gate checks are moot | done upstream | `CL:133` (rc9): `SPEC_KITTY_ENABLE_SAAS_SYNC` is gone; `CL:113, 127` (spec-kitty#6164). | Drop. |

## 2. Outcome 4a, fleet depth

| Outcome | Status | Evidence | Effect |
|---|---|---|---|
| Fleet board from the overview plus SSE | upstream done; studio work still needed | The overview is served (`ev:service/README.md:5`). `MissionOverview` carries `missionType`, `statusLaneCounts`, `blockedCount`, `lifecycleStatus` and `lastActivityAt` (`pin:mission-status/schemas/MissionOverview.yaml`, `MissionHead.yaml`). The unscoped stream is live only and cannot be resumed with a cursor (`pin:mission-status/paths/events.yaml:34-39`), so a reconnect needs a full refetch. Streams are capped at 128, with `503 stream_capacity_reached` above that (`ev:service/README.md:15`). `getMission` and the work-package routes answer 404 (`ev:service/src/test/java/org/speckitty/missionstatus/adapter/in/http/rest/OutOfScopeRoutesTest.java:19-23`, unchanged since `rc.5`). | Still needed. No upstream blocker is left; it waits on #20, #21 and #22 package 1. |
| Desktop notifications for `for_review` and `blocked` (the dashboard shows them in the page) | upstream done | Transitions to these lanes arrive as `status-transition` events (§1). | Still needed. No upstream blocker. |
| Decision-required notifications, once a served source exists | still missing (served); CLI source exists | No SSE event and no read route (§1, §4). | Still needed. It depends on open decision 2. |
| Compatibility panel over every pin and version | partial | See the four rows in §1. `/project` also serves `specKittyVersion` and `schemaVersion` (`pin:mission-status/schemas/Project.yaml:15`, `CL:1085`). There is no governance digest in the Read API. | Re-scope: list the sources as they now stand, and add the pinned service tag. |

## 3. Outcome 4b, intent and learning

| Outcome | Status | Evidence | Effect |
|---|---|---|---|
| Intent composer: intent, dry-run suggestion, brief, `intake`, `specify` and `interview-record` | upstream done (CLI), with new constraints | `orchestrator-api specify` requires `--mission-type` and `--policy` (`core:src/specify_cli/orchestrator_api/design_phase.py:171-179`). `design-context` accepts `--mission-type` before the Mission exists (`design_context.py:16-20`). `spec-kitty mission-type list --json` lists the activated types (`core:src/specify_cli/cli/commands/mission_type.py:1810-1818`). `intake -` reads stdin (`intake.py:241-243`). | Still needed. The composer **must** supply a mission type, which reshapes open decision 1. |
| Retrospective and mission-review report viewers | partial | Both files can be read through the artifact content route (§1). The route was served first in rc8. | Re-scope: read the files through the artifact routes, and test them on the real service. |
| Acceptance-history viewer | still missing (API); data exists in a file | The API carries only the scalar `acceptedAt` (`pin:mission-status/schemas/MissionHead.yaml:158-166`). The history is `meta.json` `acceptance_history` (`core:src/specify_cli/mission_metadata.py:114, 1132`). `meta.json` is not one of the two excluded status records (`ev:service/src/main/java/org/speckitty/missionstatus/domain/readmodel/artifact/StatusRecordNames.java:11`), so it should be served as an `other` artifact. That is inferred from the code; studio has not tested it. spec-kitty#5782 still applies (§5). | Re-scope: read `meta.json` through the artifact routes, and keep spec-kitty#5782 as a dependency. |
| Cross-mission retrospect summary | CLI only | §1. | Still needed, desktop only. |
| New Lit screens (composer, fleet board, retrospective and report viewers, compatibility panel) | studio work | None of these screens exist upstream or in studio's `packages/mission-ui`. | Still needed. |

## 4. Upstream dependencies

The "11-28" column shows each issue's state in upstream's 2026-11-28 index. Each issue's current state is unknown,
because the API could not be reached.

| Ref (now `open-kitty/…`) | 11-28 | What the code and changelog settle | Status | Effect on #25 |
|---|---|---|---|---|
| spec-kitty#5529 (overview, events) | not in index | Served by the `rc.5` service (`ev:service/README.md:5`); the work started in core rc7 (`CL:1067`). | done upstream, moved to spec-kitty-events | Drop it as a blocker. Studio still has to wire it up (#22 package 1). |
| spec-kitty#957 (detail and artifact reads) | open | Artifacts served (`CL:607`). Mission and WP detail answer 404 by design (`OutOfScopeRoutesTest.java:19-23`). The Java half is spec-kitty-events#158 and the remaining routes are spec-kitty-events#169. rc9 defers the Read API (`CL:372`, spec-kitty#8039). | partial, moved to spec-kitty-events | Keep, re-pointed: #25 needs only the artifact half, which is done. Detail matters only to #22 package 2. |
| spec-kitty#5528 (Read API epic; the decision signal) | open | `paths/events.yaml:27-32` still drops decision-point rows, at `rc.5` and on `ev` (no contract diff). Contract work moved to spec-kitty-events#157. rc9 defers it as "successor architecture" (`CL:372`). | still missing | Still needed. The ask now belongs on spec-kitty-events (spec-kitty-events#157), not core. |
| spec-kitty#4676 (dispatch misroute) | open ("stale or unclear") | `router.py:194-197` (§1). | still missing (likely) | Still needed, as a UI caveat only. |
| spec-kitty#5122 (intake epic) | open | No changelog entry. `intake` has no `--json` (§1). | still missing | Still needed (watch only). |
| spec-kitty#706 (`intake --clear`) | open | `--clear` shipped (`CL:918`, rc8; `intake.py:248-252`). The entry says the specify prompt still uses `rm -f` until the built-in pack switches over. The pack is fetched and is not in the `core` tree, so this report could not check it. | partial | Drop it as a blocker; `--clear` is all the composer needs. |
| spec-kitty#2521 (intake inputs, background) | open | No changelog entry. | still missing | Background only. Drop it from the dependency list. |
| spec-kitty#5782 (acceptance record lost through the API) | open | `orchestrator-api accept-mission` still writes `meta.json` and commits nothing (`core:src/specify_cli/orchestrator_api/consolidation.py:1184-1300` has no git call; `core:src/specify_cli/acceptance/__init__.py:1792` calls it "a pure `meta.json` filesystem write"). Related changes: `consolidate` refuses without a recorded acceptance (`CL:344`, spec-kitty#8241), and the `meta.json` merge driver unions `acceptance_history` (`core:src/specify_cli/consolidation/drivers.py:19-20, 328`). Recording acceptance after a closed consolidation is deferred (`CL:375`, spec-kitty#8219). | still missing | Still needed for the acceptance-history viewer. |
| spec-kitty#3840 (dry-run, background) | not in index | Shipped in 3.2.6 (`CL:1898`). | done upstream | Drop it from the dependency list. |

**Studio's own dependencies**

| Ref | State (studio API, 2026-12-21) | Effect on #25 |
|---|---|---|
| #18 Phase 0 hosts | open, 7 sub-issues | Still a dependency. |
| #20 desktop host, #21 dashboard host | open | Every 4a item waits on them. |
| #22 real-service integration | open, label `blocked`, no comments | The upstream half of package 1 is done (`rc.5`, pinned by #49). The rest is studio work plus the Studio core changes in §7. Remove the `blocked` reason for package 1; that edit belongs to #22's own owner. |
| #23 Phase 2 | open | The governance digest depends on it. |
| #24 Phase 3. Its outcome **3a, the design-phase driver**, is the "Phase 3 design driver" that #25 refers to. No separate issue exists. | open, no sub-issues | 4b still waits on 3a. 3a's supported range (≥ 1.12.0, tested to 1.15.0) is out of date: rc9 ships 1.40.0 and the default branch has 2.0.0 (§1). |

## 5. Open decisions: what upstream now offers

These are options only. No decision is made here.

| Decision | What changed upstream | Options as they stand now |
|---|---|---|
| Mission-type recommendation | Upstream still offers no mission-type recommendation. `specify` now **requires** `--mission-type` (`design_phase.py:173`), and the activated types can be listed (`mission_type.py:1810`). The `research` and `documentation` types are labelled experimental (`CL:39`). | (a) Ask the user, offering a list from `mission-type list --json`. (b) Derive a default locally from the profile and let the user confirm it. (c) Ask upstream. "Drop it" is no longer possible, because a type must be supplied. |
| Decision notifications | No SSE event and no read route. A CLI read exists: `spec-kitty agent decision list --mission <h> [--status open]`, which emits JSON with contract `decision_list_v1` (`core:src/specify_cli/cli/commands/decision.py:919-982`; registered at `cli/commands/agent/__init__.py:31`). orchestrator-api has write verbs only: `open-decision`, `resolve-decision`, `defer-decision`, `cancel-decision` and `answer-decision` (`orchestrator_api/commands.py:636-640`). The decision index is `kitty-specs/<slug>/decisions/index.json` (`core:src/specify_cli/decisions/store.py:75-83`). By the name rule that file should also be readable through the artifact routes. That is inferred, not tested. | (a) Poll the CLI from the desktop. (b) Poll `decisions/index.json` through the artifact routes, which would work for both hosts. (c) Wait for upstream (spec-kitty-events#157). |
| Agent-session monitor: here, or in Phase 3's launcher | The service serves no session or Ops data: `/ops/invocations` is in the contract but answers 404 (`OutOfScopeRoutesTest.java:23`). Upstream still has no launcher. | Unchanged. The data still comes only from Phase 3's own launcher. |
| Retrospective reads | The artifact content route is now served (rc8). `retrospect summary --json` is still CLI only. | (a) The artifact route per Mission, with no cross-mission summary in the dashboard. (b) Add `retrospect summary --json` on the desktop. Both now work. |

## 6. Split triggers

| Trigger | Met? | Evidence |
|---|---|---|
| 4a splits once #22 has the real overview and events working | No, but closer | The upstream half is done (`rc.5` serves them, and studio pins `rc.5`). #22 is still open with no sub-issues and no comments, and #20 and #21 are open. |
| 4b follows Phase 3a | No | #24 has no sub-issues, so 3a has not been split or started. |
| Decision notifications split out when the upstream decision-event change lands | No | No change in `rc.5` or on `ev`. If the operator picks a poll option (§5), this work no longer depends on upstream and could be split on that ruling alone. |

## 7. Newer service release, and who runs the read service

**Newer release.** No `service-v*` tag after `service-v0.1.0-rc.5` exists (tags `rc.1` to `rc.5`, from `git ls-remote`, 2026-12-21). Package
tags run to `v12.0.0`, and the services carry no event identifiers (`ev:CHANGELOG.md:13-33`). Since `rc.5`, `ev` has
changed `service/` but not `contracts/`. Three changes there matter to Phase 4:

- **macOS loses its native binary.** The next release drops `mission-status-api-<ver>-macos-arm64`, and on a Mac the service runs as a jar on Java 25 (`ev:docs/changelog/unreleased-service/352-drop-macos-native.md`;
  `ev:docs/guides/running-the-service.md:32-36`). `rc.5` still ships a macos-arm64 native build, and no macOS x64 build at all (`core:pins/read-service.source.yaml:10-25`).
- **The lane reducer changes.** It now follows `spec-kitty-events` 13.0.0, which is not released yet: a review rejection no longer ranks above an approval (`ev:docs/changelog/unreleased-service/8177-no-rejection-precedence.md`; `ev:service/README.md:173`). After a re-pin, the fleet board could show different lanes for some Missions.
- The stale "No emitter, server or transport exists yet" line in `pin:mission-status/paths/events.yaml:65-66` is still in the contract. The service does serve the stream.

No re-pin is needed for any #25 item today. A future re-pin belongs to #51.

**Studio has to run the read service itself.** Upstream says so plainly:

- ADR 2026-10-29-1 D-6: the CLI never launches the read service, and "consumers (mission-ui, the pack composer) fetch it from spec-kitty-events themselves" (`core:docs/adr/4.x/2026-10-29-1-the-events-domain-and-its-java-services-live-in-spec-kitty-events.md:129-133`).
- Core pins it "for CI conformance only" (`core:pins/README.md:35-38`).
- Under "Who runs it", the guide names this project's dashboard (by the repository's former name) and its desktop host (by that host's former product name) as the programs that "start and read it" (`ev:docs/guides/running-the-service.md:171-172`).

What this means for the hosts:

| Concern | Upstream fact | Host impact |
|---|---|---|
| Getting the binary | It is a GitHub release asset, with `.sha256` files and `SHA256SUMS` (`ev:service/README.md:186`). Attestations of rc.1 to rc.4 cannot be found under `open-kitty` (`ev:docs/changelog/unreleased-service/341-open-kitty-references.md`). There is no install convention. | Desktop (#20): fetch and verify it, or ask the user for a path. Still the #22 "install convention" ask. |
| macOS | Jar only after `rc.5`, so Java 25 is needed. | `Discovery::locate()` returns one executable path (`crates/studio-core/src/discovery.rs:59-60`), so it cannot run `java -jar`. #22 already flags this change. It becomes a new dependency once the pin moves past `rc.5`. |
| Port and liveness | `--mission-status.port=0` picks a free port, but nothing announces which one. The service binds `127.0.0.1` only and exits if the port is busy (`ev:service/README.md:9-17`). No health route exists among the six served routes (`ev:service/README.md:5`). | The supervisor keeps choosing the port itself (`crates/studio-core/src/supervisor/process.rs:73-77`). The #22 asks for a port line and a liveness endpoint are still open. |
| Dashboard proxy | Host must be `127.0.0.1:<port>` or `localhost:<port>`, and an Origin, if present, must be the same origin (`ev:service/README.md:25-26`). | Matches the #18 and #21 acceptance. No change. |
| One process per project | One `project-root` per process (`ev:service/README.md:11`). | The fleet board covers one project. A board across several projects would need one service per project. |

## 8. Draft rewrite of #25's body

The split triggers are not met (§6), so the draft keeps the epic. It lists the sub-issues it would split into once
they are.

```markdown
> **Epic.** It gets split into mission sub-issues when its split triggers are met (see below). It depends on the Phase 0 hosts (#18) and, for 4b, on Phase 3a (#24). Upstream state was checked at open-kitty/spec-kitty@eacde182 and open-kitty/spec-kitty-events@174aec19 (2026-12-20); see `docs/research/025-phase-4-upstream-status.md`.

## Goal

Type what you want and watch it become a Mission. Then supervise many Missions at once, and learn from the finished ones.

## Where upstream stands

- **The read service is ours to run.** It lives in open-kitty/spec-kitty-events (`service-v*` line). The CLI never starts it; Ocelle Studio (desktop) and the dashboard do. We pin `service-v0.1.0-rc.5`, which serves `/project`, `/missions`, `/events`, the artifact list and content, and `/openapi.yaml`. Mission and WP detail, drift and Ops answer 404.
- **`for_review` and `blocked`** arrive as `status-transition` events. The unscoped stream is live only, so a reconnect means a full refetch.
- **Decisions are not served.** SSE drops decision-point rows, and no route reads them. The only reads are `spec-kitty agent decision list --mission <h> --json` (`decision_list_v1`) and, untested, `decisions/index.json` through the artifact routes.
- **Retrospectives, mission-review reports and `meta.json`** (`acceptance_history`) are Mission files that the artifact routes serve (kind `other`). Not yet tested against the service. The cross-mission summary is CLI only (`retrospect summary --json`).
- **`dispatch --dry-run --json`** writes nothing and returns `profile_id`, `router_confidence`, `alternatives` and a model-routing `recommendation`. It does not return a mission type. **`specify` requires `--mission-type`**, and `spec-kitty mission-type list --json` lists the activated types.
- **`intake`** still has no `--json`. It reads `-` from stdin, and `--clear` removes the brief.
- **Compatibility surfaces:** the mission-status digest; the read service tag; `/project` `specKittyVersion` and `schemaVersion`; orchestrator-api `contract-version` (1.40.0 in rc9, 2.0.0 unreleased); `charter context` schema 1.4.0; the governance fingerprint from the Charter service (Phase 2).
- **macOS:** releases after rc.5 ship no macOS native read service. A Mac runs the jar on Java 25.

## Outcomes

### 4a: Fleet depth (read API, both apps)

- A fleet board from `/missions` plus the unscoped SSE stream, with a full refetch on reconnect.
- Desktop notifications for `for_review` and `blocked`. The dashboard shows them in the page.
- Decision-required notifications from the source the operator picks (see open decisions).
- A compatibility panel over every surface listed above.

### 4b: Intent and learning (CLI-backed, desktop first)

- **Intent composer:** freeform intent → dry-run routing (show the alternatives and the confidence) → mission type (the user picks or confirms it) → brief → `intake` → `orchestrator-api specify` + `interview-record`, reusing the Phase 3a design driver.
- Retrospective, mission-review report and acceptance-history viewers over the artifact routes, plus the cross-mission retrospect summary (desktop).
- New Lit screens for the composer, the fleet board, the viewers and the compatibility panel.

## Upstream dependencies

- open-kitty/spec-kitty-events#157 (open-kitty/spec-kitty#5528): a decision signal in SSE or a decision read in the contract. Needed only if we wait for a served source.
- open-kitty/spec-kitty#5782: `accept-mission` does not commit the acceptance record. Needed for a complete acceptance history.
- open-kitty/spec-kitty#4676: dispatch misroute. A UI caveat, not a blocker.
- open-kitty/spec-kitty#5122: intake `--json`. Watch only.
- Done, so no longer a dependency: open-kitty/spec-kitty#5529 (overview and events), the artifact half of open-kitty/spec-kitty#957, open-kitty/spec-kitty#706 (`intake --clear`) and open-kitty/spec-kitty#3840 (dry-run).

## Studio dependencies

- #20, #21 and #22 package 1: the hosts start the real service. The upstream side is no longer blocking.
- #22 Studio core changes: `java -jar` launch on macOS (once the pin moves past rc.5) and a liveness probe.
- #23: the governance fingerprint for the compatibility panel.
- #24 3a: the design driver. Its supported orchestrator-api range must move past 1.15.0.

## Open decisions

- [ ] Mission type: the user picks it from `mission-type list`, it is derived from the profile and confirmed, or we ask upstream for a recommendation. It can no longer be dropped, because `specify` requires it.
- [ ] Decision notifications: poll the CLI (desktop only), poll `decisions/index.json` through the artifact routes (both apps, untested), or wait for open-kitty/spec-kitty-events#157.
- [ ] Does the agent-session monitor live here or in Phase 3's launcher? Upstream serves no session or Ops data.
- [ ] Retrospective reads: the artifact routes only, or also `retrospect summary --json` on the desktop?

## Split triggers and proposed sub-issues

- **4a**, when #22 package 1 works against the real service: (1) fleet board and lane notifications; (2) compatibility panel.
- **4b**, when 3a lands: (3) intent composer; (4) retrospective, report and acceptance-history viewers with the retrospect summary.
- **Decision notifications** split out as (5) when the operator picks a poll option, or when open-kitty/spec-kitty-events#157 lands, whichever comes first.
```
