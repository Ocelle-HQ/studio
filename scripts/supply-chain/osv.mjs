// Network clients of the supply-chain gate (specs/003-security-age-exceptions, contracts/cli.md § Network, research
// R-02, R-04, R-05): api.osv.dev, registry.npmjs.org and the crates.io sparse index. Node built-ins only.
//
// Every request goes through one pool: at most 8 in flight, a 30 s timeout each, one 90 s deadline from the pool's
// creation (the start of the online step); at the deadline every pending request is aborted and fails with
// `supply-chain: deadline (90 s) exceeded`. `fetch` and the timers are injected, so tests never wait in real time. No
// retry: an error is never turned into a pass. A 404 is an answer (the record or package does not exist); any other
// HTTP error, a network error, a timeout or a response of the wrong shape is `Unverifiable` (exit 2, fail closed).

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

/** The sparse-index path of a crate (research R-05): 1/a, 2/ab, 3/a/abc, se/rd/serde; names are lower-cased. */
export function indexPath(name) {
  const n = String(name).toLowerCase();
  if (n.length === 1) return `1/${n}`;
  if (n.length === 2) return `2/${n}`;
  if (n.length === 3) return `3/${n[0]}/${n}`;
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n}`;
}

const realTimers = { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h) };
const unref = (h) => {
  if (h && typeof h.unref === 'function') h.unref();
  return h;
};

/**
 * A request pool. `request(url, init)` resolves to {status, text} for any HTTP answer and rejects with Unverifiable on
 * a network error, a timeout or the deadline. `close()` clears every timer.
 */
export function createPool({ fetch = globalThis.fetch, limit = POOL_SIZE, requestTimeoutMs = REQUEST_TIMEOUT_MS, deadlineMs = DEADLINE_MS, timers = realTimers } = {}) {
  const queue = [];
  const active = new Set();
  let running = 0;
  let expired = false;

  const deadline = unref(timers.setTimeout(() => {
    expired = true;
    const error = new Unverifiable(DEADLINE_MESSAGE);
    for (const job of active) job.abort(error);
    for (const job of queue.splice(0)) job.reject(error);
  }, deadlineMs));

  const next = () => {
    // One pass per queued job at most: `left` bounds the passes, `queue.length` keeps the loop independent of the
    // pool's invariant, and the deadline is checked in the body (SonarCloud S2189).
    for (let left = queue.length; left > 0 && queue.length > 0 && running < limit; left -= 1) {
      if (expired) break;
      const job = queue.shift();
      running += 1;
      job.start().finally(() => {
        running -= 1;
        next();
      });
    }
  };

  function request(url, init = {}) {
    if (expired) return Promise.reject(new Unverifiable(DEADLINE_MESSAGE));
    return new Promise((resolve, reject) => {
      const job = { reject };
      job.start = async () => {
        const controller = new AbortController();
        let failed = null;
        let stop;
        const stopped = new Promise((_, rej) => {
          stop = rej;
        });
        job.abort = (error) => {
          if (failed) return;
          failed = error;
          controller.abort(error);
          stop(error);
        };
        active.add(job);
        const timer = unref(timers.setTimeout(() => job.abort(new Unverifiable(`timeout (${requestTimeoutMs / 1000} s): ${url}`)), requestTimeoutMs));
        try {
          const answer = (async () => {
            const res = await fetch(url, { ...init, signal: controller.signal });
            return { status: res.status, text: await res.text() };
          })();
          answer.catch(() => {}); // the race below reports the failure once
          resolve(await Promise.race([answer, stopped]));
        } catch (err) {
          if (failed) reject(failed instanceof Error ? failed : new Unverifiable(String(failed)));
          else reject(err instanceof Unverifiable ? err : new Unverifiable(`network error: ${url}: ${err?.message ?? err}`));
        } finally {
          timers.clearTimeout(timer);
          active.delete(job);
        }
      };
      queue.push(job);
      next();
    });
  }

  function close() {
    timers.clearTimeout(deadline);
  }

  return { request, close };
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isString = (v) => typeof v === 'string';

/** Parse a JSON body; malformed JSON cannot be verified. */
function json(text, url) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Unverifiable(`malformed JSON from ${url}`);
  }
}

/** GET (or `init`) `url`; null on 404, the body text on 200, Unverifiable on anything else. */
async function get(pool, url, init) {
  const r = await pool.request(url, init);
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Unverifiable(`HTTP ${r.status} from ${url}`);
  return r.text;
}

/** An OSV record of the shape the checks read: id, modified, aliases (optional) and affected blocks. */
function osvRecord(doc, url) {
  const blockOk = (b) => isObject(b) && isObject(b.package) && isString(b.package.ecosystem) && isString(b.package.name)
    && (b.ranges === undefined || (Array.isArray(b.ranges) && b.ranges.every((r) => isObject(r) && isString(r.type) && Array.isArray(r.events))))
    && (b.versions === undefined || (Array.isArray(b.versions) && b.versions.every(isString)));
  const ok = isObject(doc) && isString(doc.id) && isString(doc.modified)
    && (doc.aliases === undefined || (Array.isArray(doc.aliases) && doc.aliases.every(isString)))
    && (doc.withdrawn === undefined || doc.withdrawn === null || isString(doc.withdrawn))
    && Array.isArray(doc.affected) && doc.affected.every(blockOk);
  if (!ok) throw new Unverifiable(`not an OSV record from ${url}`);
  return doc;
}

/** `/v1/vulns/{id}`: {defect: null | 'advisory not found' | 'withdrawn' | 'osv id mismatch', record}. */
export async function fetchAdvisory(pool, osvId) {
  const url = `${OSV_API}/vulns/${encodeURIComponent(osvId)}`;
  const text = await get(pool, url);
  if (text === null) return { defect: 'advisory not found', record: null };
  const record = osvRecord(json(text, url), url);
  if (record.withdrawn) return { defect: 'withdrawn', record };
  if (record.id !== osvId) return { defect: 'osv id mismatch', record };
  return { defect: null, record };
}

const OSV_ECOSYSTEM = { npm: 'npm', cargo: 'crates.io' };

/** `/v1/query` by package (every page): every OSV record that lists it. */
export async function queryAdvisories(pool, ecosystem, name) {
  const url = `${OSV_API}/query`;
  const records = [];
  let token;
  for (let page = 0; page < 100; page += 1) {
    const body = { package: { ecosystem: OSV_ECOSYSTEM[ecosystem] ?? ecosystem, name }, ...(token ? { page_token: token } : {}) };
    const r = await pool.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status !== 200) throw new Unverifiable(`HTTP ${r.status} from ${url}`);
    const doc = json(r.text, url);
    if (!isObject(doc) || (doc.vulns !== undefined && !Array.isArray(doc.vulns))) throw new Unverifiable(`unexpected answer from ${url}`);
    for (const v of doc.vulns ?? []) records.push(osvRecord(v, url));
    if (!isString(doc.next_page_token) || doc.next_page_token === '') return records;
    token = doc.next_page_token;
  }
  throw new Unverifiable(`too many pages from ${url}`);
}

/** The npm packument of `name`, or null when the registry answers 404. */
export async function fetchPackument(pool, name) {
  const url = `${NPM_REGISTRY}/${String(name).replace('/', '%2f')}`;
  const text = await get(pool, url);
  if (text === null) return null;
  const doc = json(text, url);
  if (!isObject(doc) || !isObject(doc.versions) || !isObject(doc.time)) throw new Unverifiable(`not a packument from ${url}`);
  return doc;
}

/** The parsed sparse-index lines of crate `name`, or null when the index answers 404. */
export async function fetchIndex(pool, name) {
  const url = `${CRATES_INDEX}/${indexPath(name)}`;
  const text = await get(pool, url);
  if (text === null) return null;
  return text.split('\n').filter((l) => l.trim() !== '').map((line) => {
    const doc = json(line, url);
    if (!isObject(doc) || !isString(doc.name) || !isString(doc.vers)) throw new Unverifiable(`not a sparse-index line from ${url}`);
    return doc;
  });
}
