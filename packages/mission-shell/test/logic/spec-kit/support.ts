// Shared helpers of the Spec Kit port tests (018 contracts/client-port.md § Tests): the generated JSON of
// contracts/fixtures as plain data, ajv over the bundle's component schemas, and a typed way to call any read of the stub
// with the flat params of a fixture read.
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import type { SpecKitParams, SpecKitReadOp, SpecKitResult } from '../../../src/client/spec-kit/port';
import type { SpecKitStub } from '../../../src/client/spec-kit/stub';

const FIXTURES = new URL('../../../../../contracts/fixtures/', import.meta.url);
const json = (name: string): unknown => JSON.parse(readFileSync(new URL(name, FIXTURES), 'utf8'));

/** The flat params of a fixture read, as spec-kit.fixtures.json writes them. */
export interface FlatParams {
  featureId?: string;
  path?: string;
}

/** One read of a situation: `{ op, params, document }`. */
export interface FixtureRead {
  op: SpecKitReadOp;
  params: FlatParams;
  document: Record<string, unknown>;
}

export interface FixturesDoc {
  count: number;
  situations: Record<string, FixtureRead[]>;
  replacements: Record<string, FixtureRead>;
}

export interface ChangesDoc {
  count: number;
  base: string;
  steps: { event: Record<string, unknown>; replace: string[] }[];
}

export interface RouteEntry {
  operationId: string;
  kind: string;
  responseSchema: string;
  refusals: Record<string, number[]>;
}

export interface RoutesDoc {
  count: number;
  operationIds: string[];
  routes: RouteEntry[];
}

export interface BundleDoc {
  components: { schemas: Record<string, { oneOf?: { properties?: Record<string, { const?: unknown }> }[] } & Record<string, unknown>> };
}

/** The generated JSON, read fresh on each call so a test may mutate its copy. */
export const loadFixtures = (): FixturesDoc => json('spec-kit.fixtures.json') as FixturesDoc;
export const loadChanges = (): ChangesDoc => json('spec-kit.changes.json') as ChangesDoc;
export const loadRoutes = (): RoutesDoc => json('spec-kit.routes.json') as RoutesDoc;
export const loadBundle = (): BundleDoc => json('spec-kit.openapi.json') as BundleDoc;

/** ajv over the bundle's component schemas, with the options of scripts/spec-kit-contract/check.mjs. */
export function createValidator(bundle: BundleDoc = loadBundle()): (schema: string, value: unknown) => string[] {
  const ajv = new Ajv2020({ strict: false, allErrors: true, discriminator: true });
  addFormats(ajv);
  const compiled = new Map<string, ReturnType<typeof ajv.compile>>();
  return (schema, value) => {
    const component = bundle.components.schemas[schema];
    if (!component) return [`no component schema ${schema}`];
    let validate = compiled.get(schema);
    if (!validate) {
      validate = ajv.compile(component);
      compiled.set(schema, validate);
    }
    return validate(value) ? [] : (validate.errors ?? []).map((e) => `${schema}${e.instancePath} ${e.message ?? ''}`);
  };
}

/** The port params of a read from the flat fixture params: `featureId` in the path, the document `path` in the query. */
export function paramsOf<Op extends SpecKitReadOp>(op: Op, flat: FlatParams): SpecKitParams<Op> {
  void op;
  const params: { path?: { featureId: string }; query?: { path: string } } = {};
  if (flat.featureId !== undefined) params.path = { featureId: flat.featureId };
  if (flat.path !== undefined) params.query = { path: flat.path };
  return params as SpecKitParams<Op>;
}

/** Calls the read `op` of the stub with flat params. */
export function read<Op extends SpecKitReadOp>(stub: SpecKitStub, op: Op, flat: FlatParams = {}): Promise<SpecKitResult<Op>> {
  const method = stub[op] as unknown as (p: SpecKitParams<Op>) => Promise<SpecKitResult<Op>>;
  return method.call(stub, paramsOf(op, flat));
}

/** The value of an ok result, or a thrown error naming what came back instead. */
export function valueOf<Op extends SpecKitReadOp>(result: SpecKitResult<Op>): Extract<SpecKitResult<Op>, { ok: true }>['value'] {
  if (!result.ok) throw new Error(`expected an ok result, got ${JSON.stringify(result)}`);
  return result.value;
}
