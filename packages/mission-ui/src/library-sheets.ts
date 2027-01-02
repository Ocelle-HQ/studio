// The design library's styles-only families, adopted as constructable sheets (D-15). Mission 031 phase 1 (D12): the
// `@spec-kitty/styles` imports are gone, so each export is an empty sheet until its family is swapped to the Ocelle
// element in phase 2 and the module is deleted (G7). Every export name is kept, so no consumer changes.
export const segmentedChoiceSheet: CSSStyleSheet = new CSSStyleSheet();
export const workflowBoardSheet: CSSStyleSheet = new CSSStyleSheet();
export const workflowLaneSheet: CSSStyleSheet = new CSSStyleSheet();
export const breadcrumbsSheet: CSSStyleSheet = new CSSStyleSheet();
export const emptyStateSheet: CSSStyleSheet = new CSSStyleSheet();
export const factsSheet: CSSStyleSheet = new CSSStyleSheet();
export const eventTimelineSheet: CSSStyleSheet = new CSSStyleSheet();
/** The pill-tag family for a raw `button.sk-pill-tag` (E-29); empty until G2 swaps it to `ocelle-pill-tag`. */
export const pillTagSheet: CSSStyleSheet = new CSSStyleSheet();
export const dataTableSheet: CSSStyleSheet = new CSSStyleSheet();
