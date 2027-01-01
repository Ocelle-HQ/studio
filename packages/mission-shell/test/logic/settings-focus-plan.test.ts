// The focus decision of Settings (029 T017; data-model "Focus return", research R5; US1 AS1, AS6, AS7; FR-005, FR-032).
// `focusPlan` restores the element recorded at entry when the shell arrives at the return destination and that element
// is still connected and focusable; otherwise it sends focus to the main content region (the frame's `focusContent()`).
// A navigation inside Settings (a section switch) sends focus to the main content region too (research R5, the
// PLAN-A11Y-1-001 resolution; phase-2 ARCH-001, operator option (a)). The view makes the planned move only after its
// own flush and the frame's update, so it lands after the frame's overlay focus (phase-2 R1-01).
import { describe, expect, it } from 'vitest';
import type { Destination } from '../../src/core/routes';
import { createFocusReturn, focusPlan, restoreAfterRender, type FocusPlanInput, type FocusSnapshot } from '../../src/ui/focus-return';

const GOOD = { connected: true, focusable: true } as const;

describe('arriving at the return destination (close, Back from the first settings destination; FR-005)', () => {
  it('restores the recorded element when it is connected and focusable', () => {
    expect(focusPlan({ arrivedIsReturn: true, recorded: GOOD })).toBe('recorded');
  });

  it('falls back to the content region when the element was removed', () => {
    expect(focusPlan({ arrivedIsReturn: true, recorded: { connected: false, focusable: true } })).toBe('content');
  });

  it('falls back to the content region when the element can no longer take focus', () => {
    expect(focusPlan({ arrivedIsReturn: true, recorded: { connected: true, focusable: false } })).toBe('content');
  });

  it('falls back to the content region when nothing was recorded (entered by a deep link)', () => {
    expect(focusPlan({ arrivedIsReturn: true, recorded: null })).toBe('content');
  });
});

describe('arriving outside Settings elsewhere (a host route, an intent; FR-032)', () => {
  it('sends focus to the content region even with a good recorded element', () => {
    expect(focusPlan({ arrivedIsReturn: false, recorded: GOOD })).toBe('content');
  });

  it('sends focus to the content region with nothing recorded', () => {
    expect(focusPlan({ arrivedIsReturn: false, recorded: null })).toBe('content');
  });
});

describe('settings-internal navigation (a section switch; R5, PLAN-A11Y-1-001)', () => {
  it('sends focus to the content region, whatever else holds', () => {
    const recordedCases: FocusPlanInput['recorded'][] = [null, GOOD, { connected: false, focusable: true }, { connected: true, focusable: false }];
    for (const recorded of recordedCases) {
      for (const arrivedIsReturn of [true, false]) {
        expect(focusPlan({ withinSettings: true, arrivedIsReturn, recorded }), JSON.stringify({ arrivedIsReturn, recorded })).toBe('content');
      }
    }
  });

  it('withinSettings false is an ordinary arrival', () => {
    expect(focusPlan({ withinSettings: false, arrivedIsReturn: true, recorded: GOOD })).toBe('recorded');
    expect(focusPlan({ withinSettings: false, arrivedIsReturn: false, recorded: GOOD })).toBe('content');
  });
});

describe('the focus return plans the content region on a section switch', () => {
  const TOOLS = { screen: 'settings', section: 'tools' } as Destination;
  const APPEARANCE = { screen: 'settings', section: 'appearance' } as Destination;
  const at = (destination: Destination): FocusSnapshot => ({ destination, settings: { returnPoint: null } });

  function rig(): { focusReturn: ReturnType<typeof createFocusReturn>; contentCalls: () => number } {
    let calls = 0;
    const focusReturn = createFocusReturn({ focusContent: () => void (calls += 1) });
    return { focusReturn, contentCalls: () => calls };
  }

  it('a section switch calls focusContent() once', () => {
    const { focusReturn, contentCalls } = rig();
    focusReturn.observe(at(TOOLS));
    focusReturn.observe(at(APPEARANCE));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
    expect(focusReturn.restore()).toBe('none');
    expect(contentCalls()).toBe(1);
  });

  it('a snapshot that does not change the settings destination plans nothing', () => {
    const { focusReturn, contentCalls } = rig();
    focusReturn.observe(at(TOOLS));
    focusReturn.observe(at(TOOLS));
    expect(focusReturn.restore()).toBe('none');
    expect(contentCalls()).toBe(0);
  });
});

describe('restoreAfterRender (phase-2 R1-01: the move lands after the frame closes its overlay)', () => {
  function deferred(): { promise: Promise<void>; resolve: () => void } {
    let resolve = (): void => undefined;
    const promise = new Promise<void>((done) => {
      resolve = done;
    });
    return { promise, resolve };
  }

  it('restores only after the view flush and then the frame update have both completed', async () => {
    const log: string[] = [];
    const flush = deferred();
    const frame = deferred();
    const done = restoreAfterRender(
      { restore: () => (log.push('restore'), 'content') },
      {
        flush: () => (log.push('flush'), flush.promise),
        frameUpdated: () => (log.push('frame read'), frame.promise),
      },
    );
    await Promise.resolve();
    expect(log).toEqual(['flush']);
    flush.resolve();
    await flush.promise;
    await Promise.resolve();
    expect(log).toEqual(['flush', 'frame read']);
    frame.resolve();
    await expect(done).resolves.toBe('content');
    expect(log).toEqual(['flush', 'frame read', 'restore']);
  });

  it('restores after the flush when there is no frame yet', async () => {
    const log: string[] = [];
    const move = await restoreAfterRender(
      { restore: () => (log.push('restore'), 'none') },
      { flush: () => (log.push('flush'), Promise.resolve()), frameUpdated: () => undefined },
    );
    expect(move).toBe('none');
    expect(log).toEqual(['flush', 'restore']);
  });
});

describe('the whole table', () => {
  it('only one combination restores the recorded element', () => {
    const outcomes: string[] = [];
    for (const withinSettings of [false, true]) {
      for (const arrivedIsReturn of [false, true]) {
        for (const recorded of [null, { connected: false, focusable: false }, { connected: false, focusable: true }, { connected: true, focusable: false }, GOOD]) {
          const plan = focusPlan({ withinSettings, arrivedIsReturn, recorded });
          if (plan === 'recorded') outcomes.push(JSON.stringify({ withinSettings, arrivedIsReturn, recorded }));
        }
      }
    }
    expect(outcomes).toEqual([JSON.stringify({ withinSettings: false, arrivedIsReturn: true, recorded: GOOD })]);
  });
});
