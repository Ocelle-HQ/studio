# Tasks: Dependabot npm ignores so the npm group PR can go green

**Input**: `ops/001-dependabot-ignores/` (`op.md`, `spec.md`, `plan.md`)

**Tests**: required (Principle VIII). T001 and T002 are the red commit; T003 onwards is the green commit. No Rust in
this phase, so no `tdd-exempt.md`.

## Format: `[ID] [P?] [Story] Description`

Each task lists its prerequisites and the exact repository paths it adds or modifies.

## Phase 1: Dependabot npm ignores so the npm group PR can go green

**Goal**: the npm entry of `.github/dependabot.yml` ignores `@types/node` majors, `postcss-lit` 1.4.2 and
`@playwright/test`; a hygiene rule guards the Playwright ignore; `docs/ci.md` documents all of it.

### Tests (red, committed on their own)

- [ ] T001 [US1] Write `scripts/hygiene/dependabot-ignores.test.mjs` with the four groups of `plan.md` "Test
  approach": unit tests for `checkDependabotPlaywrightIgnore` (positive control plus one negative per finding), the
  end-to-end fixture run of `scripts/check-hygiene.mjs --root <tmp>` asserting on the rule name, the exact ignore list
  of the real `.github/dependabot.yml`, and the unchanged-policy regression guards. Confirm groups 1 to 3 fail and
  group 4 passes. Prerequisites: none. Adds: `scripts/hygiene/dependabot-ignores.test.mjs`.
- [ ] T002 [US1] Register the new file in `scripts/hygiene/index.js` (`void import('./dependabot-ignores.test.mjs');`)
  so `pnpm test:scripts` runs it. Commit T001 and T002 together, signed off: `test(hygiene): red tests for the
  Dependabot npm ignores (#56, #59)`. Prerequisites: T001. Modifies: `scripts/hygiene/index.js`.

### Implementation (green)

- [ ] T003 [US1] Add `export function checkDependabotPlaywrightIgnore(doc)` to `scripts/hygiene/rules.mjs` (rule
  `dependabot-playwright-ignore`, file `.github/dependabot.yml`, behaviour per `plan.md`). Do not change
  `checkPlaywrightTag`. Prerequisites: T002. Modifies: `scripts/hygiene/rules.mjs`.
- [ ] T004 [US1] Wire the rule in `configFindings` of `scripts/check-hygiene.mjs`: import it, and inside the existing
  `if (pw)` block call it on `parseYaml` of `.github/dependabot.yml` (`null` if the file is missing), with a comment
  that the guard goes with `playwright-tag`. Prerequisites: T003. Modifies: `scripts/check-hygiene.mjs`.
- [ ] T005 [US1] Add the three `ignore` entries and their comments to the npm entry of `.github/dependabot.yml`
  (`@types/node` `update-types: ['version-update:semver-major']`; `postcss-lit` `versions: ['1.4.2']`;
  `@playwright/test` unrestricted), and mention them in the header comment. Leave cooldowns,
  `versioning-strategy`, groups, schedules and the cargo and github-actions entries unchanged.
  Prerequisites: T002. Modifies: `.github/dependabot.yml`.
- [ ] T006 [P] [US1] Rewrite the Dependabot bullet of "Supply chain" in `docs/ci.md`: one item per ignore (`lit`,
  `@types/node` major, `postcss-lit` 1.4.2, `@playwright/test`) with rationale and lift condition, and the manual
  Playwright bump procedure (one PR moving `package.json`, `pnpm-lock.yaml`, and the `scripts/visual.sh` image tag
  and digest together; npm version and image each at least 14 days old). Name the new rule in `docs/hygiene.md`
  where the configuration rules are referenced, and in the `Gate: hygiene` row of the gate table in `README.md`.
  Prerequisites: T005. Modifies: `docs/ci.md`, `docs/hygiene.md`, `README.md`.
- [ ] T007 [US1] Run `node --test scripts/hygiene`, `pnpm hygiene` and `pnpm test:scripts`; all pass, and every test in
  `scripts/hygiene/dependabot-ignores.test.mjs` passes. Check that `package.json`, `pnpm-lock.yaml`,
  `pnpm-workspace.yaml` and `scripts/visual.sh` are unchanged (`git diff --stat` against the red commit). Commit
  T003 to T006, signed off: `build(deps): ignore @types/node majors, postcss-lit 1.4.2 and @playwright/test in
  Dependabot (#56, #59)`. Do not push; do not touch #56. Prerequisites: T003, T004, T005, T006. Modifies: none
  beyond the files above.

**Checkpoint**: acceptance checks 1 to 5 of `op.md` hold on the green commit; reviewer-renata reviews with the
`security` and `docs-hygiene` lenses.
