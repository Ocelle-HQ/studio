---
op: 001
triage: triage/002-dependabot-ignores-op.md
issues: [56, 59]
class: bounded-op
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 001: Dependabot npm ignores so the npm group PR can go green

## Intent

Fix on `main` the two causes that keep Dependabot's npm group pull request (#56) red, and add the `@types/node`
semver-major ignore promised when #59 was closed. In the npm entry of `.github/dependabot.yml`:

- ignore `@types/node` semver-major updates (the runtime is Node 22.22.2, #59);
- ignore `postcss-lit` version `1.4.2` only (its `@babel/parser` `^8.0.7` resolves to 8.1.5 and breaks the stylelint
  gate with `Unexpected token '>' (218:47)`);
- ignore `@playwright/test`, which is bumped by hand together with the `scripts/visual.sh` image, and add a hygiene
  guard that keeps this ignore in place while the `playwright-tag` rule exists.

`docs/ci.md` documents each ignore, when it can be lifted, and the manual Playwright bump procedure. Exact pins, the
14-day `minimumReleaseAge`, the 14-day Dependabot cooldown and `versioning-strategy: increase` stay unchanged.
Playwright is not bumped. #56 is not edited, commented on or closed; Dependabot rebases or recreates it.

## Acceptance

Each check below is a test in `scripts/hygiene/dependabot-ignores.test.mjs` that fails before the change:

1. `checkDependabotPlaywrightIgnore` is exported from `scripts/hygiene/rules.mjs`. For a Dependabot document whose npm
   entry ignores `@playwright/test` without `versions` or `update-types` it returns no finding; it returns one
   `dependabot-playwright-ignore` finding on `.github/dependabot.yml` when the npm entry has no `ignore`, when the
   ignore list lacks `@playwright/test`, when the `@playwright/test` entry is narrowed by `versions` or
   `update-types`, when there is no npm entry, and when the file is missing (`null`).
2. `node scripts/check-hygiene.mjs` on a temporary copy of a fixture repository whose root `package.json` pins
   `@playwright/test` and whose `.github/dependabot.yml` lacks the ignore reports `dependabot-playwright-ignore`;
   with the ignore present it does not report that rule.
3. The repository's `.github/dependabot.yml`, parsed as YAML, has an npm entry whose `ignore` list holds exactly:
   `lit` (unrestricted), `@types/node` with `update-types: [version-update:semver-major]` and nothing else,
   `postcss-lit` with `versions: ['1.4.2']` and nothing else, and `@playwright/test` (unrestricted).
4. Unchanged guards (pass before and after, kept as regression checks): the npm entry keeps `cooldown.default-days: 14`
   and `versioning-strategy: increase`; every entry keeps `cooldown.default-days: 14`; `pnpm-workspace.yaml` keeps
   `minimumReleaseAge: 20160`; root `package.json` keeps `@playwright/test` `1.62.1`, `@types/node` `22.20.4` and
   `postcss-lit` `1.4.1`, and `scripts/visual.sh` keeps the `v1.62.1` image.
5. `pnpm hygiene` and `pnpm test:scripts` pass on the green commit.

Reviewer-checked (no test): the `docs/ci.md` text states the rationale and the lift condition of every ignore and the
manual Playwright bump procedure, accurately against the repository; the comments in `.github/dependabot.yml` name
the Node 22.22.2 runtime and #59, and the `postcss-lit` repro.

## Constitution principles touched

- VII Public-repository hygiene: a new hygiene rule; the hygiene gate must pass.
- VIII Test-first: the red test commit precedes the configuration and rule change.
- IX Independent review: reviewer-renata, lenses `security` and `docs-hygiene`.
- X Signed-off, conventional commits.
