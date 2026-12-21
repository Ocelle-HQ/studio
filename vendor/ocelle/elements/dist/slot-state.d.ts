import type { LitElement, ReactiveController } from "lit";
/** Tracks, per slot of `host`'s shadow root, whether the slot is empty, and updates `host` when that changes. */
export declare class SlotState implements ReactiveController {
    #private;
    constructor(host: LitElement);
    /** Whether the slot named `name` (`""` for the default slot) is empty; true until the slot is first read. */
    empty(name: string): boolean;
    hostConnected(): void;
}
