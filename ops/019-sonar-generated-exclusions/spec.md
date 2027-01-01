# Spec: Exclude generated files from SonarCloud analysis

**Op**: [op.md](op.md) (triage 035, #237) | **Class**: bounded-op | **Semver**: none

## Intent

SonarCloud analyses no generated file (#237, operator decision of 2027-01-01): no issues, duplication or coverage
are counted on generated code. The generated files are checked by their own gates instead (`pnpm contract:check`,
`pnpm manifest:check`). A hygiene test keeps the exclusion to generated files only.

## User Story 1: Sonar's analysis covers hand-written code only (Priority: P1)

As the operator, I want `.sonarcloud.properties` to exclude every generated file and nothing else, so the quality
gate judges hand-written code, and a later widening or a new generated file that escapes the patterns fails a test.

**Independent test**: `node --test scripts/hygiene/sonar-exclusions.test.mjs` (plan.md, "Test approach").

### Acceptance scenarios

1. **Given** `.sonarcloud.properties` after the op, **When** the test reads it, **Then** `sonar.exclusions` is exactly
   `**/*.generated.ts,**/src/generated/**`, under a comment that names #237, `contract:check` and `manifest:check`.
2. **Given** the generated set (the generators' declared outputs and the files with a generated header), **When**
   the test matches it against the patterns, **Then** every file matches.
3. **Given** every other tracked or untracked, not ignored, file, **When** the test matches it, **Then** none
   matches; if one did, the test would list it.
4. **Given** the two paths mission 018 (#126) adds, **When** they are matched, **Then** both match.
5. **Given** the `sonar.cpd.exclusions` entry of 006 D3, **When** the op lands, **Then** it is unchanged.
6. **Given** the op's pull request, **When** SonarCloud analyses it, **Then** the generated files are not listed
   (external evidence, recorded by link).

### Edge cases

- A hand-written file under some `src/generated/` directory, or named `*.generated.ts`, fails scenario 3.
- A generated code file outside the patterns (for example a new generator writing `foo.gen.ts` with a generated
  header) fails scenario 2.
- A Markdown or JSON file with a "generated, do not edit" header is not code, is outside the generated set, and
  matches neither pattern today.
- Excluding the files also removes them from coverage; this is intended (#237).

## Requirements

- **FR-001**: `.sonarcloud.properties` gains a comment and the line
  `sonar.exclusions=**/*.generated.ts,**/src/generated/**`. The comment gives the reason (operator decision, #237:
  generated code is not analysed, including coverage) and names the gates that check the files instead:
  `contract:check` (regenerates and byte-compares `types.generated.ts` and `fixtures.generated.ts`) and
  `manifest:check` (`typings.mjs --check` for `elements.d.ts`).
- **FR-002**: The existing comment and `sonar.cpd.exclusions=crates/studio-core/examples/support/**` stay
  byte-for-byte unchanged.
- **FR-003**: A new test file `scripts/hygiene/sonar-exclusions.test.mjs` checks op.md acceptance 1 to 7. It derives
  the generated set from sources independent of the patterns (op.md, "Settled here") and never from the patterns.
- **FR-004**: `scripts/hygiene/index.js` imports the new test file, so `entry-points.test.mjs` stays green.
- **FR-005**: No other file changes: no quality-gate condition, threshold or profile, no hand-written path excluded,
  no change to the generators, `package.json`, `.github/`, `docs/`, `scripts/check-hygiene.mjs` or
  `scripts/hygiene/rules.mjs`.

## Out of scope

#183 (main's new-code period and its vulnerability classification, and whether to cross-reference #237 there); #126
(mission 018 adds its files and keeps this test green); SonarCloud project UI settings; any quality-gate or profile
change; a hygiene rule in `scripts/check-hygiene.mjs`; documenting Sonar scope in `docs/`.
