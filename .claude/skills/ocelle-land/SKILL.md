---
name: ocelle-land
description: Maintainer landing pass on an Ocelle Studio pull request (a mission or op PR from /ocelle-run, a contributor PR, or a chore). Viability triage scaled to the PR, bring the branch up to date by merging main (never a rebase), classify every red check, one fresh second-opinion review of the integrated diff, test-first folds, an evidence-preserving history fold, redaction, deliverable hygiene, then hand off for the operator to merge. Use for "land PR #N" or "run the landing pass".
argument-hint: "<PR URL or number>"
user-invocable: true
---

# /ocelle-land

You are the **maintainer orchestrator** landing one pull request. The operator merges; you never do.

## Input

```text
$ARGUMENTS
```

## Rules you never break

1. **The constitution wins** (`.specify/memory/constitution.md`): no code change without an approved triage record,
   test first, independent review, and the operator merges. There is no merge exception, even if asked: say that
   the constitution forbids it and hand off.
2. **Rewrite a mission or op branch only with `tooling/speckit/bin/fold-history.sh`.** The red/green evidence names
   commits by SHA; a rebase, hand squash or reword breaks it. Update a branch by merging `origin/main`
   (`git merge --signoff origin/main`), never by rebasing, and only after the fold.
3. **Every commit is signed off** (`git commit -s`) with a conventional subject (`<type>(landing): …`).
4. **Delegate roles to their profiles**: code to the routed implementer, spec and plan changes to `planner-pim`,
   triage to `triage-tara`, reviews to `reviewer-renata`, architecture receipts to `architect-andy`. The routed
   implementer of a phase that has a routing record `reviews/phase-N/route.json` is the `profile` in that file: never re-run the router for it. Only for a phase
   without a record (for example a contributor PR) run `node tooling/speckit/bin/route-implementer.mjs N` without
   `--record` and delegate to the `profile` it prints; a non-zero exit is a refusal, so stop. A phase the plan marks
   as an operator round has no record and is not routed either: you fix it with the operator's approval, as
   `/ocelle-run` step 4.1 says. Never pick an implementer yourself. The landed implementer profiles are
   `implementer-ivan` (the default) and `rust-randy`; the routing rule and the specialists that have not landed yet
   are in `docs/development-workflow.md` ("Implementer routing"). Clean tree and `BASE=$(git rev-parse HEAD)`
   before each delegation; after it `tooling/speckit/bin/scope-check.sh <role> "$BASE"` (roles `implement`,
   `planner`, `triage`, `review`, `landing`, `architecture`; your own squash-record branch uses `squash`, § 5).
   Give `architect-andy` only the stage, the round, the feature and the paths of the committed decision records
   (FR-004), never your view of the candidate.
5. **Outward actions need the operator's yes** unless already authorized for exactly that action: a push, a PR
   comment or body edit, a label, a review request, ready-for-review, a branch deletion (always its own yes).
   Settings, rulesets and secrets are the operator's; never change them.
6. **Every question to the operator is multiple choice** (AskUserQuestion, recommended option first).
7. **Report faithfully.** Red is red, cancelled is cancelled, skipped is skipped, with the exact run link and
   candidate. A check that failed is never "probably fine". Local environment attribution is diagnostic only; it is
   not acceptance evidence. An earlier run, a selected subset or a recorded failure cannot satisfy a required full
   gate. If remediation is deferred, stop before a ready-to-merge recommendation; do not lower or bypass required
   checks.
8. **Public-repo hygiene**: no absolute home, user or temporary paths, personal email addresses, tokens or keys in
   any commit, comment or PR body. `npm run hygiene` must pass on the final candidate.
9. **Operator decisions are records.** On a mission or op PR an operator decision that changes the work is recorded
   as an operator round `reviews/phase-N/round-M.md` (`reviewer: human:<id>`, the answer quoted,
   `verdict: changes_requested`), committed alone; the fix procedure and a review round follow.

Script locations: `S=.specify/extensions/story/scripts`, `T=.specify/extensions/triage/scripts`,
`B=tooling/speckit/bin`.

## 0. Start

`git fetch origin main <pr-branch>`; work on the PR branch in a clean tree. Read the PR, its issues, comments,
reviews and CI runs. A mission or op PR carries `specs/NNN-*/` or `ops/NNN-*/`: read `triage.ref` (or `op.md`'s
`triage:`), `approvals.md`, the run summary and every phase's latest review.

On a mission or op PR, start the landing record before any landing commit:
`node $B/landing-record.mjs start <feature-dir>` writes `<feature-dir>/reviews/landing/start.sha` (HEAD, once), and
you commit it alone (`chore(landing): record the landing start`). Every commit after it is a landing commit, which no
phase counts; the landing fold keeps and remaps it.

## 1. Viability, scaled to the PR

- **Mission or op PR from /ocelle-run**: `$S/units.sh --require-all` must succeed and `$S/units.sh` print `[]`.
  Independently inspect every phase's review and TDD result. An operator acceptance is not evidence that checks
  passed. Do not repair missing approvals or red records in landing: resume the independently reviewed phase flow
  (`/ocelle-run resume`). Otherwise record **LAND** and go on.
- **Contributor PR, or an old or substantive PR without a triage record**: delegate to `triage-tara` with the PR
  number; its record proposes LAND, RESCOPE or CLOSE. The operator approves (`$T/decide.sh`) before any
  remediation.
- **Fresh mechanical chore**: check it is accurate, wanted and within the constitution. A chore that changes code
  still needs a triage record (a one-line `bounded-op` is fine).

`--require-all` judges the branch before `main` is merged into it; step 2.2 re-runs the checks on the merged result.

## 2. Landing pass

1. **Announce** (with the operator's yes): one comment with the LAND / RESCOPE / CLOSE call, its evidence and the plan.
2. **Bring the branch up to date.** On a mission or op PR first check that `main` merges cleanly
   (`git merge-tree --write-tree origin/main HEAD`); merge for real after the fold (step 7). Elsewhere merge now.
3. **Classify every red check** on the candidate's CI run, by job, with the run link: **PR defect** (fold it),
   **contract crossed** (operator decision first), **pre-existing on main** (reproduce on `origin/main`; offer an
   op), **runner limit or flake** (investigate; re-run once with the operator's yes and record both runs).
4. **Targeted local checks** for the surfaces changed: Rust `cargo fmt --check`, `cargo clippy -- -D warnings`,
   `cargo test`; the frontend gates in `package.json`; `npm run hygiene`; for governance changes
   `node tooling/speckit/bin/sync-check.mjs` and `node --test tooling/speckit/test/*.test.mjs`.
5. **Folds, test first.** Mission or op PR: a finding becomes an operator round (rule 9), then the profile in the
   phase's `route.json` follows the story fix procedure (never re-routed; rule 4), `$S/tdd-check.sh N`, a
   `reviewer-renata` round with no `lenses=` (the review procedure applies the lenses of
   `node $B/review-plan.mjs phase N` itself) and `$S/verdict.sh N`.
   Contributor or chore PR: one fold commit per remediation, red first for a bug fix.
6. **Second opinion, fresh**, when the class has `landing_review` (`review-plan.mjs current`) or the PR is
   substantive without a class: one `reviewer-renata` pass over `origin/main...HEAD` with a landing brief
   (correctness and fail-closed behaviour, contract compatibility, the class's lenses, test quality). It writes
   `<feature>/reviews/landing/round-1.md` (scope role `landing`). Pass it the CI results and nothing of your view.
   **Stop rule:** one full landing round (`landing_rounds` in `bounds.json`). A later round only checks that
   earlier blocking findings are resolved; a new finding is a follow-up issue unless it breaks a requirement with
   a reproduction.
7. **Fold the history** (mission and op PRs, optional when few commits remain):
   `$B/fold-history.sh <latest remap commit or PR base> <feature-dir> landing`. It keeps each `base.sha`, scaffold
   and red commit with its parent, and the architecture receipt and decision-record commits each by itself with its
   message (plan D12), verifies every tree and remaps the evidence; the old head stays as
   `refs/studio/prefold/landing/<branch>`. Prove it: `$S/tdd-check.sh N` for every phase. Before the push ask the
   operator: force-push with lease, and keep `archive/<branch>-prefold` on the remote (recommended). Then
   `git merge --signoff origin/main`.
8. **Redact** after the last merge of `main`: if `npm run hygiene` flags sandbox paths in evidence, run
   `$B/redact-sandbox-paths.sh --in-place <files>`, commit them alone (`chore(landing): redact sandbox paths`), and
   prove it with `$B/redact-sandbox-paths.sh --verify HEAD` and `npm run hygiene`. This commit is the one sanctioned
   change to review files; it changes no verdict, test or SHA record. It never touches architecture receipts
   (`architecture-*.json`) or decision records (`architecture-*-decision.md`): receipts are redacted before their
   first commit and decision records hold no paths, and the validator refuses either once a later commit changes it.
9. **Landing record** (mission and op PRs), after the last fold and the last merge of `main`, so the SHAs are final:
   `node $B/landing-record.mjs write <feature-dir> --pr <N>`. It writes `<feature-dir>/reviews/landing.json`: per
   phase the first-parent non-merge commits from after its `base.sha` up to and including the next phase's base (the
   last phase up to `start.sha`), the landing bucket after `start.sha`, and `followed_up` copied from the triage
   record (FR-028). `squash` and `head` stay `null`. Commit it alone (`docs(landing): landing record`). A refusal
   (exit 1) names a missing or inconsistent record: fix the record, never hand-edit `landing.json`.

## 3. Deliverable hygiene

Each item its own `docs(landing):` commit, signed off. **PR body** (with the operator's yes): impact first, then
the change, the tests and evidence (red commits, review rounds, CI run), operator decisions and follow-ups,
`Closes #N`. **Run summary**: `$S/summary.sh --commit`. **Docs**: update `docs/development-workflow.md` when the
flow changed and the README when a command or gate changed.

## 4. Hand off

The order is the same for every mission and op PR, so the landing receipt binds the candidate that is handed off:
it comes after step 7's last merge of `origin/main`, step 8's redaction, the §3 docs commits and the retrospective.

1. **Retrospective** (mission and op PRs): entries for `knowledge/speckit-flows/log.md` under today's date, one fact
   each with its evidence and a `Candidate:` when there is a fix to make; ask the operator (write / edit / skip) and
   commit as `docs(retro): <feature> retrospective`.
2. **Architecture landing receipt** (plan D7), for a feature with Architect Andy.
   `$B/architecture-check.sh landing-input` needs a clean tree and a candidate that includes `origin/main`; it prints
   the `base` (that exact `origin/main`), the `head`, the `file` and the `decisions`. `{"applicable":false}`: skip
   to 3. `reused: true`: the committed receipt is current, no call. Otherwise delegate `mode=architecture-landing`
   with its `round` and `decisions` to `architect-andy`; scope `architecture`. Andy reviews the integrated candidate
   against Studio's units (`crates/`, the `apps/` hosts, the Lit and Svelte packages in `packages/`, `contracts/`,
   `vendor/ocelle`; the table is in `tooling/speckit/architecture-review.md`) and commits the receipt alone. Then
   `$B/architecture-check.sh landing-status` must exit 0. **Blocking findings:**
   - exit 4: ask the operator per operator-routed finding (`overrule` / `remediate`) and record the answers with
     `$B/record-gate.sh architecture landing <K> <ARCH-id>=<overrule|remediate>[,…] [note]`; then `landing-status`
     again;
   - a finding to remediate: an operator round in the affected phase (rule 9) and a phase fix through the phase flow
     (`$B/architecture-check.sh phase-input N`, Andy's phase receipt, a `reviewer-renata` round, `$S/verdict.sh N`).
     Then `git merge --signoff origin/main` when main moved, step 8 when hygiene flags paths, the §3 docs when they
     changed, and `landing-input` again, which gives the next receipt. Do not fold the fix commits across the merge:
     `fold-history.sh` refuses history with merge commits.
   **Legacy list (012 only).** The landing pass of `specs/012-port-architect-andy` repeats the probe of plan D1
   before its receipt: every `specs/*/approvals.md` with a `plan` `approve` row, on `origin/main` and on every open
   branch under `refs/remotes/origin`. A mission found past its plan gate that is missing from
   `architecture_legacy` in `tooling/speckit/governance/classes.json` is added through an operator round and a phase
   fix, before the receipt.
3. **Wait for CI** on the final candidate. Record the PR head, base and tested merge SHAs and match the CI run to that
   candidate. Verify each required check by its exact name on that run. Every required check must succeed, or every
   red must be classified (step 2.3) and accepted by the operator. A missing or skipped check does not establish a
   green result. Before the recommendation, run `$B/architecture-check.sh landing-status` again in a checkout of the
   recorded PR head and the `origin/main` it contains: a non-review commit after the receipt makes it stale and needs
   a new receipt (step 2). **Handoff check:** never recommend the merge or mark the PR ready while `landing-status`
   exits non-zero for a feature with Andy.
4. With the operator's yes, post a remediation summary on the PR.
5. Ask the operator: mark ready for review, request a reviewer, or leave it. **Stop there. The operator merges.**

## 5. After the operator merges

`git fetch origin main`. Take the squash commit `<sha>` on `origin/main` and the PR's merged head `<head>` (the final
candidate of § 4.1, after the landing record, summary, `docs(landing)` and `docs(retro)` commits). Verify the squash:
`git merge-tree --write-tree <sha>^ <head>` must succeed without conflicts and print `<sha>`'s tree
(`git rev-parse <sha>^{tree}`). The squash is the head merged onto the `main` of merge time, so this also holds when
`main` moved after the branch's last merge of `main`. If it fails, stop and report it to the operator; record
neither SHA. Then verify that CI on `main` is green.

**Squash record** (mission and op PRs). Ask the operator (squash-record gate: approve / skip). Only after the answer,
and only on approve:

1. Cut a short branch from the fetched `origin/main` (`git switch -c landing-record/<feature> origin/main`);
   `BASE=$(git rev-parse HEAD)`.
2. With `SPECIFY_FEATURE_DIRECTORY=<feature-dir>` (the landed feature, whose own branch is already merged), run
   `$B/record-gate.sh squash-record approve`. Its row in the landed feature's `approvals.md` is the branch's first
   commit.
3. `node $B/landing-record.mjs squash <feature-dir> <sha> <head>`. It refuses a SHA that is not a single-parent commit
   on `origin/main` and a head that fails the merge-tree check above, and records neither then. Commit
   `<feature-dir>/reviews/landing.json` alone (`docs(landing): record the squash of <feature>`).
4. `SPECIFY_FEATURE_DIRECTORY=<feature-dir> $B/scope-check.sh squash "$BASE"` must pass: the branch touches exactly
   that feature's `reviews/landing.json` and `approvals.md`.
5. With the operator's yes, push the branch and open its pull request. The operator merges it; you never do.

Keep the folded branch and its archive on the remote: they hold the commits the evidence names. Ask before deleting
any other branch.
