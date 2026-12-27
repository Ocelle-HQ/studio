// The supply-chain gate's network clients (specs/003-security-age-exceptions, contracts/cli.md § Network, research
// R-02, R-04, R-05, data-model.md § Online check results): OSV, the npm registry and the crates.io sparse index read
// through one pool with an injected fetch and injected timers. No test opens a socket or waits in real time.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEADLINE_MESSAGE, Unverifiable, createPool, fetchAdvisory, fetchIndex, fetchPackument, indexPath, queryAdvisories,
} from './osv.mjs';

const GHSA = 'GHSA-2345-6789-cfgh';
const RECORD = {
  id: GHSA,
  aliases: ['CVE-2026-1234'],
  modified: '2026-12-01T00:00:00Z',
  affected: [{ package: { ecosystem: 'npm', name: 'fixme' }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '1.2.5' }] }] }],
};

/** Fake timers: nothing fires until the test fires it. */
function fakeTimers() {
  let seq = 0;
  const pending = new Map();
  return {
    pending,
    setTimeout(fn, ms) {
      seq += 1;
      pending.set(seq, { fn, ms });
      return seq;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    fire(ms) {
      for (const [id, t] of [...pending]) {
        if (t.ms === ms) {
          pending.delete(id);
          t.fn();
        }
      }
    },
  };
}

/** A fetch answering from `routes` (url -> JSON value, string, Response or function); unknown URLs answer 404. */
function fakeNet(routes = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? 'GET', body: init.body, signal: init.signal });
    const r = routes[String(url)];
    if (r === undefined) return new Response('{"message":"not found"}', { status: 404 });
    if (typeof r === 'function') return r(init);
    if (r instanceof Response) return r;
    return new Response(typeof r === 'string' ? r : JSON.stringify(r), { status: 200 });
  };
  return { fetch, calls };
}

const pool = (fetch, timers = fakeTimers()) => createPool({ fetch, timers });
const isUnverifiable = (e) => e instanceof Unverifiable && e.exitCode === 2;
const tick = () => new Promise((r) => setImmediate(r));
async function until(cond) {
  for (let i = 0; i < 200 && !cond(); i += 1) await tick();
}

// --- OSV ---------------------------------------------------------------------------------------------------------

test('fetchAdvisory reads /v1/vulns/{id} and returns the live record with no defect', async () => {
  const net = fakeNet({ [`https://api.osv.dev/v1/vulns/${GHSA}`]: RECORD });
  const r = await fetchAdvisory(pool(net.fetch), GHSA);
  assert.equal(r.defect, null);
  assert.deepEqual(r.record, RECORD);
  assert.deepEqual(net.calls.map((c) => c.url), [`https://api.osv.dev/v1/vulns/${GHSA}`]);
});

test('fetchAdvisory encodes the id with encodeURIComponent', async () => {
  const id = 'A-1/2?x#y';
  const net = fakeNet({ [`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`]: { ...RECORD, id } });
  const r = await fetchAdvisory(pool(net.fetch), id);
  assert.equal(r.defect, null);
  assert.equal(net.calls[0].url, 'https://api.osv.dev/v1/vulns/A-1%2F2%3Fx%23y');
});

test('fetchAdvisory: a 404 is the refusal "advisory not found" (exit 1), not an error', async () => {
  const r = await fetchAdvisory(pool(fakeNet().fetch), GHSA);
  assert.equal(r.defect, 'advisory not found');
});

test('fetchAdvisory: a withdrawn record is the refusal "withdrawn"', async () => {
  const net = fakeNet({ [`https://api.osv.dev/v1/vulns/${GHSA}`]: { ...RECORD, withdrawn: '2026-12-10T00:00:00Z' } });
  const r = await fetchAdvisory(pool(net.fetch), GHSA);
  assert.equal(r.defect, 'withdrawn');
});

test('fetchAdvisory: a live id other than the requested osv_id is the refusal "osv id mismatch"', async () => {
  const net = fakeNet({ [`https://api.osv.dev/v1/vulns/${GHSA}`]: { ...RECORD, id: 'GHSA-9999-9999-9999' } });
  const r = await fetchAdvisory(pool(net.fetch), GHSA);
  assert.equal(r.defect, 'osv id mismatch');
});

test('fetchAdvisory: malformed JSON and JSON that is not an OSV record cannot be verified (exit 2)', async () => {
  const bodies = ['{not json', '[]', '"text"', JSON.stringify({ aliases: [] }), JSON.stringify({ ...RECORD, affected: 'npm' }),
    JSON.stringify({ ...RECORD, id: 7 }), JSON.stringify({ ...RECORD, aliases: 'CVE-2026-1234' })];
  for (const body of bodies) {
    const net = fakeNet({ [`https://api.osv.dev/v1/vulns/${GHSA}`]: new Response(body, { status: 200 }) });
    await assert.rejects(fetchAdvisory(pool(net.fetch), GHSA), isUnverifiable, body);
  }
});

test('fetchAdvisory: HTTP 5xx, 429 and a network error cannot be verified (exit 2)', async () => {
  for (const status of [500, 502, 503, 429]) {
    const net = fakeNet({ [`https://api.osv.dev/v1/vulns/${GHSA}`]: new Response('busy', { status }) });
    await assert.rejects(fetchAdvisory(pool(net.fetch), GHSA), isUnverifiable, String(status));
  }
  const down = async () => {
    throw new TypeError('fetch failed');
  };
  await assert.rejects(fetchAdvisory(pool(down), GHSA), isUnverifiable);
});

test('queryAdvisories posts the package to /v1/query and follows next_page_token', async () => {
  const other = { ...RECORD, id: 'GHSA-3333-4444-5555' };
  const net = fakeNet({
    'https://api.osv.dev/v1/query': (init) => {
      const body = JSON.parse(init.body);
      assert.deepEqual(body.package, { ecosystem: 'crates.io', name: 'rcrate' });
      return new Response(JSON.stringify(body.page_token === 'p2' ? { vulns: [other] } : { vulns: [RECORD], next_page_token: 'p2' }), { status: 200 });
    },
  });
  const records = await queryAdvisories(pool(net.fetch), 'cargo', 'rcrate');
  assert.deepEqual(records.map((r) => r.id), [GHSA, 'GHSA-3333-4444-5555']);
  assert.ok(net.calls.every((c) => c.method === 'POST'));
  assert.equal(net.calls.length, 2);
});

test('queryAdvisories: an answer without a vulns list is an empty list only when it is {}, else exit 2', async () => {
  const empty = fakeNet({ 'https://api.osv.dev/v1/query': {} });
  assert.deepEqual(await queryAdvisories(pool(empty.fetch), 'npm', 'fixme'), []);
  const bad = fakeNet({ 'https://api.osv.dev/v1/query': { vulns: 'x' } });
  await assert.rejects(queryAdvisories(pool(bad.fetch), 'npm', 'fixme'), isUnverifiable);
});

// --- npm registry --------------------------------------------------------------------------------------------------

const PACKUMENT = { name: 'fixme', versions: { '1.2.5': { name: 'fixme', version: '1.2.5' } }, time: { '1.2.5': '2026-12-18T12:00:00.000Z' } };

test('fetchPackument reads registry.npmjs.org/<name> (scoped: @scope%2fname)', async () => {
  const net = fakeNet({
    'https://registry.npmjs.org/fixme': PACKUMENT,
    'https://registry.npmjs.org/@scope%2ffixme': { ...PACKUMENT, name: '@scope/fixme' },
  });
  const p = pool(net.fetch);
  assert.deepEqual(await fetchPackument(p, 'fixme'), PACKUMENT);
  assert.equal((await fetchPackument(p, '@scope/fixme')).name, '@scope/fixme');
  assert.deepEqual(net.calls.map((c) => c.url), ['https://registry.npmjs.org/fixme', 'https://registry.npmjs.org/@scope%2ffixme']);
});

test('fetchPackument: 404 is null; malformed JSON, no time or no versions, 5xx and a network error exit 2', async () => {
  assert.equal(await fetchPackument(pool(fakeNet().fetch), 'fixme'), null);
  for (const r of [new Response('{', { status: 200 }), new Response(JSON.stringify({ versions: {} }), { status: 200 }),
    new Response(JSON.stringify({ time: {} }), { status: 200 }), new Response('', { status: 503 })]) {
    await assert.rejects(fetchPackument(pool(fakeNet({ 'https://registry.npmjs.org/fixme': r }).fetch), 'fixme'), isUnverifiable);
  }
  await assert.rejects(fetchPackument(pool(async () => { throw new TypeError('fetch failed'); }), 'fixme'), isUnverifiable);
});

// --- crates.io sparse index ----------------------------------------------------------------------------------------

test('indexPath: 1-, 2-, 3- and 4+-letter names, lower-cased (research R-05)', () => {
  assert.equal(indexPath('a'), '1/a');
  assert.equal(indexPath('ab'), '2/ab');
  assert.equal(indexPath('abc'), '3/a/abc');
  assert.equal(indexPath('serde'), 'se/rd/serde');
  assert.equal(indexPath('Inflector'), 'in/fl/inflector');
  assert.equal(indexPath('http-body-util'), 'ht/tp/http-body-util');
});

test('fetchIndex reads index.crates.io/<path> and parses one JSON object per line', async () => {
  const lines = [{ name: 'serde', vers: '1.0.0', pubtime: '2020-01-01T00:00:00Z', yanked: false, deps: [] },
    { name: 'serde', vers: '1.0.1', pubtime: '2020-02-01T00:00:00Z', yanked: true, deps: [] }];
  const net = fakeNet({ 'https://index.crates.io/se/rd/serde': `${lines.map((l) => JSON.stringify(l)).join('\n')}\n` });
  assert.deepEqual(await fetchIndex(pool(net.fetch), 'serde'), lines);
  assert.deepEqual(net.calls.map((c) => c.url), ['https://index.crates.io/se/rd/serde']);
});

test('fetchIndex: 404 is null; a malformed line, a line without name or vers, and 5xx exit 2', async () => {
  assert.equal(await fetchIndex(pool(fakeNet().fetch), 'serde'), null);
  for (const body of ['{"name":"serde","vers":"1.0.0"}\n{oops', '{"vers":"1.0.0"}', '[1]']) {
    await assert.rejects(fetchIndex(pool(fakeNet({ 'https://index.crates.io/se/rd/serde': body }).fetch), 'serde'), isUnverifiable, body);
  }
  await assert.rejects(fetchIndex(pool(fakeNet({ 'https://index.crates.io/se/rd/serde': new Response('', { status: 500 }) }).fetch), 'serde'), isUnverifiable);
});

// --- the pool: concurrency, timeouts, deadline ---------------------------------------------------------------------

/** A fetch whose answers the test releases by hand; tracks how many requests are in flight. */
function heldFetch() {
  const held = [];
  let inFlight = 0;
  let peak = 0;
  const fetch = (url, init) => {
    inFlight += 1;
    peak = Math.max(peak, inFlight);
    return new Promise((resolve, reject) => {
      held.push({ url, signal: init.signal, release: () => { inFlight -= 1; resolve(new Response(JSON.stringify(PACKUMENT), { status: 200 })); } });
      init.signal?.addEventListener('abort', () => { inFlight -= 1; reject(init.signal.reason ?? new Error('aborted')); });
    });
  };
  return { fetch, held, peak: () => peak, inFlight: () => inFlight };
}

test('the pool keeps at most 8 requests in flight and completes every request', async () => {
  const h = heldFetch();
  const p = pool(h.fetch);
  const all = Promise.all(Array.from({ length: 20 }, (_, i) => fetchPackument(p, `pkg${i}`)));
  await until(() => h.held.length >= 8);
  assert.equal(h.held.length, 8, 'more than 8 requests started at once');
  for (let released = 0; released < 20; released += 1) {
    await until(() => h.held.length > released);
    h.held[released].release();
  }
  const results = await all;
  assert.equal(results.length, 20);
  assert.equal(h.peak(), 8);
  p.close();
});

test('a request that takes longer than the 30 s per-request timeout is aborted and exits 2', async () => {
  const timers = fakeTimers();
  const h = heldFetch();
  const p = createPool({ fetch: h.fetch, timers });
  const r = fetchPackument(p, 'slow');
  await until(() => h.held.length === 1);
  timers.fire(30_000);
  await assert.rejects(r, isUnverifiable);
  assert.equal(h.held[0].signal.aborted, true);
  p.close();
});

test('a stalled fetch hits the 90 s deadline: every pending request is aborted, queued ones never start, exit 2', async () => {
  const timers = fakeTimers();
  const h = heldFetch();
  const p = createPool({ fetch: h.fetch, timers });
  const pending = Array.from({ length: 12 }, (_, i) => fetchPackument(p, `stalled${i}`).then(() => 'resolved', (e) => e));
  await until(() => h.held.length === 8);
  assert.ok([...timers.pending.values()].some((t) => t.ms === 90_000), 'no 90 s deadline timer is armed');
  timers.fire(90_000);
  const errors = await Promise.all(pending);
  for (const e of errors) {
    assert.ok(isUnverifiable(e), String(e));
    assert.equal(e.message, DEADLINE_MESSAGE);
  }
  assert.equal(h.held.length, 8, 'a queued request started after the deadline');
  assert.ok(h.held.every((x) => x.signal.aborted), 'an in-flight request was not aborted');
  await assert.rejects(fetchPackument(p, 'late'), (e) => isUnverifiable(e) && e.message === DEADLINE_MESSAGE);
  p.close();
});

test('close() clears the deadline and every request timer', async () => {
  const timers = fakeTimers();
  const net = fakeNet({ 'https://registry.npmjs.org/fixme': PACKUMENT });
  const p = createPool({ fetch: net.fetch, timers });
  await fetchPackument(p, 'fixme');
  p.close();
  assert.equal(timers.pending.size, 0);
});
