# Spec Kit read model

What Studio can show about a GitHub Spec Kit project: the project, its features, their documents and tasks, workflow
runs, and a change stream. It is the contract between the reader of mission 019 and the Spec Kit screens, and plays the
role the vendored Mission Status contract plays for Spec Kitty.

## Ownership

Studio owns this contract. It is neither vendored nor pinned to an upstream contract (FR-001): nothing under
`contracts/spec-kit/` comes from `contracts/spec-kitty/`, and the vendored tooling's pin, drift and verify-remote
checks never read it (FR-008). Its own generation and check live in `scripts/spec-kit-contract/`, chained into
`pnpm contract:generate`, `pnpm contract:check` and `pnpm test:contract`, so the `contract` CI gate runs them.

Under constitution III the schema, the generated types, the examples and the Rust structs of `studio_core::spec_kit`
change together, in one pull request.

## Version policy

`read-model/openapi.yaml` `info.version` is the contract version; it starts at `0.1.0`. Every document carries its
major.minor as `schemaVersion` (`"0.1"`): every response document, every change event and the `NotFound` body.

- **While the major is 0, every schema change is breaking** and raises the minor: adding, removing or renaming a
  field, an operation, an enum value or a change-event resource type; changing optionality; changing a type or a
  range; changing the stage derivation table. Every object is closed (`additionalProperties: false`, and
  `deny_unknown_fields` in Rust), so there is no non-breaking change in 0.x.
- From 1.0 on, a breaking change raises the major. Which changes are non-breaking from then on is decided when 1.0 is
  declared, as a contract change.
- **Consumers** compare `schemaVersion` exactly with the major.minor they were built for. On a mismatch the port
  returns `unsupported-version` with the version it received, and never the data; on the stream it delivers `failed`
  and the stream ends.
- `read-model/CHANGELOG.md` records every version, newest first; the check fails when its newest entry is not
  `info.version`.

## Layout

```text
contracts/spec-kit/
├── README.md                     # this file
├── read-model/
│   ├── openapi.yaml              # 8 operations; components name every schema
│   ├── schemas/*.yaml            # one file per component schema; _defs.yaml holds the shared scalars
│   ├── examples/*.yaml           # <Schema>.<name>.yaml, at least one per component, one truncated document
│   ├── stage-derivation.md       # the normative stage derivation table (FR-003a)
│   ├── stage-derivation.yaml     # its machine form, the input of the derivation check
│   ├── changes.yaml              # the stub's scripted change sequence (base situation and six steps)
│   └── CHANGELOG.md
└── fixtures/
    ├── PROVENANCE.md             # how the raw trees were made; the model-to-raw mapping table
    ├── model/<situation>/*.yaml  # hand-authored reads { op, params, document }, one complete view per situation
    │   └── steps/*.yaml          # (tasks-in-progress only) the change script's replacement documents
    └── raw/<situation>/          # Spec Kit 1.4.8 output, committed as evidence; nothing in Studio reads it
```

The six situations are `empty-project`, `spec-only`, `tasks-in-progress`, `with-checklists`, `with-workflow-run` and
`unknown-content` (US3 scenario 5). The raw trees are kept for people to compare against: `no-parse.mjs` fails when a
file outside its allow-list names their path, and `no-copy.mjs` fails when fixture text repeats 200 characters of a
Studio `specs/`, `ops/` or `triage/` document.

Generated from it by `pnpm contract:generate`, and byte-compared by `pnpm contract:check`:

- `contracts/fixtures/spec-kit.openapi.json`: the bundle, every `$ref` inlined, with `x-count`;
- `contracts/fixtures/spec-kit.examples.json` and `contracts/fixtures/spec-kit.routes.json`, each with its `count`;
- `contracts/fixtures/spec-kit.fixtures.json`: every model read, `{ count, situations, replacements }`;
- `contracts/fixtures/spec-kit.changes.json`: the change script, `{ count, base, steps }`;
- `packages/mission-ui/src/contract/spec-kit.types.generated.ts`: the TypeScript types (openapi-typescript);
- `packages/mission-shell/src/contract/spec-kit.generated.ts`: the schema-derived runtime constants.


## Rules the check enforces

- Every example validates with ajv against its component schema, carries the contract's `schemaVersion`, and every
  component has an example.
- The construct rule (`scripts/spec-kit-contract/rust-safe.mjs`): closed objects, no `null`, a string discriminator in
  every union, a range on every integer, no `allOf`, `not`, `if`/`then`/`else`, `patternProperties` or non-integer
  `number`.
- The stage of every feature agrees with `stage-derivation.yaml` (`derivation.mjs`).
- Every `UnknownValue` reason is in its field's set, and the cross-operation coherence rules
  (`coherence.mjs`).
- A `DocumentContent` text: at most `DOCUMENT_TEXT_CAP` (262144) UTF-8 bytes when truncated, and exactly `size` bytes
  when not.
- A `NotFound` body names a `feature` or a `document` resource.
- Every model file validates against the response schema of its operation; each situation satisfies coherence rules 1
  to 6; every model file has a row in the PROVENANCE.md mapping table and every row a model file; all six situations
  exist.
- The change script opens with `reset` `opened` at seq 1, each seq follows the last, every event validates as a
  `ChangeEvent`, each replacement is a read its event covers, and the view after every step satisfies rules 1 to 4,
  rule 6 and the derivation invariants.
- At least one document is validated; zero is a failure (exit 2).
