# Security policy

## Reporting a vulnerability

Report vulnerabilities privately through GitHub private vulnerability reporting: open the repository's **Security**
tab and choose **Report a vulnerability**, or go straight to
[the private report form](https://github.com/Ocelle-HQ/studio/security/advisories/new). Do not open a public issue,
pull request or discussion for a vulnerability. Private vulnerability reporting is the only reporting route; there is
no e-mail contact.

Please include what you found, the commit or branch you tested, the steps to reproduce it, and the impact you expect.
The report stays private between you and the maintainers until a fix is published.

## Supported versions

Mission Control (Studio) is pre-release. Only the default branch (`main`) is supported: fixes land there, and no
release line or older commit receives backports.

## Scope

In scope:

- **The dashboard loopback proxy**: the dashboard host's proxy on the loopback interface
  ([studio#21](https://github.com/Ocelle-HQ/studio/issues/21)).
- **The desktop webview and its Content Security Policy (CSP)**: the Tauri desktop host's webview and the CSP it loads
  under ([studio#15](https://github.com/Ocelle-HQ/studio/issues/15),
  [studio#20](https://github.com/Ocelle-HQ/studio/issues/20)).
- **The contract tooling's network path**: the code that fetches the public contract repository,
  [`scripts/contract/remote.mjs`](scripts/contract/remote.mjs).
- **CI and the supply chain**: the workflows under `.github/workflows/`, the frozen installs and the dependency
  age gate, as described in [`docs/ci.md`, "Supply chain"](docs/ci.md#supply-chain).

