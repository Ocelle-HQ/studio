/** The hooks, each unset until the module that owns it is loaded. */
export declare const bubbles: {
    /** Hides the shown tooltip bubble (an overlay is opening), and ends that tooltip's own pending delay. */
    dismiss?: () => void;
    /** The topmost open overlay's host, or undefined when none is open. */
    top?: () => HTMLElement | undefined;
};
