---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 74326744517849a68a64174d3d803507060e5b5a
head: cf361552cb5f92ac1c7500ffc84e78deff9fb77f
tdd_check: pass
lenses: [security, docs-hygiene, rust-host, lit, svelte]
architecture_receipt: architecture-1.json
architecture_digest: sha256:8ab0d23d8bd91c935daa0eb22d9e9d38f99acadb3f432f36581ebcd4c961337e
---

# Phase 1 review, round 1

Candidate: `cf36155`. `review-plan.mjs phase 1` gives the lenses `security` and `docs-hygiene`. The brief adds
`rust-host`, `lit` and `svelte` (quickstart.md step 5; ARCH-003).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | boundary-io | rust-host | tooling/speckit/architecture-review.md:54-55 | The hosts row still begins "The hosts: the only place for fetching, routing and refresh". The `crates/` row now gives the requests to Kiblet to an adapter in `studio-core`. Read literally, the two rows disagree. The old words predate this phase; they restate principle I, which sets the hosts against the screens, and principle II allows I/O in adapters under `crates/*`. The sentences added here agree with the constitution. | None in this phase. #189 can limit the old words to "never in a screen or the shell" if a review trips over them. |
| R1-02 | note | other | security | specs/029-constitution-kiblet-boundary/spec.md, Edge Cases, "The password was changed elsewhere" | The row says "no write is sent until the person has signed in again". Studio can learn of the end only when Kiblet refuses a request, so a first write may already have been sent. FR-006 decides this case: such a refusal stored nothing, and the same act covers sending the write again after the password. The row then means that no further write is sent. | None. The record is pinned (G13, FR-023). #189 follows FR-006. |

No blocking finding. The receipt has two notes, ARCH-003 and ARCH-004, and no blocking finding. ARCH-003 is met by the
added lenses of this round. ARCH-004 is for the plan of #189.

## Contract fidelity

- **Constitution (FR-001, D13, D15; plan P1).** A script took the settled text from the spec and built the expected file
  from the base: the text after "credentials never reach a webview.", the new parenthesis, version 1.2.0 and the date
  2026-12-30. With white space collapsed, this equals the whole file at the candidate. The settled text occurs once
  (`.specify/memory/constitution.md:27-32`). No other sentence of principle II and no other principle changed (SC-003,
  SC-004).
- **Approval (FR-017, T007).** The SHA-256 of the committed constitution equals the digest in the `constitution` row of
  `approvals.md`. That row was committed (`b006631`) before the edit (`6637487`), and the edit is alone in its commit.
  Last Amended is the date of that commit.
- **Lenses (T003, plan P2).** Each of the three lenses equals its base string, one space and the plan's block. Every
  other key and value of `classes.json` is the same as at the base.
- **Profile (T004).** Without the new bullet, `rust-randy.md` equals the base file. `sync-check.mjs` passes, so the
  shared contract block is intact.
- **Architecture rows (T005).** Both rows end with the plan's sentence and name the plan's sources. No other row changed.
- **No product code (FR-020, step 6).** `base..HEAD` has no file under `crates/`, `apps/`, `packages/`, `contracts/` or
  `vendor/`, and no manifest or lockfile. The decision record and the plan did not change in the phase.
- **Tasks.** T001 to T008 are ticked, and the work of each is present. Each deviation used (T002, T006) is written in
  `tasks.md`.

### Actions and hosts (quickstart step 3, SC-001)

Read with the constitution and the decision record only. For all ten dashboard cells the deciding text is T4 with O2:
the binding record says that the dashboard "uses no action of the table" and must not use the adapter (FR-015).

| # | Action | Desktop app: deciding text and result | Dashboard: result |
|---|---|---|---|
| 1 | Sign in | T1 (adapter, checked HTTPS), T3 (window without a webview), T4 with D17: allowed as stated | T4, O2: refused as stated |
| 2 | Give the password again | T1, T3, T4 with D17 and D20; FR-006 adds "only when a yes needs it": allowed as stated | T4, O2: refused as stated |
| 3 | Read rules, versions, questions, previews, projects | T1, T4 with D17; T2 asks for an act only for a change: allowed as stated | T4, O2: refused as stated |
| 4 | Approve a version | T1, T2, T4 with D4, D17, D18, D24; FR-005 also asks that ended versions were shown: allowed as stated | T4, O2: refused as stated |
| 5 | Write a version and approve it | T1, T2, T4 with D4, D17, D18, D24; FR-009 shows the exact content that is sent: allowed as stated | T4, O2: refused as stated |
| 6 | Release a version for public projects | T1, T2, T4 with D4, D17, D18, D24; FR-005 asks for the preview first: allowed as stated | T4, O2: refused as stated |
| 7 | Reject a version | T1, T2, T4 with D3, D16, D17: allowed as stated | T4, O2: refused as stated |
| 8 | Stop a rule | T1, T2, T4 with D3, D16, D17: allowed as stated | T4, O2: refused as stated |
| 9 | Answer a question | T1, T2, T4 with D4 and D24 (treat as accepted), D16 (leave out), D17: allowed as stated | T4, O2: refused as stated |
| 10 | Disconnect | T1, T4 with D7, D17; the act of the person is stated in the binding table itself: allowed as stated | T4, O2: refused as stated |

Result: 20 of 20 cells give the stated answer.

### Edge cases (quickstart step 4, SC-002)

In the order of the spec's table. "Yes" means that the deciding text gives the answer which the table states.

| # | Case | Decided by | As stated |
|---|---|---|---|
| 1 | Approves waiting rules at start | T2; FR-004 (a start-up is no act) | yes, refused |
| 2 | "Approve all" for five rules | T2 ("exactly that one item"); D3, FR-005 | yes, refused |
| 3 | The page fetches rules from Kiblet | Principle II ("the desktop webview makes no network requests"); T1; FR-002 | yes, refused |
| 4 | Event carries the sign-in secret | Principle II ("credentials never reach a webview"); FR-008 | yes, refused |
| 5 | Agent or command line asks for an approval | T2 ("never for an agent"); FR-004 | yes, refused |
| 6 | One approval ends other versions that were shown | FR-005, first point; D3 | yes, allowed |
| 7 | A waiting version becomes outdated | FR-005, first point; K11 | yes, allowed |
| 8 | Rule of one public project, screen said so | D18; FR-005 | yes, one press |
| 9 | Rule for all projects, or screen did not say so | D18; FR-005 | yes, separate yes |
| 10 | Second rule during a valid fresh proof | D4, D24; FR-005, FR-009 | yes, allowed after the full display |
| 11 | Fresh proof asked for after the press | FR-006, second point; D4 | yes, same act |
| 12 | Sign-in ended, person presses Approve | D20; FR-006, FR-007 | yes, one typing |
| 13 | Person closes the password window | FR-006, fourth point (the act ends) | yes, nothing sent |
| 14 | Item changed after it was shown | FR-006, first point; K12 | yes, names what was shown |
| 15 | Answer to an approval lost | D5; FR-006, fifth point | yes, no repeat, reads again |
| 16 | 502, 504 or a cut-off answer | FR-006, last point | yes, as a lost answer |
| 17 | Answer to a question lost | D5; K3 | yes, result unknown |
| 18 | Wrong password | FR-006 (a 4xx is a refusal), FR-007 (not kept after the request) | yes, no automatic repeat |
| 19 | Kiblet asks for a wait | FR-006, fourth point; K16 | yes, the act ends |
| 20 | Password changed elsewhere | FR-006, second point; K16 | yes, read as R1-02 says |
| 21 | Studio ends without a disconnect | D6; FR-010, last point; FR-013 (the chosen certificate stays) | yes |
| 22 | No secure storage on the computer | D6; FR-010 | yes, no difference |
| 23 | No answer or a server error at disconnect | D7; FR-011 | yes, forgotten anyway |
| 24 | Another address while connected | FR-010, second point; FR-011; D7 | yes, no secret to the new address |
| 25 | Another program on Kiblet's port | T1; D8; Terms, "Checked certificate" | yes, the check fails |
| 26 | `localhost`, also as `::1` | D8; Terms (exactly the entered name) | yes |
| 27 | `http://` anywhere | T1; D8, D19; FR-013 | yes, refused |
| 28 | User name, password, query or fragment in the address | D26; FR-013 | yes, refused |
| 29 | Path in the address | D26; FR-010, FR-013 | yes, allowed |
| 30 | Redirect | FR-014; FR-012 (only an entered address) | yes, not followed |
| 31 | Chosen certificate has ended | Terms (validity period); D9; FR-013 | yes, the check fails |
| 32 | Stored choice cannot be read | FR-013, sixth point | yes, no fallback |
| 33 | Wildcard certificate | D25; FR-013; Terms | yes, refused |
| 34 | File chosen, another trusted certificate shown | D9; FR-013 | yes, refused |
| 35 | File of an authority, issued certificate shown | D23; FR-013 | yes, refused |
| 36 | Certificate from Kiblet's own steps, shown exactly | FR-013, fourth point; K8 | yes, allowed with all other checks |
| 37 | Page names, suggests or removes a file | D22; FR-013 | yes, refused |
| 38 | Web proxy set on the computer | D10; FR-013, last point | yes, not used |
| 39 | Second Tauri window with a web page | T3; FR-007 | yes, refused |
| 40 | Makes an agent key or makes a project public | T4; D17; FR-003 | yes, refused |
| 41 | Coding agent gets its rules from a Kiblet | T4; D21; FR-022 | yes, not bound |
| 42 | Harmful code in the webview | D4, D16; FR-019 | yes, limits named |
| 43 | Harmful code sets a false address | FR-009, FR-019 | yes, limits named |
| 44 | Agent reads Studio's memory | D6; FR-019 | yes, no protection claimed |
| 45 | Agent replaces the program or its settings | K9; FR-019 | yes, no protection claimed |

Result: 45 of 45 rows give the stated answer. T1 alone does not say "only the Studio app"; row 41 follows only because
T4 makes the record binding and D21 is in it.

### Derived guidance (quickstart step 5, SC-005)

| Text | Compared with | Result |
|---|---|---|
| `rust-host` lens | T1 to T3; FR-002, FR-003, FR-005 to FR-008, FR-010, FR-013 to FR-015; D5, D6, D10, D20 | agrees; limited to "in the Studio app". The one permitted second send is the case of FR-006, and the exception for the password is that of D20 |
| `lit` lens | T2, O1; FR-004, FR-005, FR-009, FR-013; D16, D22, D24 | agrees; limited to "in the Studio app". Shorter than the record: it does not name the display of ended versions or the preview. It points to the record, which has both |
| `svelte` lens | the same | same string, same result |
| Profile bullet, `rust-randy.md:45-48` | T1, T2; FR-005, FR-008, FR-014 | agrees; limited to "in the Studio app". Each refusal that it lists is a refusal of the record |
| Row `crates/`, `architecture-review.md:54` | T1; D2; FR-002, FR-015 | agrees; limited to "In the Studio app" |
| Row of the hosts, `architecture-review.md:55` | T3; O2; FR-007, FR-015 | the added sentence agrees and speaks only of Studio's two hosts. See R1-01 for the older words of the row |

No derived text claims more than the Studio app (FR-022). `README.md:344` ("Studio core talks to `127.0.0.1` only") is
still true, because no adapter exists; plan.md P5 gives its change to the mission that adds the adapter.

### Lenses

- **security:** the change narrows what a host may do and adds no permission outside the operator's text. The limits that
  remain are named in FR-019. No workflow, dependency or pin changed.
- **docs-hygiene:** no finding. The hygiene gate has 0 findings on each of the ten commits of the phase.
- **rust-host, lit, svelte:** no Rust, Lit or Svelte code changed. The lenses were applied to the guidance texts above.

## Test quality

- **Red.** The red commit `f8c7fea` changes only the guard. `red-phase.log` shows G6, G7, G8, G10 and G12 failing, all
  with `AssertionError`. My own run of that guard on the base files gives the same five. At the implementer's commit
  `725b64d` it fails on G6, G7 and G10 only, as T006 says.
- **G11 and G13** pass at the red commit. This is the approved deviation of T002. Both can fail: G11 asserts that three
  changed texts are rejected, and my edit of the record made G13 fail.
- **Not weakened.** The guard did not change after the red commit. Against the base, G1 to G5 and G9 keep their
  assertions; G6 to G8 are stricter. There is no skip, no `only` and no conditional assertion.
- **Own trials on a disposable clone.** Fails as it should: a sentence added at the end or in the middle of principle II;
  T4 weakened; "that holds no webview" removed; one letter changed (G10); a second section named "II" (G9, G10);
  version 1.1.9 or an older date (G7); a shortened lens (G8); a shortened bullet or hosts row (G12); one space added in
  the record (G13). Passes as it should: a changed line break.
- **Limit, not a finding.** The guard does not fail for a sentence about Kiblet added under "Governance" or for an extra
  bullet in the profile. FR-021 asks for the full pin of principle II only.
- **Scenarios.** US4 and US5 are pinned by G1 to G13. The scenarios of US1 to US3 are readings of the text; G10 and G13
  pin the words, and the two walks above check the answers.

## Checks run

| Check | Candidate | Result |
|---|---|---|
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | `cf36155` | pass, 13 of 13 |
| `npm run test:scripts` (same script as `pnpm test:scripts`) | `cf36155` | pass, 1586 of 1586, 0 skipped |
| `npm run hygiene` (with `sync-check.mjs`) | `cf36155` | pass, 0 findings |
| `node scripts/check-hygiene.mjs` on each of the ten commits | `70faac7` to `cf36155` | pass |
| `npm run test:terminology` | `cf36155` | pass |
| `architecture-check.sh phase-status 1` | `cf36155` | ready, 0 blocking, 0 operator decisions |
| `tdd-check.sh 1`, recorded in `tdd-check.json` | `ce3d33d` | pass; read, not run again |
| `tdd-check.sh 1` at the candidate | `cf36155` | not run: it installs packages in its worktrees, and this session may not run an install |
| `cargo fmt`, `cargo clippy`, `cargo test` | - | not run: no Rust file changed |
| Browser suites, CI workflow | - | not run: no product file changed; CI needs a push |
| K1 to K17 against Kiblet's repository | - | not run: not part of this phase; #189 checks them again at its start |

`tdd_check: pass` is therefore the recorded result for `ce3d33d`. The two later commits add only files under
`reviews/phase-1/`. The runs above repeat its red and green result for the guard, the only test file of the phase, at
the base and at the candidate.

## Earlier findings

None; this is the first round.
