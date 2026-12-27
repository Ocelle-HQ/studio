export interface TooltipButton {
    readonly control: HTMLButtonElement | HTMLAnchorElement | null;
    describe(owner: Element, node: Element): void;
    undescribe(owner: Element, node: Element): void;
}
interface Readiness {
    readonly callbacks: Set<() => void>;
    capability?: TooltipButton;
    control?: TooltipButton["control"];
    root?: Node;
}
declare const key: unique symbol;
type Carrier = Element & {
    [key]?: Readiness;
};
export declare function tooltipButton(target: Carrier): TooltipButton | undefined;
/** Observes later render changes. The caller also checks for a control already rendered on this exact host. */
export declare function watchTooltipButton(target: Element, changed: () => void): () => void;
export declare function publishTooltipButton(target: Element, capability: TooltipButton): void;
export {};
