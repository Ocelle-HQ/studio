---
kind: docs-only
reason: Op 017 is class docs-only. Phase 1 changes prose in one file (kitty-specs/LEGACY-REFERENCES.md) and the op's own records; no code, configuration, contract or test changes, so there is no behaviour a test could observe.
---

# Phase 1: TDD exemption

The phase rewords line 11 of `kitty-specs/LEGACY-REFERENCES.md` and adds one dated note to it. Nothing a test could
observe changes. `tdd-check.sh` verifies mechanically that only documentation changed since the base commit. The
existing `scripts/hygiene/legacy-refs.test.mjs` reads this file; it is run as a check, not as a red test.
