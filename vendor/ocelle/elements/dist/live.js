// The notice's announcer and the first-load and move helpers (specs/010-feedback-forms research.md R-02, R-09;
// data-model.md § Announcement transitions, § Plant seams). Internal, not an entry point: not exported from index.ts
// or browser.ts and not in the manifest.
//
// The announcer writes a copy of a notice's text into a live region of its own, a visually hidden atomic `div` the
// element renders after its box, which never holds the visible content. With `D` Chromium's accessibility
// serialisation delay for the document's load state (150 ms once `document.readyState` is "complete", 350 ms before)
// and the wait `W = 2 × D`, an announcement (data-model.md, *Announce*):
// 1. if the region holds a copy, waits until the copy has been current for at least `W` (the minimum hold), then
//    empties the region;
// 2. waits until the region has been empty for `W`, a trigger while waiting restarting the wait, so changes less than
//    `W` apart write only the final text; the wait also ends no earlier than `W` of the load state in which the
//    region's current empty state began, counted from its start (phase 2 stop 2, operator decision (a)), so a change
//    right after a first load is written the pre-load `W` after the region's first render;
// 3. when the wait ends, reads the text and politeness and writes nothing if the text is empty or both equal the
//    baseline (the last written text and politeness, or those current when announcing began; none after an insertion
//    or a reveal); otherwise writes the text as the copy and makes it the baseline;
// 4. holds the copy for the hold `H` (5000 ms) and then empties the region; a trigger meanwhile goes back to step 1.
// Each step is a protected method, the seam the test plants override (contracts/testing.md § Plants, Seams).
/** The shipped timing, from which the timing in force starts (research.md R-01, R-02). */
export const announcerDefaults = { delayLoaded: 150, delayLoading: 350, hold: 5000 };
let timing = announcerDefaults;
/**
 * Test only (research.md R-09): replaces the timing in force and returns the timing it replaced. Only
 * packages/elements/test/in-process.ts calls it.
 */
export function setAnnouncerTimingForTests(next) {
    const replaced = timing;
    timing = next;
    return replaced;
}
/** The document's load state, read in one place (the in-process tests drive it). */
export function readyState() {
    return document.readyState;
}
function loadState() {
    return readyState() === "complete" ? "loaded" : "loading";
}
function emptyNow() {
    return { at: performance.now(), load: loadState() };
}
const steps = [];
const channel = new MessageChannel();
channel.port1.onmessage = () => {
    steps.shift()?.();
};
/**
 * Runs `step` in a later task, through the module's `MessageChannel`: after the current task and the delivery of its
 * `MutationObserver` records (the move detection and the alert path's end-of-task baseline, research.md R-02).
 */
export function afterTask(step) {
    steps.push(step);
    channel.port2.postMessage(0);
}
/** Whitespace collapsed and trimmed. */
export function collapse(text) {
    return text.replace(/\s+/g, " ").trim();
}
/** The announcer of one notice or form control: a visually hidden atomic live region that receives a copy of the text. */
export class Announcer {
    /** The live region, rendered by the element after its visible content. */
    region;
    /** Reads the element's text and politeness now. */
    read;
    /** The last written text (normalised) and politeness, or those current when announcing began; null for none. */
    baseline = null;
    phase = "empty";
    /** Whether a wait is to start once a held copy has been emptied: set by the trigger or the alert that releases it. */
    // Stryker disable next-line BooleanLiteral: equivalent, released() reads waitNext only after the trigger() or alert() that called releaseHeld() has set it
    waitNext = false;
    /** When the current copy was written (`performance.now()`). */
    writtenAt = 0;
    timer;
    /**
     * When the region's current empty state began and the load state then (R-02 step 2): each time it becomes live, shown
     * and empty (rendered while live, shown again, `aria-live` set from `off`, the copy emptied). Until the region is first
     * made live, the construction.
     */
    emptySince;
    constructor(read) {
        this.read = read;
        this.region = document.createElement("div");
        this.region.className = "announcer";
        this.region.setAttribute("aria-live", "off");
        this.region.setAttribute("aria-atomic", "true");
        this.emptySince = emptyNow();
        this.setBaseline(read());
    }
    /**
     * Sets the region's live politeness, or `off` while the element is not announcing. From `off`, the region's empty state
     * begins (a region that stays `off` announces nothing, and its next politeness begins one again); a change between
     * `polite` and `assertive` does not begin one.
     */
    live(politeness) {
        if (this.region.getAttribute("aria-live") === "off")
            this.shown();
        this.region.setAttribute("aria-live", politeness);
    }
    /** The element rendered or showed the region again (an insertion, a first load, a reveal): its empty state begins. */
    shown() {
        this.emptySince = emptyNow();
    }
    /** The baseline becomes the current text and politeness. */
    takeBaseline() {
        this.setBaseline(this.read());
    }
    /** Whether `text`, normalised, is the baseline's text. */
    sameText(text) {
        return this.baseline !== null && this.baseline.text === this.normalise(text);
    }
    /** Whether `politeness` is the baseline's politeness. */
    samePoliteness(politeness) {
        return this.baseline !== null && this.baseline.politeness === politeness;
    }
    /** An announcement: `reset` for an insertion or a reveal, which sets the baseline to none first. */
    trigger(reset) {
        if (reset)
            this.forget();
        this.waitNext = true;
        if (this.phase === "releasing")
            return;
        if (this.phase === "holding")
            this.releaseHeld();
        else
            this.wait();
    }
    /** The alert path's cancel: no wait, and a held copy emptied once it has been current for the minimum hold. */
    alert() {
        this.waitNext = false;
        if (this.phase === "holding")
            this.releaseHeld();
        else if (this.phase === "waiting") {
            this.stop();
            this.phase = "empty";
        }
    }
    /** Cancels any pending announcement and empties the region at once. */
    cancel() {
        this.release();
    }
    /** The baseline step: the baseline becomes `reading`, its text normalised. */
    setBaseline(reading) {
        this.baseline = { text: this.normalise(reading.text), politeness: reading.politeness };
    }
    /** The baseline becomes none. */
    forget() {
        this.baseline = null;
    }
    /** The text as it is compared and written: whitespace collapsed and trimmed. */
    normalise(text) {
        return collapse(text);
    }
    /** `D` for the load state `state`, by default the document's now. */
    delay(state = loadState()) {
        return state === "loaded" ? timing.delayLoaded : timing.delayLoading;
    }
    /** The wait `W` in force: twice `D`. */
    waitTime() {
        return 2 * this.delay();
    }
    /** How long the held copy must still stay before it may be emptied: `W` from its write. */
    minimumHold() {
        return Math.max(0, this.waitTime() - (performance.now() - this.writtenAt));
    }
    /** Step 1: empties the held copy once it has been current for the minimum hold, then waits if a trigger asks. */
    releaseHeld() {
        this.stop();
        const remaining = this.minimumHold();
        if (remaining <= 0) {
            this.released();
            return;
        }
        this.phase = "releasing";
        this.timer = setTimeout(() => {
            this.released();
        }, remaining);
    }
    /** After step 1: the region empty, and the wait started when a trigger asked for it. */
    released() {
        this.release();
        if (this.waitNext)
            this.wait();
    }
    /** Step 2: starts, or restarts, the wait with the region empty; a restart keeps the empty state's start. */
    wait() {
        this.stop();
        this.phase = "waiting";
        this.timer = setTimeout(() => {
            this.end();
        }, this.waitLength());
    }
    /**
     * How long a wait started now runs: `W` (now), and at least until `W` of the load state in which the region's empty
     * state began has passed since its start (R-02 step 2).
     */
    waitLength() {
        const floor = this.emptySince.at + 2 * this.delay(this.emptySince.load) - performance.now();
        return Math.max(this.waitTime(), floor);
    }
    /** Step 3: the end of the wait, the re-check against the baseline, then the write or nothing. */
    end() {
        // Stryker disable next-line CallExpression: equivalent, the announcer calls end() only from the wait's own timer, which has fired
        this.stop();
        this.phase = "empty";
        const { text, politeness } = this.read();
        const normalised = this.normalise(text);
        if (this.recheck(normalised, politeness))
            this.write(normalised, politeness);
    }
    /** Whether the reading at the end of the wait is written: not empty, and not equal to the baseline. */
    recheck(text, politeness) {
        if (text === "")
            return false;
        return this.baseline?.text !== text || this.baseline.politeness !== politeness;
    }
    /** Writes `text` as the copy, makes it the baseline and holds it. */
    write(text, politeness) {
        this.region.textContent = text;
        this.baseline = { text, politeness };
        this.writtenAt = performance.now();
        this.phase = "holding";
        this.hold();
    }
    /** Step 4: holds the copy for `H`, then empties the region. */
    hold() {
        // Stryker disable next-line CallExpression: equivalent, the announcer calls hold() only from write(), which only end() calls, from the wait's own timer, which has fired
        this.stop();
        this.timer = setTimeout(() => {
            this.release();
        }, timing.hold);
    }
    /** Empties the region; nothing is pending afterwards. Emptying a copy begins an empty state; an empty region keeps its own. */
    release() {
        this.stop();
        if (this.region.textContent !== "")
            this.shown();
        this.region.textContent = "";
        this.phase = "empty";
    }
    /** Clears the running timer. */
    stop() {
        clearTimeout(this.timer);
        this.timer = undefined;
    }
}
//# sourceMappingURL=live.js.map