/** The live politeness of an announcement. */
export type Politeness = "polite" | "assertive";
/** What an element announces: its text, as it reads it from its content, and its politeness. */
export interface Reading {
    readonly text: string;
    readonly politeness: Politeness;
}
/** The announcer's timing: Chromium's serialisation delay `D` by load state and the hold `H`, in milliseconds. */
export interface AnnouncerTiming {
    readonly delayLoaded: number;
    readonly delayLoading: number;
    readonly hold: number;
}
/** The shipped timing, from which the timing in force starts (research.md R-01, R-02). */
export declare const announcerDefaults: AnnouncerTiming;
/**
 * Test only (research.md R-09): replaces the timing in force and returns the timing it replaced. Only
 * packages/elements/test/in-process.ts calls it.
 */
export declare function setAnnouncerTimingForTests(next: AnnouncerTiming): AnnouncerTiming;
/** The document's load state, read in one place (the in-process tests drive it). */
export declare function readyState(): DocumentReadyState;
/** The load state that sets `D`: `loaded` once `document.readyState` is "complete", else `loading`. */
type LoadState = "loaded" | "loading";
/** When an empty state of the region began (`performance.now()`) and the load state then. */
interface EmptyStart {
    readonly at: number;
    readonly load: LoadState;
}
/**
 * Runs `step` in a later task, through the module's `MessageChannel`: after the current task and the delivery of its
 * `MutationObserver` records (the move detection and the alert path's end-of-task baseline, research.md R-02).
 */
export declare function afterTask(step: () => void): void;
/** Whitespace collapsed and trimmed. */
export declare function collapse(text: string): string;
type Phase = "empty" | "releasing" | "waiting" | "holding";
/** The announcer of one notice or form control: a visually hidden atomic live region that receives a copy of the text. */
export declare class Announcer {
    /** The live region, rendered by the element after its visible content. */
    readonly region: HTMLDivElement;
    /** Reads the element's text and politeness now. */
    protected readonly read: () => Reading;
    /** The last written text (normalised) and politeness, or those current when announcing began; null for none. */
    protected baseline: Reading | null;
    protected phase: Phase;
    /** Whether a wait is to start once a held copy has been emptied: set by the trigger or the alert that releases it. */
    protected waitNext: boolean;
    /** When the current copy was written (`performance.now()`). */
    protected writtenAt: number;
    protected timer: ReturnType<typeof setTimeout> | undefined;
    /**
     * When the region's current empty state began and the load state then (R-02 step 2): each time it becomes live, shown
     * and empty (rendered while live, shown again, `aria-live` set from `off`, the copy emptied). Until the region is first
     * made live, the construction.
     */
    protected emptySince: EmptyStart;
    constructor(read: () => Reading);
    /**
     * Sets the region's live politeness, or `off` while the element is not announcing. From `off`, the region's empty state
     * begins (a region that stays `off` announces nothing, and its next politeness begins one again); a change between
     * `polite` and `assertive` does not begin one.
     */
    live(politeness: Politeness | "off"): void;
    /** The element rendered or showed the region again (an insertion, a first load, a reveal): its empty state begins. */
    shown(): void;
    /** The baseline becomes the current text and politeness. */
    takeBaseline(): void;
    /** Whether `text`, normalised, is the baseline's text. */
    sameText(text: string): boolean;
    /** Whether `politeness` is the baseline's politeness. */
    samePoliteness(politeness: Politeness): boolean;
    /** An announcement: `reset` for an insertion or a reveal, which sets the baseline to none first. */
    trigger(reset: boolean): void;
    /** The alert path's cancel: no wait, and a held copy emptied once it has been current for the minimum hold. */
    alert(): void;
    /** Cancels any pending announcement and empties the region at once. */
    cancel(): void;
    /** The baseline step: the baseline becomes `reading`, its text normalised. */
    protected setBaseline(reading: Reading): void;
    /** The baseline becomes none. */
    protected forget(): void;
    /** The text as it is compared and written: whitespace collapsed and trimmed. */
    protected normalise(text: string): string;
    /** `D` for the load state `state`, by default the document's now. */
    protected delay(state?: LoadState): number;
    /** The wait `W` in force: twice `D`. */
    protected waitTime(): number;
    /** How long the held copy must still stay before it may be emptied: `W` from its write. */
    protected minimumHold(): number;
    /** Step 1: empties the held copy once it has been current for the minimum hold, then waits if a trigger asks. */
    protected releaseHeld(): void;
    /** After step 1: the region empty, and the wait started when a trigger asked for it. */
    protected released(): void;
    /** Step 2: starts, or restarts, the wait with the region empty; a restart keeps the empty state's start. */
    protected wait(): void;
    /**
     * How long a wait started now runs: `W` (now), and at least until `W` of the load state in which the region's empty
     * state began has passed since its start (R-02 step 2).
     */
    protected waitLength(): number;
    /** Step 3: the end of the wait, the re-check against the baseline, then the write or nothing. */
    protected end(): void;
    /** Whether the reading at the end of the wait is written: not empty, and not equal to the baseline. */
    protected recheck(text: string, politeness: Politeness): boolean;
    /** Writes `text` as the copy, makes it the baseline and holds it. */
    protected write(text: string, politeness: Politeness): void;
    /** Step 4: holds the copy for `H`, then empties the region. */
    protected hold(): void;
    /** Empties the region; nothing is pending afterwards. Emptying a copy begins an empty state; an empty region keeps its own. */
    protected release(): void;
    /** Clears the running timer. */
    protected stop(): void;
}
export {};
