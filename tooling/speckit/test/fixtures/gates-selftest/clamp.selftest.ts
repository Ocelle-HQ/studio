import { describe, expect, it } from 'vitest';
import { clamp } from './rules/clamp.mjs';

describe('the clamp rule', () => {
  it('keeps a value within the range', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
  });

  it('leaves a value inside the range alone', () => {
    expect(clamp(2, 0, 3)).toBe(2);
  });
});
