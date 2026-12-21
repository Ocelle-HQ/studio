# Spec: Dependabot npm ignores so the npm group PR can go green

**Op**: `ops/001-dependabot-ignores` | **Triage**: `triage/002-dependabot-ignores-op.md` | **Issues**: #56, #59
**Status**: started

## Intent

Dependabot's weekly npm group pull request (#56) is red by construction for two of its twelve updates:
`postcss-lit` 1.4.2 pulls in `@babel/parser` 8.x, which breaks the stylelint gate, and every `@playwright/test`
bump breaks the `playwright-tag` hygiene rule because Dependabot cannot move the image in `scripts/visual.sh`.
Separately, `@types/node` majors (#59) declare APIs the Node 22.22.2 runtime lacks. This op teaches Dependabot to
skip exactly those updates, guards the Playwright ignore, and documents each ignore and how to lift it.

## User Story 1: The maintainer gets npm update pull requests that can pass CI (Priority: P1)

As the maintainer, I want Dependabot to stop proposing npm updates that cannot pass CI or that do not match the Node
runtime, so the grouped npm pull request carries only updates that can go green, and I know how and when to bump the
ignored packages myself.

**Independent test**: parse `.github/dependabot.yml` and run the hygiene gate against fixtures with and without the
Playwright ignore.

### Acceptance scenarios

1. **Given** the npm entry of `.github/dependabot.yml`, **When** it is parsed, **Then** its `ignore` list holds `lit`,
   `@types/node` for `version-update:semver-major` only, `postcss-lit` for version `1.4.2` only, and
   `@playwright/test` unrestricted.
2. **Given** a repository whose root `package.json` pins `@playwright/test` (so the `playwright-tag` rule applies),
   **When** the npm entry's `ignore` list lacks `@playwright/test` or narrows it by `versions` or `update-types`, or
   the npm entry or the file is missing, **Then** the hygiene gate reports `dependabot-playwright-ignore` on
   `.github/dependabot.yml` and fails.
3. **Given** the same repository with the unrestricted `@playwright/test` ignore, **When** the hygiene gate runs,
   **Then** it reports no `dependabot-playwright-ignore` finding.
4. **Given** the change, **When** the cooldowns, `versioning-strategy`, `minimumReleaseAge` and the pinned versions
   of `@playwright/test`, `@types/node`, `postcss-lit` and the Playwright image are read, **Then** they are unchanged.
5. **Given** `docs/ci.md`, **When** the maintainer reads the supply-chain Dependabot text, **Then** it gives, for
   `lit`, `@types/node` majors, `postcss-lit` 1.4.2 and `@playwright/test`, why each is ignored and when the ignore
   can be lifted, and the manual Playwright bump procedure.

## Requirements

- **FR-001**: The npm entry ignores `@types/node` with `update-types: ['version-update:semver-major']`; its comment
  names the Node 22.22.2 runtime and #59. Lift condition: the runtime (`engines.node`) moves to a newer major.
- **FR-002**: The npm entry ignores `postcss-lit` with `versions: ['1.4.2']` only; its comment gives the repro
  (`@babel/parser` `^8.0.7` resolves to 8.1.5; the stylelint gate fails with `Unexpected token '>' (218:47)`) and
  says upstream has no issue for it. Later `postcss-lit` releases are proposed again. No ignore or override of
  `@babel/parser` is added.
- **FR-003**: The npm entry ignores `@playwright/test` with no `versions` or `update-types`.
- **FR-004**: A hygiene rule `dependabot-playwright-ignore` (`checkDependabotPlaywrightIgnore` in
  `scripts/hygiene/rules.mjs`) runs whenever the `playwright-tag` rule runs (root `package.json` declares
  `@playwright/test`) and reports a finding on `.github/dependabot.yml` unless its npm entry ignores
  `@playwright/test` unrestricted. `checkPlaywrightTag` is not changed.
- **FR-005**: `docs/ci.md` documents each ignore (rationale and lift condition) and the manual Playwright bump: one
  pull request that moves `package.json`, `pnpm-lock.yaml`, and the `scripts/visual.sh` image tag and digest
  together, with the npm version and the image each at least 14 days old. `docs/hygiene.md` or the README's gate
  table names the new rule wherever the configuration rules are listed.
- **FR-006**: Exact pins, `minimumReleaseAge: 20160`, every `cooldown.default-days: 14` and
  `versioning-strategy: increase` stay unchanged. No dependency version, lockfile entry or image changes.
- **FR-007**: #56 is not edited, commented on or closed. Every commit is signed off.

## Out of scope

#57, #58, #46; any change to `checkPlaywrightTag`; a Playwright bump; an ignore or override of `@babel/parser` 8.x;
a gate-proof plant for the new rule (the `playwright-tag` rule it pairs with has none; its unit and fixture tests
prove it).

## Success criteria

- **SC-001**: The tests in `scripts/hygiene/dependabot-ignores.test.mjs` fail on the red commit and pass on the green
  commit, with `pnpm hygiene` and `pnpm test:scripts` green.
- **SC-002**: After Dependabot rebases or recreates #56 (outside this op), its group no longer contains `postcss-lit`
  1.4.2 or `@playwright/test`.
