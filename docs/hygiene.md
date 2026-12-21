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
| `private-repo-ref` | a former private repository or its organisation (`org/name`, an organisation URL, the bare organisation name) or the repository's old name | the `@scope/` npm names are naming (studio#6), not repositories |
| `legacy-issue-ref` | a `#N` in `kitty-specs/` or `.kittify/` that is bare or behind any prefix but the namespaces (`PR#17`) | write `legacy#N`, `spec-kitty#N`, `spec-kitty-design#N` or `studio#N`; see `kitty-specs/LEGACY-REFERENCES.md`; file and URL fragments (`spec.md#4-x`) pass |
| `email-address` | an address in the contract, fixtures, stories (`*.stories.*`, `*.story.*`), mocks, test data and snapshots anywhere (only `example.com/.org/.net` and `.invalid` pass; an scp-style `git@host:` remote is not an address), and a non-noreply address in `kitty-specs/` and `.kittify/` | |
| `cli-identity`, `cli-absolute-path` | a person's name in a CLI actor field, an absolute `record_path`/`feedback_path` in mission status files | |
| `ledger-id` | a private tooling-ledger id (`SK-` and three or more digits) | two-digit finding codes pass |
| `os-username` | the username of the account running the gate, and every name in `HYGIENE_FORBIDDEN_NAMES` | names under 4 characters and shared accounts are skipped |
| `storybook-project-json` | Storybook's `project.json` (a per-machine fingerprint) in built output | |

The configuration rules (exact pins, lockfile, `.npmrc`, workflow security, plant files, PNG chunks, the Playwright
image tag (`playwright-tag`) and the Dependabot `@playwright/test` ignore (`dependabot-playwright-ignore`, see
`docs/ci.md`, "Supply chain")) are listed in the README's gate table.

### Environment

- `HYGIENE_FORBIDDEN_NAMES`: extra user names (comma separated), for CI, where the runner's own account is not the one
  that leaks. Keep the list in a secret.
- `HYGIENE_PRIVATE_REPOS`: extra private repository names (comma separated), for names that must not be committed even
  as a pattern. Keep the list in a secret.

### Allow-list policy

The allow-list has one entry (`node scripts/check-hygiene.mjs --list-allowed` prints it): the `ocelle-listbox` example
lines of the vendored `vendor/ocelle/elements/README.md`, which name folders in the home directory of a fictional user, `ana`. That
file is upstream's, pinned by `vendor/ocelle/VENDOR.json`, so it cannot be edited (#8); the entry matches only those
exact lines of that one file, and goes away with the vendored copy (#50). Otherwise the scope of each rule is in the
rule, not in an exemption. If a test fixture really needs a path or an address, use a placeholder
(`/home/<user>/…`, `person@example.com`) or assemble the value at run time from fragments, as the rule tests and the
plants do. A new allow-list entry names one file and one line pattern, says why in its `reason`, and is reviewed like
code.

### Plants

Each rule has a plant in `gates/plants/hygiene/plant.json` that proves the gate fails. A plant's generator writes a new
untracked file whose value is assembled at run time, so the descriptor commits nothing the gate would reject. Run them
with `node scripts/gate-proof.mjs local --only hygiene`.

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
   | a person's name, login or actor value | `<user>` (or `claude` for an agent) |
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
