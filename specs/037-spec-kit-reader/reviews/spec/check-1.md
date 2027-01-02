---
check: 1
verdict: issues
input_digest: sha256:df874e0cff85917f36ec4c1ced738c3c08d172e62ad36dc00b70d5fa4d24fd9d
---

# Spec check 1

First check of this spec; there are no earlier checks or fix notes. Also read: `checklists/requirements.md`, the
constitution (1.2.0), the read model under `contracts/spec-kit/read-model/` (`openapi.yaml`, `_defs.yaml`,
`ChangeEventReset.yaml`, `DocumentContentText.yaml`), 018's `data-model.md` (§ "Reads a change covers", § Errors) and
`scripts/spec-kit-contract/no-parse.mjs`.

**Confirmed against the contract:** the eight operations and their names; the four reads that declare a 404 and the
four operations that declare no refusal (018 data-model § Errors counts `streamChanges` among them, so US1 scenario 4
is right); `DOCUMENT_TEXT_CAP` 262144 (`x-document-text-cap`); the reset reasons `opened`, `gap`, `provider-restart`,
`overflow`; the `rawKind` values used in FR-007; the coverage of `document` F path used in US3 scenario 2; the
allow-list FR-023 extends exists as `REFERENCE_ALLOW_LIST`.

**Constitution:** no conflict found. FR-010 uses less than principle II allows (files only, no CLI), which is within
it. View states, long text, narrow width, keyboard, themes and Host/Origin refusal do not apply: no screen or host is
in scope (FR-028).

Line numbers are those of `spec.md` at the digest above.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | operator | FR-011 (lines 273-275); checklist "No [NEEDS CLARIFICATION] markers remain" unchecked | One `[NEEDS CLARIFICATION]` marker remains. Whether the heading outline is served decides whether this mission is a cross-runtime contract change (schema 0.2, FR-026 with both runtimes, generated TypeScript, stub) or leaves schema 0.1 unchanged. The plan cannot be scoped without it. | Ask the operator the question below and replace the marker with the answer and its date. |
| SPEC-1-02 | blocking | FR-015 fifth bullet (lines 294-295); Edge Cases "project root disappears" (lines 214-215); US3 scenarios; FR-022 | `reset` `provider-restart` has no observable trigger. The reader cannot tell that a new subscription "replaces one that ended because the reader's watcher was restarted" unless the API says so, and the spec never says when the reader restarts its watcher or how a subscription "ends" and is "reported as ended" (the contract has no such event). No acceptance scenario covers either, and FR-022's case list omits them, so a test that could fail cannot be written and the plan would have to invent the behaviour. | Define both in the spec as observable behaviour: when a subscription ends and what the subscriber receives (for example the stream closes with a stated end reason on the Rust API), and what makes the reader open a subscription with `provider-restart` (for example a caller flag, or a watcher restart within the reader). Add a US3 scenario for each and add them to FR-022. Or state that this mission never emits `provider-restart` and leave it to #35. |
| SPEC-1-03 | blocking | US3 scenario 3 (lines 129-130) against FR-014 (lines 286-288) and 018 data-model "Reads a change covers" | Adding or removing `tasks.md` in a feature alters `getTasks` F (`absent` to `present` or back). `documents` F does not cover `getTasks`; only `tasks` F or `document` F `tasks.md` does. FR-014 then requires the narrowest covering resource, `document` F `tasks.md`, while scenario 3 says a document added or removed gives a `changed` event for `documents` F. For that case the test has no single expected result. | Limit scenario 3 to documents whose addition alters no read outside `documents` F, and add the case of `tasks.md` created or deleted with its expected resource (`document` F `tasks.md`, as FR-014 gives), or state that both events are emitted. |
| SPEC-1-04 | note | US4 scenario 4 (line 177) | "Its memory use stays bounded by the caps" names no measurement, so no test can fail on it; SC-004 does not carry it. | Rephrase as something observable, for example: the reader reads at most the per-file read cap from any file and holds at most the capped number of entries; or drop the sentence. |
| SPEC-1-05 | note | FR-012 last sentence (lines 278-279) | "Passing the schema check never depends on the content of the repository" can be read as "the reader never returns `malformed` for any input" (which makes the `malformed` path reachable only through a reader defect) or as "the check itself is independent of content". The test for the `malformed` path depends on which. | Say it directly, for example: "For any repository content the reader serves a schema-valid document; `malformed` signals only a reader defect, and a test reaches it through a test seam." |
| SPEC-1-06 | note | FR-001 (lines 234-236), FR-002 (line 238) | The spec leaves the crate name to the plan but does not state principle VI's `studio-` crate prefix. | Add "with the `studio-` prefix (constitution VI)" to FR-001. |
| SPEC-1-07 | note | Header "Feature Branch" (line 3) | It names `claude/037-spec-kit-reader`; the current branch and `.specify/feature.json` are `037-spec-kit-reader`. | Correct the header to the actual branch. |
| SPEC-1-08 | note | FR-002 (lines 238-239) | "Architect Andy reviews the dependency edge" is a review-procedure detail, not a requirement on the reader. | Move it to the plan, or keep the requirement as "the dependency edge is reviewed as an architectural change". |

## Question for the operator

SPEC-1-01 (FR-011): "Does the reader serve a heading outline (level, text, line per heading) with a UTF-8 document's
content, which needs contract 0.2 on both sides, or does schema 0.1 stay unchanged, leaving screens to derive headings
from the text they already receive?"
