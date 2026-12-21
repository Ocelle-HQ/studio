# Research: Community files and licence check

## R1. Where the licence rule runs

- **Decision**: the hygiene gate. `scripts/hygiene/licence.mjs` exports `checkLicences(root, files)`; `configFindings`
  in `scripts/check-hygiene.mjs:145-185` calls it with the list `listFiles` already builds
  (`git ls-files -co --exclude-standard`, so untracked plants are seen and ignored build output is not, spec SPEC-1-02
  fix). It keeps files named `package.json` or `Cargo.toml` outside `vendor/`.
- **Rule** (`licence-field`):
  - `package.json`: `license` must be the string `Apache-2.0`; missing, non-string, SPDX expression or other → finding
    `<file>: license is <value or missing>, not Apache-2.0`.
  - `Cargo.toml` with `[workspace.package]`: its `license` must be `"Apache-2.0"`.
  - member `Cargo.toml` (`[package]`): `license = "Apache-2.0"`, or `license.workspace = true`, or
    `license = { workspace = true }` while the root workspace licence is `Apache-2.0`; `license-file` alone, or
    nothing, fails.
  - TOML is read with the line-based reader pattern of `scripts/hygiene/cargo-pins.mjs` (Node built-ins only); its
    helpers are reused by export rather than copied.
- **Alternatives**: the manifest gate (`scripts/check-manifest.mjs`) needs a full install and only checks mission-ui
  (rejected); a separate gate job (more CI minutes for nine files, rejected).

## R2. Licence plant

- **Decision**: a hygiene plant with a `generator` overlay writing an untracked `plant-licence/package.json` with
  `"license": "MIT"` (assembled in the generator, as `plant-hygiene.txt` is), expectFailPattern
  `[licence-field] plant-licence/package.json`. The generator file name is a manifest only while the proof leg runs;
  `restorePlant` removes it (`scripts/gate-proof/lib.mjs:207-219`).

## R3. E-mail rule for community files (FR-010)

- **Fact**: `EMAIL_SCOPE` / `EMAIL_SCOPE_EXTRA` (`rules.mjs:62-68`, `:232-242`) never cover the root or `.github/`;
  `public-repo.test.mjs:182` pins that README.md and LICENSE are not flagged.
- **Decision**: add `COMMUNITY_FILES` to the strict scope: `^CONTRIBUTING\.md$`, `^SECURITY\.md$`,
  `^CODE_OF_CONDUCT\.md$`, `^\.github/ISSUE_TEMPLATE/`, `^\.github/pull_request_template\.md$`. Strict means: flag any
  address except the domains the rule already allows (`example.com`, `example.org`, `example.net`, `.invalid`,
  `rules.mjs:69-76`); the scp form `git@host:` is already skipped. A DCO example therefore uses
  `Jane Doe <jane@example.com>` (SPEC-3-02 settled this way: a reserved placeholder is not a contact address).
- **Plant**: generator appending an address assembled at run time to `SECURITY.md`; expectFailPattern
  `[email-address] SECURITY.md`. Restored by `git checkout`.
- **Alternative**: a separate test over the files (no plant, weaker, rejected).

## R4. Template test (FR-011)

- **Decision**: `scripts/hygiene/community-templates.mjs` exports a pure `templateProblems({ forms, config,
  prTemplate })` (parsed objects and text in, problem strings out). The test reads the real files (they must pass)
  and feeds mutated copies (unparseable form, missing field, missing `contact_links` entry to `SECURITY.md`, PR
  template missing a prompt) that must each fail.
- **Fields** (spec US4 scenario 1): every form has `name`, `description`, `body`; bug: problem, steps or evidence,
  expected vs actual, related issues; feature: problem, proposal, acceptance, related issues; epic: goal, child
  issues, acceptance. `config.yml`: `blank_issues_enabled: false` and a `contact_links` item whose `url` ends in
  `/security/policy` or names `SECURITY.md`. PR template prompts: linked issue, triage record, change class,
  test-first evidence, gates run, sign-off; and no claim of code-owner review (spec edge case, SPEC-3-03).

## R5. Content sources

- **CONTRIBUTING.md**: constitution link; pins by file (`.nvmrc`, `package.json` `packageManager`,
  `rust-toolchain.toml`); screen rules I, V, VI; gates by pointing at `ci.yml` gate jobs and `gates/dormant.json`, local
  commands from `docs/ci.md` ("Running the gates locally", L232); age gate by pointing at `pnpm-workspace.yaml`
  (`minimumReleaseAge`); conventional commits and `git commit -s`; Spec Kit flow (`/ocelle-run`, triage first,
  `docs/development-workflow.md`); supply-chain section left for #4 to extend.
- **SECURITY.md**: GitHub private vulnerability reporting (repository Security tab); supported: default branch only;
  surfaces: dashboard loopback proxy (#21), desktop webview and CSP (#15, #20), contract tooling's network path
  (`scripts/contract/remote.mjs`), CI and supply chain (`docs/ci.md` "Supply chain").
- **README opening**: replace lines 1-4 with what Mission Control (Studio) is, status (Phase 0/1; screens moving to
  Ocelle), links to "Run the workbench" (L44) and "Host workspace" (L221), and the epics #1 (repository setup), #7
  (Ocelle theming), #18 (Phase 0 hosts), #19 (Phase 1 viewer screens), #32 (GitHub Spec Kit projects), all open
  (checked through the REST API). Package names unchanged.
