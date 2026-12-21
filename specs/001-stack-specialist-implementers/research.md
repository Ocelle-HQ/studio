# Research: Stack-specialist implementer profiles

Each entry: decision, rationale, alternatives considered. Repository facts are cited with their path.

## R1. Where the routing data lives

- **Decision**: a new `tooling/speckit/governance/routing.json` with `default`, `implementers` and `specialists`
  (`[{ "profile", "patterns" }]`). Only `rust-randy` is configured in this mission (F-2, decided). The known root
  files live in a separate `tooling/speckit/governance/root-files.json` (`{ "root_files": [...] }`), read only
  through `bin/lib/phase-paths.mjs` by both the router and `review-plan.mjs` (PLAN-CORRECTNESS-1-006, option a).
- **Rationale**: FR-001/FR-013 keep routing entries apart from lens patterns. `governance/` is already the home of
  data that scripts read (`bounds.json`, `classes.json`) and is covered by the `security` area (`tooling/speckit/**`).
  A phase naming only `Cargo.toml` must be seen as a phase path by `review-plan.mjs` too, so it gets `rust-host`
  (US4 s1); a neutral file gives both readers the root files without `review-plan.mjs` reading `routing.json` and
  without the router parsing `classes.json`.
- **Alternatives**: keys in `classes.json` (couples routing and lenses); constants in the script (an edit to routing
  would be a code change and the refusal tests could not point at a fixture config); `root_files` in `classes.json`
  (the router would parse class data, against Complexity Tracking); `review-plan.mjs` reading only `root_files`
  from `routing.json` (option b of the fork, not chosen).

## R2. Pattern matching

- **Decision**: a small glob matcher in `phase-paths.mjs`: `**` matches any number of segments, `*` any characters
  within a segment, everything else literal; a pattern without wildcards matches the exact path; a named directory
  (`crates/kitty-core/` or `crates/kitty-core/**`) matches a pattern if the pattern matches the directory prefix. A
  pattern starting with `!` is an exclusion: a path matches a pattern list when it matches at least one positive
  pattern and no exclusion (PLAN-FRESH-1-009, option a). `review-plan.mjs` (`areas`, `phase N`) and the router both
  use this matcher; `suggestAreas` moves onto it.
- **Rationale**: no dependency (Node built-ins only, hygiene gate runs without install). Exclusions let `frontend`
  keep `packages/**` minus the two specialist packages, so a package added later still suggests `frontend`
  (FR-012).
- **Alternatives**: `node:path` `matchesGlob` (experimental in Node 22, behaviour differs across minor versions);
  enumerating the other packages (a new package would match no area unless someone remembers to add it).

## R3. Phase path extraction (FR-003)

- **Decision**: parse `tasks.md` the way `story_phase_table` in `.specify/extensions/story/scripts/common.sh` does:
  a phase starts at `## Phase N:` and ends at the next `## `; task lines match `- [ ] T<id>` / `- [x] T<id>`.
  Tokens: every backticked span; and words after ` in ` / ` at ` outside backticks. Trailing punctuation `,.;:)` is
  stripped. A token is a path when it has no spaces, no `://`, does not start with `/` or `~`, and either contains
  `/` or is in `root-files.json` `root_files`. An unbackticked token must also start with a top-level directory of
  the repository (read from `git ls-tree --name-only HEAD`, so the result does not depend on untracked files) or be
  a root file. Each path token is then normalised (`path.posix.normalize`, trailing `/` kept for directories); a token
  with a `..` segment, or one whose normalised form differs from it (for example `./x`, `a//b`), is a refusal: exit
  1 naming the token (PLAN-SECURITY-1-006). Paths under `specs/` and `ops/` are dropped after that check.
  `root-files.json` must exist, parse, hold an array of strings in `root_files` and include the five FR-003 names;
  otherwise the router and `review-plan.mjs` exit 1 naming the problem (PLAN-FRESH-1-010).
- **Rationale**: matches how tasks are written by `/speckit-tasks` ("in `path`"); deterministic; refusing unsafe
  tokens stops `specs/../tooling/x` from being dropped as a feature record and `crates/../docs/x.md` from matching
  `crates/**`.
- **Alternatives**: a `Paths:` line per phase (needs a tasks template change and every author to keep it current);
  silently normalising (hides a malformed task line).

## R4. Rules and refusals (FR-004, FR-006)

- **Decision**: validate the whole config first (`contracts/routing-config.md` rules 1-7: readable JSON; `default`
  present, `implementer-ivan` and in `implementers`; `implementers` an array, subset of the fixed set
  {implementer-ivan, rust-randy, lit-lilly, svelte-sven} without duplicates; `specialists` an array; each specialist
  in `implementers`, not the default, once; every pattern a non-empty string without `..` or a leading `/`). Then
  match each path; a path that matches two configured specialists is a refusal (exit 1). Then the rule, then the
  agent-file check on the chosen profile, then the routing-record check (a `route.json` that is unreadable, names a
  profile outside the implementer set, or names a different profile is a refusal). Exit codes: 0 routed, 1 refused /
  missing phase / missing feature / missing agent file / record disagreement / unsafe token, 2 usage. Each rule has a
  refusal fixture (PLAN-FRESH-1-010).
- **Rationale**: the PR #47 re-check (#52 comment) showed the old script only failed in its test; refusing the whole
  config, not only the chosen profile, catches a bad entry before a phase uses it (US2 s2).
- **Alternatives**: warn and fall back to Ivan (silent fallback hides a misconfiguration; rejected by US5 s6).

## R5. Stack lenses and areas (FR-012, FR-013, SPEC-3-03)

- **Decision**: in `classes.json`:
  - add lenses `lit` and `svelte`. Each lens text is `frontend`'s full text (intents out through `studio-*` events,
    Ocelle elements and tokens, no hand-rolled primitives, and the rest) followed by its stack additions: `lit` adds
    Lit, no I/O in screens, properties in and events out, accessibility basics, visual baselines; `svelte` adds
    Svelte 5 runes, svelte-check, the intent table, no I/O, the client port (PLAN-CORRECTNESS-1-011). A test checks
    that each new text contains every clause of `frontend`'s text.
  - `area_paths`: add `lit` → `packages/mission-ui/**` and `svelte` → `packages/mission-shell/**`; `frontend`
    becomes `packages/**`, `!packages/mission-ui/**`, `!packages/mission-shell/**`, `apps/storybook/**`,
    `eslint-rules/**`, `stylelint.config.mjs`, `eslint*.mjs` (R2 exclusions, PLAN-FRESH-1-009). `lit` and `svelte` are thereby triage
    areas, and plan squads get them as lenses through the existing area-to-lens mechanism of `plan()`.
  - `stack_lenses: ["rust-host", "lit", "svelte"]`: lens names only; their patterns are the lens's `area_paths`
    entry, so there is one copy (PLAN-FRESH-1-014). A test checks that each name has an `area_paths` entry.
  - `cross-runtime-contract.required_areas` becomes `["contract", "rust-host", ["frontend", "lit", "svelte"]]`: a
    nested array is an any-of group, satisfied when the feature's areas hold any one member. `plan()` adds to the
    lenses only the members the feature's areas hold; when none is held the group is reported as missing (as today
    for a missing area) and no member is added (PLAN-CORRECTNESS-1-007, option b, any-of variant). The
    replace-with-both variant was not taken: it would give a mission-ui-only phase the `svelte` lens, the same
    defect US4 s2 forbids for `frontend`.
- `review-plan.mjs phase N` works on the phase's path set P, the union of the phase's tasks paths and
  `git diff --name-only <base.sha>..HEAD` (PLAN-SECURITY-1-002, option a; `base.sha` of phase N, HEAD the commit
  under review), with paths under `specs/` and `ops/` dropped from the diff half as R3 drops them from the tasks
  paths (PLAN-FRESH-3-002, option a): every phase commits its ticked `tasks.md` and, from round 2 on, its review
  records, so otherwise an area such as `docs-hygiene` (`**/*.md`) would match every phase. The drop applies to
  stack lenses and approved-area matching alike. It returns the class's `review_lenses` (always) + each of the feature's approved areas (including
  the class's required areas, with the any-of rule) that has no `area_paths` entry or whose `area_paths` match a
  path of P + every stack lens whose `area_paths` match a path of P. An approved area whose `area_paths` match no
  path of P is dropped for that phase (PLAN-FRESH-2-007, option b), so a feature with areas `[frontend, lit]` gives a
  mission-ui-only phase `lit` and not `frontend` (US4 s2, s9; `review-plan.test.mjs` case). The drop applies only to
  `phase N`; `plan()` (squad lenses, `current`) still lists every approved area. Routing stays on the tasks paths.
  When `base.sha` is missing, `phase N` exits 1.
- The review procedure (`speckit.story.review.md`) always runs `review-plan.mjs phase N` and applies its lenses; a
  passed `lenses=` only adds lenses, never replaces them. `/ocelle-run` § 4.2 and `/ocelle-land`'s review rounds of
  phase fixes pass no `lenses=` (PLAN-FRESH-2-003), so a Rust phase of a class with empty `review_lenses` still gets
  `rust-host` (FR-013, US4 s10).
- **Rationale**: triage suggests `lit`/`svelte` for mission-ui and mission-shell, plan squads get them through areas,
  and phase reviews get them by path and by actual change, whatever the routed profile (operator answer SPEC-2-05).
- **Alternatives**: keep `frontend` matching both packages and add stack lenses on top (doubles lenses, and the
  operator chose "replace" at the spec gate); a separate `stack_lenses` pattern copy (drifts silently); stack lenses
  from tasks paths only (a phase whose diff strays onto a stack gets no stack checklist).

## R6. Re-rendering the Spec Kit extensions

- **Decision**: edits to `tooling/speckit/extensions/{story,squad,triage}/**` bump the extension's version in its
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
  `## General notes` in the same place. sync-check check 10 iterates the fixed implementer set {implementer-ivan,
  rust-randy, lit-lilly, svelte-sven} united with `routing.json` `implementers`, and for every `p` whose
  `.claude/agents/<p>.md` exists checks: exactly one begin and one end marker, block bytes equal to Ivan's;
  frontmatter keys equal to Ivan's (`name`, `description`, `tools`) and `tools` equal; top-level headings, with the
  one stack/notes heading removed, equal to Ivan's in order. It also fails when a specialist's agent file exists but
  `routing.json` lacks its `implementers` or `specialists` entry, or an entry exists without the file
  (PLAN-CORRECTNESS-1-012). Check 9 accepts implementer names; under FR-015 the flow skills name only landed
  profiles, so check 9 never meets a missing specialist file (PLAN-CORRECTNESS-1-005, option a).
- **Rationale**: byte comparison of a marked block is exact and simple; markers are invisible when rendered;
  iterating the fixed set catches a profile committed without its routing entry (US3 s4).
- **Alternatives**: a separate include file (agent profiles have no include mechanism).

## R8. Landing record and phase ranges (FR-032, SPEC-3-01, SPEC-3-02)

- **Decision**: `tooling/speckit/bin/landing-record.mjs start <feature-dir>` writes `reviews/landing/start.sha` (HEAD)
  when `/ocelle-land` starts on a mission or op PR; `/ocelle-land` commits it. `write <feature-dir> --pr <n>` runs
  after the landing fold and the last merge of `main`. For phases 1..k with `base.sha` B1..Bk (after the fold, as
  remapped), phase i's commits are the first-parent non-merge commits in `(Bi, B(i+1)]` for i < k (this includes
  B(i+1), the last commit of phase i: SPEC-3-01), and `(Bk, S]` for the last phase, where S is start.sha (as
  remapped; SPEC-3-02). First-parent non-merge commits in `(S, HEAD]` go to the `landing` bucket. Merge commits and
  commits reached only through a merge are in no bucket (PLAN-CORRECTNESS-1-013).
- `fold-history.sh` adds start.sha to its keep set (when the feature has `reviews/landing/start.sha`), remaps it in
  the remap commit like `base.sha`, and allows `reviews/landing/start.sha` in its outside-the-evidence check;
  `fold-history.test.mjs` folds a fixture branch with landing commits and checks that start.sha names a kept commit
  and that `write` succeeds after the fold (PLAN-CORRECTNESS-1-001). Without this, the landing fold folds S away and
  `write` refuses ("start.sha not an ancestor of HEAD").
- `squash <feature-dir> <sha> <head>` records the squash-merge SHA and the pull request's merged head SHA (the
  final candidate on which `/ocelle-land` § 4.1 waited for CI) after the operator merged. It refuses a SHA that is not
  `^[0-9a-f]{40}$`, not a commit, not an ancestor of the fetched `origin/main`, or with other than one parent
  (PLAN-SECURITY-1-005), and a `<head>` that is not `^[0-9a-f]{40}$` or not a commit, or for which
  `git merge-tree --write-tree <sha>^ <head>` reports a conflict or writes a tree other than `<sha>`'s tree
  (PLAN-FRESH-2-006; PLAN-FRESH-3-001, option a). GitHub's squash commit is the PR head merged onto the `main` of
  merge time (`<sha>^`), not the head's own tree: when another feature landed after the branch's last merge of
  `main`, the head's tree differs from the squash tree while the merge of the head onto `<sha>^` equals it, so plain
  tree equality would refuse a correct head and leave `squash` unrecorded. `/ocelle-land` § 5 makes the same
  check. When it fails, `/ocelle-land` stops and reports it to the operator; it records neither SHA. `/ocelle-land` cuts a short branch from the fetched `origin/main` (that commit is
  `<base>`), sets `SPECIFY_FEATURE_DIRECTORY` to the landed feature, and runs `record-gate.sh squash-record approve`
  only after the operator answered; the gate row in the landed feature's `approvals.md` is the branch's first commit
  (gate rows rule, spec § Words: the landed feature's own branch is already merged). It then runs `squash` and commits
  the landing record. `scope-check.sh squash <base>` resolves the feature as `record-gate.sh` does
  (`SPECIFY_FEATURE_DIRECTORY`, else `.specify/feature.json`) and allows exactly `<feature>/reviews/landing.json` and
  `<feature>/approvals.md`, and nothing of any other feature. `/ocelle-land` opens a PR that the operator merges
  (agents never push to `main`; option b, no triage record).
- **Rationale**: base.sh records HEAD at phase start, which is the last commit of the previous phase; the half-open
  interval with the next base included assigns every first-parent non-merge commit exactly once.
- **Alternatives**: computing ranges in the scorecard (impossible after a squash merge, SPEC-2-01); resolving S
  through `history-map.txt` (S's group folds into a kept commit that already holds landing commits, so the boundary
  is lost).

## R9. Remote signals (FR-018, FR-030)

- **Decision**: `profile-scorecard.mjs refresh` reads, per landed feature with a recorded PR number, the check runs of
  every head SHA of the feature: every recorded commit in its landing record, the merged head SHA (`head`) of its
  landing record, plus every old SHA on the left of its `reviews/history-map.txt` that maps (directly or through
  later folds) to a recorded commit, because pushed heads that carried CI were pre-fold SHAs
  (PLAN-CORRECTNESS-1-003). The merged head is always after `write` (at least the landing-record commit follows it),
  so without it the reruns and flaky checks of the final candidate would be dropped (PLAN-FRESH-2-006); its events,
  and those of landing-bucket commits, count in the feature's row of the "unattributed" signal rows (FR-029). Each call is
  `gh api --method GET repos/<slug>/commits/<sha>/check-runs?filter=all&per_page=100&page=<N>` through `execFile`
  with an argument array: `filter=all` so every run of a check name is listed, not only the latest
  (PLAN-CORRECTNESS-1-002); paging in the query string only, never as `-f`/`-F` fields; `<slug>` from
  `classes.json` `scorecard.repository`, never from the working directory's remote or `GH_REPO`; every SHA checked
  against `^[0-9a-f]{40}$` before use (PLAN-SECURITY-1-004). It writes `docs/governance/remote-signals.json`: per
  queried SHA `{ "read": true, "reruns": n, "flaky": n }` or `{ "read": false }`. A rerun is a check name seen more
  than once on one SHA; a flaky test is a check name that failed then passed on the same SHA. Attribution maps a
  queried pre-fold SHA through the history map to its recorded commit and phase. Sorted keys, no timestamps. The PR
  number comes from the landing record. The orchestrator commits the snapshot and the regenerated scorecard only
  after an explicit operator gate (PLAN-SECURITY-1-005, option b). The scorecard branch carries its own gate row
  (PLAN-FRESH-2-002, option a): `/ocelle-run` cuts a short branch from the fetched `origin/main` (that commit is
  `<base>`), runs `record-gate.sh --approvals docs/governance/scorecard-approvals.md scorecard approve` as the
  branch's first commit (the file is created with the usual header on first use), then runs refresh and generate
  and commits the two files. No feature's `approvals.md` gets the row: a row on a running feature's branch counts as
  code for review freshness (`story_same_code` in the story `common.sh` excludes only `<feature>/reviews` and the
  knowledge runs dir), so it would stale that feature's last approval and make `units.sh --require-all` fail, and it
  would tie the scorecard to an unrelated feature. `record-gate.sh --approvals <file>` accepts only a path matching
  `^docs/governance/[a-z0-9]+(-[a-z0-9]+)*-approvals\.md$` and then skips the current-feature lookup; without the
  option it behaves as today. `scope-check.sh scorecard <base>` allows exactly
  `docs/governance/profile-scorecard.md`, `docs/governance/remote-signals.json` and
  `docs/governance/scorecard-approvals.md`; any feature's `approvals.md` is outside. The row's operator id is
  allowed by triage 011, which also covers `docs/governance/*-approvals.md` (Q-R2-1, option a): a scorecard
  branch's `npm run hygiene` must pass in full, and a `private-repo-ref` finding on that file means triage 011 is not
  yet on `main` (plan § Known dependency).
- **Rationale**: read-only REST through `gh api` is the only GitHub access allowed in sessions; `gh api` switches to
  POST when fields are added, so the method is pinned; committed snapshot keeps generation offline.
- **Alternatives**: Actions run attempts API (`run_attempt`) is per workflow run, not per check; kept as a later
  refinement.

## R10. Finding categories and lenses (FR-017)

- **Decision**: `classes.json` `finding_categories`: `test-quality`, `red-first`, `contract-fidelity`,
  `boundary-io`, `security`, `a11y`, `visual`, `docs-hygiene`, `scope`, `other`. The review procedure's findings
  table gains `Category` and `Lens` columns after `Severity`: `| ID | Severity | Category | Lens | Where | Finding |
  Required change |`; `Lens` is one of the round's `lenses` frontmatter values (PLAN-CORRECTNESS-1-004, option a).
  The scorecard parser reads the columns by header name; reviews without `Category` count as `uncategorized`,
  reviews without `Lens` count lens `unattributed`; unknown category values count as `uncategorized` and are listed.
  `verdict.sh` keeps counting blocking rows by the existing regex (the columns are added after Severity, so its regex
  still matches).
- **Rationale**: spec assumption; minimal change to verdict parsing; "Findings by lens and category" (FR-016, FR-022)
  needs a lens per finding, and the round records lenses only per round.
- **Alternatives**: free-text categories (no recurrence detection); dropping per-lens attribution (option b, not
  chosen).

## R11. Amendment windows (FR-022, FR-026)

- **Decision**: a profile's amendments are the commits on the checked-out history that changed the bytes of its stack
  section (Ivan: general notes section), found with `git log --format=%H -- .claude/agents/<p>.md` and comparing the
  section text before and after each commit. FR-030 allows this history read (PLAN-CORRECTNESS-1-009, option a).
  Each window is identified by its section hash: `sha256` of the section's bytes (from its heading line up to the
  line before the next top-level `## ` heading or the shared-contract begin marker), computed by one shared module,
  `bin/lib/profile-section.mjs`, used by the router and the scorecard. A profile without the section (Ivan before
  phase 3 adds General notes) has hash `null`, the window before the section's first commit. A phase belongs to the
  window whose section hash equals `profile_section` in its routing record (`route.json`, written at routing time,
  R13); when several windows share that hash (a section reverted to earlier text), the latest of them. A recorded hash
  that matches no window of the checked-out history (a section text that never reached `main`, for example changed
  twice inside one feature) puts the phase in a row "window unknown", listed by feature and phase and counted toward
  no candidate. Phases without a routing record are unattributed anyway (FR-021). Candidates count only phases in
  the current window (PLAN-FRESH-2-004).
- **Rationale**: uses only committed history of the checked-out commit (FR-030). `/ocelle-run` never merges `main`
  during a run, so a phase is implemented with the profile text of its branch, not of `main` at squash time; an
  amendment landing on `main` between a feature's fork and its squash would otherwise put that feature's phases in
  the post-amendment window (US8 s5, s7, s8). A hash of the section, rather than a blob id or a fork point, still
  matches after a squash merge, and it covers an amendment made inside a feature (this mission adds `rust-randy` in
  phase 4).
- **Alternatives**: a manual amendment log (could drift; option b of the fork, not chosen); windows by ancestry of
  the squash-merge SHA (misplaces phases built before an amendment that landed between fork and squash); a recorded
  fork point (an amendment made inside a feature reaches `main` only as the squash commit); the git blob id of the
  whole profile file (a blob from the feature branch need not exist on `main`'s history, and a shared-contract
  change would open a window).

## R12. Guard rails test (FR-024)

- **Decision**: `guard-rails.test.mjs` reads `review-plan.mjs`, `route-implementer.mjs`, `sync-check.mjs`,
  `record-gate.sh`, `scope-check.sh`, `guard-commit.sh`, `scripts/check-hygiene.mjs`, `scripts/hygiene/**`, every
  script under `tooling/speckit/extensions/*/scripts/` and its installed copy under `.specify/extensions/*/scripts/`,
  `.github/workflows/*.yml`, and the `package.json` scripts that a workflow runs (at least `hygiene` and
  `test:scripts`, followed through `npm run`/`pnpm` references). It fails if any of them runs or imports the
  scorecard script (names `profile-scorecard.mjs`) or reads or parses the scorecard or the snapshot (names
  `profile-scorecard.md` or `remote-signals.json`), with one exception: `scope-check.sh`'s `scorecard` role entry
  (the `[scorecard]=` element of its `allowed` array) may name `docs/governance/profile-scorecard.md` and
  `docs/governance/remote-signals.json`, because a scope pattern list names the files a scorecard branch may change
  and reads neither (FR-024, PLAN-FRESH-2-001). The test removes exactly that element before scanning
  `scope-check.sh`; any other mention in `scope-check.sh` fails. A reference to
  `tooling/speckit/test/profile-scorecard.test.mjs` in `test:scripts` is allowed: that test runs the script only on
  temporary fixture repositories (it sets the working directory to its fixture, never the repository root)
  (PLAN-CORRECTNESS-1-008, PLAN-FRESH-1-012). Plants
  (temporary copies) prove it fails: a mention in a workflow, `&& node tooling/speckit/bin/profile-scorecard.mjs
  check` appended to `package.json` `hygiene`, and a line `cat docs/governance/remote-signals.json` planted in a copy
  of `scope-check.sh`; a positive case proves that `scope-check.sh` with its `scorecard` role (as phase 7 writes it)
  passes.
- The test also checks that the hygiene content scan covers the scorecard and snapshot: `scanText` from
  `scripts/hygiene/rules.mjs` flags a planted sandbox path in scorecard text, and `scripts/check-hygiene.mjs` has no
  exclusion that matches `docs/governance/` (PLAN-SECURITY-1-003).
- **Rationale**: a textual check is enough because these files have no dynamic imports of other paths; the
  distinction between running the script and running its fixture tests is what FR-024 and FR-030 now state.
- **Alternatives**: runtime tracing (heavy, platform-specific); excluding the scorecard from hygiene (breaks
  constitution VII).

## R13. Routing record custody (FR-027)

- **Decision**: at "implement phase N", `/ocelle-run` runs `route-implementer.mjs N --record` and commits
  `reviews/phase-N/route.json` alone (`chore(phase-N): routing record`, signed off) before delegating. `scope-check.sh`
  adds `*/reviews/phase-*/route.json` to `anchors` (denied to the review role) and to the implement role's denied
  list, so a delegated implementer or reviewer cannot rewrite it (PLAN-SECURITY-1-001, option a). `scope-check.sh`
  also denies `*/reviews/landing.json` to the implement role (PLAN-SECURITY-1-004). At "fix phase N" `/ocelle-run`,
  and for a landing fix of a recorded phase `/ocelle-land`, take the profile from `route.json` and never re-run the
  router (PLAN-FRESH-1-011); a phase without a record (a contributor PR) is routed as today.
- The routing line and record carry `profile_section`: the hash of the routed profile's stack section (Ivan: general
  notes section) in `.claude/agents/<profile>.md` as committed at HEAD (`git show HEAD:<path>`), or `null` when the
  profile has none (R11). Record mode refuses (exit 1) when the agent file's working-tree copy differs from HEAD, so
  the hash names the text the implementer reads. The disagreement check compares `profile` only (PLAN-FRESH-2-004).
- One script commits the record in both flows: a new story extension script `route.sh <N>` runs
  `route-implementer.mjs N --record`, commits `reviews/phase-N/route.json` alone (`chore(phase-N): routing record`,
  `git commit -s`) when the record was newly written, and prints the routing line; a non-zero exit of the router is
  its own. `/ocelle-run` § 4.1 calls it after `base.sh`. The workflow engine's `studio-story` workflow gains a
  shell step `route` (`.specify/extensions/story/scripts/route.sh {{ inputs.phase }}`, `output_format: json`) between
  `base` and `implement`; its `implement` and `fix` steps pass `profile={{ steps.route.output.data.profile }}` in
  their args (PLAN-FRESH-2-005, option a). The engine has no per-step agent selection, so `speckit.story.implement`
  and `speckit.story.fix` take an optional `profile=<p>`: when given, the command refuses unless it equals the
  `profile` of `reviews/phase-N/route.json`, then reads `.claude/agents/<p>.md` and follows its stack (or general
  notes) section together with the shared contract, which the command's own rules already state. The workflow
  version is bumped (1.0.0 to 1.1.0), re-rendered to `.specify/workflows/studio-story/workflow.yml` and its registry
  entry, and `studio-story-workflow.test.mjs` checks that the `route` step exists between `base` and `implement`,
  runs `route.sh`, and that `implement` and `fix` pass its profile.
- **Rationale (engine)**: the engine is documented as the same flow (`docs/development-workflow.md`); without a route
  step its phases would get no specialist and no routing record (FR-001, FR-027).
- **Rationale**: the record decides fix rounds and scorecard attribution (constitution IX), so only the orchestrator
  may write it; the router's own check refuses a record naming a non-implementer.
- **Alternatives**: verdict-time checks for record edits (option b); re-running the router at fix rounds (option c).
