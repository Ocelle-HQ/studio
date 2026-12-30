// The interface sentences of the Rules screens (plan D13). This is the one place for them.

/** While the rules are read for the first time. */
export const READING_RULES = 'The rules are being read';

/** The sign-in to Kiblet has ended. */
export const SIGN_IN_ENDED = 'Your sign-in to Kiblet has ended';

/** The tab "Approved" without a rule. */
export const NO_APPROVED_RULES = 'No approved rules yet';

/** The day of a time that is on the host's current day. */
export const TODAY = 'Today';

/** The names of hidden characters, by code point. */
export const HIDDEN_CHARACTER_NAMES: ReadonlyMap<number, string> = new Map([
  [0x0d, 'carriage return'],
  [0xa0, 'no-break space'],
  [0xad, 'soft hyphen'],
  [0x1680, 'ogham space mark'],
  [0x2000, 'en quad'],
  [0x2001, 'em quad'],
  [0x2002, 'en space'],
  [0x2003, 'em space'],
  [0x2004, 'three-per-em space'],
  [0x2005, 'four-per-em space'],
  [0x2006, 'six-per-em space'],
  [0x2007, 'figure space'],
  [0x2008, 'punctuation space'],
  [0x2009, 'thin space'],
  [0x200a, 'hair space'],
  [0x200b, 'zero-width space'],
  [0x200c, 'zero-width non-joiner'],
  [0x200d, 'zero-width joiner'],
  [0x200e, 'left-to-right mark'],
  [0x200f, 'right-to-left mark'],
  [0x2028, 'line separator'],
  [0x2029, 'paragraph separator'],
  [0x202a, 'left-to-right embedding'],
  [0x202b, 'right-to-left embedding'],
  [0x202c, 'pop directional formatting'],
  [0x202d, 'left-to-right override'],
  [0x202e, 'right-to-left override'],
  [0x202f, 'narrow no-break space'],
  [0x205f, 'medium mathematical space'],
  [0x2060, 'word joiner'],
  [0x2066, 'left-to-right isolate'],
  [0x2067, 'right-to-left isolate'],
  [0x2068, 'first strong isolate'],
  [0x2069, 'pop directional isolate'],
  [0x2800, 'blank braille sign'],
  [0x3000, 'ideographic space'],
  [0xfeff, 'zero-width no-break space'],
]);

/** The name of a hidden character that has none of its own. */
export const characterByNumber = (codePoint: number): string => `character U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;

/** The mark after a row of spaces. */
export const spacesMark = (count: number): string => (count === 1 ? '1 space' : `${count} spaces`);

/** The mark after a tab or a row of tabs. */
export const tabsMark = (count: number): string => (count === 1 ? 'tab' : `${count} tabs`);
