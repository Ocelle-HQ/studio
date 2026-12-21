---
triage: 012
issues: []
decision: mission
class: governance-security
areas: [security, docs-hygiene]
target: "architect-andy-review"
in_scope: []
out_of_scope: [52, 61, 63]
semver: none
spec_prompt: "Port the Architect Andy profile and his independent architecture reviews (plan lens, post-task, per phase, landing) from ocelle-components PR 161 at commit 53196e3f into the Studio flow, adapted to studio-* workflows, class-driven lenses and Studio's existing squad and story evidence instead of 161's design-evidence layer (option b), with Andy's six topics covering crates/, apps/ hosts, packages/mission-ui (Lit), packages/mission-shell (Svelte), contracts/ and vendor/ocelle, per the operator ask of 2026-12-21 and triage 012"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T16:31:37Z
---
# Triage 012: Port Architect Andy from ocelle-components PR 161

## Issues read

There is no GitHub issue. The orchestrator relayed this operator request (2026-12-21): "port andy from draft now".
The operator wants the Architect Andy profile and its review flow brought from Ocelle-HQ/ocelle-components PR 161 into
Studio now, from the draft, without waiting for 161 to merge.

**Source and provenance.** The source is PR 161, branch `workflow/design-evidence-and-execution-review`, pinned at
commit `53196e3f0c44a02e12defddb05e8a98fc4751522` ("feat(workflow): add independent Architect Andy reviews to
mission lifecycle"). The PR's base on ocelle-components main is `b843a430`. The port must record
`53196e3f0c44a02e12defddb05e8a98fc4751522` as its provenance in the spec and in the ported files' header or README
note. A later re-sync then diffs `53196e3f..<new 161 head>` and applies only what changed. 161 is a draft, so what
it says may still change. The pin keeps this port reproducible.

The PR is 11 commits on top of `b843a430` (`git log b843a430..53196e3f`):

| Commit | What it adds | Studio has it |
|---|---|---|
| `b65bb35b` | Tests for fail-closed design and execution evidence | no |
| `0a7b2589` | `design-evidence-core.mjs`: deterministic validation of design evidence and execution prerequisites | no |
| `930baae2` | `design-evidence.mjs`: design reviews bound to committed artifact and source identities | no |
| `f1ed09a2` | Squad status and approval wrappers (`entry.sh`, `execution-status.sh`, `accept.sh`, `round.sh`, ...) bound to that evidence | no (Studio has its own `squad/scripts/evidence.mjs`) |
| `3dc75fa1` | Complete evidence required in the design review skills (squad lens, refute, verify, fix, analyze, spec-check) | no |
| `4fabfc91` | Independent execution review (Vera) before task approval, in the `ocelle-*` workflows | no |
| `7ea5dec6` | Interactive execution review, `design-contract.md`, Pim and Vera profile changes, scope roles | no |
| `51635722` | Git-backed smoke fixture for design evidence | no |
| `db89f02c` | `phase-evidence.mjs`: implementation phase evidence before completion; story commands and scripts | no (Studio has `verdict.sh`, `tdd-check.sh`, `accept.sh`) |
| `94d63880` | The issue-writing skill | yes, as `studio-issue-writing` |
| `53196e3f` | **Architect Andy** | no |

**What the Andy commit (`53196e3f`) contains:** 40 paths, of which about 20 are unique files and the rest are
installed copies:

- New: `.claude/agents/architect-andy.md`; `tooling/speckit/architecture-review.md` (activation, six topics,
  plan lens, execution, phase and landing review, receipt schema `ocelle-architecture-review/v1`);
  `bin/architecture-evidence.mjs` (receipt validator plus `phase-input|phase-status|landing-input|landing-status`);
  `bin/architecture-check.sh`; `test/architecture-evidence.test.mjs`.
- Edits to the earlier 161 layer: `design-evidence-core.mjs` (the plan lens set gains `architecture`, checked with
  reviewer `architect-andy`); `design-evidence.mjs` (`architecture-input` and an execution status that adds Andy's
  blockers to the total); `phase-evidence.mjs` (a phase needs a clean Andy receipt whose digest is bound in the
  review); `design-contract.md` (the `"architectureReview": "required"` marker in `execution-contract.json`). Each of
  these has its test.
- Flow edits: `triage-tara.md` (architectural impact means a mission); `settings.json` (two allow rules);
  `scope-check.sh` (roles `architecture-execution|phase|landing`); squad lens and verify commands; story review and
  fix commands; `round.sh`; the `ocelle-sdd`, `ocelle-plan-squad` and `ocelle-story` workflows; `ocelle-run` and
  `ocelle-land`; `README.md`.

**The dependency.** Andy's execution review and phase gate do not stand alone in 161. They run through
`design-evidence.mjs` (`architecture-input`, `executionStatus`), `phase-evidence.mjs` (`inspectPhase`) and the
`execution-contract.json` marker, all added in `b65bb35..db89f02`. Only `architecture-evidence.mjs` itself, with its
phase and landing modes and the receipt validator, stands alone. It needs only `git`, the feature directory, the
story extension's `story_feature_dir`, and `reviews/phase-N/base.sha`, which Studio's `base.sh` already writes. Its
`architectureRequired()` reads the execution-contract marker, which Studio does not have.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| ocelle-components PR 161 @ `53196e3f` | pull request (draft, other repository) | source | Andy and the evidence layer he builds on; pinned provenance for this port. |
| ocelle-components `94d63880` | commit | already ported | Its issue-writing skill is Studio's `studio-issue-writing`; out of this scope. |
| #52 / `specs/001-stack-specialist-implementers` (branch `claude/w1-design-52`, lane W1-A) | issue and mission in design (plan written, not implemented) | overlapping, out of scope | Edits the same flow files. Conflicts are listed per option below. Landing order is the operator's decision. |
| #41, PR #47 (closed, merged) | issue, pull request | base | Installed the Studio flow (Spec Kit 1.4.8, eight profiles, `classes.json`, `review-plan.mjs`, `sync-check.mjs`, `/ocelle-run`, `/ocelle-land`). Andy extends it. |
| PR #64 (open) `claude/chore-session-permissions` | pull request | conflict | Edits `.claude/settings.json` and `docs/development-workflow.md`, both of which this port edits. |
| #61 (open) | issue | related, out of scope | Parallel missions and collision-free record numbers. This record is numbered 012 by the orchestrator under the #61 workaround, not as one more than the highest on this branch. |
| #63 (open) | issue | related, out of scope | `tdd-check` worktrees skip Node tests. A port test-first in `tooling/speckit/test/` meets it in every phase's TDD evidence. Option (a) and (c) make phase evidence stricter and so lean on it harder. |
| triage 011 (not on this branch) | triage record | known dependency | Until the operator-id allowance is on main, hygiene reports the operator id in flow records (`decided_by`). That finding is expected. The records are not reworded to avoid it. |
| `tooling/speckit/extensions/squad/scripts/evidence.mjs` | file | Studio counterpart to 161's design-evidence | Already binds the spec check, squad rounds and analysis to input digests and fails closed. 161's layer covers the same ground with other schemas. |
| `.specify/memory/constitution.md` I-III, IX | constitution | governs Andy's lens | I (screens do no I/O), II (host and app boundaries) and III (Rust and frontend contracts stay compatible) are what Andy's `boundaries` and `compatibility` topics enforce in Studio. IX (independent review; depth follows class) admits a specialist reviewer without amendment. |
| `specs/`, `ops/` | directories | none | No feature or op in progress covers architecture review, so there is nothing to fold into. |

## Decision and class

**Decision: `mission`.** The port adds a new agent role (a new `PROFILE_ROLES` entry in `sync-check.mjs`), a new
receipt contract (the architecture review schema), new gates on the plan squad, phase acceptance and landing, and
changes to several flow stages. It holds more than one story (plan lens; post-task review; phase gate; landing gate)
and leaves design questions open (below). That is more than an op. Nothing in progress covers it.

**Class: `governance-security`.** Every change lands in `.claude/agents/`, `.claude/skills/ocelle-run` and
`ocelle-land`, `.claude/settings.json`, `tooling/speckit/` (scripts, `classes.json`, `scope-check.sh`,
`sync-check.mjs`, workflows) and the installed `.specify/` copies. Together these decide what may merge.

**Areas: `security`** (required by the class: `.claude/**`, `tooling/speckit/**`, `.specify/**`) **and
`docs-hygiene`** (the profile, `architecture-review.md`, `docs/development-workflow.md`). No product runtime,
contract or CI workflow is touched. The new tests join `test:scripts` in `package.json`, which runs inside the
existing hygiene gate, so `ci-perf` is not proposed. The operator may add it.

**Semver: `none`.** Governance tooling only.

### Options for the evidence dependency (the operator chooses at this gate)

Sizing uses `node tooling/speckit/bin/review-plan.mjs plan governance-security --areas security,docs-hygiene`: 11
agent calls minimum for one phase, plus 2 per extra phase, plus 2 per review fix round. Squad round 1 has 4 lenses
(correctness, security, fresh, docs-hygiene). File counts are unique files, before `.specify/` and `.claude/skills/`
installed copies, which roughly double them.

**(a) Andy plus the minimal evidence layer he needs.** Port `53196e3f` together with `design-evidence-core.mjs`,
`design-evidence.mjs`, `phase-evidence.mjs`, `design-contract.md`, the `execution-contract.json` marker, Vera's
execution review before task approval, the `execution-status.sh`/`entry.sh` wrappers, the workflow steps and their
tests. Adapt the Ocelle schemas (`ocelle-design-input/v1`, `lens-*.yaml`, a fixed lens set
`correctness, a11y-security, testability, fresh`) to Studio's `lens-*.json` and class-driven lenses.
- Size: about 30-35 unique files (about 1,800 lines of source and tests). About 6 phases, so **at least 21 agent
  calls**.
- Risk: **high**. The new layer runs next to Studio's own `squad/scripts/evidence.mjs`, so there are two digest
  schemes for the same artifacts unless one replaces the other. A replacement is a redesign of Studio's squad gates
  that the ask does not mention. It adds a task-approval gate (Vera execution review) and a phase-completion gate to
  every mission, which changes what may merge.
- Conflicts with W1-A: everything in (b), plus `speckit.story.implement.md` (W1-A commits `route.json` there),
  `story/scripts/accept.sh` and `units.sh`, and the `studio-implement`/`studio-story` workflows that W1-A's routing
  feeds.

**(b) Andy standalone, adapted to Studio's current flow (recommended).** Port the profile,
`architecture-review.md`, `architecture-evidence.mjs` (receipt validator, phase and landing modes nearly verbatim),
`architecture-check.sh` and the test. Hook them onto what Studio already has:
- an `architecture` lens in `classes.json` that `review-plan.mjs` adds to each mission class's squad (round 1 and
  later rounds, as in 161), written by `architect-andy` with a `reviewer` field that `squad/scripts/evidence.mjs`
  checks;
- a post-task receipt (`reviews/execution/architecture-N.json`) bound to `evidence.mjs digest tasks` before the
  `review-tasks` gate, replacing 161's `design-evidence.mjs architecture-input`;
- a phase receipt checked by `verdict.sh`/`accept.sh` and bound by digest in Renata's round;
- a landing receipt checked by `/ocelle-land`;
- activation by class in `classes.json` instead of the execution-contract marker.

Leave out 161's design-evidence and phase-evidence layers.
- Size: about 18-22 unique files (5 new; edits to `classes.json`, `review-plan.mjs`, `scope-check.sh`,
  `sync-check.mjs`, `squad/scripts/evidence.mjs`, `verdict.sh` or a new story script, the squad lens and story review
  commands, `studio-sdd`/`studio-plan-squad`/`studio-story`, `ocelle-run`, `ocelle-land`, `triage-tara.md`,
  `settings.json`, `docs/development-workflow.md`, `package.json`). About 4 phases (validator; profile, lens and
  squad; phase and landing gates; docs), so **at least 17 agent calls**.
- Risk: **medium**. The adaptation departs from 161 in two places: class-based activation and the post-task binding.
  A later re-sync must map those by hand. Everything else stays diffable against `53196e3f`.
- Conflicts with W1-A (textual, all resolvable):
  - `sync-check.mjs` `PROFILE_ROLES` (both add a role);
  - `classes.json` `lenses` and `area_paths` (W1-A adds `lit`/`svelte` and narrows `frontend`; this adds
    `architecture` and an activation key);
  - `review-plan.mjs` (W1-A adds `phase <N>`; this adds Andy steps and calls to `plan`);
  - `speckit.story.review.md` and its installed copies (W1-A adds a Category column and phase lenses; this binds the
    Andy digest);
  - `verdict.sh` (W1-A adds a regression test on the reviewer rule; this adds the receipt check);
  - `.claude/skills/ocelle-run` and `ocelle-land` SKILL.md (both edit the role table, phase review and landing
    steps);
  - `docs/development-workflow.md` and `package.json` `test:scripts` (both append).

  No conflict on `route-implementer.mjs`: Andy is not an implementer. No conflict on the constitution unless the spec
  amends IX (see risk 4).

**(c) All of 161 except what Studio already has.** Everything in (a), plus the full rewrites of the squad skills
(`3dc75fa1`: lens, refute, verify, fix, analyze, spec-check), the spec-check and squad status binding (`f1ed09a2`),
the workflow-registry changes and the smoke fixture (`51635722`). All of it renamed `ocelle-*` to `studio-*` and
adapted to `review-plan.mjs` lenses.
- Size: about 38 unique files of the 79 paths in `b843a430..53196e3f` (about 2,700 lines). About 8 phases, so **at
  least 25 agent calls**.
- Risk: **highest**. It replaces most of Studio's squad commands and status scripts, written for class-driven
  lenses, with Ocelle's fixed-lens versions. It duplicates or overrides `evidence.mjs`. It ports an unmerged draft
  wholesale. And it widens the conflict surface with W1-A to every squad and story command.

**Recommendation: (b).** The ask is Andy, now, from the draft. Studio already has its own fail-closed, digest-bound
design evidence (`squad/scripts/evidence.mjs`, `verdict.sh`, `tdd-check.sh`). 161's layer would add a parallel
second system rather than fill a gap. Option (b) keeps every independent check Andy adds: a separate reviewer
identity, receipts bound to digest and head, blocking findings and operator routes that no green result elsewhere
overrules. It also has the smallest overlap with W1-A and with a still-changing draft. 161's execution review (Vera
before task approval) and implementation phase evidence are separate capabilities. If the operator wants them, they
should get their own triage once 161 merges.

**Approving this record approves option (b)** as the mission's scope. To choose (a) or (c), reject it with the
choice, and a new triage record follows with that scope.

## Scope

In scope (option b):

1. `.claude/agents/architect-andy.md`, adapted. Studio has no ADR directory, so the governing sources are the
   constitution (I-III, IX), `docs/`, `contracts/`, the spec and plan. Renata and Vera keep their roles.
   `PROFILE_ROLES` gains `architect`. `sync-check` stays green.
2. `tooling/speckit/architecture-review.md`. The six topics stay (boundaries, compatibility, sequencing,
   graph-and-inventory, enforcement, integration), applied to Studio's architecture:
   - `crates/` (kitty-core and kitty-stub, the dependency direction core to hosts);
   - `apps/desktop` (Tauri) and `apps/dashboard` (axum loopback) hosts, and `apps/storybook`;
   - `packages/mission-ui` (Lit, screens do no I/O);
   - `packages/mission-shell` (Svelte, depends only on a client port);
   - the vendored contract under `contracts/` with its fixtures and generated types on both sides;
   - `vendor/ocelle` (vendored, not edited in place).
3. `architecture-evidence.mjs` and `architecture-check.sh` with their tests, red first. The receipt schema name is a
   spec decision (risk 2).
4. Plan lens: `architecture` in `classes.json` and `review-plan.mjs` for the mission classes, `lens-architecture.json`
   with `"reviewer": "architect-andy"` checked by `squad/scripts/evidence.mjs`, and refute, fix and verify as usual.
5. Post-task receipt before the `review-tasks` gate, bound to the tasks digest.
6. Phase receipt before Renata's round. `verdict.sh` (or the accept path) refuses a missing, stale or blocking receipt.
   An operator phase acceptance cannot clear it.
7. Landing receipt in `/ocelle-land` for classes with Andy, on the integrated candidate against `origin/main`.
8. `scope-check.sh` roles for Andy's receipts. `.claude/settings.json` allow rules. The `triage-tara.md` rule that
   architectural impact means a mission. `docs/development-workflow.md`. `package.json` `test:scripts`. Re-rendered
   `.specify/` and `.claude/skills` copies.
9. Bounded ops, docs-only work and earlier missions keep their flow. Nothing is backfilled.

Out of scope: 161's `design-evidence*.mjs`, `phase-evidence.mjs`, `design-contract.md`, Vera's execution review and
the squad-skill rewrites (options a and c); the issue-writing skill (already ported); #52 (own lane); #61 and #63
(own triages); any change to ocelle-components.

## Risks and open questions

1. **The source is a draft.** 161 can change or be dropped after the port. Mitigation: the pinned provenance
   `53196e3f0c44a02e12defddb05e8a98fc4751522` and a re-sync note naming the two adapted seams (activation and the
   post-task binding).
2. **Receipt schema name.** Should the receipts keep `ocelle-architecture-review/v1`, so they can be diffed and
   shared across repositories, or become `studio-architecture-review/v1`? The spec decides. Keeping the name eases
   re-sync.
3. **Which classes get Andy.** 161 gives him to every new full mission. In Studio that is `feature`, `architectural`,
   `cross-runtime-contract` and `governance-security`. It adds at least 1 squad call per round, 1 post-task call, 1
   call per phase and 1 landing call. For `feature`, which today has no landing review, it also adds a landing step.
   The spec should state the class list. The proposal is all four mission classes, as in 161. The operator may
   narrow it.
4. **Constitution.** IX already admits a class-proportional specialist reviewer, so no amendment is proposed. If the
   spec wants Andy named in IX, it is an operator decision and collides with W1-A's 1.0.0 to 1.1.0 amendment of VI
   (version line and the F-1 question of who edits the constitution).
5. **W1-A overlap.** See the conflicts under each option. Whichever lands second merges main and resolves them. If
   both land, the plan and phase lenses must compose: W1-A's stack lenses (`lit`, `svelte`) and Andy's
   `architecture` lens both come from `review-plan.mjs`. PR #64 also conflicts on `.claude/settings.json`.
6. **Bootstrapping.** This mission's own reviews run without Andy, because he does not exist until it lands. The
   operator may ask for an Andy landing receipt on the integrated candidate as a dogfood check. It is not required.
7. **Test evidence.** #63 makes `tdd-check` skip Node test files that need packages in its worktrees.
   `architecture-evidence.test.mjs` uses only `node:` built-ins and `git`, so it should run. If it does not, the
   phase records the gap instead of passing it.
8. **Hygiene.** Until triage 011 is on main, hygiene reports the operator id in this mission's flow records. That is
   expected, and the records are not reworded around it.
9. **Procedural identity.** As constitution IX says, the gates check a receipt's structure, binding and `reviewer`
   string, not which agent wrote it. Andy's independence rests on the orchestrator spawning `architect-andy` with
   factual inputs only. 161's `architecture-review.md` says the same, and the port must keep that sentence.
