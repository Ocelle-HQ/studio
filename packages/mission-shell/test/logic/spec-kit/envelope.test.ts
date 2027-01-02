// The envelope check of the Spec Kit port (018 contracts/client-port.md § Envelope check; data-model.md § Version field;
// research R2; PLAN-TESTABILITY-1-003 (a)), the stub's bad documents routed through it (US2 scenario 6), and the
// connection state each outcome leaves (ADR 0001, contracts/client-port.md § Port, Connection state).
import { describe, expect, it } from 'vitest';
import { checkEnvelope, specKitConnectionStateAfter, type SpecKitReadOp } from '../../../src/client/spec-kit/port';
import { createSpecKitStub, type SpecKitStubOptions } from '../../../src/client/spec-kit/stub';
import { SPEC_KIT_SCHEMA_VERSION } from '../../../src/contract/spec-kit.generated';
import { loadFixtures, loadRoutes, read, type FlatParams } from './support';

const fixtures = loadFixtures();
const READS = loadRoutes()
  .routes.filter((r) => r.kind === 'read')
  .map((r) => r.operationId as SpecKitReadOp);
const baseParams = (op: SpecKitReadOp): FlatParams => fixtures.situations['tasks-in-progress']?.find((r) => r.op === op)?.params ?? {};
const failOn = (op: SpecKitReadOp, failure: unknown): SpecKitStubOptions => ({ fail: { [op]: failure } as NonNullable<SpecKitStubOptions['fail']> });

describe('checkEnvelope (research R2)', () => {
  it('accepts the supported version "0.1"', () => {
    expect(SPEC_KIT_SCHEMA_VERSION).toBe('0.1');
    expect(checkEnvelope({ schemaVersion: '0.1', features: [] })).toEqual({ ok: true });
  });

  it.each(['1.0', '0.2', '0.10', '1.1'])('returns unsupported-version with received %s, and no value', (version) => {
    expect(checkEnvelope({ schemaVersion: version, features: [] })).toEqual({ ok: false, unavailable: 'unsupported-version', received: version });
  });

  it.each([
    ['a missing schemaVersion', { features: [] }],
    ['a numeric schemaVersion', { schemaVersion: 0.1 }],
    ['a schemaVersion that is not <digits>.<digits>', { schemaVersion: '0.1.0' }],
    ['an empty schemaVersion', { schemaVersion: '' }],
  ])('returns malformed, naming the field, for %s', (_label, doc) => {
    const result = checkEnvelope(doc);
    expect(result).toMatchObject({ ok: false, unavailable: 'malformed' });
    expect((result as { detail: string }).detail).toContain('schemaVersion');
    expect(result).not.toHaveProperty('value');
  });

  it.each([
    ['null', null],
    ['a string', '0.1'],
    ['an array', [{ schemaVersion: '0.1' }]],
    ['a number', 1],
  ])('returns malformed for a document that is not an object: %s', (_label, doc) => {
    const result = checkEnvelope(doc);
    expect(result).toMatchObject({ ok: false, unavailable: 'malformed' });
    expect((result as { detail: string }).detail.length).toBeGreaterThan(0);
  });
});

describe("the stub routes injected bad documents through checkEnvelope (US2 scenario 6)", () => {
  it.each(['1.0', '0.2'])('{ unsupportedVersion: %s } returns unsupported-version with that received and no value, on every read', async (version) => {
    expect(READS).toHaveLength(7);
    for (const op of READS) {
      const stub = createSpecKitStub(failOn(op, { unsupportedVersion: version }));
      expect(await read(stub, op, baseParams(op)), op).toEqual({ ok: false, unavailable: 'unsupported-version', received: version });
      expect(stub.connection.state, op).toBe('degraded: contract-mismatch');
    }
  });

  it("'malformed' (no schemaVersion) returns malformed and no value, on every read", async () => {
    expect(READS).toHaveLength(7);
    for (const op of READS) {
      const stub = createSpecKitStub(failOn(op, 'malformed'));
      const result = await read(stub, op, baseParams(op));
      expect(result, op).toMatchObject({ ok: false, unavailable: 'malformed' });
      expect((result as { detail: string }).detail, op).toContain('schemaVersion');
      expect(result, op).not.toHaveProperty('value');
      expect(stub.connection.state, op).toBe('degraded: contract-mismatch');
    }
  });

  it('a refusal body with an unsupported version is reported as unsupported-version, not as a refusal', async () => {
    const stub = createSpecKitStub({ fail: { getFeature: { unsupportedVersion: '1.0' } } });
    expect(await read(stub, 'getFeature', { featureId: '999-not-here' })).toEqual({ ok: false, unavailable: 'unsupported-version', received: '1.0' });
  });

  it('the connection state moves back to connected after a good read, and onChange reports each move', async () => {
    const stub = createSpecKitStub({ fail: { getProject: 'malformed' } });
    const states: string[] = [];
    stub.connection.onChange((s) => states.push(s));
    expect(stub.connection.state).toBe('connected');
    await read(stub, 'getProject');
    await read(stub, 'listFeatures');
    expect(states).toEqual(['degraded: contract-mismatch', 'connected']);
    expect(stub.connection.state).toBe('connected');
  });
});

describe('specKitConnectionStateAfter (ADR 0001)', () => {
  it('maps every outcome to the connection state of contracts/client-port.md', () => {
    const body = { schemaVersion: '0.1', type: 'not-found', title: 'No such document', resource: { type: 'feature', featureId: '099-missing' } };
    const rows = [
      [{ ok: true, value: { schemaVersion: '0.1', features: [] } }, 'connected'],
      [{ ok: false, refusal: { status: 404, body } }, 'connected'],
      [{ ok: false, unavailable: 'service-missing' }, 'degraded: service-missing'],
      [{ ok: false, unavailable: 'transport' }, 'reconnecting'],
      [{ ok: false, unavailable: 'malformed', detail: 'schemaVersion is missing' }, 'degraded: contract-mismatch'],
      [{ ok: false, unavailable: 'unsupported-version', received: '1.0' }, 'degraded: contract-mismatch'],
      [{ kind: 'failed', reason: 'malformed' }, 'degraded: contract-mismatch'],
      [{ kind: 'failed', reason: 'unsupported-version', received: '0.2' }, 'degraded: contract-mismatch'],
      [{ kind: 'failed', reason: 'unavailable' }, 'reconnecting'],
    ] as const;
    expect(rows.map(([outcome]) => specKitConnectionStateAfter(outcome as Parameters<typeof specKitConnectionStateAfter>[0]))).toEqual(rows.map(([, state]) => state));
  });
});
