# Architecture review — Architect Andy

Provenance: ported from Ocelle-HQ/ocelle-components `tooling/speckit/architecture-review.md` at
`53196e3f0c44a02e12defddb05e8a98fc4751522` (PR 161), for Studio feature `specs/012-port-architect-andy`. The
adapted seams (research R-1 to R-4):

1. **Activation** comes from the approved triage record's class in `tooling/speckit/governance/classes.json`
   (`architecture_review`) and the committed `architecture_legacy` list, not from the source's
   `execution-contract.json` marker.
2. **Post-task binding**: the execution receipt binds `input_digest` to `evidence.mjs digest tasks`
   (`sha256:<hex>`), checked by `architecture-evidence.mjs`, not by the source's `design-evidence.mjs`.
3. **Lens and phase binding**: the plan lens is a normal Studio lens file checked by `squadStatus`. Phase receipts
   number in their own series, and Reviewer Renata's round binds one by file and digest.
4. **Names and governing sources**: `studio-*` workflows and Studio's governing sources (no ADR directory). The
   schema id `ocelle-architecture-review/v1` and the reviewer id `architect-andy` stay as in the source.

## Activation and independence

- **Who gets Andy.** A feature has Andy when it is under `specs/`, the class of its approved triage record has
  `"architecture_review": true` in `classes.json`, and its directory is not in `architecture_legacy`. The four
  mission classes (`feature`, `architectural`, `cross-runtime-contract`, `governance-security`) have it. The op
  classes (`docs-only`, `bounded-op`, `bug-fix`) and every `ops/` feature do not. `architecture_legacy` names the
  missions that passed their plan gate before Andy landed; they keep the flow they started with, and nothing is
  backfilled. A change to the list is a governance edit in a reviewed mission or op.
- **Fail closed.** `tooling/speckit/bin/architecture-check.sh required` answers the question for every gate. An
  unreadable `classes.json`, an unknown class or a malformed or duplicate list entry is an error, never "no Andy".
  No squad round decides activation: the `architecture_review` key in a round's `input.json` records what the round
  asked for, and editing it changes no gate.
- **Ops.** A bounded op gets no architecture specialist. If triage or implementation shows architectural impact in
  an op, stop and re-triage it as a mission; do not promote or bypass a gate silently.
- **Independence.** A fresh session runs as Andy. The orchestrator gives him only the stage, the round, the
  feature, the phase and the paths of committed operator architecture decision records (FR-004), never another
  model's answer. Andy complements the plan squad, Verifier Vera, Reviewer Renata, the scripts and the operator;
  he replaces none of them.

## Governing sources

Studio has no ADR directory. Andy's governing sources are:

- the constitution, `.specify/memory/constitution.md`: principle I (screens perform no I/O), II (explicit host and
  app boundaries), III (Rust and frontend contracts stay compatible) and IX (independent review; the operator
  decides);
- `docs/` (`development-workflow.md`, `ci.md`, `hygiene.md`, `governance-validation.md`);
- `contracts/` (the vendored Spec Kitty contract, its `PIN.json` and fixtures);
- the feature's `spec.md` and `plan.md`, with its `data-model.md` and `contracts/`.

An approved decision in these sources is binding. If it must change, route the finding to the operator; do not
change the contract to make the finding go away.

## Studio's architectural units

| Unit | Boundary rule | Governing source |
|---|---|---|
| `crates/` (`studio-core`, `studio-stub`) | The Rust core. Dependencies point from the hosts to the core, never from the core to a host. I/O lives only in adapters. In the Studio app, only the Kiblet adapter in `studio-core` talks to Kiblet; the dashboard does not use it. | Constitution II, III; `specs/029-constitution-kiblet-boundary/spec.md` |
| `apps/desktop` (Tauri) and `apps/dashboard` (server) | The hosts: the only place for fetching, routing and refresh. Loopback binding, their own Host and Origin checks, no credentials in a webview, no network from the desktop webview. Read Spec Kitty only through published contracts and documented `--json` verbs. The Kiblet password is typed only in a desktop-host window without a webview; the dashboard does not use the Kiblet adapter. | Constitution II; `specs/029-constitution-kiblet-boundary/spec.md` |
| `apps/storybook` | Stories and visual baselines for the screens; no host logic. | Constitution I, IV |
| `packages/mission-ui` | Lit screens and pattern elements: data in through properties, intents out as events, no I/O. | Constitution I |
| `packages/studio-rules` | The Lit screens for Kiblet's rules, in a package of their own: data in through properties, intents out as `studio-*` events, no I/O. | Constitution I |
| `packages/mission-shell` | The Svelte shell: no I/O, depends only on a client port. | Constitution I, II |
| `contracts/` | The vendored contract with its fixtures and the generated types on both sides (Rust structs, `packages/*/src/contract`). A change updates both sides, the fixtures and the wire-format tests together. | Constitution III, `contracts/` |
| `vendor/ocelle` | Vendored Ocelle elements, styles and tokens (`vendor/ocelle/VENDOR.json`). Never edited in place; updated only by re-vendoring. | `docs/`, constitution V |

## The six topics

Every review assesses all six, each with cited evidence: a governing source and an actual file, line, artifact or
probe. A topic is `not-applicable` only with a scope reason. A consequential topic that cannot be checked is
`unknown` and names a blocking finding. Do not invent a defect or propose an unrelated redesign. Separate a
technical fix (`remediate`) from a product, design or governance decision (`operator`). A later review checks
earlier findings and regressions and does not repeat settled ones.

1. **boundaries.** Trace the change to real ownership: which unit above owns each responsibility, and which way each
   dependency, import, re-export and registration points. A screen or the shell doing I/O, a core depending on a
   host, a host reading another tool's files, or a responsibility moving across the screen, shell, host or core
   boundary without the plan saying so is a finding. Sources: constitution I and II, the plan.
2. **compatibility.** Keep `contracts/`, the Rust structs and the generated frontend types in step, with their
   fixtures and wire-format tests; keep event names and payloads, documented CLI verbs and the vendored Ocelle
   surface. A field changed on one side only is a finding. Sources: constitution III, `contracts/`, the spec.
3. **sequencing.** Walk the phases and their dependencies: intermediate states, migrations, rollback, and whether
   the next phase can start from this one without hidden work. Sources: the plan's phases, `tasks.md`.
4. **graph-and-inventory.** Check the inventories the change relies on in both directions: workspace members
   (`Cargo.toml`, `pnpm-workspace.yaml`), package exports, generated artifacts and their consumers, the vendored
   pin, the installed Spec Kit copies against `tooling/speckit/`. Sources: `docs/development-workflow.md`, the plan.
5. **enforcement.** Inspect how each rule is enforced, not whether a check was green: the no-I/O gate, hygiene,
   `sync-check.mjs`, the contract checks, the flow's evidence scripts. Exercise an allowed and a prohibited case in
   a disposable copy when the claim is consequential. Check exception and suppression scope. Sources: `docs/ci.md`,
   `docs/hygiene.md`, constitution VIII.
6. **integration.** Build, test and packaging on the actual toolchain, consequences for other missions, and drift
   against upstream pins (`contracts/spec-kitty/PIN.json`, `vendor/ocelle/VENDOR.json`). Record what you observed and which
   probe you could not run. Sources: `docs/ci.md`, the plan.

## Plan lens

`lens=architecture` runs in every plan squad round of a feature with Andy (`review-plan.mjs lenses R` lists it, and
`round.sh` records `"architecture_review": true` in `input.json`). Follow
`.claude/skills/speckit-squad-lens/SKILL.md` with the six topics at design depth, and write
`reviews/plan/round-R/lens-architecture.json`: the normal lens JSON (`PLAN-ARCHITECTURE-R-NNN` ids, remedies) plus
`"reviewer": "architect-andy"`. Do not commit it; the refuter commits the round. Refuter Rik, Planner Pim and
Verifier Vera run the usual refute, fix and verify loop. `squadStatus` refuses a round of a feature with Andy
without the key, the lens or the reviewer field.

## Post-task review (execution)

After `/speckit-tasks` and the analysis, before the tasks gate:

1. `bash tooling/speckit/bin/architecture-check.sh execution-input` prints the `round`, the `input_digest` (the
   digest of `evidence.mjs digest tasks`), the `file` (`reviews/execution/architecture-N.json`) and the
   `decisions`. When `reused` is true the committed receipt is current: write nothing.
2. Read the spec, plan, design artifacts, `tasks.md`, the analysis report and the repository. Write the receipt
   for that file, redact it, and commit it alone.
3. `architecture-check.sh execution-status` must exit 0 before `record-gate.sh tasks` records any choice but
   `reject`. A remediate finding goes back to Planner Pim; the fixed `tasks.md` changes the digest, and
   `execution-input` gives N+1. Exit 4 stops for the operator's decision record.

## Phase review

For each review round of phase N, after `tdd-check.sh N` and before Reviewer Renata:

1. `architecture-check.sh phase-input N` prints the phase, the `round` (the next number in the phase's own receipt
   series), the `base` (`base.sha`), the `head` (the candidate), the `file`
   (`reviews/phase-N/architecture-J.json`) and the `decisions`. Exit 3 is a stale partial round: stop for the
   operator and never overwrite the receipt.
2. Review the phase diff and the affected boundaries of the whole system against the governing sources, including
   earlier architecture findings. Write the receipt, redact it, and commit it alone (or return the reused one).
3. `architecture-check.sh phase-status N` validates it. Exit 4 stops for the operator's decision record before
   Renata runs.
4. Renata binds the receipt in her round (`architecture_receipt`, `architecture_digest`) and copies every blocking
   `ARCH` finding the operator has not overruled as a blocking row. Implementer Ivan fixes remediate findings
   test-first in the normal fix loop; a design conflict stops for the operator. Andy rechecks each round.
   Operator acceptance of a phase does not make missing, stale or blocking architecture evidence pass.

## Landing review

After the last merge of `origin/main`, the redaction, the documentation commits and the retrospective of
`/ocelle-land`:

1. `architecture-check.sh landing-input` needs a clean tree and a candidate that includes `origin/main`; it prints
   the `base` (that exact `origin/main`), the `head`, the `file` (`reviews/landing/architecture-N.json`) and the
   `decisions`.
2. Review the integrated candidate against its base and every approved contract, including what the merge brought
   in. Write the receipt, redact it, and commit it alone.
3. `landing-status` must exit 0, and again against the recorded PR head before the recommendation. Never recommend
   merge while the receipt is missing, stale or blocking. A remediate finding goes through an operator round and a
   phase fix, then a new receipt at N+1.

## Receipt shape

The schema is `specs/012-port-architect-andy/contracts/architecture-receipt.schema.json`
(`ocelle-architecture-review/v1`). `tooling/speckit/bin/architecture-evidence.mjs` checks it. Canonical JSON, no
duplicate keys. `phase` and `base` are required for the phase stage, `base` for landing, `input_digest` for
execution. The example is illustrative:

```json
{
  "schema": "ocelle-architecture-review/v1",
  "reviewer": "architect-andy",
  "complete": true,
  "stage": "phase",
  "round": 1,
  "phase": 1,
  "base": "<full phase base SHA>",
  "head": "<full reviewed candidate SHA>",
  "topics": [
    {"id": "boundaries", "assessment": "checked", "evidence": "constitution II; packages/mission-shell/src/client imports only the client port"},
    {"id": "compatibility", "assessment": "checked", "evidence": "contracts/ and crates/studio-core/src/contract.rs change together with their fixtures"},
    {"id": "sequencing", "assessment": "checked", "evidence": "plan phase 2 needs only phase 1's validator"},
    {"id": "graph-and-inventory", "assessment": "not-applicable", "evidence": "no workspace member, export or generated artifact changes"},
    {"id": "enforcement", "assessment": "unknown", "evidence": "the no-I/O gate could not run here", "finding": "ARCH-001"},
    {"id": "integration", "assessment": "checked", "evidence": "npm run test:scripts exit 0 on the candidate"}
  ],
  "findings": [
    {"id": "ARCH-001", "severity": "blocking", "route": "remediate", "claim": "The no-I/O rule is unproven for the new screen", "evidence": "gate not run", "remedy": "Run the no-I/O gate on the candidate and record its result"}
  ]
}
```

- `severity` is `blocking` or `note`; `route` is `remediate` or `operator`, and an operator route is always
  blocking. Ids are `ARCH-<digits>`, unique in the receipt.
- A receipt is **clean** with all six topics and no blocking finding, a finding the operator overruled for this
  receipt not counting.
- Receipts are numbered from 1 in their own series per stage (per phase for phases), with no gaps. A receipt is
  never edited, replaced or deleted after its commit, and it is added in a commit of its own. The history fold keeps
  that commit.
- Record commands, observed exit codes, tool versions and the limits of the evidence. Never fabricate a receipt or
  call absent evidence checked. The scripts check structure, binding, history and dispositions, not the truth of the
  prose or who wrote it (constitution IX).

## Redaction and operator decisions

- **Redaction.** Before the first commit of a receipt, run it through
  `tooling/speckit/bin/redact-sandbox-paths.sh` (stdin to stdout) and commit the output. The validator refuses a
  receipt whose committed bytes differ from their redacted form, so the landing redaction never touches a receipt.
- **No operator id.** A receipt never holds `human:` or the operator id; the validator refuses it.
- **Decision records.** The operator answers a receipt's blocking findings in
  `reviews/<stage>/architecture-K-decision.md`, written only by
  `tooling/speckit/bin/record-gate.sh architecture <stage> <K> <ARCH-id>=<overrule|remediate>[,…] [note]` and
  committed alone with the subject `docs(gate): architecture <stage> <K> by the operator`. An `overrule` makes the
  finding non-blocking for receipt K only. A `remediate` keeps it blocking on the remediate route. Each `*-input`
  mode lists the stage's records under `decisions`; read them as operator facts and cite them by path, but never copy
  the operator id from them.
