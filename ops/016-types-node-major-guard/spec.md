# Spec: Allow @types/node 22.x in the op-001 guard

**Op**: [op.md](op.md) (triage 023, no issue) | **Class**: bounded-op | **Semver**: none

## Intent

The root `package.json` may pin `@types/node` to any exact `22.y.z`, so a Dependabot minor or patch bump within 22
passes `pnpm test:scripts`. A move to 23 or later, or a range or tag in place of an exact version, still fails.

## User Story 1: A 22.x bump of @types/node passes the hygiene tests (Priority: P1)

As the operator, I want the op-001 guard to accept any exact `@types/node` `22.y.z` and refuse every other value, so
the npm group pull request can go green without loosening the major or exact-pin policy.

**Independent test**: `node --test scripts/hygiene/dependabot-ignores.test.mjs` (plan.md, "Test approach").

### Acceptance scenarios

1. **Given** the check, **When** it is given `22.20.4`, `22.20.7`, `22.21.0` or `22.0.0`, **Then** it accepts each.
2. **Given** the check, **When** it is given `23.0.0`, `26.0.0`, `21.9.9` or `222.0.0`, **Then** it refuses each.
3. **Given** the check, **When** it is given a range or tag (`^22.20.4`, `~22.20.4`, `>=22.20.4`, `22.x`, `22.20.x`,
   `latest`, `*`) or a partial version (`22`, `22.20`), **Then** it refuses each.
4. **Given** the root `package.json` with `@types/node` `22.20.4` (today) or `22.20.7` (after #100), **When** the
   group 4 guard runs, **Then** it passes; with `23.0.0` or `^22.20.4` it would fail, naming the value.
5. **Given** the rest of group 3 and group 4, **When** the suite runs, **Then** their assertions are the same as
   before the op.

### Edge cases

- Prerelease or build suffix (`22.20.4-beta.1`, `22.20.4+build`), leading zeros (`022.1.0`, `22.01.0`), surrounding
  whitespace (` 22.20.4`), the empty string, a missing entry (`undefined`) and a non-string (`22`) are refused.

## Requirements

- **FR-001**: A module `scripts/hygiene/types-node-pin.mjs` exports `TYPES_NODE_MAJOR` (the number `22`) and
  `typesNodePinAllowed(spec)`, which returns `true` only for a string that matches
  `^22\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$` (built from `TYPES_NODE_MAJOR`), and `false` otherwise. It has no I/O and
  no dependency.
- **FR-002**: `scripts/hygiene/dependabot-ignores.test.mjs` tests `typesNodePinAllowed` on the values of acceptance
  scenarios 1 to 3 and the edge cases, and checks the live root `package.json` value with it in place of the exact
  `'22.20.4'` assertion.
- **FR-003**: The major is fixed at 22 (operator answer 1); it is not read from `engines.node`.
- **FR-004**: No other assertion of the test file changes, and no change to `package.json`, `pnpm-lock.yaml`,
  `.github/`, `docs/`, `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs` or `scripts/hygiene/index.js`.

## Out of scope

Bumping `@types/node`; editing, rebasing or closing #100 or #141; deriving the major from `engines.node`; any other
pin; op-001's record; a hygiene rule for the pin.
