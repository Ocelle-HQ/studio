# Research: How Studio may write to Kiblet and where the password is typed

## R1. Where the details live

- **Decision**: the constitution gets the settled text; the spec of this mission is the binding decision record.
- **Rationale**: D11 and T4. #189 and #191 need more detail than a principle can hold.
- **Alternatives considered**: a page under `docs/` (a third place that can drift); everything in the constitution (D11).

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
- **Rationale**: T4 makes the record binding, and without a check an edit that loosens it would pass unseen. The record is
  too long for a literal. The digest does not judge an edit; it makes it visible in the diff of the guard.
- **Alternatives considered**: no check, review only; a literal of the decision table only (misses terms and
  requirements).

## R5. Which derived guidance changes

- **Decision**: `lenses["rust-host"]`, `rust-randy.md`, `architecture-review.md`.
- **Rationale**: a search at the mission base for "principle II", "(II", "never reach a webview" and "another tool's
  files", outside history and vendored code, finds these three as the places that restate the rule. The others only
  name the topic: `.claude/skills/speckit-converge/SKILL.md:225` and
  `.claude/skills/studio-issue-writing/SKILL.md:28,45`. `README.md` restates where I/O is allowed, which stays true.
  The two hits in `docs/design/` are comments about fonts.
- **Alternatives considered**: also the `security` lens. It is about secrets in general, and every phase of #191 that
  touches Rust gets the `rust-host` lens.

## R6. Who edits the agent profile

- **Decision**: the implementer edits only the stack section of `rust-randy.md`.
- **Rationale**: `scope-check.sh` allows it; `sync-check.mjs` compares the shared contract block of all implementer
  profiles, which stays untouched.
- **Alternatives considered**: a bullet in every implementer profile (only Rust work touches the Kiblet adapter).

## R7. Certificates and the web proxy

- **Decision**: no technical choice is made here.
- **Rationale**: the spec says what must hold (D8 to D10, D22, D23). Whether a library can accept exactly one chosen
  certificate, ignore the web proxy of the system and refuse redirects is proved in #191, with the password window on
  each platform.
- **Alternatives considered**: choosing a library now (product work, out of scope).
