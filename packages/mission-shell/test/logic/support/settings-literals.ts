// The settings literals scan shared by the settings surface and module graph tests (029 review round 3, OP-01): the
// vocabulary of mission-ui's settings constants and the string literals a TypeScript source spells.
import * as settings from '@moes-media/mission-ui/src/contract/settings/index';

/** Every string value (and object key) held by the non-function exports of the settings constants. */
export function settingsVocabulary(): Set<string> {
  const words = new Set<string>();
  const collect = (value: unknown): void => {
    if (typeof value === 'string') words.add(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (typeof value === 'object' && value !== null) {
      for (const [key, inner] of Object.entries(value)) {
        words.add(key);
        collect(inner);
      }
    }
  };
  for (const value of Object.values(settings)) if (typeof value !== 'function') collect(value);
  return words;
}

/** The string literals of a TypeScript source (quoted and template text), comments excluded. */
export function stringLiterals(text: string): string[] {
  const literals: string[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '/' && next === '/') {
      i = text.indexOf('\n', i);
      if (i < 0) break;
    } else if (c === '/' && next === '*') {
      i = text.indexOf('*/', i + 2) + 2;
      if (i < 2) break;
    } else if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      let value = '';
      while (j < text.length && text[j] !== c) {
        if (text[j] === '\\') {
          value += text[j + 1] ?? '';
          j += 2;
        } else if (c === '`' && text[j] === '$' && text[j + 1] === '{') {
          literals.push(value);
          value = '';
          j = text.indexOf('}', j) + 1;
        } else {
          value += text[j];
          j += 1;
        }
      }
      literals.push(value);
      i = j + 1;
    } else {
      i += 1;
    }
  }
  return literals;
}
