import type { WorkflowCanvasConnectionRequestDetail, WorkflowCanvasGraph } from "./workflow-canvas-types.ts";
export interface WorkflowCanvasEdit {
    readonly sourceId: string;
    readonly outcomeId: string;
    readonly currentDestinationId: string | null;
    readonly destinationId: string | null;
}
export declare function startWorkflowCanvasEdit(graph: WorkflowCanvasGraph, sourceId: string, outcomeId: string): WorkflowCanvasEdit | null;
export declare function isWorkflowCanvasEditCurrent(graph: WorkflowCanvasGraph, edit: WorkflowCanvasEdit): boolean;
export declare function workflowCanvasEditRequest(edit: WorkflowCanvasEdit, disconnect: boolean): WorkflowCanvasConnectionRequestDetail | null;
