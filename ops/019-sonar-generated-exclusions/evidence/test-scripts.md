# Op 019 phase 1: test evidence

- Base: `559be1a061b156e223acf216c5a8a2e43e46089a` (`reviews/phase-1/base.sha`)
- Red commit: `ce2b997f8df197abca85808f6f28eef68c6f10c9` (`test(op-019): hold sonar.exclusions to the generated files`)
- Green commit (tested candidate): `1bae1ad138e7ce13f32401909753489865b65195`
  (`ci(sonar): exclude generated files from SonarCloud analysis (#237)`)
- Environment: Node v22.24.0 (package.json asks 22.22.2; pnpm warns only), pnpm 11.18.0, dependencies installed with
  `pnpm install --frozen-lockfile --ignore-scripts`.

## Red (T002)

`.specify/extensions/story/scripts/red.sh 1 phase` on the red commit:
`"tests_only":true,"red":true,"recorded":true,"exit_code":1` (full log: `reviews/phase-1/red-phase.log`).

`scripts/hygiene/sonar-exclusions.test.mjs` in that log:

```text
ok 1 - the Sonar wildcard matcher follows SonarQube semantics
ok 2 - sonar.cpd.exclusions of 006 D3 is unchanged
not ok 3 - sonar.exclusions is exactly the two generated-file patterns
  error: '.sonarcloud.properties has no sonar.exclusions entry'
not ok 4 - the sonar.exclusions comment names \#237 and the gates that check generated files
    .sonarcloud.properties needs exactly one sonar.exclusions entry; found 0
not ok 5 - every generated file matches sonar.exclusions
  error: '.sonarcloud.properties has no sonar.exclusions patterns, so nothing is excluded'
ok 6 - no hand-written file matches sonar.exclusions
not ok 7 - mission 018 generated paths (\#126) match sonar.exclusions
  error: '.sonarcloud.properties has no sonar.exclusions patterns, so nothing is excluded'
story-test: node: scripts/hygiene/sonar-exclusions.test.mjs exit 1 (assertion failures)
```

Test 6 passes with an empty pattern list, which plan.md allows ("test 6 may pass with an empty list"). The only
other failures in the log share one cause, the new file not yet imported by `scripts/hygiene/index.js` (fixed in the
green commit):

- `entry-points.test.mjs`: `not ok 1 - entry points: every *.test.mjs in a test:scripts directory is imported by its
  index.js`, `missing: scripts/hygiene/sonar-exclusions.test.mjs`;
- `hygiene.test.mjs`: `not ok 69 - index.js imports every test file of scripts/hygiene, so node --test
  scripts/hygiene/ runs them all`, naming `sonar-exclusions.test.mjs`.

## Green (T004), on `1bae1ad`

| Command | Result |
|---|---|
| `node --test scripts/hygiene/sonar-exclusions.test.mjs` | exit 0; `# tests 7`, `# pass 7`, `# fail 0` |
| `pnpm test:scripts` | exit 0; `# tests 1638`, `# pass 1638`, `# fail 0` |
| `pnpm hygiene` | exit 0; `sync-check: ... in sync`, `hygiene: 0 finding(s)` |
| `pnpm contract:check` | exit 0; `contract gate: ok (...)` |
| `pnpm manifest:check` | exit 0; `manifest gate: ok`, `typings.mjs --check` silent, `check-manifest.test.mjs` 6 of 6 pass |

`git diff 559be1a..1bae1ad -- .sonarcloud.properties`: only added lines (a blank line, seven comment lines and
`sonar.exclusions=**/*.generated.ts,**/src/generated/**`); no line removed or changed.

`git diff --stat 559be1a..1bae1ad`:

```text
 .sonarcloud.properties                             |   8 +
 .../reviews/phase-1/base.sha                       |   1 +
 .../reviews/phase-1/route.json                     |   1 +
 scripts/hygiene/index.js                           |   1 +
 scripts/hygiene/sonar-exclusions.test.mjs          | 200 +++++++++++++++++++++
 5 files changed, 211 insertions(+)
```

## Scratch checks (not committed; removed before any commit)

- A hand-written `packages/mission-ui/src/generated/x.ts`: test 6 fails with `hand-written files excluded by
  sonar.exclusions: packages/mission-ui/src/generated/x.ts`.
- A `foo.gen.ts` with a generated header: test 5 fails with `generated files not excluded by sonar.exclusions:
  foo.gen.ts`.

## Deviation from plan.md, for review

plan.md asks for a static import of `ELEMENTS_FILE` from `scripts/typings.mjs`. That module imports `typescript`, which
the hygiene job does not install (`.github/workflows/ci.yml`, job `hygiene`: only `yaml` and `ajv` are fetched), so the
import fails with `ERR_MODULE_NOT_FOUND` and would fail `pnpm test:scripts` there. The test reads the two literal
constants `GENERATED_DIR` and `ELEMENTS_FILE` from the source of `scripts/typings.mjs` instead, and fails by name if
they stop being literals it can read. `LAYOUT.types` and `LAYOUT.fixtures` are imported from
`scripts/contract/common.mjs` as planned (Node built-ins only).
