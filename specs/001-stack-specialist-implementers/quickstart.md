# Quickstart: validating stack-specialist routing

Run from the repository root. No network unless stated.

## 1. Tests

```bash
npm run test:scripts          # includes the new tooling/speckit/test/*.test.mjs suites
node tooling/speckit/bin/sync-check.mjs
npm run hygiene
```

Expected: `test:scripts` and `sync-check` pass. `route-implementer.test.mjs` covers every case of SC-001;
`sync-check.test.mjs` proves the contract-drift plant fails; `guard-rails.test.mjs` proves no gate script, workflow
or CI-run `package.json` script runs the scorecard on the repository or reads its values, and that the hygiene scan
covers the scorecard.

`npm run hygiene`: until triage 011 (a separate governance change allowing the operator id in flow records under
`specs/`, `ops/` and `triage/` and in `docs/governance/*-approvals.md`) is on `main` and `main` is merged into the
branch, it reports `private-repo-ref` on the operator-id lines of this feature's flow records (`approvals.md`, the
triage record, spec check 2) and on no other line; that is the expected result (plan § Known dependency). After that merge it must pass in full; landing
waits for it.

## 2. Routing on a real feature

With a feature whose phase 2 names only `crates/...` paths:

```bash
node tooling/speckit/bin/route-implementer.mjs 2
# {"paths":[...],"phase":"2","profile":"rust-randy","rule":"stack:rust-randy"}
```

A phase naming `docs/` only gives `implementer-ivan` / `unmatched`; `crates/` plus `docs/` gives `mixed`; mission-ui
paths give `implementer-ivan` / `unmatched` (`lit-lilly` lands in a later change); a task naming
`crates/../docs/x.md` makes the script exit 1 naming the token.

## 3. Refusals

Edit `routing.json` locally to set `"default": "reviewer-renata"`; the script exits 1 naming it and prints nothing.
Restore the file. Removing `package.json` from `root-files.json` makes both the router and `review-plan.mjs phase 2`
exit 1. Restore the file.

## 4. Routing record

```bash
.specify/extensions/story/scripts/route.sh 2               # --record, writes and commits reviews/phase-2/route.json alone
node tooling/speckit/bin/route-implementer.mjs 2            # same profile, writes nothing
```

The record holds `profile_section`, the hash of the routed profile's stack (Ivan: general notes) section at HEAD.
`studio-story-workflow.test.mjs` shows that the engine's `studio-story` workflow runs `route.sh` between `base` and
`implement` and passes its profile to `implement` and `fix`.

Changing phase 2's paths so another profile would be chosen makes both calls exit 1 naming both profiles. A commit
by the implement or review role that touches `route.json` makes `scope-check.sh implement|review <base>` exit 1.

## 5. Stack lenses

```bash
node tooling/speckit/bin/review-plan.mjs phase 2
```

Lists the class's review lenses plus `rust-host`, `lit` or `svelte` for each stack the phase's tasks paths or its
changed files since `base.sha` touch, whatever the routed profile. A mission-ui-only phase of a
`cross-runtime-contract` feature whose areas hold `lit` gets `lit`, not `frontend`; so does a mission-ui-only phase
of a feature whose areas are `frontend` and `lit` (an approved area lens whose paths match none of the phase's paths
is dropped for that phase). Changed files under `specs/` and `ops/` (the ticked `tasks.md`, review records) are not
phase paths here, so a `crates/`-only phase of a feature that approved `docs-hygiene` does not get `docs-hygiene`.
The review procedure always applies these lenses; `/ocelle-run` passes no `lenses=`.

```bash
node tooling/speckit/bin/review-plan.mjs areas <base-sha>
```

On a scratch commit after `<base-sha>` that adds `packages/new-pkg/x.ts` and `packages/mission-ui/src/a.ts`, the
suggested areas include `frontend` (for the first file) and `lit` (for the second); `review-plan.test.mjs` covers
the same case on a fixture.

## 6. Shared contract

Change one character inside the shared-contract block of `.claude/agents/rust-randy.md`: `sync-check` fails naming
`rust-randy`. Make the same change in every implementer profile: it passes. Revert. Removing `rust-randy` from
`routing.json` while its agent file exists makes `sync-check` fail. Restore.

## 7. Landing record and scorecard

Run these in a fixture repository (as `profile-scorecard.test.mjs` does), never on this mission's branch: the
repository's `docs/governance/profile-scorecard.md` and `remote-signals.json` first appear on the first scorecard
gate's own branch, after the operator gate (FR-030, plan § Fork decisions I1).

```bash
node tooling/speckit/bin/landing-record.mjs start specs/NNN-x             # in /ocelle-land, when it starts
node tooling/speckit/bin/landing-record.mjs write specs/NNN-x --pr <n>    # after the landing fold and merge of main
node tooling/speckit/bin/profile-scorecard.mjs generate
node tooling/speckit/bin/profile-scorecard.mjs check                      # exit 0
node tooling/speckit/bin/profile-scorecard.mjs refresh                    # network (GET only); then generate again
```

After the landing fold, `start.sha` still names a commit on the branch and `write` succeeds. Phase N's commits run
up to and including phase N+1's base commit; commits after `start.sha` are in the `landing` bucket. Run `generate`
twice: identical file. Edit the scorecard by hand: `check` exits 1. `landing-record.mjs squash <dir> <sha> <head>`
refuses a SHA that is not on `origin/main` or is a merge commit, and a head for which
`git merge-tree --write-tree <sha>^ <head>` conflicts or writes a tree other than the squash commit's; it records
both SHAs when `main` moved between the branch's last merge of `main` and the squash. Refresh then also queries that
head, and its reruns count as unattributed. The squash update and the
snapshot/scorecard commits are made only after the operator's gate answer and pass `scope-check.sh squash` (the
landed feature's landing record and `approvals.md`, the gate row first) or `scope-check.sh scorecard` (the two
`docs/governance/` files and `docs/governance/scorecard-approvals.md`, whose gate row is the branch's first commit,
written by `record-gate.sh --approvals docs/governance/scorecard-approvals.md scorecard approve`).
