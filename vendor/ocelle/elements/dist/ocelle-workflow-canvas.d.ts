import { LitElement, type PropertyValues } from "lit";
import "./ocelle-workflow-node.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry, WorkflowCanvasMode, WorkflowCanvasViewport } from "./workflow-canvas-types.ts";
export type { WorkflowCanvasConnection, WorkflowCanvasConnectionRequestDetail, WorkflowCanvasGraph, WorkflowCanvasLayoutEntry, WorkflowCanvasMode, WorkflowCanvasNode, WorkflowCanvasOutcome, WorkflowCanvasPoint, WorkflowCanvasPositionRequestDetail, WorkflowCanvasViewport, WorkflowCanvasViewportRequestDetail, } from "./workflow-canvas-types.ts";
/**
 * A host-controlled workflow map with native selection, navigation and named outcome inspection.
 *
 * @tagname ocelle-workflow-canvas
 * @fires {CustomEvent<{nodeId: string}>} ocelle-workflow-node-select - The original bubbling request from the native node action.
 * @fires {CustomEvent<WorkflowCanvasViewportRequestDetail>} ocelle-workflow-canvas-viewport-request - A proposed pan, zoom, fit or named reveal viewport.
 * @fires {CustomEvent<WorkflowCanvasPositionRequestDetail>} ocelle-workflow-canvas-position-request - The requested absolute graph position of a step in author mode.
 * @fires {CustomEvent<WorkflowCanvasConnectionRequestDetail>} ocelle-workflow-canvas-connection-request - A proposed connection edit using stable step and outcome identifiers.
 */
export declare class OcelleWorkflowCanvas extends LitElement {
    #private;
    static properties: {
        graph: {
            attribute: boolean;
        };
        layout: {
            attribute: boolean;
        };
        viewport: {
            attribute: boolean;
        };
        selectedNodeId: {
            attribute: boolean;
        };
        mode: {
            attribute: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * Ordered workflow steps and their supplied outcome connections. A step can set `compact` with optional
     * `typeLabel`, `icon` and `iconTint` display inputs. An omitted `compact` uses the detailed card.
     * @default { nodes: [], connections: [] }
     */
    graph: WorkflowCanvasGraph;
    /** Step locations in graph coordinates. @default [] */
    layout: readonly WorkflowCanvasLayoutEntry[];
    /** The host's current pan and scale. @default { x: 0, y: 0, scale: 1 } */
    viewport: WorkflowCanvasViewport;
    /** The host's selected step ID. @default null */
    selectedNodeId: string | null;
    /** Whether this view is authoring or read-only. @default "read-only" */
    mode: WorkflowCanvasMode;
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected createRenderRoot(): HTMLElement | DocumentFragment;
    protected willUpdate(changes: PropertyValues<this>): void;
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-workflow-canvas": OcelleWorkflowCanvas;
    }
}
