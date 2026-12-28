---
kind: docs-only
reason: Phase 6 (US6, T036-T039) changes only prose, docs/development-workflow.md and the two flow skills .claude/skills/ocelle-run/SKILL.md and .claude/skills/ocelle-land/SKILL.md, plus the feature records; no test could observe a behaviour change. The mechanical part of US6 s3 (the skills name only landed implementer profiles) is already enforced by sync-check check 9 and its tests from phase 3 (T020), and the spec (FR-015, US6 independent test) has the described text verified by review, with sync-check and the hygiene scan green.
---

# Phase 6: TDD exemption (docs-only)

Phase 6 updates the governance documentation and the two flow skills so that they describe implementer routing,
the routing record `route.json`, both flows' route steps, the operator-round exception and the per-phase review
lenses and areas. Every changed path is Markdown; `tdd-check.sh` verifies the `docs-only` kind mechanically (no file
outside the feature records other than `.md`, `docs/` or `LICENSE` changed since `base.sha`).

The checks the phase names (T039): `node tooling/speckit/bin/sync-check.mjs` (check 9: the profiles the flow skills
name have agent files) and the hygiene scan (`npm run hygiene`), both run on the implementation commit.
