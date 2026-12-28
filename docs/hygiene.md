# Public-repository hygiene

This repository is public. Its code and mission records were first written in a private context, and agents keep
writing records (specs, plans, review notes, gate-proof logs) on machines that have home directories, sandboxes,
tokens and private trackers. The hygiene gate keeps all of that out of the tree, and this page says how to clean a
record before you commit it.

## Running the gate

```sh
node scripts/check-hygiene.mjs                      # every tracked and untracked (not ignored) file; `pnpm hygiene`
node scripts/check-hygiene.mjs --storybook-static   # the built Storybook (apps/storybook/storybook-static)
node scripts/check-hygiene.mjs --record path/to/log # one more file, e.g. a log you are about to paste into a PR
node --test scripts/hygiene                         # the rule tests
node scripts/hygiene/legacy-refs.mjs                # check that no bare legacy issue reference is left to rewrite
```

The gate needs Node and one package, `yaml` (loaded when a workflow file exists, which is always the case here, and
imported by the rule tests). Without `pnpm install`, get it with
`npm install --no-save --no-package-lock --prefix .. yaml@2.9.1` from the repository root (see the README's Setup note). A finding prints the rule, the file
and the line, never the matched value: open the file at that line to see it. Exit codes: 0 clean, 1 findings, 2 the gate
could not run (fail closed).

## Rules

Content rules (`scripts/hygiene/rules.mjs`, `scanText`), applied to every scanned line:

| Rule | Rejects | Notes |
|---|---|---|
| `plant-hygiene-token` | GitHub and npm token shapes with a body | |
| `auth-token-assignment`, `auth-token-key`, `npmrc-auth`, `bearer-literal` | registry credentials and literal `Authorization: Bearer` values | `<placeholder>` values pass |
| `credential-shape` | private key blocks, AWS access key ids, Slack tokens and webhooks, Anthropic, OpenAI (project, service-account, admin, legacy), Google, Stripe live and GitLab keys | the kind is printed, the value never; the AWS documentation example key passes |
| `user-path`, `ci-path` | `/home/<user>/…`, `/Users/<user>/…`, `C:\Users\<user>\…`; CI runner roots in built output | `<user>`, `<name>`, `${…}` placeholders pass |
| `scratchpad-path` | an agent scratchpad (`/tmp/claude-<uid>/…`) | |
| `sandbox-path` | an agent's state directory under `/root`, a concrete project transcript or worktree below the agent folder under any home prefix (`~`, `$HOME`, an absolute path), the un-numbered agent temp root under `/tmp`, the macOS per-user temp directory under `/var/folders` | the `.claude/` ignore entry passes |
| `private-host` | a host ending in `.internal`, `.corp`, `.lan`, `.local`, `.intranet` or `.home.arpa`, an RFC 1918 address or an IPv6 unique-local address, in a URL, as `host:port` or as an `user@host:` remote | loopback (`localhost`, `127.*`, `[::1]`) passes; a dotted number without a port (a version) is not matched |
| `private-repo-ref` | a former private repository or its organisation (`org/name`, an organisation URL, the bare organisation name outside markdown flow records and governance approvals files) or the repository's old name | the `@scope/` npm names are naming (studio#6), not repositories; the bare organisation name passes in markdown flow records (`triage/NNN-*.md`; `*.md` at the top of `specs/NNN-*/` or `ops/NNN-*/` and under their `reviews/` and `checklists/`) and in the governance approvals files (`docs/governance/<name>-approvals.md`, one level, lower-case name, `.md` only; mission #52's scorecard gate rows) in the repository scan only, and only between the listed bare neighbours; every other form (`name/…`, `…/name`, `name.host`, `name:ref`, `org:name`, `owner=name`, encoded slashes, `name@…`, URLs) stays a finding; see [allow-list policy](#allow-list-policy) |
| `legacy-issue-ref` | a `#N` in `kitty-specs/` or `.kittify/` that is bare or behind any prefix but the namespaces (`PR#17`) | write `legacy#N`, `spec-kitty#N`, `spec-kitty-design#N` or `studio#N`; see `kitty-specs/LEGACY-REFERENCES.md`; file and URL fragments (`spec.md#4-x`) pass |
| `email-address` | an address in the contract, fixtures, stories (`*.stories.*`, `*.story.*`), mocks, test data and snapshots anywhere (only `example.com/.org/.net` and `.invalid` pass; an scp-style `git@host:` remote is not an address), a non-noreply address in `kitty-specs/` and `.kittify/`, and any address at all in the community files (`CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`): no address passes there, reserved domains, `.invalid` and noreply addresses included | |
| `cli-identity`, `cli-absolute-path` | a person's name in a CLI actor field, an absolute `record_path`/`feedback_path` in mission status files | |
| `ledger-id` | a private tooling-ledger id (`SK-` and three or more digits) | two-digit finding codes pass |
| `os-username` | the username of the account running the gate, and every name in `HYGIENE_FORBIDDEN_NAMES` | names under 4 characters and shared accounts are skipped |
| `storybook-project-json` | Storybook's `project.json` (a per-machine fingerprint) in built output | |

The configuration rules (exact pins, lockfile, `.npmrc`, workflow security, plant files, PNG chunks, the Playwright
image tag (`playwright-tag`) and the Dependabot `@playwright/test` ignore (`dependabot-playwright-ignore`, see
`docs/ci.md`, "Supply chain")) are listed in the README's gate table.

Configuration rule with its own module:

| Rule | Rejects | Notes |
|---|---|---|
| `licence-field` | a first-party `package.json` or `Cargo.toml` (tracked or untracked, every path but those starting with `vendor/ocelle/`, so `vendor/other/` and a nested `vendor/` are checked) whose licence is not exactly `Apache-2.0`: missing, not a string, an SPDX expression or another licence; `license-file` alone; a `Cargo.toml` with neither `[package]` nor `[workspace.package]`; a `package.yaml` or `package.json5` anywhere outside `vendor/ocelle/` | a configuration rule (`configFindings`, `scripts/hygiene/licence.mjs`), not a content rule; a crate may inherit with `license.workspace = true` or `license = { workspace = true }` when the root `[workspace.package]` licence is `Apache-2.0`; fails closed (`cannot read the licence safely`) on a `package.json` that is not JSON, a file that cannot be read, and a `Cargo.toml` with a multi-line string, an unparsed table header or line, an escaped key, a `[[package]]` or `[[workspace.package]]` array, a repeated `[package]` or `[workspace.package]`, a second `license` key in one table, or a `license` key it cannot place in a table; the value is printed escaped, on one line, cut to 40 characters |

Whole-file rule with its own module, run in the default scan only:

| Rule | Rejects | Notes |
|---|---|---|
| `old-crate-name` | the old crate-owned names (specs/005-rust-crate-rename, FR-012), in any listed file (tracked or untracked): group A, the old crate word followed by a separator and `core`, `stub` or `fake`, any case (package, binary, header, directory and prefix names and the prose crate names); group B, the two old `_MISSION_STATUS_SERVICE` and `_SUPERVISION_TEST_HOST_ROOT` variables, exact case; group C, the same word followed by a separator and `desktop` or `dashboard`, any case (the old host product names). A separator is one `-`, one `_`, or spaces and tabs with at most one line break | the whole text is scanned, not line by line, so a name wrapped across one line break is caught, and the finding names the line where it starts; a match directly after `spec` and one separator (Spec Kitty, the upstream project) is not a checked name; the two FR-013 forms pass: the historical record path (`kitty-specs/kitty-core-01M50D10`, alone or with a path below it, no `..` segment, not glued to another path character, so not directly followed by a full stop) and the phrase "the kitty-core mission" (spaces, tabs or one line break between its words, nothing alphanumeric on either side); the closed exclusion list of FR-010, each entry scoped exactly, is `EXCLUDED` in `scripts/hygiene/crate-names.mjs`; runs only in the default scan (`crateNameFindings` in `scripts/check-hygiene.mjs`), never on the built Storybook, `--scan-dir` or the `--record` files; the message is fixed (`old crate-owned name (value withheld)`), the value never printed |

### Environment

- `HYGIENE_FORBIDDEN_NAMES`: extra user names (comma separated), for CI, where the runner's own account is not the one
  that leaks. Keep the list in a secret.
- `HYGIENE_PRIVATE_REPOS`: extra private repository names (comma separated), for names that must not be committed even
  as a pattern. Keep the list in a secret.

### Allow-list policy

The allow-list has one path entry and one rule exception; `node scripts/check-hygiene.mjs --list-allowed` prints both,
one line each.

- **Path entry.** It names one file and one line pattern: the `ocelle-listbox` example lines of the vendored
  `vendor/ocelle/elements/README.md`, which name folders in the home directory of a fictional user, `ana`. That file is
  upstream's, pinned by `vendor/ocelle/VENDOR.json`, so it cannot be edited (#8); the entry matches only those exact
  lines of that one file, and goes away with the vendored copy (#50).
- **Rule exception.** It names one rule, anchored path patterns, its scope, and a reason with the rationale and the
  sunset; it needs the operator's approval and is listed by `--list-allowed`. There is one (`RULE_EXCEPTIONS` in
  `scripts/hygiene/rules.mjs`, specs/011, approved by the operator).

Apart from these two, the scope of each rule is in the rule, not in an exemption. If a test fixture really needs a path
or an address, use a placeholder (`/home/<user>/…`, `person@example.com`) or assemble the value at run time from
fragments, as the rule tests and the plants do. A new path entry names one file and one line pattern and says why in its
`reason`; a new rule exception needs the operator's approval with its scope, rationale and sunset; both are reviewed
like code.

**The operator-id exception of `private-repo-ref`.** The former private organisation name is also the operator's
GitHub id. The rule does not report a line whose organisation-name matches are all bare when the file is a markdown
flow record or a governance approvals file, that is, when its repository-relative path matches, case-sensitively, one
of:

- `^triage/[0-9]{3,}-[a-z0-9-]+\.md$`
- `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/[^/]+\.md$`
- `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/(reviews|checklists)/(?:[^/]+/)*[^/]+\.md$`
- `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$`, added by operator scope amendment 1 (2026-12-21) for the
  gate-row files of mission #52's scorecard; every other file under `docs/governance/` (other names, other extensions,
  subdirectories, upper-case spellings) stays a finding.

Every other file, including `contracts/`, plants, fixtures and every non-`.md` file under `specs/`, `ops/` and
`triage/`, keeps the full rule. The exception applies only in the repository scan of the paths git lists: `--record`
and `--scan-dir` (and the built-output scan) never apply it, so a pull request body or a record draft checked with
`--record` is held to the full rule. A match is bare only between these neighbours: before it, the line start, a space,
`"`, `'`, a pipe, `(`, a backtick or exactly `human:` (lower case); after it, the line end, a space, `"`, `'`, a pipe,
`)`, `,`, `;`, a backtick, or `.` or `:` not followed by a letter or digit; and its whitespace-delimited token holds no
`://`. Every other match is a reference form and stays a finding, in records too: `name/…`, `…/name`, `name.host`,
`name:ref`, `org:name`, `user:name`, `owner=name`, `&#47;`, `%2F`, `\/`, `name@…`, `Human:name`, a tab, `*` or `[` next to
it, and any URL. A line with one bare and one reference match is a finding. The repository-name matchers and every
other rule are unchanged.

- **Rationale.** Constitution VIII records operator decisions with the operator's id (`decided_by`, the Operator
  column of `approvals.md`, `accepted_by`), and the governance approvals files record operator gate answers the same
  way; that id equals the former organisation name. Constitution VII is kept by confining the allowance to these
  markdown records and to bare occurrences.
- **Sunset.** The exception is removed when the organisation pattern is removed from the rules or no longer matches the
  operator's recorded id.
- **Links.** A committed symbolic link at a record path still fails through the `symlink` rule, whose allow-list has no
  `specs/`, `ops/` or `triage/` entry. An untracked link at a record path is not in the index, so a local scan may
  apply the exception to its target's text: a known local-only gap, since CI scans committed files only.

### Plants

Each rule has a plant in `gates/plants/hygiene/plant.json` that proves the gate fails. A plant's generator writes a new
untracked file whose value is assembled at run time, so the descriptor commits nothing the gate would reject. Run them
with `node scripts/gate-proof.mjs local --only hygiene`. Three plants prove the operator-id exception's limits: the
bare organisation name in a non-record file (`plant-hygiene-operator-id.txt`), a reference form next to a bare
`human:` Operator cell in a record (`ops/999-plant-hygiene/approvals.md`), and the bare name in a record subdirectory
that is not a record path (`ops/999-plant-hygiene/contracts/x.md`). Restoring a plant also removes the directories it
created (only those that did not exist before, and only once empty), so a `leg` run in a working checkout leaves no
`ops/999-plant-hygiene/` behind.

## Redacting an agent-generated record before committing it

Mission specs, plans, decisions and review records written by an agent often carry the context they were written in.
Before a record (or a log you paste into a pull request) leaves your machine:

1. **Keep only what a contributor needs.** Specs and decisions come in; raw review logs, transcripts and working notes
   stay out. Trim before you redact: less text, less to clean.
2. **Run the gate on it.** For a file in the tree, `node scripts/check-hygiene.mjs`; for a file outside it,
   `node scripts/check-hygiene.mjs --record <file>`. Each finding gives you the line.
3. **Replace, do not delete meaning.** Use these placeholders so the record still reads:

   | Found | Replace with |
   |---|---|
   | an absolute home, sandbox or scratchpad path | a repository-relative path, `~/…`, or `<scratchpad>/…` |
   | a person's name, login or actor value | `<user>` (or `claude` for an agent), except the operator's id in the operator-decision fields and prose of markdown flow records and of the governance approvals files `docs/governance/*-approvals.md` (see [allow-list policy](#allow-list-policy)), which constitution VIII requires and which is never rewritten |
   | the former organisation in a reference form inside a record | a description, or the public repository it now names |
   | a personal e-mail address | a noreply address, or `person@example.com` in fixtures |
   | a token, key or password | `<token>`, and **rotate it first** (below) |
   | a private hostname or internal URL | `<host>` or a description ("the internal registry") |
   | a CI run id or URL of a private repository | `<private run>`, keeping the measured numbers |
   | a private repository name | "the former private repository" |
   | an issue number of another tracker | a namespaced reference (`legacy#N`, `spec-kitty#N`, …) or a description |

4. **Mark history, do not rewrite it.** A decision that was true when it was made (for example "the repository is
   private") stays in the record with a short **Historical, superseded** note saying what holds now.
5. **Run the gate again** until it reports 0 findings, then commit.

If a secret reached a commit, even an unpushed one, treat it as leaked: revoke or rotate it first, then remove it.
A public repository's history cannot be taken back, and secret scanning with push protection is the backstop, not the
plan.
