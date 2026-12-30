---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: d4d06504d6e3bbb146d2767c26196ee2b7ef2790
head: a43e95c9545b8b40ec0057237d9e39a641d574f8
tdd_check: pass
lenses: [security, rust-host, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is at d4d0650, which is also the merge
base, so the candidate already contains `main`. Class `governance-security`; lenses from `review-plan.mjs current`.

The substantive change is five files: the constitution (principle II, "What this replaces", the version line), three
lenses in `classes.json`, one bullet in `rust-randy.md`, two rows in `architecture-review.md` and the guard
`constitution-ii.test.mjs`. The constitution makes `spec.md` of this feature binding, so it was reviewed as a rule too.
The rest is plan, review and flow records. There is no product code.

`tdd_check: pass` is the recorded result of `reviews/phase-1/tdd-check.json` for ce3d33d. It was read, not run again:
the check installs packages, which this session may not do. Since ce3d33d only records changed (`reviews/`,
`approvals.md`, the run summary). The red and green results of the guard were repeated by hand (Test quality).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | contract-fidelity | security | `specs/029-constitution-kiblet-boundary/spec.md`, FR-009 (fields of the whole item), FR-005, K17 | The list of what is shown before a yes is shorter than what Kiblet's owner interface (at `e4949f5d`) gives the owner to look at. (1) A question has `reasons`. For a record without a file, a yes gives agents only what they had before, "which can be nothing: the `words` of its reason say so" (`treatRecordAsAccepted`). FR-009 lists title, text, earlier text and decisions, not the reasons. (2) For a version, `lookAtVersion` names `others` (with the version of a rule that this one contradicts) and `appliesToPublicProject` among "what a yes touches". The record requires the links and the ended versions, but not these. So a screen can meet the record and still not tell the person that a yes has no effect, or that it contradicts a rule in force. The record sets a minimum and forbids none of this, and no unsafe write follows. | None in this pull request; the record is the operator's text. For the operator: the plan of #189 can require these fields on the screen without a change of the record. Adding them to FR-009 needs a governance-security pull request (FR-023). |
| L1-02 | note | test-quality | security | `tooling/speckit/test/constitution-ii.test.mjs` (G5, G9, G10) | The guard pins principles I and II in full, and of the others only the headings. In my trials these changes pass 13 of 13: a new `##` section "Exceptions to II" directly after principle II, a sentence about approvals by an agent under "Quality gates", and "Agents may merge" in principle IX. FR-021 and #130 ask only for principle II, so the requirement is met. Phase 1 round 1 names a part of this limit. | None here. Optional follow-up issue: pin the whole constitution, for example by a digest as in G13. |
| L1-03 | note | docs-hygiene | rust-host | `crates/studio-core/src/endpoint.rs:6` | The comment "The only address Studio core talks to" becomes false with the Kiblet adapter, like `README.md:344`. plan.md P5 and #189 name only the README. Both are true today. | None here. The change that adds the adapter corrects both. |

There are no blocking findings.

## Contract fidelity

- **Constitution (FR-001, D13, D15, FR-017).** A script built the expected file from the base: the settled text taken
  from the spec, placed after "credentials never reach a webview.", the new parenthesis, version 1.2.0 and the date.
  With white space collapsed this equals the candidate's whole file. The file's SHA-256 is the digest in the
  `constitution` row of `approvals.md`. No other sentence or principle changed.
- **Derived guidance (FR-016, FR-022).** `classes.json` equals the base plus the two blocks of plan.md P2; no other key
  or value changed. The lenses, the bullet and the two rows agree with T1 to T4 and the record, and each is limited to
  the Studio app or its hosts. The one second sending that the `rust-host` lens allows is the case of FR-006.
- **Counts.** 45 edge cases and 26 decision points, as SC-002 and SC-003 say. The walk of all 20 cells and 45 edge cases
  is in phase 1 round 1. It was read, not repeated row by row.
- **Facts about Kiblet (K1 to K17).** Phase 1 did not check these. Here they were compared with the two public files at
  the commits the spec names, except the parts that K7 and K8 credit to general knowledge or an own probe. No
  contradiction was found. K10's count of 18 planned operations is right. K17 is correct but not complete (L1-01).
- **Compatibility.** No file under `crates/`, `apps/`, `packages/`, `contracts/`, `vendor/` or `.github/` changed, and no
  manifest or lockfile. `review-plan.mjs` reads the lens strings as before.

## Security lens

The change adds limits and opens nothing that the operator did not decide. The record fails closed where it matters: an
unreadable certificate choice sends nothing secret and never counts as "no file"; a failed check has no way to continue;
no redirect or web proxy is used; every unclear answer counts as lost and nothing is sent again by itself; an operation
outside the list is refused. The risks that remain (harmful code in the webview, an imitated password window, a false
address, memory, a taken port behind a proxy) are named in FR-019 with the operator's accepted costs. No secret,
workflow, permission or dependency is added.

## rust-host lens

No Rust changed. The text fits the present structure: one adapter in `studio-core`, dependencies from host to core. That
the dashboard must not use the adapter is held only by text and review today (ARCH-004 of phase 1). #189 already asks for
a check that fails if it does, and for the exact wording of "the only place for fetching" (R1-01 of phase 1).

## docs-hygiene lens

The hygiene gate has 0 findings. The redaction script leaves `spec.md` unchanged, so a landing redaction cannot move the
digest of G13. The links to the design index and to the two Kiblet files open at their full commits.

## Test quality

- The red commit f8c7fea changes only the guard, and the guard has not changed since. The committed red log and my run of
  the final guard on the base texts give the same failures: G6, G7, G8, G10 and G12. On the texts of 725b64d it fails on
  G6, G7 and G10, as T006 says. At the candidate all 13 pass.
- G11 and G13 pass at the red commit; the operator approved this with the tasks. Both can fail: G11 asserts that three
  changed texts are rejected, and an edit of the record fails G13.
- No assertion of G1 to G5 or G9 changed, and G6 to G8 are stricter. There is no skip, `only` or conditional assertion.
- My trials in a disposable clone, each on the candidate with one edit. These fail as they should: a sentence added to
  principle II (G3, G10); T2 without "never by itself and never for an agent" (G10); a `####` subsection inside principle
  II (G3, G10); a second section named II (G1 to G4, G9, G10); an edit of the record (G13); a weakened lens (G8); a
  weakened `crates/` row (G12); version 1.1.0 (G7). The three edits that pass are in L1-02.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | a43e95c | pass, 13 of 13 |
| `npm run test:scripts` | a43e95c | pass, 1586 of 1586, 0 skipped |
| `npm run hygiene` (with `sync-check.mjs`) | a43e95c | pass, 0 findings, in sync |
| `npm run test:terminology` | a43e95c | pass |
| `units.sh --require-all`; `units.sh` | a43e95c | `ok: true`; `[]` |
| `verdict.sh 1` | a43e95c | ok, approved, fresh |
| `architecture-check.sh phase-status 1` | a43e95c | exit 0, ready, 0 blocking |
| Sign-off and merge commits in `origin/main..HEAD` | a43e95c | every commit signed off; no merge commit |
| Guard trials and text comparisons (disposable clone) | a43e95c | as described above |
| CI, [run 52827595226](https://github.com/Ocelle-HQ/studio/actions/runs/52827595226), read through the API | a43e95c | success, 24 of 24 jobs, `Gate: all` included. With the two SonarCloud checks, 26 of 26 |
| CI, [run 52827370671](https://github.com/Ocelle-HQ/studio/actions/runs/52827370671), read through the API | 0f71437 | cancelled: 8 jobs cancelled, `Gate: all` failed. Not evidence for this candidate |
| `tdd-check.sh 1` | a43e95c | not run: it installs packages. The recorded pass is for ce3d33d |
| `cargo fmt`, `cargo clippy`, `cargo test`, browser suites | a43e95c | not run here: no such file changed. `Gate: rust` passed in CI |
| `architecture-check.sh landing-status` | a43e95c | not run: the landing receipt comes later in the landing pass |

## Earlier findings

There is no earlier landing round. Phase 1 round 1 had no blocking finding. R1-01 and ARCH-004 are in the text of #189.
R1-02 (FR-006 decides the case of a password changed elsewhere) stays a note; the record is not changed for it.
