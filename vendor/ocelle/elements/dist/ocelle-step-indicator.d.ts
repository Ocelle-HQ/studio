import { LitElement, nothing } from "lit";
/** A host-supplied step in display order. */
export interface StepIndicatorStep {
    readonly label: string;
    readonly state: "upcoming" | "current" | "completed";
}
/**
 * An ordered, non-interactive list of workflow steps with current and completed states.
 *
 * @tagname ocelle-step-indicator
 */
export declare class OcelleStepIndicator extends LitElement {
    static properties: {
        steps: {
            attribute: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /** Ordered progress records. Replace the array to update the displayed steps. */
    steps: readonly StepIndicatorStep[];
    constructor();
    protected render(): import("lit").TemplateResult<1> | typeof nothing;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-step-indicator": OcelleStepIndicator;
    }
}
