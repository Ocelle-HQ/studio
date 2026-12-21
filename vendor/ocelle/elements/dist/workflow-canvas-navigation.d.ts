export type WorkflowCanvasNavigationKey = "ArrowLeft" | "ArrowUp" | "ArrowRight" | "ArrowDown" | "Home" | "End";
export interface WorkflowCanvasPendingReveal {
    readonly nodeId: string;
    readonly generation: number;
    readonly focusEpoch: number;
}
export declare function workflowCanvasEntryId(order: readonly string[], eligibleIds: ReadonlySet<string>, selectedId: string | null): string | null;
export declare function navigateWorkflowCanvas(order: readonly string[], eligibleIds: ReadonlySet<string>, currentId: string, key: WorkflowCanvasNavigationKey): string | null;
export declare function recoverWorkflowCanvasFocus(previousOrder: readonly string[], eligibleIds: ReadonlySet<string>, previousId: string): string | null;
export declare function workflowCanvasRevealTarget(pending: WorkflowCanvasPendingReveal | null, eligibleIds: ReadonlySet<string>, currentGeneration: number, currentFocusEpoch: number): string | null;
