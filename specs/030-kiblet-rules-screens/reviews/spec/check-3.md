---
check: 3
verdict: clean
input_digest: sha256:d55b436c69c68bfc86189cf0c17ca165691a3ffca7eb3f877a01a9c34baa0dc3
---

# Spec check 3

"Owner interface" is Kiblet's `openapi/owner.yaml` at `72fabc3`, the commit the spec names.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md FR-040, US2-12, FR-029 | FR-040 also covers a new version that applies to no public project, for example a rule for all projects that is changed to one private project. The scenario (US2-12) covers only a version that applies to a public project, and FR-029 asks for one fixture. The other case, where no question about public projects follows, could stay untested. | Plan a test for both cases: with and without a later question about public projects. |
| SPEC-3-02 | note | spec.md US3-2, US7-4, US7-6 | US7-4 says that an answer on its way keeps its state when Kiblet goes offline. US7-6 does not say this for a sign-in that ends for another reason while an answer is on its way. "Offers no answer" holds in both readings; only the message differs. | Treat it as in US7-4: "on its way" stays until the result arrives. |

## Findings of check 2

The blocking finding SPEC-2-01 is resolved as the fix note says: the loss is said before the yes and before the save
(FR-040, US2-12, US5-8), when a yes is offered without the public statement (FR-015), and at the button that declines
(US4-4), with a fixture (FR-029). SPEC-2-02 to SPEC-2-14 are resolved in the places the note names. The table of
refusals in FR-020 agrees with the owner interface.
