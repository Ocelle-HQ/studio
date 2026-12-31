# Research: How Studio may write to Kiblet and where the password is typed

## R1. Where the details live

- **Decision**: the constitution gets the settled text; the spec of this mission is the binding decision record.
- **Rationale**: D11 and T4. #189 and #191 need more detail than a principle can hold.
- **Alternatives considered**: a page under `docs/` (a third place that can drift); everything in the constitution
  (D11).

## R2. Test-first for governance text

- **Decision**: extend the existing guard; the extended file alone is the red commit. No `tdd-exempt.md`.
- **Rationale**: principle VIII and mission 021. `red.sh` accepts only test files in a red commit.
- **Alternatives considered**: a new test file (two guards for one principle).

## R3. How to pin the full text of principle II (#130)

- **Decision**: one literal of the whole body, compared after white space is collapsed.
- **Rationale**: every added, removed or changed sentence fails, and re-wrapping does not. The literal shows a reviewer
  the text; a digest would not. The sentence checks G1 to G4 stay, because they say which sentence broke.
- **Alternatives considered**: a digest of principle II; only counting sentences.

## R4. How to protect the decision record (FR-023)

- **Decision**: a digest of `spec.md` in the guard (G13).
- **Rationale**: T4 makes the record binding, and without a check an edit that loosens it would pass unseen. The record
  is too long for a literal. The digest does not judge an edit; it makes it visible in the diff of the guard.
- **Alternatives considered**: no check, review only; a literal of the decision table only (misses terms and
  requirements).

## R5. Which derived guidance changes

- **Decision**: the `rust-host`, `lit` and `svelte` lenses, `rust-randy.md`, and two rows of `architecture-review.md`.
- **Rationale**: the search was `git grep -niF` at the mission base for six terms: "principle II", "(II", "never reach a
  webview", "another tool's files", "constitution II" and "host boundaries". Excluded folders: `specs/`,
  `kitty-specs/`, `triage/`, `ops/`, `vendor/` and `.kittify/`. All hits:
  - They restate the rule and change: `tooling/speckit/governance/classes.json:105`,
    `.claude/agents/rust-randy.md:36,39,43` and `tooling/speckit/architecture-review.md:54,55`.
  - The constitution (`:22,111`) and its guard `tooling/speckit/test/constitution-ii.test.mjs`: plan.md P1 and P3.
  - They name the topic or a source and stay true: `tooling/speckit/architecture-review.md:72,162`,
    `.claude/skills/speckit-converge/SKILL.md:225`, `.claude/skills/studio-issue-writing/SKILL.md:28,45` and
    `tooling/speckit/test/route-implementer.test.mjs:695`.
  - History: `knowledge/speckit-flows/log.md:379` and
    `knowledge/speckit-flows/runs/021-constitution-ii-spec-kit-reader.md:17`.
  - Comments about fonts: line 285 of `docs/design/muster/Ocelle-Studio-Muster.html` and of
    `docs/design/settings/Ocelle-Studio-Settings.html`.
  - Only the letters match. Principle III: `.claude/agents/rust-randy.md:46` and
    `tooling/speckit/architecture-review.md:59,76`. Licence text: `LICENSE:21,22` and the two design pages above
    (`:15995,15996` and `:15951,15952`). "(ii)" or code: `tooling/speckit/bin/story-suites.mjs:269`, and in
    `tooling/speckit/test/` `story-suites.test.mjs:585`, `story-test-fixtures.test.mjs:930` and
    `studio-story-workflow.test.mjs:49`. Three PNG files also match as binary data.
- **Not found by these terms**: `README.md:344`, "Studio core talks to `127.0.0.1` only". It is true until the adapter
  exists; plan.md P5 says who changes it.
- **The two other lenses**: `lit` and `svelte` do not restate principle II today. They are added because the press and
  the confirmation are built in `packages/mission-ui` and `packages/mission-shell`, and a phase with only such paths
  does not get the `rust-host` lens.
- **Alternatives considered**: also the `security` lens. It is about secrets in general, and every phase of #191 that
  touches Rust gets the `rust-host` lens.

## R6. Who edits the agent profile

- **Decision**: the implementer edits only the stack section of `rust-randy.md`.
- **Rationale**: `scope-check.sh` allows it; `sync-check.mjs` compares the shared contract block of all implementer
  profiles, which stays untouched.
- **Alternatives considered**: a bullet in every implementer profile (only Rust work touches the Kiblet adapter).

## R7. Certificates and the web proxy

- **Decision**: no technical choice is made here.
- **Rationale**: the spec says what must hold (D8 to D10, D22, D23, D25). Whether a library can accept exactly one
  chosen certificate, ignore the web proxy of the system and refuse redirects is proved in #191, with the password
  window on each platform.
- **Probe**: the `openssl req -x509` line of Kiblet's access docs gives a certificate with "Basic Constraints: critical
  CA:TRUE" (OpenSSL 3.0.13). rustls 0.23.49 with rustls-webpki 0.103.17 and that file as the only root refuses it with
  `CaUsedAsEndEntity`. So adding the chosen file as a trusted root is not enough; #191 has to show another way that
  still checks all points of "Checked certificate".
- **Alternatives considered**: choosing a library now (product work, out of scope).
