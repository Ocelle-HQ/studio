# Research: Community files and licence check

Line anchors below are those of `origin/main` at 753b212 (PR 55 merged as 52d32c0). The lane orchestrator merges main
into this branch before phase 1 starts, once mission 014 is on main (plan Risks; tasks.md T001).

## R1. Where the licence rule runs

- **Decision**: the hygiene gate. `scripts/hygiene/licence.mjs` exports `checkLicences(root, files)`; `configFindings`
  in `scripts/check-hygiene.mjs:181-222` calls it with the list `listFiles` already builds (`check-hygiene.mjs:44-47`,
  `git ls-files -co --exclude-standard`, so untracked plants are seen and ignored build output is not, spec SPEC-1-02
  fix).
- **Scope** (spec FR-001, operator decision PLAN-SECURITY-1-002 (a)): it keeps files whose last path segment is
  `package.json`, `Cargo.toml`, `package.yaml` or `package.json5` and whose path does not start with
  `` `${VENDOR_DIR}/` ``, `VENDOR_DIR` (`vendor/ocelle`) imported from `scripts/vendor/integrity.mjs:11`. The exclusion
  is a prefix of the path from the repository root (`startsWith`, never `includes()`), so `vendor/other/package.json`
  and `packages/x/vendor/package.json` are checked.
- **Rule** (`licence-field`):
  - `package.json`: `license` must be the string `Apache-2.0`; missing, non-string, SPDX expression or other → finding.
  - `package.yaml`, `package.json5` (pnpm reads both as project manifests): always a finding, "only package.json
    manifests are allowed", since the rule does not read them.
  - `Cargo.toml` with `[workspace.package]`: its `license` must be `"Apache-2.0"`.
  - member `Cargo.toml` (`[package]`): `license = "Apache-2.0"`, or `license.workspace = true`, or
    `license = { workspace = true }` while the root workspace licence is `Apache-2.0`; `license-file` alone, or
    nothing, fails.
  - **Fail closed**: a `Cargo.toml` holding a construct the line reader cannot read is a finding naming the file
    ("cannot read the licence safely: <construct>"), never a pass: a multi-line string opener (`"""` or `'''`)
    anywhere in the file; a repeated `[package]` or `[workspace.package]` header; a second `license` key in one
    table; a `license` or `package.license` key (dotted or inline-table form) that cannot be placed in a table.
  - **Message**: the manifest value is untrusted text, and `check-hygiene.mjs` `print()` writes each message with
    `console.log` inside the CI gate step. The message is `license is missing`, `license is not a string`, or
    `license is <value>, not Apache-2.0`, where `<value>` is `JSON.stringify(value)` with every character outside
    printable ASCII further escaped as `\uXXXX`, cut to 40 characters (`...` appended when cut). The message is
    therefore always one line and cannot start a `::` workflow command. The fail-closed messages name the construct,
    never the file's text.
  - TOML is read with the line-based reader of `scripts/hygiene/cargo-pins.mjs`. Its helpers `stripComment` (:14),
    `unquote` (:27), `logicalLines` (:68), `parseHeader` (:82) and `inlineFields` (:109) are module-private today;
    phase 1 exports them with no behaviour change, and `licence.mjs` imports them rather than copying them.
- **Alternatives**: the manifest gate (`scripts/check-manifest.mjs`) needs a full install and only checks mission-ui
  (rejected); a separate gate job (more CI minutes for nine files, rejected).

## R2. Licence plant

- **Decision**: a hygiene plant with an `edits` overlay on the tracked `packages/mission-shell/package.json`
  (`"license": "Apache-2.0",` → `"license": "MIT",`, line 5), the overlay kind the vendor-integrity plant uses on
  `vendor/ocelle/styles/package.json`. expectFailPattern `[licence-field] packages/mission-shell/package.json`.
  `restorePlant` restores the file from HEAD with `git checkout` (`scripts/gate-proof/lib.mjs:207-219`); no directory
  is created and nothing is committed under a manifest name (spec US1, FR-003).
- **Rejected**: a generator writing an untracked `plant-licence/package.json`. `applyPlant`'s generator branch
  (`lib.mjs:192-195`) does not create the parent directory, so the write fails with ENOENT, and `restorePlant` would
  leave a generator-made directory behind.
- **Order**: the plant is appended at the end of `gates/plants/hygiene/plant.json` (18 entries on main), so the
  positional assertions in `scripts/hygiene/hygiene.test.mjs:841-863` (`plants[14]`, `plants.slice(7, 14)`,
  `plants.slice(15, 17)`, `plants[17]`) keep their meaning; the ordered expectFailPattern list there gains the new
  pattern.

## R3. E-mail rule for community files (FR-010)

- **Fact**: `EMAIL_SCOPE` / `EMAIL_SCOPE_EXTRA` (`rules.mjs:62-68`, `:235-242`) never cover the root or `.github/`;
  `public-repo.test.mjs:182` pins that README.md and LICENSE are not flagged.
- **Decision** (spec FR-010 as approved; operator decision PLAN-DOCS-HYGIENE-1-003 (b)): add `COMMUNITY_FILES`
  (`^CONTRIBUTING\.md$`, `^SECURITY\.md$`, `^CODE_OF_CONDUCT\.md$`, `^\.github/ISSUE_TEMPLATE/`,
  `^\.github/pull_request_template\.md$`) with its own, strictest mode: every address is a finding, including the
  reserved placeholder domains `EMAIL_ALLOWED` lets through elsewhere (`example.com`, `example.org`, `example.net`,
  `.invalid`, `rules.mjs:69-76`) and noreply addresses. The scp form `git@host:` is not an address and stays skipped.
  The message withholds the value, like the existing e-mail findings.
- **DCO example**: `CONTRIBUTING.md` shows the sign-off trailer with a placeholder that has no address shape,
  `Signed-off-by: Your Name <your-address>`. SPEC-3-02 (spec check 3) was a note and was never written into the spec,
  so the spec's "no email address" covers reserved domains too.
- **Plant**: generator appending an address assembled at run time to `SECURITY.md`; expectFailPattern
  `[email-address] SECURITY.md`. Restored by `git checkout`. Appended at the end of `plant.json`, after the licence
  plant; the ordered list in `hygiene.test.mjs:841-863` gains the pattern.
- **Alternative**: a separate test over the files (no plant, weaker, rejected).

## R4. Template test (FR-011)

- **Decision**: `scripts/hygiene/community-templates.mjs` exports a pure `templateProblems({ forms, config,
  prTemplate })` (parsed objects and text in, problem strings out, each naming the file and what is wrong). The test
  reads the real files (they must pass) and feeds mutated copies, one per rule class below, that must each fail.
- **Fields** (spec US4 scenario 1, FR-011): non-markdown body items are matched by `id`. Every form (`bug.yml`,
  `feature.yml`, `epic.yml`) has body items with the fixed ids `problem`, `evidence`, `acceptance` and `related`.
  Form-specific items come on top: bug `steps`, `expected`, `actual`; feature `proposal`; epic `goal`, `children`
  (child issues).
- **Security pointer**: blank issues are off, so the bug form is the default public entry point. `bug.yml`'s first
  body item is `type: markdown` and points vulnerability reports to `SECURITY.md` and private vulnerability reporting
  instead of a public issue.
- **Form shape** (what GitHub would reject; nothing else in CI reads `.github/ISSUE_TEMPLATE/`):
  - top-level `name`, `description`, `body`; no top-level key outside `name`, `description`, `title`, `labels`,
    `assignees`, `projects`, `type`, `body`;
  - each body item's `type` is one of `markdown`, `textarea`, `input`, `dropdown`, `checkboxes`;
  - every non-markdown item has a string `attributes.label`;
  - ids are unique within a form and match `^[A-Za-z0-9_-]+$`;
  - labels are unique within a form;
  - at least one non-markdown item.
- **`config.yml`**: `blank_issues_enabled: false`; every `contact_links` item has `name`, `url` and `about`; one item's
  `url` is this repository's security route, exactly one of `https://github.com/Ocelle-HQ/studio/security/policy`,
  `https://github.com/Ocelle-HQ/studio/security/advisories/new` or
  `https://github.com/Ocelle-HQ/studio/blob/main/SECURITY.md` (a contact link needs an absolute URL, so the
  `SECURITY.md` route is the file's URL in this repository). A URL on another host or for another repository (for
  example `https://github.com/other/repo/security/policy`) fails.
- **PR template** prompts: linked issue, triage record, change class, test-first evidence, gates run, sign-off; and no
  claim of code-owner review (spec edge case, SPEC-3-03).

## R5. Content sources

- **Issue references**: GitHub does not autolink a bare `#N` in committed Markdown, and legacy numbers overlap
  (`kitty-specs/LEGACY-REFERENCES.md`). Every issue reference in the README opening, `CONTRIBUTING.md`, `SECURITY.md`,
  `CODE_OF_CONDUCT.md` and the templates is written `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)`;
  no bare `#N` appears there (review checklist, contracts/community-files.md).
- **CONTRIBUTING.md**: constitution link; pins by file (`.nvmrc`, `package.json` `packageManager`,
  `rust-toolchain.toml`); screen rules I, V, VI; gates by pointing at `ci.yml` gate jobs and `gates/dormant.json`, local
  commands from `docs/ci.md` ("Running the gates locally", L232); age gate by pointing at `pnpm-workspace.yaml`
  (`minimumReleaseAge`); conventional commits and `git commit -s`, with the DCO example of R3; Spec Kit flow
  (`/ocelle-run`, triage first, `docs/development-workflow.md`); supply-chain section left for studio#4 to extend.
- **SECURITY.md**: GitHub private vulnerability reporting (repository Security tab); supported: default branch only;
  surfaces: dashboard loopback proxy (studio#21), desktop webview and CSP (studio#15, studio#20), contract tooling's
  network path (`scripts/contract/remote.mjs`), CI and supply chain (`docs/ci.md` "Supply chain", L216).
- **README opening**: replace lines 1-4 with what Mission Control (Studio) is, status (Phase 0/1; screens moving to
  Ocelle), links to "Run the workbench" (L44) and "Host workspace" (L221), and the epics studio#1 (repository setup),
  studio#7 (Ocelle theming), studio#18 (Phase 0 hosts), studio#19 (Phase 1 viewer screens), studio#32 (GitHub Spec Kit
  projects), all open (checked through the REST API), each as a link in the form above. Package names unchanged.
- **README `## Licence`** (L665, "Every `package.json` and `Cargo.toml` declares the same licence"): the vendored
  `vendor/ocelle/*/package.json` files have no `license` key, so the sentence is reworded to say every first-party
  manifest (outside `vendor/ocelle/`) declares it, enforced by the hygiene gate's `licence-field` rule.
- **Gate descriptions**: `docs/hygiene.md` (Rules table) gains a `licence-field` row, and its `email-address` row
  names the community files as a scope where no address passes, reserved domains included; the README
  `Gate: hygiene` row (L487) gains the licence field and the community files in its e-mail clause.
