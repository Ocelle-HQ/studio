# Research: Stack-specialist implementer profiles

Each entry: decision, rationale, alternatives considered. Repository facts are cited with their path.

## R1. Where the routing data lives

- **Decision**: a new `tooling/speckit/governance/routing.json` with `default`, `implementers`, `root_files` and
  `specialists` (`[{ "profile", "patterns" }]`). Only `rust-randy` is configured in this mission.
- **Rationale**: FR-001/FR-013 keep routing entries apart from lens patterns. `governance/` is already the home of
  data that scripts read (`bounds.json`, `classes.json`) and is covered by the `security` area (`tooling/speckit/**`).
- **Alternatives**: keys in `classes.json` (couples routing and lenses); constants in the script (an edit to routing
  would be a code change and the refusal tests could not point at a fixture config).

## R2. Pattern matching

- **Decision**: a small glob matcher in `phase-paths.mjs`: `**` matches any number of segments, `*` any characters
  within a segment, everything else literal; a pattern without wildcards matches the exact path; a named directory
  (`crates/kitty-core/` or `crates/kitty-core/**`) matches a pattern if the pattern matches the directory prefix.
  `review-plan.mjs areas` already matches `area_paths`; the plan reuses that matcher if it has the same semantics,
  else moves it into `phase-paths.mjs` and both use it.
- **Rationale**: no dependency (Node built-ins only, hygiene gate runs without install).
- **Alternatives**: `node:path` `matchesGlob` (experimental in Node 22, behaviour differs across minor versions).

## R3. Phase path extraction (FR-003)

- **Decision**: parse `tasks.md` the way `story_phase_table` in `.specify/extensions/story/scripts/common.sh` does:
  a phase starts at `## Phase N:` and ends at the next `## `; task lines match `- [ ] T<id>` / `- [x] T<id>`.
  Tokens: every backticked span; and words after ` in ` / ` at ` outside backticks. A token is a path when it has no
  spaces, no `://`, does not start with `/` or `~`, and either contains `/` or is in `root_files`. An unbackticked
  token must also start with a top-level directory of the repository (read from `git ls-tree --name-only HEAD`, so
  the result does not depend on untracked files) or be a root file. Trailing punctuation `,.;:)` is stripped. Paths
  under `specs/` and `ops/` are dropped.
- **Rationale**: matches how tasks are written by `/speckit-tasks` ("in `path`"); deterministic.
- **Alternatives**: a `Paths:` line per phase (needs a tasks template change and every author to keep it current).

## R4. Rules and refusals (FR-004, FR-006)

- **Decision**: validate the whole config first (readable JSON, `default` present and in `implementers`,
  `implementers` exactly the fixed set {implementer-ivan, rust-randy, lit-lilly, svelte-sven} or a subset that
  includes the default, each specialist in `implementers` and not the default, no duplicate profile, every pattern a
  non-empty string). Then match each path; a path that matches two configured specialists is a refusal (exit 1).
  Then the rule, then the agent-file check on the chosen profile. Exit codes: 0 routed, 1 refused / missing
  phase / missing feature / missing agent file / record disagreement, 2 usage.
- **Rationale**: the PR #47 re-check (#52 comment) showed the old script only failed in its test; refusing the whole
  config, not only the chosen profile, catches a bad entry before a phase uses it (US2 s2).
- **Alternatives**: warn and fall back to Ivan (silent fallback hides a misconfiguration; rejected by US5 s6).

## R5. Stack lenses and areas (FR-012, FR-013, SPEC-3-03)

- **Decision**: in `classes.json`: add lenses `lit` (Lit, Ocelle elements and tokens, no I/O, properties in, events
  out, a11y basics, visual baselines) and `svelte` (Svelte 5 runes, svelte-check, intent table, no I/O, client port);
  add `area_paths` entries `lit` → `packages/mission-ui/**`, `svelte` → `packages/mission-shell/**`; narrow
  `frontend` to `packages/**` minus those two (expressed as explicit patterns for the other packages plus
  `apps/storybook/**`, `eslint-rules/**`, lint configs) and keep it in `cross-runtime-contract.required_areas`;
  add `stack_lenses: { "rust-host": [...rust patterns], "lit": [...], "svelte": [...] }`. `review-plan.mjs phase N`
  returns the class's `review_lenses` + approved areas (as today) + every stack lens whose patterns match a phase
  path.
- **Rationale**: triage keeps suggesting a lens for mission-ui and mission-shell (now `lit`/`svelte`), plan squads get
  them through areas, and phase reviews get them by path whatever the routed profile (operator answer SPEC-2-05).
- **Alternatives**: keep `frontend` matching both packages and add stack lenses on top (doubles lenses, and the
  operator chose "replace" at the spec gate).

## R6. Re-rendering the Spec Kit extensions

- **Decision**: edits to `tooling/speckit/extensions/{story,triage}/**` bump the extension's version in its
  `extension.yml` and are re-rendered with `bash tooling/speckit/install.sh`; `sync-check` proves the copies match.
  `install.sh` needs `uvx` and access to github.com. If a session cannot reach them, the implementer stops and
  reports it (no hand-edited render; `sync-check` check 3 would catch a body mismatch, but a hand render is still a
  generated copy edited by hand).
- **Rationale**: `sync-check.mjs` header, checks 2-5.
- **Alternatives**: hand-render (rejected above).

## R7. Shared contract markers (FR-008, FR-009)

- **Decision**: HTML comments `<!-- shared-contract:begin -->` and `<!-- shared-contract:end -->` around the
  `## Inputs`, `## Output`, `## Escalate` and `## Always` sections of `implementer-ivan.md` as they are today. A
  specialist adds `## Stack: <name>` after the intro paragraph and before the shared block; Ivan adds
  `## General notes` in the same place. sync-check check 10, for every file `.claude/agents/<p>.md` with `p` in
  `routing.json` `implementers`: exactly one begin and one end marker, block bytes equal to Ivan's; frontmatter keys
  equal to Ivan's (`name`, `description`, `tools`) and `tools` equal; top-level headings, with the one stack/notes
  heading removed, equal to Ivan's in order.
- **Rationale**: byte comparison of a marked block is exact and simple; markers are invisible when rendered.
- **Alternatives**: a separate include file (agent profiles have no include mechanism).

## R8. Landing record and phase ranges (FR-032, SPEC-3-01, SPEC-3-02)

- **Decision**: `tooling/speckit/bin/landing-record.mjs write <feature-dir>` runs after the landing fold and the last
  merge of `main`. For phases 1..k with `base.sha` B1..Bk (after the fold, as remapped), phase i's commits are the
  first-parent non-merge commits in `(Bi, B(i+1)]` for i < k (this includes B(i+1), the last commit of phase i:
  SPEC-3-01), and `(Bk, S]` for the last phase, where S is `reviews/landing/start.sha` written when `/ocelle-land`
  starts on a mission or op PR (SPEC-3-02). Commits in `(S, HEAD]` go to a `landing` bucket. `squash <feature-dir>
  <sha>` records the squash-merge SHA after the operator merged; `/ocelle-land` step 5 commits it on a short branch
  and opens a PR that the operator merges (agents never push to `main`).
- **Rationale**: base.sh records HEAD at phase start, which is the last commit of the previous phase; the half-open
  interval with the next base included assigns every commit exactly once.
- **Alternatives**: computing ranges in the scorecard (impossible after a squash merge, SPEC-2-01).

## R9. Remote signals (FR-018, FR-030)

- **Decision**: `profile-scorecard.mjs refresh` reads, per landed feature with a recorded PR number, the check runs of
  every head commit in the landing record through `gh api repos/{owner}/{repo}/commits/{sha}/check-runs?per_page=100&page=N`
  (paged explicitly), and writes `docs/governance/remote-signals.json`: per head SHA `{ "read": true, "reruns": n,
  "flaky": n }` or `{ "read": false }`. A rerun is a check name seen more than once on one SHA; a flaky test is a check
  name that failed then passed on the same SHA. Sorted keys, no timestamps. The PR number comes from the landing
  record (`/ocelle-land` knows it).
- **Rationale**: read-only REST through `gh api` is the only GitHub access allowed in sessions; committed snapshot
  keeps generation offline.
- **Alternatives**: Actions run attempts API (`run_attempt`) is per workflow run, not per check; kept as a later
  refinement.

## R10. Finding categories (FR-017)

- **Decision**: `classes.json` `finding_categories`: `test-quality`, `red-first`, `contract-fidelity`,
  `boundary-io`, `security`, `a11y`, `visual`, `docs-hygiene`, `scope`, `other`. The review procedure's findings
  table gains a `Category` column after `Severity`. The scorecard parser reads the column by header name; reviews
  without it count as `uncategorized`; unknown values count as `uncategorized` and are listed. `verdict.sh` keeps
  counting blocking rows by the existing regex (the column is added after Severity, so its regex still matches).
- **Rationale**: spec assumption; minimal change to verdict parsing.
- **Alternatives**: free-text categories (no recurrence detection).

## R11. Amendment windows (FR-022, FR-026)

- **Decision**: a profile's amendments are the commits on the checked-out history that changed the bytes of its stack
  section (Ivan: general notes section), found with `git log --format=%H -- .claude/agents/<p>.md` and comparing the
  section text before and after each commit. A phase belongs to the window of the latest amendment whose commit is an
  ancestor of the phase's feature's squash-merge SHA (from the landing record); phases of features not yet landed
  belong to the current window. Candidates count only phases in the current window.
- **Rationale**: uses only committed history of the checked-out commit (FR-030).
- **Alternatives**: a manual amendment log (could drift).

## R12. Guard rails test (FR-024)

- **Decision**: `guard-rails.test.mjs` reads `review-plan.mjs`, `route-implementer.mjs`, `sync-check.mjs`,
  `record-gate.sh`, `scope-check.sh`, every script under `tooling/speckit/extensions/*/scripts/` and
  `.github/workflows/*.yml`, and fails if any mentions `profile-scorecard`, `remote-signals` or
  `docs/governance/`. A plant variant (a temp copy with one such mention) proves the test fails.
- **Rationale**: a textual check is enough because these files have no dynamic imports of other paths.
- **Alternatives**: runtime tracing (heavy, platform-specific).
