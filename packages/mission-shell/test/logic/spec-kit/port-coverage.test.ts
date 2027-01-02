// Port coverage of the Spec Kit port (018 contracts/client-port.md § Coverage; FR-011, SC-003, research R15): the port's
// hand-written lists (src/contract/spec-kit-port.ts) against the generated files, which are the oracle and never a hand
// list. Three comparisons and two seeded mutations; each failure names what is missing. The type tests are checked by
// `pnpm --filter @moes-media/mission-shell typecheck` (svelte-check over test/**).
import { describe, expect, it } from 'vitest';
import type { components } from '@moes-media/mission-ui/src/contract/spec-kit.types.generated';
import { operationCoverage } from '../../../src/client/coverage';
import type { SpecKitChange, SpecKitClient, SpecKitNotFoundOp, SpecKitReadOp } from '../../../src/client/spec-kit/port';
import type { SpecKitStubFailure } from '../../../src/client/spec-kit/stub';
import {
  SPEC_KIT_CHANGE_KINDS,
  SPEC_KIT_CLIENT_OPERATIONS,
  SPEC_KIT_FAILURE_KINDS,
  SPEC_KIT_NOT_FOUND_OPS,
  SPEC_KIT_READ_OPS,
  SPEC_KIT_RESOURCE_TYPES,
} from '../../../src/contract/spec-kit-port';
import * as shell from '../../../src/index';
import * as testing from '../../../src/testing';
import { loadBundle, loadRoutes, type BundleDoc } from './support';

/** Two-way type equality: true only when A and B are the same type. */
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

/** The port-only change kind: it ends a stream and is no event of the schema. */
const PORT_ONLY_KIND = 'failed';

/** The string const of `tag` in every branch of the union component `name` of the bundle. */
function branchConsts(bundle: BundleDoc, name: string, tag: string): string[] {
  const branches = bundle.components.schemas[name]?.oneOf ?? [];
  return branches.map((branch) => String(branch.properties?.[tag]?.const));
}

/** One message per value the schema has and the port lacks, and per value the port has and the schema lacks. */
function valueCoverage(label: string, port: readonly string[], schema: readonly string[]): string[] {
  const have = new Set(port);
  const want = new Set(schema);
  const missing = [...want].filter((v) => !have.has(v)).map((v) => `coverage: missing ${label} ${v}`);
  const extra = [...have].filter((v) => !want.has(v)).map((v) => `coverage: extra ${label} ${v}`);
  return [...missing.sort(), ...extra.sort()];
}

const portChangeKinds = (): string[] => SPEC_KIT_CHANGE_KINDS.filter((kind: string) => kind !== PORT_ONLY_KIND);

describe('the port covers the contract (FR-011)', () => {
  it('maps exactly the operationIds of spec-kit.routes.json, naming any it lacks', () => {
    const ids = loadRoutes().operationIds;
    const problems = operationCoverage(Object.values(SPEC_KIT_CLIENT_OPERATIONS), ids);
    expect(problems, problems.join('\n')).toEqual([]);
    expect(ids.length).toBeGreaterThan(0);
    expect(Object.keys(SPEC_KIT_CLIENT_OPERATIONS)).toHaveLength(ids.length);
  });

  it('knows exactly the kind of every ChangeEvent branch of the bundle, plus the port-only failed', () => {
    const schema = branchConsts(loadBundle(), 'ChangeEvent', 'kind');
    const problems = valueCoverage('ChangeEvent.kind', portChangeKinds(), schema);
    expect(problems, problems.join('\n')).toEqual([]);
    expect(schema.length).toBeGreaterThan(0);
    expect(SPEC_KIT_CHANGE_KINDS).toContain(PORT_ONLY_KIND);
  });

  it('knows exactly the type of every ResourceRef branch of the bundle', () => {
    const schema = branchConsts(loadBundle(), 'ResourceRef', 'type');
    const problems = valueCoverage('ResourceRef.type', SPEC_KIT_RESOURCE_TYPES, schema);
    expect(problems, problems.join('\n')).toEqual([]);
    expect(schema.length).toBeGreaterThan(0);
  });
});

describe('seeded mutations (research R15, SC-003: 2 of 2 caught)', () => {
  it('an extra route fails and names the operation', () => {
    const mutated = [...loadRoutes().operationIds, 'seededExtraOperation'];
    expect(operationCoverage(Object.values(SPEC_KIT_CLIENT_OPERATIONS), mutated)).toEqual(['coverage: missing operation seededExtraOperation']);
  });

  it('an extra ChangeEvent branch with a new kind fails and names the kind', () => {
    const bundle = loadBundle();
    const union = bundle.components.schemas.ChangeEvent;
    expect(union?.oneOf?.length).toBeGreaterThan(0);
    union?.oneOf?.push({ properties: { kind: { const: 'seeded-kind' } } });
    expect(valueCoverage('ChangeEvent.kind', portChangeKinds(), branchConsts(bundle, 'ChangeEvent', 'kind'))).toEqual([
      'coverage: missing ChangeEvent.kind seeded-kind',
    ]);
  });
});

describe('the port lists and the port types agree', () => {
  it('the reads are the operations table minus subscribe, and subscribe is streamChanges', () => {
    const methods = Object.keys(SPEC_KIT_CLIENT_OPERATIONS);
    expect([...SPEC_KIT_READ_OPS]).toEqual(methods.filter((method) => method !== 'subscribe'));
    expect(SPEC_KIT_READ_OPS).toHaveLength(7);
    expect((SPEC_KIT_CLIENT_OPERATIONS as Record<string, string>).subscribe).toBe('streamChanges');
    const reads: Expect<Equal<(typeof SPEC_KIT_READ_OPS)[number], SpecKitReadOp>> = true;
    const table: Expect<Equal<keyof typeof SPEC_KIT_CLIENT_OPERATIONS, Exclude<keyof SpecKitClient, 'connection'>>> = true;
    expect([reads, table]).toEqual([true, true]);
  });

  it('the not-found reads are exactly the routes that declare a NotFound 404', () => {
    const declared = loadRoutes()
      .routes.filter((route) => route.refusals.NotFound?.includes(404))
      .map((route) => route.operationId);
    expect([...SPEC_KIT_NOT_FOUND_OPS].sort()).toEqual(declared.sort());
    expect(SPEC_KIT_NOT_FOUND_OPS).toHaveLength(4);
    const exact: Expect<Equal<(typeof SPEC_KIT_NOT_FOUND_OPS)[number], SpecKitNotFoundOp>> = true;
    expect(exact).toBe(true);
  });

  it('the change kinds equal SpecKitChange kind, and the resource types equal the generated ResourceRef type', () => {
    const kinds: Expect<Equal<(typeof SPEC_KIT_CHANGE_KINDS)[number], SpecKitChange['kind']>> = true;
    const types: Expect<Equal<(typeof SPEC_KIT_RESOURCE_TYPES)[number], components['schemas']['ResourceRef']['type']>> = true;
    expect([kinds, types]).toEqual([true, true]);
    expect(SPEC_KIT_CHANGE_KINDS).toHaveLength(3);
    expect(SPEC_KIT_RESOURCE_TYPES).toHaveLength(7);
  });

  it("the failure kinds equal the kinds of the stub's fail option", () => {
    type Kinds = Exclude<SpecKitStubFailure<SpecKitNotFoundOp>, { unsupportedVersion: string }> | 'unsupported-version';
    const exact: Expect<Equal<(typeof SPEC_KIT_FAILURE_KINDS)[number], Kinds>> = true;
    expect(exact).toBe(true);
    expect([...SPEC_KIT_FAILURE_KINDS].sort()).toEqual(['malformed', 'not-found', 'service-missing', 'transport', 'unsupported-version']);
  });
});

describe('entry surface (FR-012, CODE-BOUNDARY-003)', () => {
  it('`.` exposes the port, its lists, checkEnvelope and createSeqTracker, and no stub', () => {
    const keys = Object.keys(shell);
    for (const name of ['SPEC_KIT_CLIENT_OPERATIONS', 'SPEC_KIT_READ_OPS', 'SPEC_KIT_NOT_FOUND_OPS', 'SPEC_KIT_CHANGE_KINDS', 'SPEC_KIT_RESOURCE_TYPES', 'SPEC_KIT_FAILURE_KINDS']) {
      expect(keys, name).toContain(name);
    }
    expect(shell.SPEC_KIT_CLIENT_OPERATIONS).toBe(SPEC_KIT_CLIENT_OPERATIONS);
    expect(typeof shell.checkEnvelope).toBe('function');
    expect(typeof shell.createSeqTracker).toBe('function');
    expect(keys).not.toContain('createSpecKitStub');
  });

  it('`./testing` exposes createSpecKitStub', () => {
    expect(typeof testing.createSpecKitStub).toBe('function');
    expect(Object.keys(testing)).toContain('createSpecKitStub');
  });
});
