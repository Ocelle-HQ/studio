---
kind: docs-only
reason: Phase 9 (US9, T066-T069) amends constitution principle VI and its version line only, with the operator-approved wording (operator round, F-1 and A1 option a), plus the feature records. No test could observe a behaviour change; reviewer-renata checks the applied text against FR-031 and US9 s1-s3.
---

# Phase 9: TDD exemption (docs-only)

Phase 9 appends the operator-approved screen-by-screen rename permission to principle VI of
`.specify/memory/constitution.md` and moves the version line to 1.1.0, in commit 44be970. Every changed path is Markdown;
`tdd-check.sh` verifies the `docs-only` kind mechanically. The constitution guard (`constitution-ii.test.mjs`) still
passes 9/9.
