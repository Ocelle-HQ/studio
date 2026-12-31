// The late-result helper (FR-026; US5 scenarios 1, 2, 5 and 7 to 9; mission 030 plan D12, data-model § Late-result
// helper state). Subjects are opaque strings, the request-id source is injected, and an accepted answer settles its
// request whatever its outcome.
import { describe, expect, it } from 'vitest';
import { createLateResults, type LateResults } from '../../src/core/late-results';

const P1 = 'project-example-1';
const P2 = 'project-example-2';

/** A helper whose ids come from a fixed list, so every envelope is known in advance. */
function helper(ids: string[] = ['id-a', 'id-b', 'id-c', 'id-d']): LateResults {
  const queue = [...ids];
  return createLateResults({
    nextId: () => {
      const id = queue.shift();
      if (id === undefined) throw new Error('the test ran out of request ids');
      return id;
    },
  });
}

const ok = { ok: true } as const;
const failed = { ok: false, code: 'host-failed' } as const;

/** A settings result that echoes `identity` (the helper reads only the two identities). */
function answer(identity: { requestId: string; projectId?: string }, outcome: typeof ok | typeof failed = ok) {
  return { schemaVersion: 1, ...identity, outcome };
}

describe('late results: issue', () => {
  it('issues envelopes from the injected id source, with the binding of FR-026', () => {
    const late = helper();
    expect(late.issue('test:git', { projectBound: true, projectId: P1 })).toStrictEqual({ requestId: 'id-a', projectId: P1 });
    expect(late.issue('read', { projectBound: true })).toStrictEqual({ requestId: 'id-b' });
    expect(late.issue('read', { projectBound: true, projectId: undefined })).toStrictEqual({ requestId: 'id-c' });
    // A project-independent request is always issued with none.
    expect(late.issue('browse:git', { projectBound: false })).toStrictEqual({ requestId: 'id-d' });
  });

  it('defaults to a counter r1, r2, … per helper', () => {
    const late = createLateResults();
    expect(late.issue('a', { projectBound: false }).requestId).toBe('r1');
    expect(late.issue('b', { projectBound: false }).requestId).toBe('r2');
    expect(late.issue('a', { projectBound: false }).requestId).toBe('r3');
    expect(createLateResults().issue('a', { projectBound: false }).requestId).toBe('r1');
  });
});

describe('late results: accept (FR-026 rules 1 to 4)', () => {
  it('US5-1: a late answer after a newer request for the same subject is dropped; the newer one is accepted', () => {
    const late = helper();
    const a = late.issue('test:git', { projectBound: true, projectId: P1 });
    const b = late.issue('test:git', { projectBound: true, projectId: P1 });
    expect(late.accept('test:git', answer(a, ok), P1)).toBe(false);
    expect(late.accept('test:git', answer(b, ok), P1)).toBe(true);
  });

  it('requests for different subjects do not replace each other', () => {
    const late = helper();
    const git = late.issue('test:git', { projectBound: true, projectId: P1 });
    const kitty = late.issue('test:spec-kitty', { projectBound: true, projectId: P1 });
    expect(late.accept('test:git', git, P1)).toBe(true);
    expect(late.accept('test:spec-kitty', kitty, P1)).toBe(true);
  });

  it('US5-2: an answer for a project that is no longer open is dropped', () => {
    const late = helper();
    const a = late.issue('read', { projectBound: true, projectId: P1 });
    expect(late.accept('read', a, P2)).toBe(false);
    expect(late.accept('read', a, undefined)).toBe(false);
  });

  it('rule 3: an answer whose project identity differs from the recorded binding is dropped', () => {
    const late = helper();
    const a = late.issue('read', { projectBound: true, projectId: P1 });
    expect(late.accept('read', { requestId: a.requestId, projectId: P2 }, P1)).toBe(false);
    expect(late.accept('read', { requestId: a.requestId }, P1)).toBe(false);
    const b = late.issue('browse:git', { projectBound: false });
    expect(late.accept('browse:git', { requestId: b.requestId, projectId: P1 }, P1)).toBe(false);
    // The dropped answers settled nothing: the matching answer for a is still accepted.
    expect(late.accept('read', a, P1)).toBe(true);
  });

  it('US5-9: none equals none; a project opened before the answer drops it', () => {
    const opened = helper();
    const a = opened.issue('read', { projectBound: true });
    expect(opened.accept('read', a, P1)).toBe(false);

    const stillNone = helper();
    const b = stillNone.issue('read', { projectBound: true });
    expect(stillNone.accept('read', b, undefined)).toBe(true);
  });

  it('US5-7: a project-independent answer is accepted while a project is open, opened or switched', () => {
    const late = helper();
    const whileOpen = late.issue('browse:git', { projectBound: false });
    expect(late.accept('browse:git', whileOpen, P1)).toBe(true);
    const switched = late.issue('browse:git', { projectBound: false });
    expect(late.accept('browse:git', switched, P2)).toBe(true);
    const opened = late.issue('browse:git', { projectBound: false });
    expect(late.accept('browse:git', opened, P1)).toBe(true);
  });

  it('US5-8: an application-scope patch answer (project identity none) is accepted while a project is open', () => {
    const late = helper();
    const patch = late.issue('patch:application', { projectBound: false });
    expect(patch).toStrictEqual({ requestId: 'id-a' });
    expect(late.accept('patch:application', answer(patch, ok), P1)).toBe(true);
  });

  it('US5-5: a second answer with the same request identity is dropped, the first stays accepted', () => {
    const late = helper();
    const a = late.issue('test:git', { projectBound: true, projectId: P1 });
    expect(late.accept('test:git', answer(a, ok), P1)).toBe(true);
    expect(late.accept('test:git', answer(a, ok), P1)).toBe(false);
  });

  it('US5-5: a failure outcome settles its request too', () => {
    const late = helper();
    const a = late.issue('test:git', { projectBound: true, projectId: P1 });
    expect(late.accept('test:git', answer(a, failed), P1)).toBe(true);
    expect(late.accept('test:git', answer(a, ok), P1)).toBe(false);
  });

  it('a new request after a settled one can be accepted', () => {
    const late = helper();
    const a = late.issue('test:git', { projectBound: true, projectId: P1 });
    expect(late.accept('test:git', a, P1)).toBe(true);
    const b = late.issue('test:git', { projectBound: true, projectId: P1 });
    expect(late.accept('test:git', b, P1)).toBe(true);
  });

  it('an answer with no recorded subject is dropped', () => {
    const late = helper();
    const a = late.issue('test:git', { projectBound: true, projectId: P1 });
    expect(late.accept('test:specify', a, P1)).toBe(false);
    expect(helper().accept('read', { requestId: 'id-a' }, undefined)).toBe(false);
  });

  it('an answer with an unknown request identity is dropped and does not settle the latest request', () => {
    const late = helper();
    const a = late.issue('read', { projectBound: true, projectId: P1 });
    expect(late.accept('read', { requestId: 'id-unknown', projectId: P1 }, P1)).toBe(false);
    expect(late.accept('read', a, P1)).toBe(true);
  });
});
