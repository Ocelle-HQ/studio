# Plan: Dependabot npm ignores so the npm group PR can go green

**Op**: `ops/001-dependabot-ignores` | **Spec**: `spec.md` | **Class**: bounded-op | **Semver**: none
**Areas**: `security`, `docs-hygiene` | **Phases**: 1

## Summary

Three `ignore` entries in the npm entry of `.github/dependabot.yml`, one hygiene rule that keeps the
`@playwright/test` ignore in place while the `playwright-tag` rule runs, and the matching documentation. No
dependency version, lockfile entry, image, workflow or product file changes. No new public surface, no contract,
no Rust.

## Files to change

| Path | Change |
|---|---|
| `scripts/hygiene/dependabot-ignores.test.mjs` | **add**: red tests (acceptance checks 1 to 4 of `op.md`) |
| `scripts/hygiene/index.js` | **modify**: `void import('./dependabot-ignores.test.mjs');` so `node --test scripts/hygiene` runs it |
| `scripts/hygiene/rules.mjs` | **modify**: add `export function checkDependabotPlaywrightIgnore(doc)`; `checkPlaywrightTag` unchanged |
| `scripts/check-hygiene.mjs` | **modify**: import the new rule and call it in `configFindings`, inside the existing `if (pw)` block next to `checkPlaywrightTag`, on `parseYaml` of `.github/dependabot.yml` (`null` when the file is missing) |
| `.github/dependabot.yml` | **modify**: three `ignore` entries with comments; the header comment mentions them |
| `docs/ci.md` | **modify**: "Supply chain", Dependabot bullet (ignores, lift conditions, manual Playwright bump); the `lit` bullet under "Vendored packages" may point to it |
| `docs/hygiene.md` | **modify**: name `dependabot-playwright-ignore` where the configuration rules are referenced |
| `README.md` | **modify**: the `Gate: hygiene` row in the gate table gains "the Dependabot `@playwright/test` ignore" |

## Approach

### `.github/dependabot.yml` (npm entry only)

```yaml
    ignore:
      - dependency-name: lit
      # <comment: runtime Node 22.22.2 (package.json engines), #59; lift when the runtime moves to a newer major>
      - dependency-name: '@types/node'
        update-types: ['version-update:semver-major']
      # <comment: 1.4.2 depends on @babel/parser ^8.0.7 -> 8.1.5; stylelint gate: Unexpected token '>' (218:47);
      #  no upstream issue; later releases are proposed again; lift when the entry no longer matters>
      - dependency-name: postcss-lit
        versions: ['1.4.2']
      # <comment: bumped by hand with the scripts/visual.sh image (docs/ci.md); hygiene rule
      #  dependabot-playwright-ignore keeps this entry while the playwright-tag rule exists>
      - dependency-name: '@playwright/test'
```

The cargo and github-actions entries, all cooldowns, `versioning-strategy`, `groups` and the schedule are untouched.

### Hygiene rule `dependabot-playwright-ignore`

`checkDependabotPlaywrightIgnore(doc)` takes the parsed Dependabot document (or `null` when the file is missing) and
returns `finding('dependabot-playwright-ignore', '.github/dependabot.yml', 0, <message>)` unless the first `updates`
entry with `package-ecosystem: npm` has an `ignore` item with `dependency-name: '@playwright/test'` and neither
`versions` nor `update-types`. Messages name the cause: file missing, no npm entry, no ignore for `@playwright/test`,
or the ignore is narrowed. It is called only where `checkPlaywrightTag` is called (root `package.json` declares
`@playwright/test`), so the guard lives exactly as long as the `playwright-tag` rule's call site; a comment at the
call site says that removing `playwright-tag` removes this guard too.

### `docs/ci.md`

The Dependabot bullet in "Supply chain" becomes a short list, one item per ignore with why and when to lift:

- `lit`: moves only with the vendored copy (#8, #50); refer to the existing "Vendored packages" bullet.
- `@types/node` semver-major: runtime Node 22.22.2 (#59); lift when `engines.node` moves to a newer major, together
  with that move.
- `postcss-lit` 1.4.2: the repro above; a later release is proposed again; the entry can be removed once a newer
  release has been accepted or 1.4.2 is no longer in range.
- `@playwright/test`: Dependabot cannot edit `scripts/visual.sh`; hygiene rule `dependabot-playwright-ignore`.

Then the manual Playwright bump procedure: one pull request that moves `package.json` (`@playwright/test`),
`pnpm-lock.yaml` and the `scripts/visual.sh` image tag and digest together; the npm version and the image are each at
least 14 days old (pnpm's `minimumReleaseAge` enforces the npm side; the image date is checked by hand); `pnpm
hygiene` (`playwright-tag`) and the `visual` gate confirm the match. The "Run budget" table row stays as is.

## Test approach

Red first, in `scripts/hygiene/dependabot-ignores.test.mjs` (`node:test`, `yaml` `parse`, as the other hygiene
tests; run by `pnpm test:scripts` through `scripts/hygiene/index.js`):

1. Unit tests for `checkDependabotPlaywrightIgnore`: one clean document (positive control) and one negative per
   finding (no ignore list, ignore list without the package, narrowed by `versions`, narrowed by `update-types`, no
   npm entry, `null`). Red: the export does not exist yet.
2. End to end: a throwaway git repository (same pattern as `repo()` in `hygiene.test.mjs`) with a root
   `package.json` pinning `@playwright/test` and a `.github/dependabot.yml` without and with the ignore; run
   `node scripts/check-hygiene.mjs --root <dir>` and assert the rule name appears only in the first. Assert on the
   rule name, not on the exit status, so unrelated fixture findings do not mask it. Red: the rule is not wired.
3. Repository state: parse the real `.github/dependabot.yml` and assert the four ignore entries of acceptance check 3
   exactly. Red: three entries are missing.
4. Regression guards (green before and after): cooldowns, `versioning-strategy`, `minimumReleaseAge: 20160`, the
   three pinned versions in root `package.json` and the `v1.62.1` image tag in `scripts/visual.sh`.

Fixture values are assembled so no test file holds an absolute path; temporary directories come from `os.tmpdir()`
at run time, as in the existing tests. The phase has no Rust, so no `tdd-exempt.md` is needed. Docs are
reviewer-checked. No gate-proof plant is added (the `playwright-tag` rule has none; out of scope per `spec.md`).

Commits: red (`test(hygiene): ...`, T001 to T002 only), then green (`build(deps): ...` or `chore(deps): ...` with the
rule, config and docs). Both signed off.

## Constitution Check

| Principle | Status |
|---|---|
| I Screens perform no I/O | Not touched |
| II Host and app boundaries | Not touched; no responsibility moves |
| III Contracts | Not touched |
| IV Accessibility, visual regression | Not touched; no baseline, image or Playwright version changes |
| V Design system | Not touched |
| VI Naming | The rule name follows the existing kebab-case rule names |
| VII Public-repo hygiene | New hygiene rule; `pnpm hygiene` must pass; no absolute paths in tests or docs |
| VIII Test-first | Red test commit before the change; no Rust, so no `rust-inline` exemption |
| IX Independent review | reviewer-renata, lenses `security` and `docs-hygiene`; the operator merges |
| X Signed-off, conventional commits | `git commit -s`, conventional subjects |

Supply-chain policy (#4): unchanged; the op adds ignores within it. No violation to justify.
