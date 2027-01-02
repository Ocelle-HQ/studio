import { expect, it } from 'vitest';
import { add } from '../src/math';

it('adds, in a browser document', () => {
  const el = document.createElement('output');
  el.textContent = String(add(1, 2));
  document.body.append(el);
  expect(document.body.querySelector('output')?.textContent).toBe('3');
  expect(typeof window.navigator.userAgent).toBe('string');
});
