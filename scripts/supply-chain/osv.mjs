// Network clients of the supply-chain gate (specs/003-security-age-exceptions, contracts/cli.md § Network, research
// R-02, R-04, R-05): api.osv.dev, registry.npmjs.org and the crates.io sparse index. Node built-ins only. Phase 2
// scaffold: signatures without behaviour.

export const OSV_API = 'https://api.osv.dev/v1';
export const NPM_REGISTRY = 'https://registry.npmjs.org';
export const CRATES_INDEX = 'https://index.crates.io';
export const POOL_SIZE = 8;
export const REQUEST_TIMEOUT_MS = 30_000;
export const DEADLINE_MS = 90_000;
export const DEADLINE_MESSAGE = 'supply-chain: deadline (90 s) exceeded';

/** The check could not verify (network or service error, malformed response, deadline): exit 2, fail closed. */
export class Unverifiable extends Error {
  constructor(message) {
    super(message);
    this.exitCode = 2;
  }
}

/** The sparse-index path of a crate (research R-05). */
export function indexPath(name) {
  throw new Error(`not implemented: indexPath(${name})`);
}

/** A request pool: at most `limit` requests in flight, a per-request timeout and one overall deadline. */
export function createPool(options) {
  void options;
  throw new Error('not implemented: createPool');
}

/** `/v1/vulns/{id}`: {defect: null | 'not found' | 'withdrawn' | 'osv id mismatch', record}. */
export async function fetchAdvisory(pool, osvId) {
  void pool;
  throw new Error(`not implemented: fetchAdvisory(${osvId})`);
}

/** `/v1/query` by package: every OSV record that lists it. */
export async function queryAdvisories(pool, ecosystem, name) {
  void pool;
  throw new Error(`not implemented: queryAdvisories(${ecosystem}, ${name})`);
}

/** The npm packument of `name`, or null when the registry answers 404. */
export async function fetchPackument(pool, name) {
  void pool;
  throw new Error(`not implemented: fetchPackument(${name})`);
}

/** The parsed sparse-index lines of crate `name`, or null when the index answers 404. */
export async function fetchIndex(pool, name) {
  void pool;
  throw new Error(`not implemented: fetchIndex(${name})`);
}
