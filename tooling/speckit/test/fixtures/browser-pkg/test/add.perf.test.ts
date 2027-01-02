import { expect, it } from 'vitest';
import { add } from '../src/math';

it('adds 10000 numbers within 2000 ms, in a browser', () => {
  const start = performance.now();
  let total = 0;
  for (let i = 0; i < 10000; i++) total = add(total, 1);
  expect(total).toBe(10000);
  expect(typeof window).toBe('object');
  expect(performance.now() - start).toBeLessThan(2000);
});
