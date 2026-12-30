# Contract: exit mapping for browser tools (032; extends spec 014's contract)

Spec 014's contract (0 / 1 / 2, unusable outranks failed, worst suite decides) applies unchanged. Additions:

| Condition | Tool exit | Signal / cause |
|---|---|---|
| no cached build with both `chromium-R` and `chromium_headless_shell-R` and `INSTALLATION_COMPLETE` | 2 (every browser tool of the run) | cause `no-browser` |
| launch check fails (spawn error, crash, not executable, 30 s timeout) | 2 | cause `launch-failed` |
| pinned build differs from the launched one, launch check passes | as the tests give | log `browser: pinned <p>, launched <R>` |
| vitest report missing, zero tests, file-level error, non-zero exit without failed test, unhandled error | 2 | as 014 D5/D14 |
| `Failed to resolve import "<bare>"`, dependency-scan "could not be resolved", "Cannot find package" for a bare specifier, in any message of the file | 2 | `missing-package` |
| failed assertion, no unusable signal | 1 | — |
| all passed | 0 | — |

The JSON report's `success` field is never read. The suite exit is the worst of its tools and of the browser start.

## tdd-check base run (final tests on base)

- Spec 014 FR-018 applies to `logic`, `mission-ui/unit`, `mission-ui/perf`, `mission-shell/unit`, with
  `browser.started` required (032 FR-018).
- 032 FR-017 (`workspace-deep`, phase 4) applies to node/contract, every vitest tool and svelte-check TS2307.
