# Spec: Align mission-shell's svelte peer pin with the workspace pin

**Op**: [op.md](op.md) (triage 033, #203) | **Class**: bug-fix | **Semver**: patch | **Areas**: svelte, security

## Intent

The workspace resolves one svelte version. mission-shell's `peerDependencies.svelte` equals the root
`devDependencies.svelte` (5.60.2), `pnpm-lock.yaml` links `packages/mission-shell` to that version and holds no
other svelte package entry, and mission-shell's browser `unit` project starts without the `Missing
"./internal/init-operations" specifier in "svelte" package` unhandled error. A later drift of the peer pin fails the
required `Gate: mission-shell` job.

## User Story 1: mission-shell runs on the svelte the compiler targets (Priority: P1)

As a maintainer, I want mission-shell's svelte pin to follow the workspace pin, and CI to fail when it does not, so
that components compiled by vite-plugin-svelte run against the same svelte runtime and the `unit` project can start.

**Independent test**: `pnpm --filter @moes-media/mission-shell test:logic` (plan.md, "Test approach").

### Acceptance scenarios

1. **Given** mission-shell's `package.json` and the root `package.json`, **When** the logic project runs, **Then**
   mission-shell's `peerDependencies.svelte` equals the root `devDependencies.svelte` and matches `^\d+\.\d+\.\d+$`;
   on main today it fails with 5.57.1 vs 5.60.2.
2. **Given** `pnpm-lock.yaml`, **When** the logic project runs, **Then** the `packages/mission-shell` importer's
   `svelte` specifier equals the root pin; today it fails with 5.57.1.
3. **Given** `pnpm-lock.yaml`, **When** the logic project runs, **Then** there is exactly one `svelte@<version>`
   package entry and its version is the root pin; today it fails listing 5.57.1 and 5.60.2.
4. **Given** `apps/storybook/package.json`, **When** the logic project runs, **Then** its `svelte` equals the root
   pin (a guard that passes before and after).
5. **Given** the aligned pin and lockfile, **When** `vitest run --project unit` runs in mission-shell, **Then** no
   `Missing "./internal/init-operations"` unhandled error is reported (recorded evidence, not a CI test).

### Edge cases

- The lockfile also has keys such as `svelte-check@...` and `svelte-eslint-parser@...`, and peer suffixes such
  as `svelte@5.60.2(@typescript-eslint/types@8.75.0)` inside other keys and versions. Only keys of the parsed
  `packages` map whose package name is exactly `svelte` count (`svelte@5.60.2`, not `svelte-check@4.7.9`). The
  `snapshots` map likewise holds only `svelte@<root pin>(...)` keys for svelte after the fix (today it also has
  `svelte@5.57.1(@typescript-eslint/types@8.75.0)`).
- A missing `peerDependencies` block or missing importer entry fails with a message that names what is missing,
  not a `TypeError`.

## Requirements

- **FR-001**: `packages/mission-shell/test/logic/svelte-pin.test.ts` asserts scenarios 1 to 4, reading the three
  `package.json` files and `pnpm-lock.yaml` relative to the test file.
- **FR-002**: `packages/mission-shell/package.json` `peerDependencies.svelte` is `5.60.2`.
- **FR-003**: `pnpm-lock.yaml` is regenerated with the pinned pnpm (`packageManager`) by a normal `pnpm install`;
  `pnpm install --frozen-lockfile` passes with the age gate on; the `svelte@5.57.1` entries are gone; no other
  package version changes.
- **FR-004**: No change to `.github/`, `pnpm-workspace.yaml`, `.github/security-age-exceptions.json`, the root or
  storybook `package.json`, `vitest.config.ts`, or any vite resolution setting. No stand-in package.
- **FR-005**: svelte-check (`--fail-on-warnings`) and `test:logic` stay green. If 5.57 to 5.60 surfaces warnings or
  failures that need more than the pin change, the op stops and returns to triage.

## Out of scope

Unit files that fail on stale `@spec-kitty/*` imports (mission 031); enabling the `unit` project in CI or the story
suites (#69); svelte or tooling past 5.60.2 (#165).
