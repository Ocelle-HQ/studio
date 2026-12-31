---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 9013b30bb5932dc1e15a66da4df93ad3ffda738b
head: 4e122b8a0759d72ee138b03041b0ab615630df37
tdd_check: pass
lenses: [security, rust-host, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is at 9013b30b. The candidate is the merge
commit that brought it into the branch, so 9013b30b is also the merge base. Class `governance-security`; lenses from
`review-plan.mjs current`.

The substantive change is three files: the decision record `specs/029-constitution-kiblet-boundary/spec.md` ("record"
below), three lenses in `classes.json` and the guard `constitution-ii.test.mjs`. The rest is the triage record, the
mission's plan and review records, and the run summary. There is no product code. The addition becomes binding, so it was
reviewed as a rule too. Its words were approved by the operator (`reviews/phase-1/round-2.md`).

`tdd_check: pass` is the recorded result of `reviews/phase-1/tdd-check.json` for a85b26a7. It was read, not run again.
After a85b26a7 come only the commit of phase 1 round 3 and the merge of `main`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | contract-fidelity | security | record, FR-027 | A rule that the person writes from joined corrections is protected "until it is sent". After a refusal or a lost answer it was sent, but Kiblet may not have it and Studio may still hold it. Read by the letter, the limit then ends too early. The corrections it comes from stay protected in any case. | None in this pull request: the words are the operator's. #214 should read it as "until Kiblet has confirmed it". |
| L1-02 | note | contract-fidelity | security | record, FR-027 and "Accepted risk" | FR-019 says openly that another program may read Studio's memory, and that the operating system may write memory into a file (swap, hibernation, crash dump). It says so for the two secrets. The addition does not repeat it for the private texts, which now stand in the same memory. FR-027 is about what Studio does, so there is no contradiction. | None here. No screen or document should promise that these texts can never reach the disk. |
| L1-03 | note | contract-fidelity | rust-host | record, FR-025, fifth point | "No" for an entry with three or more parts or with a group is not connected "until #214 has checked this". The text does not say what follows if the check finds an effect that nobody expects, such as a group that is taken apart. It only asks that the screen says exactly what is lasting. | None here. #214 should record the result of the check, and ask the operator if the effect goes beyond D29. |
| L1-04 | note | docs-hygiene | docs-hygiene | `knowledge/speckit-flows/runs/034-kiblet-new-actions.md` | Still open from phase 1 (R3-03): the summary says 1 round, 0 blocking findings and 1 red commit. There are 3 rounds, 6 blocking points of the operator round and 2 red commits. | Make it again with its script before the merge. |

There are no blocking findings, and nothing here needs the operator before the merge.

## Contract fidelity

- **Record (MR-001).** A script put the two fenced edits of the mission's `spec.md` into the record of `origin/main`. The result
  equals the record at the candidate byte for byte (SHA-256 `9c48d2a8…`, the digest in `reviews/phase-1/round-2.md`). The
  record of `origin/main` has `9749ec27…`, the digest from before the mission.
- **Constitution (MR-002).** Equal to `origin/main`. Principle II still fits: every new write is for exactly one item after an
  act of the person, and the list of actions is left to the record.
- **Lenses (MR-004).** `classes.json` equals that of `origin/main` plus the strings of plan P2; no other value changed. The
  lenses agree with the addition. R3-02 of phase 1 (one point of line 595 that `lit` and `svelte` do not name) still holds.
- **The addition beside the older text.** It was read against O1, O2, T1 to T4, D1 to D26 and FR-002 to FR-023. No
  contradiction was found. The new meanings of "item" hold only for their own actions; a yes keeps its item, its full
  display and its fresh proof. The dashboard is refused every action.
- **The addition beside #213.** All six rows of the issue's table are there with the same act; the row for two answers became
  two rows. The four refusals that #213 asks for each have an example. #211 and #214 as they read now ask for nothing
  that the addition refuses.
- **The merge.** The tree of the candidate equals the tree that `git merge-tree` makes from both parents, so nothing was
  changed by hand. `main` brought no change to the record, the constitution, `classes.json`, the guard, `rust-randy.md` or
  `architecture-review.md`.
- **Compatibility.** The diff has no file under `crates/`, `apps/`, `packages/`, `contracts/`, `vendor/`, `docs/` or
  `.github/`, and no manifest or lockfile.

## Security lens

The text fails closed where it matters: an operation in neither table is refused; an action that cannot be held to exactly
what was shown is not connected; a known change sends nothing; a lost answer is not repeated; one unclear answer stays
unconnected. Private text goes to no log, file, agent, other program or other server. The accepted risk names what harmful
code in the webview can do, and that it can approve in the 10 minutes of D4. See L1-01 and L1-02. No secret, workflow,
permission or dependency is added.

## rust-host lens

No Rust changed in this diff. The addition keeps one adapter in `studio-core` as the only sender, and the lens gives a
reviewer of #214 the limits on what is sent. See L1-03.

## docs-hygiene lens

The hygiene gate has 0 findings. The counts in the text are right: 7 actions, 22 examples. See L1-04.

## Test quality

- `bec5205a` and `99cabbc5` each change only the guard. Run again in a disposable clone, the first fails on G8, G13 and G14
  only, the second on G8 and G13 only. The guard has not changed since `99cabbc5`.
- The final guard on the record and the lenses of `origin/main` fails on G8, G13 and G14. At the candidate all 14 pass.
- No assertion was removed, skipped or loosened. G8 and G13 stay exact comparisons, and G14 is new.
- Trials in the clone, one edit each: FR-026 turned around (G13), one press for all entries (G13), a line added at the end
  (G13), D10 turned around (G13, G14), the pointer line twice (G13, G14), "Studio never joins or separates by itself" taken
  out of `rust-host` (G8), "one press answers one entry" taken out of `lit` and `svelte` (G8). Each failed as it should.

## Checks run

Local runs used Node v22.24.0; the repository asks for 22.22.2.

| Command | Candidate SHA | Result |
|---|---|---|
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | 4e122b8a | pass, 14 of 14 |
| `npm run hygiene` (with `sync-check.mjs`) | 4e122b8a | pass, 0 findings, in sync |
| `pnpm test:scripts` | 4e122b8a | pass, 1622 of 1622, 0 skipped |
| `verdict.sh 1` | 4e122b8a | ok, approved, round 3; `fresh: false`, because `main` was merged after it |
| `architecture-check.sh phase-status 1` | 4e122b8a | exit 2, stale receipt: the merge changed files outside the review paths. Receipt 2 had 0 blocking findings for its own head |
| Sign-off in `origin/main..HEAD` | 4e122b8a | every commit signed off; one merge commit, the candidate |
| Text comparisons and guard trials | 4e122b8a | as described above |
| CI, [run 53010064548](https://github.com/Ocelle-HQ/studio/actions/runs/53010064548), read through the API | a85b26a7 | success, 24 of 24 jobs, `Gate: all` included. Both SonarCloud checks succeeded |
| CI on the candidate | 4e122b8a | not run to its end: still queued when it was read. It must be green before the merge |
| `tdd-check.sh 1` | 4e122b8a | not run, as asked: the recorded pass is for a85b26a7 |
| `cargo fmt`, `cargo clippy`, `cargo test`, browser suites | 4e122b8a | not run: this diff changes no such file. The Rust changes of `main` are covered by the CI of the candidate |
| `architecture-check.sh landing-status` | 4e122b8a | not run: the landing receipt comes later in the landing pass |
| Kiblet's issues 28 to 32 (K18 to K22) | – | not run: this session has no access to that repository (HTTP 403). The record gives this check to #214 |

## Earlier findings

There is no earlier landing round. Phase 1 round 3 had no blocking finding and found OP-01 to OP-06 resolved. R3-01 (which
entries "such an entry" means) stays a note: OP-02, the `rust-host` lens and the example with A, B and C give the same
reading. R3-02 stays a note. R3-03 is L1-04. ARCH-001 needs nothing for the landing.
