import { LitElement } from "lit";
import { parseCount } from "./lane-count.ts";
/**
 * A column of a workflow board with an optional title and count, exposed as one group named by them.
 *
 * @tagname ocelle-workflow-lane
 * @slot - The lane's content.
 */
export declare class OcelleWorkflowLane extends LitElement {
    static properties: {
        label: {
            type: StringConstructor;
        };
        count: {
            converter: {
                fromAttribute: typeof parseCount;
            };
        };
        countLabel: {
            type: StringConstructor;
            attribute: string;
        };
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    /** `aria-label` is observed, not a property: a non-blank host `aria-label` names the group, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The lane's title, shown and used as its name, trimmed; empty or whitespace-only counts as absent, and no title is
     * shown. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * The count shown after the title with tabular figures, and named after it: a whole number of 0 or more. The
     * attribute counts when, after trimming, it is decimal digits alone, at most `Number.MAX_SAFE_INTEGER`; the
     * property when it is a safe integer of 0 or more; anything else counts as absent. Not reflected.
     *
     * @default undefined
     */
    count: number | undefined;
    /**
     * The count's text in the lane's name, such as "3 work packages", trimmed; the visible count still shows the
     * number. Used only while a count is shown. Not reflected.
     *
     * @default undefined
     */
    countLabel: string | undefined;
    /**
     * `flat` drops the lane's ground, corners and padding and sets the title and count in small uppercase; absent or any
     * other value draws the default lane chrome. Reflected.
     *
     * @default undefined
     */
    variant: "flat" | undefined;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-workflow-lane": OcelleWorkflowLane;
    }
}
