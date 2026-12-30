// The interface sentences of the Rules screens (plan D13). This is the one place for them.

/** While the rules are read for the first time. */
export const READING_RULES: string = '';

/** The sign-in to Kiblet has ended. */
export const SIGN_IN_ENDED: string = '';

/** The tab "Approved" without a rule. */
export const NO_APPROVED_RULES: string = '';

/** The day of a time that is on the host's current day. */
export const TODAY: string = '';

/** The names of hidden characters, by code point. */
export const HIDDEN_CHARACTER_NAMES: ReadonlyMap<number, string> = new Map();

/** The name of a hidden character that has none of its own. */
export const characterByNumber = (codePoint: number): string => {
  void codePoint;
  return '';
};

/** The mark after a row of spaces. */
export const spacesMark = (count: number): string => {
  void count;
  return '';
};

/** The mark after a tab or a row of tabs. */
export const tabsMark = (count: number): string => {
  void count;
  return '';
};
