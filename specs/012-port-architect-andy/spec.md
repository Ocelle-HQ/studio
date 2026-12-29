# Feature Specification: Architect Andy — independent architecture reviews in the Studio flow

**Feature Branch**: `claude/port-architect-andy`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Port the Architect Andy profile and his independent architecture reviews (plan lens,
post-task, per phase, landing) from ocelle-components PR 161 at commit 53196e3f0c44a02e12defddb05e8a98fc4751522 into
the Studio flow, adapted to studio-* workflows, class-driven lenses and Studio's existing squad and story evidence
instead of 161's design-evidence layer (option b), with Andy's six topics covering crates/, apps/ hosts,
packages/mission-ui (Lit), packages/mission-shell (Svelte), contracts/ and vendor/ocelle, per the operator ask of
2026-12-21 and triage 012."

**Triage**: [`triage/012-port-architect-andy.md`](../../triage/012-port-architect-andy.md) — mission,
`governance-security`, areas `security`, `docs-hygiene`, option (b) approved by the operator.

**Provenance**: Ocelle-HQ/ocelle-components PR 161 (draft), branch `workflow/design-evidence-and-execution-review`,
pinned at commit `53196e3f0c44a02e12defddb05e8a98fc4751522` (PR base `b843a430`). A later re-sync diffs
`53196e3f..<new 161 head>` and applies only what changed. The port departs from the source on purpose in the seams
listed under "Adapted seams"; everything else stays diffable against the pin.

## Background

The Studio flow (constitution IX) already gives every change independent review whose depth follows its change
class: a spec check, an adversarial plan squad with class-chosen lenses, a refute/fix/verify loop, per-phase review
by a reviewer who did not write the code, and a landing review for the heavier classes. None of those roles is
responsible for **architecture as a whole**: whether the plan and the code keep the boundaries of constitution I-III
(screens do no I/O; I/O only in `apps/*` and `crates/*` adapters; Rust and frontend contracts change together), the
dependency directions, the vendored code and the sequencing of a multi-phase change.

PR 161 in ocelle-components adds such a role, **Architect Andy**: a specialist reviewer who neither designs nor
implements, judges the approved architecture against the real repository in a fresh session, and writes a
machine-checked receipt at four points of a mission. This feature brings Andy into Studio now, adapted to Studio's
flow and evidence, without 161's separate design-evidence layer.

## User Scenarios & Testing *(mandatory)*

The actors are the **operator** (approves gates, merges), the **orchestrator** (`/ocelle-run`, `/ocelle-land` or a
`studio-*` workflow), **Andy** (the new reviewer profile) and the existing profiles (Lotte, Rik, Pim, Vera, Ivan,
Renata).

### User Story 1 - Architecture receipts are validated fail-closed (Priority: P1)

As the operator, I want every architecture review Andy writes to be a receipt that a script checks for
completeness, reviewer, stage and binding to exactly what was reviewed, so that a missing, stale, incomplete or
tampered architecture review can never count as a pass.

**Why this priority**: Every later story relies on this check. Without it Andy's reviews are prose the gates cannot
read, and "missing evidence is never approval" (constitution VIII) cannot hold.

**Independent Test**: Feed the validator hand-made receipts (complete, each kind of incomplete, wrong reviewer,
stale head or digest, duplicate keys, unknown topic without a blocking finding, operator route marked as a note) and
committed versus uncommitted receipts in a disposable repository; each outcome is pass, blocked or refused as stated
below, with no reviewer agent involved.

**Acceptance Scenarios**:

1. **Given** a committed receipt with all six topics assessed with evidence, no blocking finding, the right stage,
   round and the candidate it was asked to review, **When** the validator runs, **Then** it reports the receipt
   ready with zero blocking findings and the receipt's digest.
2. **Given** a receipt missing a topic, with a duplicate topic or a duplicate key, with a reviewer other than
   `architect-andy`, or not marked complete, **When** the validator runs, **Then** it refuses the receipt.
3. **Given** a receipt whose recorded candidate or input digest differs from what is now under review, **When** the
   validator runs, **Then** it reports the receipt stale and refuses it.
4. **Given** a topic assessed as unknown without a linked blocking finding, or a finding routed to the operator but
   not marked blocking, **When** the validator runs, **Then** it refuses the receipt.
5. **Given** a receipt file that exists in the working tree but is not committed, or differs from its committed
   version, **When** a status check runs, **Then** it refuses it.
6. **Given** a numbered series of review rounds with a gap, **When** the validator runs, **Then** it refuses the
   series rather than picking a round.

---

### User Story 2 - Andy reviews the plan as a squad lens (Priority: P2)

As the operator, I want the plan squad of every mission class that gets Andy to include an `architecture` lens
written by Andy, refuted, fixed and verified like every other lens, so that architectural defects are found before
tasks exist.

**Why this priority**: Defects caught at plan time are the cheapest to fix, and this is the review stage most
missions reach first.

**Independent Test**: For a mission class that gets Andy, the review plan lists the `architecture` lens in squad
round 1 and in later rounds and counts Andy's calls; the squad's status check refuses a round whose architecture
lens is missing or whose recorded reviewer is not `architect-andy`.

**Acceptance Scenarios**:

1. **Given** an approved triage of a class that gets Andy, **When** a squad round opens, **Then** its lens list
   contains `architecture` alongside the class and area lenses, in round 1 and in every later round.
2. **Given** a squad round whose `architecture` lens file is missing, malformed or names another reviewer, **When**
   the squad status runs, **Then** the round is not complete and the plan gate cannot pass on it.
3. **Given** a mission that passed its plan gate before this feature landed (and is therefore named in the class
   configuration's legacy list), **When** its flow continues, **Then** no `architecture` lens or receipt is asked of
   it and nothing about its rounds changes compared with today.
4. **Given** an `architecture` lens finding, **When** refute, fix and verify run, **Then** it is handled exactly like
   any other lens finding (confirmed, refuted, duplicate, fork to the operator).
5. **Given** a mission of a class that gets Andy whose squad round 1 opened before this feature landed but which had
   not passed its plan gate, **When** its next squad round opens, **Then** that round contains `architecture`, and
   the post-task, phase and landing receipts are required of it like of any other mission with Andy (operator
   decision, 2026-12-21).
6. **Given** a mission of a class that gets Andy that is not in the legacy list, **When** the input of its latest
   squad round lacks the Andy marker or the `architecture` lens, **Then** the squad status refuses the round; the
   marker's absence never switches Andy off.

---

### User Story 3 - Andy reviews each implemented phase before it can be approved (Priority: P2)

As the operator, I want a clean Andy receipt for each implemented phase, bound to that phase's base and candidate,
before the phase reviewer's verdict can count as approval, so that no phase is approved over an architectural defect.

**Why this priority**: Phases are where boundaries actually get crossed in code; the plan lens alone cannot see it.

**Independent Test**: In a disposable repository with a phase base and candidate, the phase status refuses
approval when the Andy receipt is missing, stale, uncommitted or has blocking findings, and accepts it when the
receipt is clean and the phase review binds its digest.

**Acceptance Scenarios**:

1. **Given** an implemented phase of a mission whose class gets Andy, **When** the orchestrator prepares the phase
   review, **Then** it first obtains the next Andy phase receipt for that phase's base and current candidate, or
   reuses the committed one if it is still current.
2. **Given** a phase review verdict of approved, **When** the Andy receipt that round binds is missing, stale, has
   blocking findings or is not bound by digest in the phase review, **Then** the phase is not approved.
3. **Given** an Andy receipt with a finding routed to the operator, **When** the phase status runs, **Then** it
   stops for the operator; no implementer fix loop runs on it until the operator has recorded a decision on it.
4. **Given** blocking findings routed to remediation, **When** the next fix round runs, **Then** the implementer
   fixes them test-first and Andy writes a new receipt for the new candidate.
5. **Given** an operator who accepts a phase without an approved verdict, **When** the Andy receipt is missing,
   stale or blocking, **Then** that acceptance does not make the architecture evidence pass and the record says so.
6. **Given** an operator architecture decision recorded for the receipt that overrules a blocking finding, **When**
   the phase status runs, **Then** that finding no longer blocks that receipt; a finding the operator sends to
   remediation is fixed like any other blocking finding, and a new receipt follows.
7. **Given** an operator round between two rounds of the phase reviewer, **When** the phase status runs, **Then**
   the operator round needs no receipt of its own and the receipt series stays without gaps.
8. **Given** a phase with committed receipts and an operator architecture decision record, **When** the phase is
   folded after its approval (or the landing pass folds the history), **Then** each receipt and the record still
   stand in a commit by themselves with their own message, and the phase status, the verdict and phase completion
   give the same result as before the fold.

---

### User Story 4 - Andy reviews the task list before tasks are approved (Priority: P3)

As the operator, I want Andy to check the generated task list against the approved plan's architecture (ordering,
prerequisites, each phase able to start from the state the previous one leaves) before I approve the tasks.

**Why this priority**: Sequencing defects in tasks cost a whole phase if found during implementation; but plan lens
and phase review already cover most architecture, so this stage adds the least on its own.

**Independent Test**: The tasks gate refuses while the post-task receipt for the current task list is missing,
stale (the task list changed after the receipt) or blocking.

**Acceptance Scenarios**:

1. **Given** a task list and its analysis for a mission whose class gets Andy, **When** the tasks gate is prepared,
   **Then** a committed post-task receipt bound to the current task list's digest must exist and be clean.
2. **Given** a task list changed after Andy's receipt, **When** the tasks gate is prepared, **Then** the receipt is
   stale and a new one is required.
3. **Given** a tasks decision other than a rejection (for example `approve` or a mistyped `accept`), **When** it is
   recorded, **Then** the same receipt check runs first; only a rejection is recorded without it.

---

### User Story 5 - Andy reviews the integrated candidate before landing (Priority: P3)

As the operator, I want a clean Andy receipt on the integrated landing candidate, compared against the exact main
it was merged with, before the landing pass hands the pull request to me.

**Why this priority**: Integration with main can reintroduce boundary violations that no phase saw.

**Independent Test**: The landing status refuses handoff when the landing receipt is missing, names a base that is
not the integrated main, names another candidate or has blocking findings.

**Acceptance Scenarios**:

1. **Given** a landing candidate that includes the current main, after the landing pass's last merge of main, its
   redaction, its documentation commits and its retrospective, **When** `/ocelle-land` reaches the architecture step
   for a class that gets Andy, **Then** it obtains the next Andy landing receipt for that candidate and that main.
2. **Given** a landing receipt that is missing, stale or blocking, **When** the landing pass would hand off,
   **Then** it does not recommend merge; a blocking finding goes through an operator round and the phase fix flow,
   then main is merged again and the next landing receipt is taken. History is not folded across the merge.

---

### User Story 6 - Andy's review covers Studio's architecture (Priority: P2)

As the operator, I want Andy's review rules and six topics to name Studio's actual architecture and governing
sources, so that his reviews check Studio's boundaries and not Ocelle's.

**Why this priority**: Without this the reviewer is generic; it is what makes the port Studio's.

**Independent Test**: Read the profile and the review procedure: each of the six topics names its Studio scope and
governing source, and every Studio architectural unit listed in FR-012 is named.

**Acceptance Scenarios**:

1. **Given** the review procedure, **When** a reader looks for what governs Andy's review, **Then** it names the
   constitution (I-III, IX), `docs/`, `contracts/`, the spec and plan; it does not refer to an ADR directory Studio
   does not have.
2. **Given** the review procedure, **When** a reader looks for Studio's architectural units, **Then** it names each
   unit of FR-012 with its boundary rule.

### Edge Cases

- **Earlier missions and ops**: a mission already past the plan gate when this feature lands, or any op, keeps the
  flow and evidence it started with; nothing is backfilled and no gate starts asking for receipts it never had.
  Such missions are named in a committed legacy list in the class configuration; adding to or removing from it is a
  reviewed governance change. Every mission of an Andy class not in the list gets Andy.
- **A mission whose squad started before the landing**: a mission of an Andy class whose squad round 1 opened before
  this feature landed, but which had not passed its plan gate, gets Andy from its next squad round and at every
  later stage (operator decision, 2026-12-21). Because the squad status judges the latest round, such a mission
  opens one more squad round, with Andy's lens, before its plan gate can pass.
- **A bounded op that turns out architectural**: triage or implementation that finds architectural impact in an op
  stops and asks for re-triage as a mission; nothing silently adds or skips Andy.
- **A stale partial phase round** (a phase receipt written, no phase review round bound to it yet, and the code
  changed since): stops for the operator; no receipt is ever overwritten or appended at the same number. A stale
  post-task or landing receipt is simply followed by the next one.
- **Operator-routed or disputed findings**: the operator answers in an operator architecture decision record, made
  only by the gate-recording script, per receipt: each named finding is overruled (it stops blocking that receipt)
  or sent to remediation. Andy receives the record as an operator fact (operator decision, 2026-12-21).
- **Reuse**: when the committed receipt for the requested stage, round and candidate is already current, it is
  reused, not rewritten.
- **Andy unavailable or a probe he needs cannot run**: the topic is `unknown` with a blocking finding; unknown is
  never read as checked.
- **This mission itself**: Andy does not exist until this feature lands, so this mission's own reviews run without
  him. The operator may ask for a dogfood landing receipt; it is not required.
- **Review files changed after commit**: a receipt or decision record that differs from its committed version, or
  that a later commit changed or deleted, is refused, like every other review file today. Receipts are redacted
  before their first commit, so the landing redaction never needs to touch them.
- **History folds**: the phase and landing folds keep the commit that added each receipt or decision record as a
  commit by itself, with its message, so a fold never invalidates them. A design-stage fold, which makes one commit
  of its range, is refused when that range adds a receipt or decision record.
- **Review-only commits between receipt and status**: commits that only add review records for the same candidate
  do not make an otherwise current receipt stale.

## Requirements *(mandatory)*

### Functional Requirements

**Reviewer and procedure**

- **FR-001**: The flow MUST have a reviewer profile **Architect Andy** (`architect-andy`) that writes only its own
  new review records, never code, tests, policy, spec, plan or tasks, never changes another review, never approves
  an operator decision, never pushes, merges or writes to GitHub. The implementer and the phase reviewer keep their
  roles; Andy complements them and does not replace them.
- **FR-002**: The flow MUST have a written architecture review procedure covering activation, independence, the six
  topics, the plan lens, the post-task, phase and landing reviews and the receipt shape. It MUST carry the source
  provenance (`53196e3f0c44a02e12defddb05e8a98fc4751522`) and name the adapted seams.
- **FR-003**: Every Andy review MUST assess all six topics — **boundaries**, **compatibility**, **sequencing**,
  **graph-and-inventory**, **enforcement**, **integration** — each with cited evidence; a topic MAY be
  not-applicable only with a scope reason; an unknown consequential topic MUST be blocking.
- **FR-004**: Andy MUST receive only the stage, round, feature, phase and factual inputs; the orchestrator MUST NOT
  pass another model's conclusion. Committed operator architecture decision records (FR-008) are operator facts
  and are passed to him by path.

**Receipts**

- **FR-005**: The post-task, phase and landing reviews MUST each produce a receipt with: schema id, reviewer
  `architect-andy`, complete flag, stage, round, the candidate reviewed, the stage's binding (task-list digest for
  post-task; phase and base for phase; base for landing), the six topics and a finding list. Each finding has an id,
  severity (blocking or note), route (remediate or operator), claim, evidence and remedy; a finding routed to the
  operator is always blocking.
- **FR-006**: The receipt schema id MUST be `ocelle-architecture-review/v1`, the same as the source, so that
  receipts diff and re-sync cleanly against it (operator decision, 2026-12-21).
- **FR-007**: A receipt MUST be refused when it is missing, uncommitted, differs from its committed version, is
  incomplete, names another reviewer, has the wrong stage, round or phase, is bound to another candidate, base or
  digest, has duplicate keys, ids or topics, has an unknown topic without a blocking finding, holds a machine path
  that the redaction script would change or an operator id, was not added in a commit by itself, or was changed or
  deleted by a later commit. A gap in a numbered receipt series MUST be refused.
- **FR-008**: A clean receipt is one with all six topics and zero blocking findings, counting a finding the
  operator overruled for that receipt as not blocking. Only a clean, current, committed receipt lets its gate pass;
  operator-routed findings stop for the operator until they are decided. The operator decides blocking findings of a
  receipt in an **operator architecture decision record** beside it, created only by
  `tooling/speckit/bin/record-gate.sh` and committed alone, naming each decided finding id with the choice
  `overrule` or `remediate`. The operator id appears only in such Markdown flow records, never in a receipt or
  another file (operator decision, 2026-12-21).
- **FR-009**: A receipt MUST never be overwritten or appended at an existing number; the next review takes the next
  number, and a current committed receipt is reused. Receipts are numbered per stage (per phase for phases) in
  their own series, independent of the phase review's round numbers. The flow's history fold MUST keep the commit
  that added each receipt and each operator architecture decision record as a commit by itself, with its own
  message, so that a fold never makes either one invalid; a fold that cannot keep them so MUST be refused.

**Activation**

- **FR-010**: Andy MUST be switched on by the approved triage record's change class, from the class configuration,
  for all four mission classes: `feature`, `architectural`, `cross-runtime-contract` and `governance-security`
  (operator decision, 2026-12-21, as in the source). `feature` therefore gains a landing review limited to Andy's
  landing receipt. All op classes (`docs-only`, `bounded-op`, `bug-fix`), and missions or ops that passed their plan
  gate before this feature lands, MUST keep their current flow unchanged; those missions are named in a committed
  legacy list in the class configuration (operator decision, 2026-12-21). A mission whose squad round 1 opened
  before this feature lands but which had not passed its plan gate gets Andy from its next squad round and at every
  later stage (operator decision, 2026-12-21). Whether a mission has Andy MUST NOT depend on a marker that a later
  edit of a squad round can remove.
- **FR-011**: The review plan for a class with Andy MUST list his plan lens, post-task, per-phase and landing steps
  and count his calls in the minimum agent calls.

**Studio architecture**

- **FR-012**: The review procedure MUST apply the six topics to Studio's architecture, naming at least: `crates/`
  (the Rust core and its dependency direction towards the hosts); the `apps/` hosts (desktop, dashboard) and
  Storybook; `packages/mission-ui` (Lit screens, no I/O); `packages/mission-shell` (Svelte shell, depends only on a
  client port); the vendored contract under `contracts/` with its fixtures and generated types on both sides; and
  `vendor/ocelle` (vendored, not edited in place). The governing sources are the constitution (I-III, IX), `docs/`,
  `contracts/`, and the feature's spec and plan.

**Stages**

- **FR-013**: For a mission with Andy (FR-010), every plan squad round opened after this feature lands MUST include
  an `architecture` lens written by Andy and recording `architect-andy` as reviewer; the squad status MUST refuse a
  round whose architecture lens is missing, malformed or names another reviewer. Its findings follow the usual refute, fix and verify loop.
- **FR-014**: For a class with Andy, the tasks gate MUST require a clean, current post-task receipt bound to the
  current task list's digest before it records any tasks decision other than a rejection.
- **FR-015**: For a class with Andy, each phase MUST get an Andy phase receipt for its base and candidate before the
  phase review; the phase review MUST record every blocking Andy finding and bind the receipt's digest; a phase MUST
  NOT count as approved while that receipt is missing, stale, unbound or blocking. Operator acceptance of a phase
  MUST NOT make missing, stale or blocking architecture evidence pass.
- **FR-016**: For a class with Andy, the landing pass MUST obtain a clean Andy landing receipt for the integrated
  candidate against the exact main it includes, and MUST NOT recommend merge while it is missing, stale or blocking.

**Flow integration**

- **FR-017**: The interactive orchestrator (`/ocelle-run`, `/ocelle-land`) and the `studio-*` workflows MUST run
  Andy's steps where FR-013 to FR-016 place them, delegate them to the `architect-andy` profile, and check his
  output with the scope check for his roles.
- **FR-018**: Triage MUST treat architectural impact found in an op as a reason to re-triage as a mission.
- **FR-019**: The installed copies of the flow MUST stay in sync with their sources, and the governance checks MUST
  stay green with Andy's role registered.
- **FR-020**: The validator and gates MUST be covered by tests that run inside the existing governance test suite.
- **FR-021**: The port MUST NOT bring in 161's design-evidence layer, phase-evidence layer, execution contract,
  pre-task execution review or squad-command rewrites, and MUST NOT change `vendor/`, product code or contracts.

### Adapted seams (departures from the source, for re-sync)

1. **Activation**: by change class in the class configuration (FR-010), instead of 161's
   `"architectureReview": "required"` marker in an execution contract.
2. **Post-task binding**: to Studio's task-list digest (FR-014), instead of 161's design-evidence input digest.
3. **Plan lens and phase binding**: through Studio's squad evidence and phase verdict checks (FR-013, FR-015),
   instead of 161's `design-evidence-core` and `phase-evidence`.
4. **Names**: `studio-*` workflows and Studio's governing sources instead of `ocelle-*` workflows and ADRs.

### Key Entities

- **Architecture receipt**: Andy's record of one post-task, phase or landing review: stage, round, binding, six
  topic assessments, findings. Committed, numbered per stage, never overwritten.
- **Architecture lens**: Andy's plan squad lens file for one round, in the squad's usual lens format plus the
  reviewer.
- **Finding**: id, severity, route, claim, evidence, remedy.
- **Operator architecture decision**: the operator's answer to blocking findings of one receipt: the finding ids,
  each `overrule` or `remediate`, the operator, the time and the HEAD; a Markdown record beside the receipt, made only
  by the gate-recording script, committed alone, never changed.
- **Topic assessment**: one of the six topics, assessed checked, not-applicable or unknown, with evidence.
- **Class activation**: the class configuration entry that says whether a class gets Andy, and the legacy list of
  missions that passed their plan gate before this feature landed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every refusal case in FR-007 is reproduced by an automated test that fails if the case is accepted;
  zero refusal cases are untested.
- **SC-002**: For a class with Andy, 100% of the gates of FR-013 to FR-016 refuse when their Andy evidence is
  missing, stale or blocking, shown by tests or recorded runs.
- **SC-003**: For op classes and earlier work without Andy, the review plan, step list and minimum agent calls are
  identical to today's (verified by comparing the review-plan output before and after).
- **SC-004**: The governance sync check passes on every commit of the feature, with no allowance added. Until
  triage 011 is on main, the hygiene check's only findings are the known `private-repo-ref` findings on the operator
  id in this feature's Markdown flow records; any other finding is a defect. The feature lands only after triage 011
  is on main and the hygiene check exits 0 on the final candidate (constitution VII).
- **SC-005**: A reader can find, from the review procedure alone, the governing source and the Studio scope of each
  of the six topics, and all six Studio units of FR-012.
- **SC-006**: Re-sync against the source is mechanical outside the four adapted seams: every ported file states its
  provenance commit.

## Assumptions

- The approved scope is option (b) of triage 012; options (a) and (c) and 161's other capabilities are out of
  scope and get their own triage after 161 merges.
- No constitution amendment is needed: principle IX already admits a class-proportional specialist reviewer. Naming
  Andy in the constitution would be an operator decision and would collide with the 1.0.0 → 1.1.0 amendment of
  issue #52 (`specs/001-stack-specialist-implementers`, branch `claude/w1-design-52`, not on main).
- As constitution IX says, the gates check a receipt's structure, binding and reviewer string, not which agent
  wrote it; reviewer identity is enforced by the procedure and the operator's check before merge.
- Issue #52 edits the same flow files; whichever lands second merges main and resolves the textual conflicts. The
  landing order is the operator's call.
- Until triage 011 is on main, `private-repo-ref` hygiene findings on the operator id in this feature's Markdown flow
  records are expected and are not reworded around; they block landing until triage 011 is on main.
- `tdd-check` worktrees may skip Node tests that need installed packages (#63); the validator's tests use only
  built-in modules and `git`, and a phase that cannot run them records the gap instead of passing it.
