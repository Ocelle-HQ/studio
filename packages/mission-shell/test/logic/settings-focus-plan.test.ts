// The focus decision of Settings (029 T017; data-model "Focus return", research R5; US1 AS1, AS6, AS7; FR-005, FR-032).
// `focusPlan` restores the element recorded at entry when the shell arrives at the return destination and that element
// is still connected and focusable; otherwise it sends focus to the main content region (the frame's `focusContent()`).
// A navigation inside Settings moves no focus.
import { describe, expect, it } from 'vitest';
import { focusPlan, type FocusPlanInput } from '../../src/ui/focus-return';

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

describe('settings-internal navigation (a section or tool change)', () => {
  it('moves no focus, whatever else holds', () => {
    const recordedCases: FocusPlanInput['recorded'][] = [null, GOOD, { connected: false, focusable: true }, { connected: true, focusable: false }];
    for (const recorded of recordedCases) {
      for (const arrivedIsReturn of [true, false]) {
        expect(focusPlan({ withinSettings: true, arrivedIsReturn, recorded }), JSON.stringify({ arrivedIsReturn, recorded })).toBe('none');
      }
    }
  });

  it('withinSettings false is an ordinary arrival', () => {
    expect(focusPlan({ withinSettings: false, arrivedIsReturn: true, recorded: GOOD })).toBe('recorded');
    expect(focusPlan({ withinSettings: false, arrivedIsReturn: false, recorded: GOOD })).toBe('content');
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
