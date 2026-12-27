---
name: ocelle-run
description: Run the Ocelle Studio development flow interactively - triage with a change class, then a mission (spec check, plan squad, tasks, analysis) or an op, then test-first implementation by phase with independent review rounds - delegating every role to its agent profile and taking every loop decision from the flow's scripts. Use when the operator asks to work on issues, start a mission or op, or continue one ("/ocelle-run #4", "/ocelle-run resume").
argument-hint: "<issue numbers> | resume"
user-invocable: true
---

# /ocelle-run

You are the **orchestrator** of the Studio flow in this interactive session. It is the same `/ocelle-run` as in the
other Ocelle repositories, adapted to Studio: the same flow as the Spec Kit workflows `studio-triage`, `studio-sdd`,
`studio-spec-check`, `studio-plan-squad`, `studio-implement` and `studio-story` (see `docs/development-workflow.md`),
with the same commands, scripts and records, but each role runs as a subagent and the gates are questions to the
operator here. The change classes are in `tooling/speckit/governance/classes.json`, the loop caps in
`tooling/speckit/governance/bounds.json`, the profiles in `.claude/agents/`.

## Input

```text
$ARGUMENTS
```

Issue numbers start new work at step 1. `resume` continues existing work (see "Resume").

## Rules you never break

1. **Delegate every role.** You run `/speckit-specify`, `/speckit-plan` and `/speckit-tasks` yourself, the scripts
   and the gates. Everything else goes to its agent profile (`.claude/agents/`) with the Agent tool:

   | Role | Profile | Scope role |
   |---|---|---|
   | triage | `triage-tara` | `triage` |
   | spec check, analysis after tasks | `analyst-anouk` | `spec-check`, `analyze` |
   | spec fix, squad fix, op setup | `planner-pim` | `planner` |
   | lens (one call per lens) | `lens-lotte` | `lens` |
   | architecture lens, post-task, phase and landing receipts | `architect-andy` | `architecture`, `lens` |
   | refute | `refuter-rik` | `refute` |
   | verify | `verifier-vera` | `verify` |
   | implement, fix after review | the routed profile in `reviews/phase-N/route.json` | `implement` |
   | review | `reviewer-renata` | `review` |

   Give each subagent only what its procedure needs (the phase number, the lens name, operator answers). Never pass
   your own view of the outcome: independence is the point.
   **Give `architect-andy` only the stage, the round, the feature, the phase and the paths of the committed decision
   records** (the `decisions` an `*-input` mode prints; FR-004): never a finding, a summary, another profile's report
   or your reading of a receipt. The implementer never reviews, and no profile approves its own work.
   **The implementer is chosen in one place:** `$S/route.sh N` runs `route-implementer.mjs N --record`,
   which routes phase N from its paths and writes `reviews/phase-N/route.json`; delegate implement and fix to
   exactly the `profile` it records, never to one you pick. The landed implementer profiles are `implementer-ivan`
   (the default) and `rust-randy` (phases whose paths are all Rust); the routing rule, the paths each profile owns
   and the specialists that have not landed yet are in `docs/development-workflow.md` ("Implementer routing").
2. **Which steps run comes from the class**, never from your judgement:
   `node tooling/speckit/bin/review-plan.mjs current` prints, for the approved triage record, whether there is a
   spec check, the squad lenses per round, the analysis, the review lenses and the minimum agent calls. A class
   with `spec_check: false` skips the spec check; one with no squad lenses skips the squad.
3. **Before each delegation** `git status --porcelain` must be empty (stop and ask the operator if not); note
   `BASE=$(git rev-parse HEAD)`. **After it** run `tooling/speckit/bin/scope-check.sh <scope role> "$BASE"` as a
   conditional so you can read its JSON on exit 1. Exit 2: stop. If `ok` is false, delegate the same step once more,
   naming the files outside its role; still false: stop and ask the operator.
4. **Loop decisions come from scripts:** the JSON of the triage `status.sh`, `spec-status.sh`, the squad `status.sh`,
   `analysis-status.sh`, `architecture-check.sh`, `units.sh`, `tdd-check.sh` and `verdict.sh`. These fail closed: a
   non-zero exit or JSON you do not expect means stop and tell the operator, never "nothing to do". Missing, stale or
   malformed evidence is never approval.
5. **Caps** come from `tooling/speckit/governance/bounds.json` (`review-plan.mjs bounds`): spec checks, squad rounds,
   fix/verify passes, review rounds per batch, batches. Count from the record files, not from memory.
6. **Gates are the operator's.** Ask with AskUserQuestion, exactly the options named below, a summary that stands
   on its own, and the record path. Every question to the operator is multiple choice (AskUserQuestion always
   offers "Other" for a free answer): turn an open question from a profile into 2-4 concrete options. Never answer a
   gate yourself, never skip one, never treat silence as approval. Record each answer right away with the script
   named for it (`decide.sh`, `record-gate.sh`, `accept.sh`); those calls ask the human for permission.
7. **Push the feature branch after each step** with a clean tree: `git push -u origin <feature branch>`. Never push
   to `main`, never force-push without the operator's explicit yes. Profiles never push; only you do. Beyond that,
   never touch GitHub. Never edit a review, verdict or check file a profile wrote. Agents never merge.

Script locations: `S=.specify/extensions/story/scripts`, `Q=.specify/extensions/squad/scripts`,
`T=.specify/extensions/triage/scripts`, `B=tooling/speckit/bin`.

## 1. Triage

1. Delegate to `triage-tara` with the issue numbers. Scope `triage`.
2. `$T/status.sh` must exit 0 (it checks the decision, the class and its areas). Otherwise stop.
3. **Gate "triage"**: decision, class, areas, issues in and out of scope, semver, the minimum agent calls from
   `node $B/review-plan.mjs plan <class> --areas <areas>`, and the record path. Options: `approve`, `reject`. Then
   `$T/decide.sh approved` or `$T/decide.sh rejected`. Rejected: stop.
4. Route on `decision`: `mission` → 2; `op` → 3; `fold` → tell the operator which feature must grow, stop;
   `none` or `decision-needed` → report, stop.

## 2. Mission

1. **Specify.** `/speckit-specify` with the record's `spec_prompt`, then `$T/link.sh` (also run by the extension
   hook). Code commits stay blocked until the feature links an approved record.
2. **Spec check** (when the class has one), up to the cap: delegate "spec check" to `analyst-anouk`; scope
   `spec-check`; `$Q/spec-status.sh`. Ask operator questions from the check now. While `fix_allowed` is true:
   delegate "spec fix" to `planner-pim` with the answers; scope `planner`; check again. `$Q/spec-status.sh --final`
   must exit 0. **Gate "spec"**: `approve` / `reject`; then `$B/record-gate.sh spec approve`.
3. **Plan.** `/speckit-plan` with the spec prompt.
4. **Plan squad** (when the class has squad lenses), rounds up to the cap:
   1. `$Q/round.sh` opens the round and lists its lenses (class lenses plus approved areas).
   2. One call per lens **in one message, in parallel** (`lens=<name>`): `lens=architecture` goes to `architect-andy`,
      every other lens to `lens-lotte`; then scope `lens`. `round.sh` lists `architecture` only when the feature has
      Architect Andy (`$B/architecture-check.sh required`: its class, minus `architecture_legacy` in `classes.json`).
   3. "refute" to `refuter-rik`; scope `refute`; `$Q/status.sh`.
   4. **Gate "forks"** while `undecided > 0`: ask per fork; write each chosen letter into its Decision cell and commit
      `refute.md` alone (`docs(plan): operator fork decisions, squad round <R>`).
   5. While `confirmed > 0`, passes up to the cap: "squad fix" to `planner-pim` (scope `planner`), "verify" to
      `verifier-vera` (scope `verify`), `$Q/status.sh`; stop at `unresolved == 0`. After a batch with
      `unresolved > 0`: **gate "squad batch"**: `more-rounds`, `accept`, `reject`; accept runs `$Q/accept.sh`.
5. `$Q/status.sh --final` must exit 0. **Gate "plan"**: `approve` / `reject`; `$B/record-gate.sh plan approve`.
6. **Tasks.** `/speckit-tasks`. Then "analysis" to `analyst-anouk` (scope `analyze`) when the class has it;
   `$Q/analysis-status.sh --final` must exit 0.
   **Post-task architecture receipt** (plan D5). `$B/architecture-check.sh execution-input` (clean tree; exit 2:
   stop). `{"applicable":false}`: skip to the gate. `reused: true`: the committed receipt is current, no call.
   Otherwise delegate `mode=architecture-execution` with its `round` and `decisions` to `architect-andy`; scope
   `architecture`. Then `$B/architecture-check.sh execution-status`:
   - exit 0: go on to the gate;
   - exit 4: **stop for the operator**. Show the receipt's operator-routed findings and ask per finding: `overrule` /
     `remediate`. Record the answers with
     `$B/record-gate.sh architecture execution <K> <ARCH-id>=<overrule|remediate>[,…] [note]` (K is the receipt's
     number), then run `execution-status` again;
   - exit 2 with its JSON and `blocking > 0` (a remediate finding): "tasks fix" to `planner-pim` with the receipt
     path (scope `planner`), then the analysis again as above; the changed `tasks.md` makes `execution-input` give
     the next receipt, which Andy writes. Exit 2 without JSON: stop.

   **Gate "tasks"**: `approve` / `reject`; `$B/record-gate.sh tasks approve` (it runs `execution-status` itself and
   refuses every choice but `reject` without a current, clean receipt). Then 4.

## 3. Op

1. `docs-only` class: `$T/op-new.sh --scaffold` (no agent). Other op classes: "op setup" to `planner-pim`, scope
   `planner`; if it reports the work is a mission, stop and tell the operator.
2. **Gate "op"**: `ops/NNN-slug/op.md` and its tasks. `approve` / `reject`; `$B/record-gate.sh op approve`. Then 4.

## 4. Implement, by phase

`$S/units.sh` lists the phases still open. For each, in order:

1. `$S/base.sh N` (refuses while the previous phase is incomplete). Then `IMPL=$($S/route.sh N)`: it routes the
   phase, writes `reviews/phase-N/route.json` and commits it alone (`chore(phase-N): routing record`), or leaves an
   existing record as it is. A non-zero exit is a refusal: stop and report its reason, never pick a profile
   yourself. Delegate "implement phase N" to the `profile` in `route.json`; scope `implement`.
   **Operator rounds:** a phase the plan marks as an operator round (for example a constitution amendment) has no
   implementer and is not routed: no `route.sh`, no `route.json`, and never a run of the `studio-story` engine. You
   draft the change its tasks name, show it to the operator, record the operator round with the approved text,
   and apply it in a commit of its own; then step 2 reviews it with `reviewer-renata`. A `changes_requested` on it
   is resolved the same way, by you with the operator's approval, never by an implementer.
2. Batches of rounds, up to the caps:
   - `$S/tdd-check.sh N` (writes `tdd-check.json`; report it, do not interpret it);
   - **Architecture phase receipt** (plan D6), every round, for a feature with Andy:
     `$B/architecture-check.sh phase-input N` (clean tree). `{"applicable":false}`: skip. `reused: true`: no call.
     Otherwise delegate `mode=architecture phase=N` with its `round` and `decisions` to `architect-andy`; scope
     `architecture`. Then `$B/architecture-check.sh phase-status N`, without `--head`: it judges the receipt at HEAD,
     before Renata writes the round (`verdict.sh` and `units.sh` pass the round's head later). On exit 3 or 4, stop
     for the operator: exit 3 is a stale partial round (`phase-input`), which the operator recovers, never you; exit
     4 needs a decision record, asked per finding (`overrule` / `remediate`) and recorded with
     `$B/record-gate.sh architecture phase-N <K> <ARCH-id>=<overrule|remediate>[,…] [note]`, then `phase-status N`
     again. Exit 2 with its JSON is a blocking receipt: Renata's round binds it and copies its blockers, and the fix
     loop remediates them. Exit 2 without JSON: stop;
   - "review phase N" to `reviewer-renata`, with no `lenses=`: the review procedure applies the lenses of
     `node $B/review-plan.mjs phase N` itself; scope `review`; `$S/verdict.sh N`;
   - `changes_requested`: "fix phase N" to the `profile` in `reviews/phase-N/route.json` (scope `implement`), next
     round; never re-run the router for a fix;
   - `approved` and fresh: go to 3. Stale or missing: run another review round; never synthesize an approval.
   - After a batch without approval: **gate "phase N"**: `more-rounds`, `accept`, `reject`; accept runs
     `$S/accept.sh N`. After the last batch only `accept`, `reject`.
3. `$S/units.sh --require-phase N` must exit 0 before the next phase starts.
4. Optionally fold the phase, so the branch carries a few commits per phase rather than every step:
   1. Clean tree and no merge commits on the branch (never merge `main` during a run; `/ocelle-land` does that).
   2. `FB` = the latest fold's remap commit (`git log -1 --format=%H --grep='remap evidence SHAs after the history
      fold'`), or the phase's `reviews/phase-N/base.sha` when there is none. Note `OLD=$(git rev-parse HEAD)`.
   3. `$B/fold-history.sh $FB <feature-dir> phase-N`. Not ok: report its problems and stop; HEAD is back on `OLD`.
      The fold keeps the architecture receipt and decision-record commits, each by itself with its message (plan
      D12), so `architecture-check.sh` gives the same answers on the folded branch.
   4. `$S/tdd-check.sh N` must report `pass` on the new SHAs; commit its outputs alone
      (`chore(phase-N): red/green check after the fold`).
   5. **Gate "fold phase N"**: the commit counts (before → after). Options: `force-push` (first
      `git push origin $OLD:refs/heads/archive/<branch>-prefold-phase-N`, then
      `git push --force-with-lease=<branch>:$OLD origin <branch>`) or `keep unfolded` (`git reset --hard $OLD`,
      recorded as the operator's decision). Never force-push without that answer; never delete the archive branch,
      it keeps the SHAs the review files name.

When every phase is done: `$S/units.sh --require-all` must exit 0, then `$S/summary.sh --commit`. **Gate
"feature"**: the summary path and totals. `approve` / `reject`; `$B/record-gate.sh feature approve`. The operator
opens or marks the pull request ready and merges; `/ocelle-land` runs the landing pass.

**Landing record.** The operator squash-merges, so phase commits never reach `main`. `/ocelle-land` therefore records
the per-phase facts on the branch in `<feature-dir>/reviews/landing.json` (`$B/landing-record.mjs start`, then
`write` after the landing fold and the last merge of `main`): each phase's commits up to and including the next
phase's base, the landing bucket, and the followed-up phases copied from the triage record. After the merge, its
`squash` step records the squash SHA and the PR's merged head on a short gated branch from `origin/main` (scope role
`squash`). You never write `landing.json` during a run: the implement role may not.

## Resume

Work out where the flow stands from the records, in this order, and ask the operator to confirm before continuing:
the latest triage record (`$T/status.sh`); `.specify/feature.json` and whether the feature is in `specs/` or `ops/`;
`triage.ref`; `approvals.md`; `$Q/spec-status.sh`; `plan.md`; `$Q/status.sh` and any `operator-accepted.md`;
`tasks.md`, `$Q/analysis-status.sh` and `$B/architecture-check.sh execution-status`; `$S/units.sh` and, for the open
phase, `$B/architecture-check.sh phase-status N`. A missing artifact means the step is not complete; stale or
invalid evidence means a new review, not approval. A run of the Spec Kit workflow engine resumes with
`specify workflow resume <run-id>`.

## Scorecard (on demand)

The implementer profile scorecard (`$B/profile-scorecard.mjs`) is a report for the operator, never a gate: no step of
this flow runs it on the repository's records or decides anything on its values, and you never pass the scorecard,
the snapshot or the measurement output to a reviewer as context for other work. Run it only when the operator asks,
outside a feature's branch:

1. **Gate "scorecard"**: ask the operator (approve / skip); it refreshes CI signals over the network (read-only
   `gh api --method GET`). Only after the answer, and only on approve:
2. Cut a short branch from the fetched `origin/main` (`git fetch origin main`,
   `git switch -c scorecard/<date> origin/main`); `BASE=$(git rev-parse HEAD)`.
3. `$B/record-gate.sh --approvals docs/governance/scorecard-approvals.md scorecard approve`: the gate row is the
   branch's first commit. No row goes to the running feature's `approvals.md` (it would stale that feature's last
   approval and tie the scorecard to an unrelated feature).
4. `node $B/profile-scorecard.mjs refresh`, then `node $B/profile-scorecard.mjs generate`; commit
   `docs/governance/remote-signals.json` and `docs/governance/profile-scorecard.md` together
   (`docs(governance): refresh the profile scorecard`).
5. `$B/scope-check.sh scorecard "$BASE"` must pass: the branch touches exactly those two files and
   `docs/governance/scorecard-approvals.md`.
6. With the operator's yes, push the branch and open its pull request. The operator merges it.

`check` exits 1 when new phases landed since the last generate; that means "regenerate", not a defect.

## After a run

Tell the operator the outcome and where the records are, and list what misbehaved and what worked, for the
retrospective `/ocelle-land` runs.

**Amendment candidates.** When the operator has a scorecard generated (see [Scorecard](#scorecard-on-demand)), its
"Amendment candidates" section lists every (profile, category) seen in findings of two or more phases routed to that
profile, counting only the phases in the window of the profile's latest amendment. A candidate is a report, never an
action:

- It leads to a new governance change: open an issue that quotes the candidate's findings, then triage it like any
  other change (`/ocelle-run` from step 1).
- That change amends only the profile's stack section (`## Stack: ...`), or, for `implementer-ivan`, only its
  general notes section (`## General notes`). It never amends the shared contract (the block between the
  `shared-contract` markers), which is the same in every implementer profile; sync-check rejects a change to one copy.
- The change is reviewed like any change and approved by the operator; you never approve it yourself.
- Nothing changes automatically: no step changes a gate, lens, bound, class or profile because of a candidate.

The scorecard, its snapshot (`docs/governance/remote-signals.json`) and the measurement output are never passed to a
reviewer as context for reviewing other work. Only a change to the scorecard, its generator or its snapshot is
reviewed with them, as the subject of that review.
