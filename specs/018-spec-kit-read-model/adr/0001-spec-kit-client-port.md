# ADR 0001 (mission 018): a separate `SpecKitClient` port

- **Status:** proposed with the plan. The plan gate accepts or replaces it, and the decision is final before tasks
  are generated (FR-010).
- **Context issue:** #33 (epic #32).
- **Deciders:** the operator, at the plan gate.

## Context

The mission shell depends on one client port, `MissionStatusClient` (`packages/mission-shell/src/client/port.ts`).
Its types are the generated `operations` of the vendored, pinned spec-kitty Mission Status contract:

- nine reads;
- `subscribe`;
- a five-value connection state.

About twenty files use it:

- the shell UI: `MissionShell.svelte`, `ui/mount.ts`;
- the controller: `shell-controller.ts`, `read-key.ts`;
- the stories, the testing helpers, the fixture adapter and their tests.

Mission 009 is changing several of them.

#33 asks for a port for the Spec Kit read model: either a separate `SpecKitClient`, or a provider-neutral subset of
`MissionStatusClient`. The Spec Kit model has different resources:

- features rather than missions;
- tasks rather than work packages;
- workflow runs;
- no drift report and no ops invocations;
- its own change events.

## Options

1. **A separate `SpecKitClient`** in `packages/mission-shell/src/client/spec-kit/`. It is typed from the generated
   Spec Kit operations and follows the same conventions as `MissionStatusClient`:
   - a read never rejects;
   - a `Result` is ok, refusal or unavailable;
   - a `Change` union carries `kind` as discriminator;
   - the same `connection` object.
2. **A provider-neutral subset.** Extract the shared reads (project, list, detail, documents, stream) into a generic
   `ProjectClient<Provider>`, and make `MissionStatusClient` extend it.
3. **One union client.** A single port carries both providers' operations, with a `provider` tag.

## Decision

**Option 1.**

## Consequences

- **`MissionStatusClient` is unchanged.** None of its consumers change, which satisfies FR-014. This mission doesn't
  touch the files mission 009 rewrites.
- **Port coverage.** The coverage test reuses `operationCoverage` from `client/coverage.ts` unchanged, with the Spec
  Kit routes and `SPEC_KIT_CLIENT_OPERATIONS`.
- **What it adds beside the existing port:**
  - a closed `SpecKitChange` union: `changed`, `reset`, `failed`;
  - a `SpecKitResult` that adds `unavailable: 'unsupported-version'` and `malformed` to the existing unavailable
    reasons;
  - not-found as a declared refusal (404) on the reads that take an identifier.
- **Choosing a client.** The shell gets no provider switch in this mission. 020 (#35) decides how the shell picks a
  client by project kind, at mount or `setClient`, and that is the place where a shared shape could later be
  extracted, if the screens show it is worth it.
- **Shared screens.** If they want one component for both providers, they adapt in the shell controller. They do
  not get it from a shared port type.
- **Cost.** Two ports have similar shapes, and their shared conventions (`Result`, `ConnectionState`) are imported
  from the existing `port.ts`, not copied. So the conventions can't drift, while the operations stay separate.

## Why not option 2

- It changes `MissionStatusClient` and its about twenty consumers, which overlaps mission 009.
- It forces a common vocabulary (missions and features, work packages and tasks) before any Spec Kit screen exists.
- The pinned spec-kitty types would then sit under a generic that its upstream doesn't know.

## Why not option 3

- Every consumer would have to narrow by provider on every call.
- Coverage would mix a pinned upstream contract with a Studio-owned one, which FR-008 keeps apart.
