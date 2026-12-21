import { LitElement, css, html, nothing, svg } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { controlStyles } from "./control.js";
import { define } from "./define.js";
import "./ocelle-workflow-node.js";
import { isWorkflowCanvasEditCurrent, startWorkflowCanvasEdit, workflowCanvasEditRequest, } from "./workflow-canvas-edit.js";
import { projectWorkflowCanvasGraph } from "./workflow-canvas-graph.js";
import { navigateWorkflowCanvas, recoverWorkflowCanvasFocus, workflowCanvasEntryId, workflowCanvasRevealTarget, } from "./workflow-canvas-navigation.js";
import { canvasActionBounds, canvasBoundsOverlap, canvasClipping, canvasContourCrossesOutline, canvasControlOutline, canvasFitRooms, canvasFitViewport, canvasGestureFrame, canvasGesturePoint, canvasRevealViewport, canvasScreenInverse, canvasViewport, canvasViewportPoint, canvasZoomViewport, composedAncestors, isInsideCanvasClip, sameCanvasGestureFrame, } from "./workflow-canvas-viewport.js";
const navigationKeys = new Set([
    "ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Home", "End",
]);
const withoutScroll = { preventScroll: true };
const faceSides = ["top", "right", "bottom", "left"];
const outward = {
    top: { x: 0, y: -1 }, right: { x: 1, y: 0 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 },
};
const oppositeSide = { top: "bottom", right: "left", bottom: "top", left: "right" };
// When the anchors use different sides, the upper card owns the top of the union.
// The corner names identify the clockwise end of each perimeter side.
const exteriorCorners = {
    top: { right: ["top"], bottom: ["top", "right"], left: ["left"] },
    right: { top: ["top"] },
    bottom: { top: ["bottom", "left"] },
    left: { top: ["left"] },
};
function svgPoint({ x, y }) {
    return `${String(x)} ${String(y)}`;
}
function offsetPoint(point, direction, distance) {
    return { x: point.x + direction.x * distance, y: point.y + direction.y * distance };
}
function faceAnchor(face, side, fraction = 0.5) {
    return side === "top" || side === "bottom"
        ? { x: face.left + (face.right - face.left) * fraction, y: face[side] }
        : { x: face[side], y: face.top + (face.bottom - face.top) * fraction };
}
function exteriorAnchors(source, from, destination, to) {
    const start = faceAnchor(source, from);
    const tip = faceAnchor(destination, to);
    return start.x === tip.x && start.y === tip.y
        ? [faceAnchor(source, from, 0.25), faceAnchor(destination, to, 0.75)]
        : [start, tip];
}
function pointBounds(points) {
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
function transformBounds({ left, top, right, bottom }, matrix) {
    const point = (x, y) => new DOMPoint(x, y).matrixTransform(matrix);
    return pointBounds([point(left, top), point(right, top), point(left, bottom), point(right, bottom)]);
}
function padBounds({ left, top, right, bottom }, padding) {
    return { left: left - padding, top: top - padding, right: right + padding, bottom: bottom + padding };
}
function translateBounds({ left, top, right, bottom }, { x, y }) {
    return { left: left + x, top: top + y, right: right + x, bottom: bottom + y };
}
function unionBounds(bounds) {
    return {
        left: Math.min(...bounds.map(({ left }) => left)), top: Math.min(...bounds.map(({ top }) => top)),
        right: Math.max(...bounds.map(({ right }) => right)), bottom: Math.max(...bounds.map(({ bottom }) => bottom)),
    };
}
function faceBounds({ x, y }, { width, height }) {
    return { left: x, top: y, right: x + width, bottom: y + height };
}
function handleHitBounds(handle) {
    const transform = handle.getScreenCTM();
    if (transform === null)
        return handle.getBoundingClientRect();
    const box = handle.getBBox();
    const stroke = (Number.parseFloat(getComputedStyle(handle).strokeWidth) || 0) / 2;
    return transformBounds(padBounds(faceBounds(box, box), stroke), transform);
}
function outcomeOrigin(point, height, target, index) {
    const pitch = target + target / 8;
    return {
        x: point.x + (index % 3) * pitch,
        y: point.y + height + target / 8 + Math.floor(index / 3) * pitch,
    };
}
function loopRoute(face) {
    const start = faceAnchor(face, "right", 0.25);
    const tip = faceAnchor(face, "right", 0.75);
    const bend = (face.bottom - face.top) / 2;
    const first = offsetPoint(start, outward.right, bend);
    const approach = offsetPoint(tip, outward.right, bend);
    // Both control points share the same x. The cubic reaches three quarters of their displacement.
    const bounds = { left: start.x, right: start.x + 0.75 * bend, top: start.y, bottom: tip.y };
    return { path: `M ${svgPoint(start)} C ${svgPoint(first)}, ${svgPoint(approach)}, ${svgPoint(tip)}`, bounds, tip, side: "right", clearance: bend };
}
function separatedRoute(source, destination, from, gap, arrowSize) {
    const to = oppositeSide[from];
    const start = faceAnchor(source, from);
    const tip = faceAnchor(destination, to);
    const bend = gap / 2;
    const first = offsetPoint(start, outward[from], bend);
    const second = offsetPoint(tip, outward[to], bend);
    const approach = offsetPoint(tip, outward[to], Math.min(bend, arrowSize));
    // Keep the terminal segment perpendicular to the destination even when the faces are close or offset.
    return {
        path: `M ${svgPoint(start)} C ${svgPoint(first)}, ${svgPoint(second)}, ${svgPoint(approach)} L ${svgPoint(tip)}`,
        bounds: pointBounds([start, first, second, approach, tip]),
        tip, side: to, clearance: gap,
    };
}
function exteriorRoute(source, destination, arrowSize, mapSize) {
    const margin = arrowSize * 2;
    const union = {
        left: Math.min(source.left, destination.left), top: Math.min(source.top, destination.top),
        right: Math.max(source.right, destination.right), bottom: Math.max(source.bottom, destination.bottom),
    };
    // A face strictly inside the union has no exterior anchor. Its named relationship still works.
    const from = faceSides.find((side) => source[side] === union[side]);
    if (from === undefined)
        return undefined;
    const to = destination[from] === union[from] ? from : faceSides.find((side) => destination[side] === union[side]);
    if (to === undefined)
        return undefined;
    const [start, tip] = exteriorAnchors(source, from, destination, to);
    const exit = offsetPoint(start, outward[from], margin);
    const approach = offsetPoint(tip, outward[to], margin);
    const corners = {
        top: { x: union.right + margin, y: union.top - margin },
        right: { x: union.right + margin, y: union.bottom + margin },
        bottom: { x: union.left - margin, y: union.bottom + margin },
        left: { x: union.left - margin, y: union.top - margin },
    };
    const waypoints = (exteriorCorners[from][to] ?? []).map((corner) => corners[corner]);
    const preferred = [start, exit, ...waypoints, approach, tip];
    const route = { path: `M ${preferred.map(svgPoint).join(" L ")}`, bounds: pointBounds(preferred), tip, side: to, clearance: margin };
    const insideMap = (points) => {
        const { left, top, right, bottom } = pointBounds(points);
        return Math.min(left, top, mapSize.width - right, mapSize.height - bottom) >= 0;
    };
    if (insideMap([...preferred, ...arrowVertices(route, arrowSize)]))
        return route;
    // If the preferred route is clipped, try a shared perimeter corridor inside the map.
    for (const side of faceSides) {
        const normal = outward[side];
        const verticalRay = normal.x === 0;
        const [fromFace, toFace] = exteriorAnchors(source, side, destination, side);
        const corridor = union[side] + (normal.x + normal.y) * margin;
        const bendAt = (anchor) => verticalRay ? { x: anchor.x, y: corridor } : { x: corridor, y: anchor.y };
        const firstBend = bendAt(fromFace);
        const lastBend = bendAt(toFace);
        // The arrow needs the whole approach strip, including its sides, to clear the other card.
        const sideways = { x: normal.y, y: normal.x };
        const halfArrow = arrowSize / 2;
        const rayBounds = (anchor, bend) => pointBounds([offsetPoint(anchor, sideways, halfArrow), offsetPoint(bend, sideways, -halfArrow)]);
        if (canvasBoundsOverlap(rayBounds(fromFace, firstBend), destination)
            || canvasBoundsOverlap(rayBounds(toFace, lastBend), source))
            continue;
        const points = [fromFace, firstBend, lastBend, toFace];
        const candidate = { path: `M ${points.map(svgPoint).join(" L ")}`, bounds: pointBounds(points), tip: toFace, side, clearance: margin };
        if (insideMap([...points, ...arrowVertices(candidate, arrowSize)]))
            return candidate;
    }
    return route;
}
function arrowVertices({ tip, side, clearance }, size) {
    const normal = outward[side];
    const length = Math.min(size, clearance);
    const base = offsetPoint(tip, normal, length);
    const perpendicular = { x: normal.y, y: normal.x };
    return [tip, offsetPoint(base, perpendicular, length / 2), offsetPoint(base, perpendicular, -length / 2)];
}
// Own the observer cache and its queued work for exactly one connection.
class ClipSubscription {
    inputs = new Set();
    references = new Map();
    queued = false;
}
/**
 * A host-controlled workflow map with native selection, navigation and named outcome inspection.
 *
 * @tagname ocelle-workflow-canvas
 * @fires {CustomEvent<{nodeId: string}>} ocelle-workflow-node-select - The original bubbling request from the native node action.
 * @fires {CustomEvent<WorkflowCanvasViewportRequestDetail>} ocelle-workflow-canvas-viewport-request - A proposed pan, zoom, fit or named reveal viewport.
 * @fires {CustomEvent<WorkflowCanvasPositionRequestDetail>} ocelle-workflow-canvas-position-request - The requested absolute graph position of a step in author mode.
 * @fires {CustomEvent<WorkflowCanvasConnectionRequestDetail>} ocelle-workflow-canvas-connection-request - A proposed connection edit using stable step and outcome identifiers.
 */
export class OcelleWorkflowCanvas extends LitElement {
    static properties = {
        graph: { attribute: false },
        layout: { attribute: false },
        viewport: { attribute: false },
        selectedNodeId: { attribute: false },
        mode: { attribute: false },
    };
    static styles = [
        css `
      :host {
        display: block;
        min-inline-size: 0;
        block-size: calc(8 * var(--ocelle-target-min));
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([hidden]) {
        display: none;
      }

      .canvas {
        display: flex;
        flex-direction: column;
        inline-size: 100%;
        block-size: 100%;
      }

      .navigator {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-2);
        padding-block: calc(var(--ocelle-space-1) + var(--ocelle-focus-offset) + var(--ocelle-focus-width));
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .navigator > .clip-probe, .zoom-dock > .clip-probe, .command-panel > .clip-probe,
      .connection-editor .clip-probe, .relationship > .clip-probe {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
      }

      .control-clip-probe {
        overflow: visible;
      }

      .canvas-footer {
        display: flex;
        flex: 0 1 auto;
        flex-direction: row-reverse;
        justify-content: flex-end;
        align-items: flex-end;
        min-block-size: calc(var(--ocelle-target-min) + 2 * var(--ocelle-space-1));
        background-color: var(--ocelle-color-sheet);
      }

      .zoom-dock {
        position: relative;
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        box-sizing: border-box;
        min-inline-size: 0;
        max-inline-size: 100%;
        gap: var(--ocelle-space-1);
        padding: var(--ocelle-space-1) var(--ocelle-space-2);
        padding-block-end: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .zoom-dock button:enabled {
        cursor: pointer;
      }

      .zoom-dock button:focus-visible {
        z-index: 1;
      }

      .zoom-step span {
        position: absolute;
        visibility: hidden;
      }

      .zoom-step[value="out"]::before {
        content: "−";
      }

      .zoom-step[value="in"]::before {
        content: "+";
      }

      .zoom-dock button:disabled {
        color: var(--ocelle-color-ink-muted);
      }

      label {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-2);
        min-inline-size: 0;
      }

      .control {
        /* Native scrolling rounds to whole pixels. Stay just below half a pixel
           of extra clearance so an already flush outline never moves its pane. */
        scroll-margin: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width) + 0.49 * var(--ocelle-border-width));
        box-sizing: border-box;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        max-inline-size: 100%;
        padding: var(--ocelle-space-2);
        border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
        border-radius: var(--ocelle-radius-2);
        color: inherit;
        background-color: inherit;
        font: inherit;
      }

      .commands {
        order: 1;
        margin-inline-start: auto;
      }

      summary,
      .command-panel button {
        cursor: pointer;
      }

      .command-panel {
        --canvas-panel-block-limit: initial;
        --canvas-editor-block-limit: initial;
        position: absolute;
        z-index: 1;
        inset-block-start: 100%;
        inset-inline-end: 0;
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
        inline-size: calc(8 * var(--ocelle-target-min));
        max-inline-size: 100%;
        max-block-size: var(--canvas-panel-block-limit, var(--canvas-editor-block-limit, none));
        overflow: auto;
        padding: var(--ocelle-space-2);
        border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
        background-color: var(--ocelle-color-sheet);
      }

      .commands:not([open]) > .command-panel {
        display: none;
      }

      .move-position {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
      }

      .move-position input {
        inline-size: calc(2 * var(--ocelle-target-min));
      }

      .map {
        display: block;
        inline-size: 100%;
        flex: 1;
        min-block-size: 0;
        overflow: hidden;
        background-color: var(--ocelle-color-sheet);
        touch-action: none;
      }

      .paint-units {
        width: var(--ocelle-space-6);
        height: var(--ocelle-space-2);
      }

      .grid, .edge-arrow {
        pointer-events: none;
      }

      .grid-dot {
        fill: var(--ocelle-color-rule);
        r: var(--ocelle-border-width);
      }

      .relationships, .empty {
        box-sizing: border-box;
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: var(--ocelle-space-2);
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .relationships {
        display: flex;
        flex-wrap: wrap;
        align-self: stretch;
        gap: var(--ocelle-space-2);
        padding-block: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width) + var(--ocelle-border-width));
        max-block-size: calc(4 * var(--ocelle-target-min));
        overflow: auto;
        list-style: none;
        /* Keep nearby SVG cards out of the list text's compositing context. */
        isolation: isolate;
      }

      .relationship {
        position: relative;
        display: flex;
        flex: 1 1 calc(5 * var(--ocelle-target-min));
        align-items: center;
        justify-content: space-between;
        gap: var(--ocelle-space-2);
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .relationship > .control {
        flex: none;
        max-inline-size: none;
        padding-inline: var(--ocelle-space-1);
        white-space: nowrap;
      }

      .edge {
        fill: none;
        stroke: var(--ocelle-color-ink-muted);
        stroke-width: var(--ocelle-border-width);
        pointer-events: none;
      }

      .edge-arrow {
        fill: var(--ocelle-color-ink-muted);
      }

      .move-handle, .outcome-handle {
        width: var(--ocelle-target-min);
        height: var(--ocelle-target-min);
        visibility: hidden;
        pointer-events: none;
        fill: transparent;
        stroke: transparent;
        stroke-width: var(--ocelle-border-width);
        forced-color-adjust: none;
        cursor: grab;
      }

      .move-handle[data-ready], .outcome-handle[data-ready] {
        visibility: visible;
        pointer-events: all;
      }

      .move-handle:active, .outcome-handle:active {
        cursor: grabbing;
      }

      .move-mark, .outcome-mark, .connection-preview {
        fill: none;
        stroke: var(--ocelle-color-control-border);
        stroke-width: var(--ocelle-border-width);
        pointer-events: none;
      }

      .move-mark, .outcome-mark {
        stroke: var(--ocelle-color-ink-muted);
      }

      .move-handle:not([data-ready]) + .move-mark,
      .outcome-handle:not([data-ready]) + .outcome-mark {
        visibility: hidden;
      }

      .connection-editor, .connection-basis, .connection-choices {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
        box-sizing: border-box;
        min-inline-size: 0;
        inline-size: 100%;
      }

      .connection-basis > .connection-choices {
        inline-size: auto;
      }

      .command-panel:has(.connection-editor) {
        --canvas-editor-block-limit: calc(8 * var(--ocelle-target-min));
      }

      .connection-current {
        margin: 0;
        inline-size: 100%;
      }

      .connection-editor .control {
        position: relative;
        overflow-wrap: anywhere;
      }

      foreignObject {
        overflow: visible;
      }

      .focus-bounds {
        /* Hidden markers still report geometric intersections. */
        visibility: hidden;
        fill: none;
        pointer-events: none;
      }

      foreignObject[hidden] {
        display: none;
      }

      .face {
        inline-size: calc(4 * var(--ocelle-target-min));
        /* Keep the map grid out of the card text's compositing context. */
        isolation: isolate;
      }

      @media (forced-colors: active) {
        .navigator, .map, .relationships, .empty, .canvas-footer, .zoom-dock {
          color: CanvasText;
          background-color: Canvas;
        }

        .control {
          border-color: ButtonText;
        }

        .zoom-dock button:disabled {
          color: GrayText;
        }

        .edge, .move-mark, .outcome-mark, .connection-preview {
          stroke: CanvasText;
        }

        .edge-arrow {
          fill: CanvasText;
        }

        .grid {
          display: none;
        }

        .command-panel {
          background-color: Canvas;
          border-color: ButtonText;
          fill: ButtonFace;
          stroke: ButtonText;
        }
      }
    `,
        controlStyles,
    ];
    #projection = projectWorkflowCanvasGraph({ nodes: [], connections: [] }, []);
    #sizes = new Map();
    #paintSizes = { gridPitch: 0, arrowSize: 0 };
    #mapSize = { width: 0, height: 0 };
    #raisedId = null;
    #namedId = null;
    #generation = 0;
    #focusEpoch = 0;
    #pendingReveal = null;
    #renderedViewport = null;
    #renderedGraph = null;
    #renderedLayout = null;
    #retainedFocus = null;
    #watched = new Set();
    #onGeometryChange = () => { this.#refresh(); };
    #scrollAncestors = new Set();
    #resize = new ResizeObserver(() => { this.#refresh(); });
    #intersection = new IntersectionObserver(() => { this.#refresh(); }, { threshold: [0, 1] });
    #clipAttributes = new MutationObserver(() => { this.#queueClipRefresh(); });
    #clipDefinitions = new MutationObserver((records) => { this.#onClipDefinitionsChanged(records); });
    #clipSubscription = new ClipSubscription();
    #clipProbes = new WeakSet();
    #listeners;
    #gesture = null;
    #preview = null;
    #frameRequest;
    #connectionGesture = null;
    #editorOpen = false;
    #editSourceId = null;
    #namedEdit = null;
    #editInitiator = null;
    #retainedEditFocus = null;
    #panelSheet = new CSSStyleSheet();
    constructor() {
        super();
        this.graph = { nodes: [], connections: [] };
        this.layout = [];
        this.viewport = { x: 0, y: 0, scale: 1 };
        this.selectedNodeId = null;
        this.mode = "read-only";
    }
    connectedCallback() {
        super.connectedCallback();
        this.#listeners = new AbortController();
        const { signal } = this.#listeners;
        this.addEventListener("click", this.#onActionClick, { capture: true, signal });
        this.addEventListener("focusin", this.#onActionFocus, { capture: true, signal });
        this.addEventListener("focusout", this.#onActionBlur, { signal });
        // Focus transitions between controls in this shadow tree do not necessarily reach the host.
        this.renderRoot.addEventListener("focusin", this.#onLocalActionFocus, { capture: true, signal });
        this.renderRoot.addEventListener("focusout", this.#onLocalActionFocus, { signal });
        this.addEventListener("keydown", this.#onActionKey, { signal });
        this.ownerDocument.addEventListener("keydown", this.#cancelOnEscape, { signal });
        this.ownerDocument.defaultView?.addEventListener("resize", this.#onGeometryChange, { signal });
        this.ownerDocument.defaultView?.addEventListener("scroll", this.#onGeometryChange, { signal });
        this.requestUpdate();
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        this.#clearGesture();
        this.#listeners?.abort();
        this.#resize.disconnect();
        this.#intersection.disconnect();
        this.#clipAttributes.disconnect();
        this.#clipDefinitions.disconnect();
        this.#clipSubscription = new ClipSubscription();
        this.#watched.clear();
        this.#scrollAncestors.clear();
        this.#clearConnectionGesture();
        this.#resetEditor(false);
        this.#retainedEditFocus = null;
        this.#pendingReveal = null;
        this.#retainedFocus = null;
    }
    createRenderRoot() {
        const root = super.createRenderRoot();
        this.#panelSheet.replaceSync(".canvas .command-panel {}");
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#panelSheet];
        return root;
    }
    willUpdate(changes) {
        const focusedId = this.#focusedAction()?.node.nodeId;
        if (focusedId !== undefined) {
            this.#retainedFocus ??= { id: focusedId, order: this.#order };
        }
        if (this.#gesture !== null && !this.#hasGestureBasis(this.#gesture))
            this.#clearGesture();
        if (this.#connectionGesture !== null && !this.#hasConnectionBasis(this.#connectionGesture))
            this.#clearConnectionGesture();
        if (this.#editorOpen && !this.#namedEditorCurrent())
            this.#cancelNamedEdit();
        const previousControl = this.shadowRoot?.activeElement;
        if (changes.has("mode") && this.mode !== "author" && this.#namedId !== null
            && previousControl instanceof HTMLElement && previousControl.closest(".move-position") !== null) {
            this.#retainedFocus = { id: this.#namedId, order: this.#order };
            const commands = this.renderRoot.querySelector("details.commands");
            if (commands instanceof HTMLDetailsElement)
                commands.open = false;
        }
        if (changes.has("graph") || changes.has("layout")) {
            this.#projection = projectWorkflowCanvasGraph(this.graph, this.layout);
            const ids = new Set(this.#order);
            if (this.#raisedId !== null && !ids.has(this.#raisedId))
                this.#raisedId = null;
            if (this.#namedId === null || !ids.has(this.#namedId)) {
                this.#namedId = this.#projection.nodes[0]?.id ?? null;
            }
            this.#recoverUnavailableFollow(previousControl);
            const pending = this.#pendingReveal;
            if (pending !== null) {
                if (pending.relationship !== null) {
                    if (!this.#canReveal(pending.nodeId, pending.relationship))
                        this.#pendingReveal = null;
                }
                else if (!this.#projection.positions.has(pending.nodeId)) {
                    this.#pendingReveal = null;
                    const { initiator } = pending;
                    if (!this.#canRevealNamed && initiator !== null && this.shadowRoot?.activeElement === initiator) {
                        this.#focusNamed(initiator.parentElement, "select");
                    }
                }
            }
            for (const id of this.#sizes.keys()) {
                if (!ids.has(id))
                    this.#sizes.delete(id);
            }
        }
    }
    updated() {
        const picker = this.renderRoot.querySelector("select");
        // Apply the value after Lit has updated the native option list.
        if (picker !== null && this.#namedId !== null)
            picker.value = this.#namedId;
        const nodes = this.renderRoot.querySelectorAll("ocelle-workflow-node");
        void Promise.all([...nodes].map((node) => node.updateComplete)).then(this.#onGeometryChange);
    }
    #renderNode(node, context, view) {
        const { compact } = node;
        const position = this.#displayPosition(node.id);
        const point = position === undefined ? { x: 0, y: 0 } : canvasViewportPoint(position, view);
        const size = this.#sizes.get(node.id);
        return svg `
      <foreignObject x=${point.x} y=${point.y} width=${size?.width ?? 1} height=${size?.height ?? 1}
        ?hidden=${position === undefined}>
        ${html `<div class="face" inert aria-hidden="true">
          <ocelle-workflow-node .nodeId=${node.id} .label=${node.label} .kind=${node.kind}
            .accountableRole=${node.accountableRole} .outcomes=${node.outcomes.map(({ label }) => label)}
            .selected=${node.id === this.selectedNodeId} .waiting=${node.waiting === true} .invalid=${node.invalid === true}
            .presentation=${compact === undefined ? null : "compact"} .typeLabel=${compact?.typeLabel ?? null}
            .icon=${compact?.icon ?? null} .iconTint=${compact?.iconTint ?? null}
            aria-label=${context || nothing}>
            ${node.status ? html `<span slot="status">${node.status}</span>` : nothing}
          </ocelle-workflow-node>
        </div>`}
      </foreignObject>
      <rect class="focus-bounds" aria-hidden="true"></rect>
      ${this.mode === "author" && position !== undefined ? svg `
        ${this.#renderMoveHandle(node, point, size)}
        ${this.#renderOutcomeHandles(node, point, size)}` : nothing}`;
    }
    #renderMoveHandle(node, point, size) {
        const width = size?.width ?? 1;
        const x = point.x + width;
        const { y } = point;
        const area = width / 4;
        const middleX = x + area / 2;
        const middleY = y + area / 2;
        const halfMark = area / 5;
        const points = [
            { x: middleX - halfMark, y: middleY }, { x: middleX + halfMark, y: middleY },
            { x: middleX, y: middleY }, { x: middleX, y: middleY - halfMark }, { x: middleX, y: middleY + halfMark },
        ];
        return svg `<rect class="move-handle" aria-hidden="true" data-node-id=${node.id} x=${x} y=${y}>
      <title>Drag to move ${node.label}</title>
    </rect><polyline class="move-mark" aria-hidden="true" points=${points.map(svgPoint).join(" ")}></polyline>`;
    }
    #renderOutcomeHandles(node, point, size) {
        // The measured face is four target widths, keeping the rendered handle geometry in local SVG units.
        const target = (size?.width ?? 1) / 4;
        return svg `<g class="outcome-handles" aria-hidden="true">
      ${repeat(node.outcomes, ({ id }) => id, ({ id, label }, index) => {
            const { x, y } = outcomeOrigin(point, size?.height ?? 1, target, index);
            const middle = y + target / 2;
            const tip = x + 3 * target / 4;
            const side = tip - target / 6;
            return svg `<rect class="outcome-handle" aria-hidden="true" data-node-id=${node.id} data-outcome-id=${id} x=${x} y=${y}>
          <title>Connect ${label} (${id})</title>
        </rect><polyline class="outcome-mark" points=${`${String(x + target / 4)},${String(middle)} ${String(tip)},${String(middle)} ${String(side)},${String(middle - target / 6)} ${String(tip)},${String(middle)} ${String(side)},${String(middle + target / 6)}`}></polyline>`;
        })}
    </g>`;
    }
    #renderConnectionPreview() {
        const gesture = this.#connectionGesture;
        if (gesture === null)
            return nothing;
        const { x, y, width, height } = gesture.handle.getBBox();
        return svg `<path class="connection-preview" d=${`M ${String(x + width / 2)} ${String(y + height / 2)} L ${String(gesture.point.x)} ${String(gesture.point.y)}`}></path>`;
    }
    get #displayViewport() {
        const view = canvasViewport(this.viewport);
        return this.#gesture?.nodeId === null && this.#preview !== null
            ? { ...this.#preview, scale: view.scale } : view;
    }
    #displayPosition(id) {
        return this.#gesture?.nodeId === id && this.#preview !== null ? this.#preview : this.#projection.positions.get(id);
    }
    #displayFace(id, view) {
        const position = this.#displayPosition(id);
        if (position === undefined)
            return undefined;
        return faceBounds(canvasViewportPoint(position, view), this.#sizes.get(id) ?? { width: 1, height: 1 });
    }
    #edgeRoute(sourceId, destinationId, source, destination, painted, arrowSize = this.#paintSizes.arrowSize, mapSize = this.#mapSize) {
        if (source === undefined || destination === undefined)
            return undefined;
        if (sourceId === destinationId)
            return loopRoute(source);
        // Sharing a border does not expose a destination painted underneath the source.
        if (isInsideCanvasClip(source, destination)
            && painted.find(({ id }) => id === sourceId || id === destinationId)?.id === destinationId)
            return undefined;
        const rightward = destination.left - source.right;
        const leftward = source.left - destination.right;
        const downward = destination.top - source.bottom;
        const upward = source.top - destination.bottom;
        const horizontalGap = Math.max(rightward, leftward);
        const verticalGap = Math.max(downward, upward);
        const gap = Math.max(horizontalGap, verticalGap);
        // A straight approach needs a positive gap, even before the arrow token is measured.
        const minimumGap = Math.max(Number.MIN_VALUE, arrowSize / 2);
        if (gap < minimumGap)
            return exteriorRoute(source, destination, arrowSize, mapSize);
        const from = gap === horizontalGap ? (gap === rightward ? "right" : "left") : (gap === downward ? "bottom" : "top");
        return separatedRoute(source, destination, from, gap, arrowSize);
    }
    #renderEdge(sourceId, destinationId, view, painted) {
        const route = this.#edgeRoute(sourceId, destinationId, this.#displayFace(sourceId, view), this.#displayFace(destinationId, view), painted);
        if (route === undefined)
            return nothing;
        return svg `<path class="edge" d=${route.path}></path>
      <polygon class="edge-arrow" points=${arrowVertices(route, this.#paintSizes.arrowSize).map(svgPoint).join(" ")}></polygon>`;
    }
    #renderGrid(view) {
        const { gridPitch } = this.#paintSizes;
        return svg `<defs>
      <rect class="paint-units"></rect>
      <pattern id="workflow-grid" patternUnits="userSpaceOnUse" width=${gridPitch} height=${gridPitch}
        patternTransform=${`translate(${svgPoint(view)}) scale(${String(view.scale)})`}>
        <circle class="grid-dot" cx=${gridPitch / 2} cy=${gridPitch / 2}></circle>
      </pattern>
    </defs>
    <rect class="grid" aria-hidden="true" width="100%" height="100%" fill="url(#workflow-grid)"></rect>`;
    }
    #renderCommands(nameContext) {
        const canEdit = this.mode === "author" && this.#projection.nodes.some(({ outcomes }) => outcomes.length > 0);
        if (this.#projection.positions.size === 0 && !canEdit)
            return nothing;
        const id = this.#namedId;
        const named = id === null ? undefined : this.#projection.positions.get(id);
        const disclosure = this.renderRoot.querySelector("details.commands");
        return html `
      <details class="commands" @toggle=${this.#toggleCommands}>
        <summary class="control">Canvas controls</summary>
        ${disclosure?.open ? html `<div class="command-panel" role="group" aria-label="Canvas controls">
          ${this.#editorOpen ? nothing : html `
          <button type="button" class="control" value="left" @click=${this.#requestViewportCommand}>Pan left</button>
          <button type="button" class="control" value="right" @click=${this.#requestViewportCommand}>Pan right</button>
          <button type="button" class="control" value="up" @click=${this.#requestViewportCommand}>Pan up</button>
          <button type="button" class="control" value="down" @click=${this.#requestViewportCommand}>Pan down</button>
          ${this.mode === "author" ? repeat([named], () => id, () => html `
            <form class="move-position" data-node-id=${id ?? nothing} @submit=${this.#requestNamedPosition}>
              <label>X position <input class="control" name="x" type="number" step="any" required
                .value=${named === undefined ? nothing : String(named.x)} ?disabled=${named === undefined}></label>
              <label>Y position <input class="control" name="y" type="number" step="any" required
                .value=${named === undefined ? nothing : String(named.y)} ?disabled=${named === undefined}></label>
              <button class="control" type="submit" ?disabled=${named === undefined}>Move step</button>
            </form>`) : nothing}
          `}
          ${canEdit ? html `<button class="control connection-trigger" type="button"
            aria-expanded=${this.#editorOpen} @click=${this.#toggleEditor}>Edit connection</button>` : nothing}
          ${this.#editorOpen ? this.#renderConnectionEditor(nameContext) : nothing}
        </div>` : nothing}
      </details>`;
    }
    #renderConnectionEditor(nameContext) {
        const nodes = this.#projection.nodes;
        const source = nodes.find(({ id }) => id === this.#editSourceId);
        const edit = this.#namedEdit;
        const sources = nodes.filter(({ outcomes }) => outcomes.length > 0);
        const outcomes = source?.outcomes ?? [];
        const destinations = edit?.destinationId == null ? nodes : nodes.filter(({ id }) => id === edit.destinationId);
        const current = nodes.find(({ id }) => id === edit?.currentDestinationId);
        const stepName = (node) => `${node.label} ${nameContext(node)}`.trim();
        return html `<div class="connection-editor" role="group" aria-label="Edit outcome connections">
      <div class="connection-basis">
        <div class="connection-choices" role="group" aria-label="Source step">
        ${repeat(source === undefined ? sources : [source], ({ id }) => id, (node) => html `
          <button class="control" type="button" data-source-id=${node.id} aria-pressed=${node === source}
            @click=${(event) => { this.#chooseEditSource(node.id, event.currentTarget); }}>
            ${stepName(node)}
          </button>`)}
      </div>
      ${source === undefined ? nothing : html `
        <div class="connection-choices" role="group" aria-label="Named outcome">
          ${repeat(outcomes.filter(({ id }) => edit === null || edit.outcomeId === id), ({ id }) => id, ({ id, label }) => html `
            <button class="control" type="button" data-outcome-id=${id} aria-pressed=${edit?.outcomeId === id}
              @click=${() => { this.#chooseEditOutcome(id); }}>
              ${outcomes.filter((other) => other.label === label).length > 1 ? `${label} (${id})` : label}
            </button>`)}
        </div>`}
      </div>
      ${edit === null ? nothing : html `
        <p class="connection-current">${current === undefined ? "No connection" : `Connected to ${stepName(current)}`}</p>
        <div class="connection-choices" role="group" aria-label="Destination step">
          ${repeat(destinations, ({ id }) => id, (node) => html `
            <button class="control" type="button" data-destination-id=${node.id} aria-pressed=${node.id === edit.destinationId}
              @click=${() => { this.#chooseEditDestination(node.id); }}>${stepName(node)}</button>`)}
        </div>
        <button class="control" type="button" ?disabled=${edit.destinationId === null || edit.destinationId === edit.currentDestinationId}
          @click=${() => { this.#finishNamedEdit(false); }}>Apply connection</button>
        ${edit.currentDestinationId === null ? nothing : html `
          <button class="control" type="button" @click=${() => { this.#finishNamedEdit(true); }}>Disconnect connection</button>
        `}
      `}
    </div>`;
    }
    #renderRelationships(nameContext) {
        const { nodes, positions, relationships } = this.#projection;
        if (nodes.length === 0)
            return html `<p class="empty" id="empty-label" role="status">No workflow steps</p>`;
        if (relationships.length === 0)
            return nothing;
        const name = (node) => `${node.label}${nameContext(node, " ")}`;
        return html `<ul class="relationships" role="list" aria-label="Outcome connections" @scroll=${this.#onGeometryChange}>
      ${repeat(relationships, ({ source, outcome }) => JSON.stringify([source.id, outcome.id]), (relationship) => {
            const { source, outcome, destination } = relationship;
            const sourceName = name(source);
            const destinationName = name(destination);
            const repeated = source.outcomes.some(({ id, label }) => id !== outcome.id && label === outcome.label);
            const outcomeName = repeated ? `${outcome.label} (${outcome.id})` : outcome.label;
            const phrase = `${sourceName} · ${outcomeName} → ${destinationName}`;
            return html `<li class="relationship">
          <span>${phrase}</span>
          <button class="control" type="button" aria-label=${`Follow ${destinationName} from ${sourceName} via ${outcomeName}`}
            data-follow-source=${source.id} data-follow-outcome=${outcome.id}
            ?disabled=${!positions.has(destination.id)} @blur=${this.#loseRevealFocus}
            @click=${(event) => { this.#revealNamed(event, destination.id, relationship); }}>Follow</button>
        </li>`;
        })}
    </ul>`;
    }
    render() {
        this.#renderedViewport = this.viewport;
        this.#renderedGraph = this.graph;
        this.#renderedLayout = this.layout;
        const { nodes, drawableConnections } = this.#projection;
        const view = this.#displayViewport;
        const labelCounts = new Map();
        for (const { label } of nodes)
            labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
        const nameContext = (node, prefix = "") => (labelCounts.get(node.label) ?? 0) > 1
            ? `${prefix}(${node.accountableRole}, ${node.kind}, ${node.id})` : "";
        const painted = this.#paintedNodes(nodes);
        return html `
      <div class="canvas">
        <div class="navigator">
          ${this.#renderCommands(nameContext)}
          <label>Step
            <select class="control" aria-describedby=${nodes.length === 0 ? "empty-label" : nothing} @change=${this.#chooseNamed}>
              ${nodes.map((node) => html `<option value=${node.id}>
                ${node.label} ${nameContext(node)}
              </option>`)}
            </select>
          </label>
          <button class="control" type="button" ?disabled=${!this.#canRevealNamed}
            @click=${this.#revealNamed} @blur=${this.#loseRevealFocus}>Reveal step</button>
        </div>
        <svg class="map"
          @pointerdown=${this.#startGesture} @pointermove=${this.#moveGesture} @pointerup=${this.#finishGesture}
          @pointercancel=${this.#loseGesture} @lostpointercapture=${this.#loseGesture}>
          ${this.#renderGrid(view)}
          <g aria-hidden="true">
            ${drawableConnections.map(({ source, destination }) => this.#renderEdge(source.id, destination.id, view, painted))}
            ${this.#renderConnectionPreview()}
          </g>
          ${repeat(painted, ({ id }) => id, (node) => this.#renderNode(node, nameContext(node), view))}
        </svg>
        <div class="canvas-footer">
          ${this.#renderRelationships(nameContext)}
          <div class="zoom-dock" role="group" aria-label="Zoom and fit">
            <button type="button" class="control zoom-step" value="out" aria-label="Zoom out" @click=${this.#requestViewportCommand}><span>Zoom out</span></button>
            <button type="button" class="control" value="fit" disabled @click=${this.#requestViewportCommand}>Fit</button>
            <button type="button" class="control zoom-step" value="in" aria-label="Zoom in" @click=${this.#requestViewportCommand}><span>Zoom in</span></button>
          </div>
        </div>
      </div>`;
    }
    get #map() {
        return this.renderRoot.querySelector("svg.map");
    }
    get #navigator() {
        return this.renderRoot.querySelector(".navigator");
    }
    get #openPanel() {
        return this.#navigator?.querySelector("details[open] .command-panel") ?? null;
    }
    get #openPanelBounds() {
        const panel = this.#openPanel;
        if (!panel?.checkVisibility({ visibilityProperty: true }))
            return undefined;
        const bounds = panel.getBoundingClientRect();
        return Math.min(bounds.width, bounds.height) > 0 ? bounds : undefined;
    }
    get #dock() {
        return this.renderRoot.querySelector(".zoom-dock");
    }
    #paintedNodes(nodes) {
        const raised = nodes.find(({ id }) => id === this.#raisedId);
        return raised === undefined ? nodes : [...nodes.filter((node) => node !== raised), raised];
    }
    get #order() {
        return this.#projection.nodes.map(({ id }) => id);
    }
    get #canRevealNamed() {
        return this.#namedId !== null && this.#projection.positions.has(this.#namedId);
    }
    #toggleCommands() {
        const commands = this.renderRoot.querySelector("details.commands");
        if (commands?.open === false)
            this.#resetEditor(false);
        this.requestUpdate();
    }
    #toggleEditor(event) {
        if (this.mode !== "author")
            return;
        this.#resetEditor(!this.#editorOpen);
        this.#editInitiator = event.currentTarget;
        this.requestUpdate();
    }
    #resetEditor(open) {
        this.#editorOpen = open;
        this.#editSourceId = null;
        this.#namedEdit = null;
        this.#editInitiator = null;
    }
    #namedEditorCurrent() {
        if (this.mode !== "author")
            return false;
        if (this.#namedEdit !== null)
            return isWorkflowCanvasEditCurrent(this.graph, this.#namedEdit);
        return this.#editSourceId === null
            || this.graph.nodes.some(({ id, outcomes }) => id === this.#editSourceId && outcomes.length > 0);
    }
    #chooseEditSource(id, button) {
        if (!this.#namedEditorCurrent() || !this.graph.nodes.some((node) => node.id === id && node.outcomes.length > 0))
            return;
        this.#editSourceId = this.#editSourceId === id ? null : id;
        this.#editInitiator = this.#editSourceId === null ? this.renderRoot.querySelector("button.connection-trigger") : button;
        this.#namedEdit = null;
        this.requestUpdate();
    }
    #chooseEditOutcome(id) {
        if (!this.#namedEditorCurrent() || this.#editSourceId === null)
            return;
        this.#namedEdit = this.#namedEdit?.outcomeId === id ? null : startWorkflowCanvasEdit(this.graph, this.#editSourceId, id);
        this.requestUpdate();
    }
    #chooseEditDestination(id) {
        const edit = this.#namedEdit;
        if (edit === null || !this.#namedEditorCurrent() || !this.graph.nodes.some((node) => node.id === id))
            return;
        this.#namedEdit = { ...edit, destinationId: edit.destinationId === id ? null : id };
        this.requestUpdate();
    }
    #cancelNamedEdit() {
        const previous = this.shadowRoot?.activeElement;
        if (previous instanceof HTMLElement && previous.closest(".connection-editor, .connection-trigger") !== null) {
            this.#retainedEditFocus = { sourceId: this.#editSourceId, order: this.#order, initiator: this.#editInitiator, previous };
        }
        const sourceExists = this.#editSourceId === null || this.graph.nodes.some(({ id }) => id === this.#editSourceId);
        const keepOpen = this.mode === "author" && sourceExists;
        if (!keepOpen) {
            const commands = this.renderRoot.querySelector("details.commands");
            if (commands !== null)
                commands.open = false;
        }
        this.#resetEditor(keepOpen);
        this.requestUpdate();
    }
    #finishNamedEdit(disconnect) {
        const edit = this.#namedEdit;
        if (edit === null)
            return;
        if (!this.#namedEditorCurrent()) {
            this.#cancelNamedEdit();
            return;
        }
        const request = workflowCanvasEditRequest(edit, disconnect);
        if (request === null)
            return;
        const focus = this.shadowRoot?.activeElement;
        this.#resetEditor(false);
        this.#publishConnection(request);
        if (focus?.closest(".connection-editor") && this.shadowRoot?.activeElement === focus) {
            const trigger = this.renderRoot.querySelector("button.connection-trigger");
            if (trigger !== null && this.#canFocusControl(trigger))
                trigger.focus(withoutScroll);
            else
                this.#focusNamed(this.#navigator);
        }
        this.requestUpdate();
    }
    #publishConnection(request) {
        this.dispatchEvent(new CustomEvent("ocelle-workflow-canvas-connection-request", {
            detail: request,
            bubbles: true,
            composed: true,
        }));
    }
    #requestViewportCommand(event) {
        const button = event.currentTarget;
        const map = this.#map;
        if (!(button instanceof HTMLButtonElement) || map === null || button.disabled)
            return;
        const view = canvasViewport(this.viewport);
        let proposed;
        switch (button.value) {
            case "left":
                proposed = { ...view, x: view.x - 64 };
                break;
            case "right":
                proposed = { ...view, x: view.x + 64 };
                break;
            case "up":
                proposed = { ...view, y: view.y - 64 };
                break;
            case "down":
                proposed = { ...view, y: view.y + 64 };
                break;
            case "in":
                proposed = canvasZoomViewport(view, map.clientWidth, map.clientHeight, 1.25);
                break;
            case "out":
                proposed = canvasZoomViewport(view, map.clientWidth, map.clientHeight, 0.8);
                break;
            case "fit": {
                const fit = this.#syncFit(map);
                if (fit !== null) {
                    this.#emitViewport(fit);
                    // A synchronous host listener can change geometry or move focus.
                    this.#syncFit(map);
                }
                return;
            }
            default: return;
        }
        this.#emitViewport(proposed);
    }
    #syncFit(map) {
        // Let a pending graph render before deciding whether newly supplied faces still fit.
        if (this.graph !== this.#renderedGraph)
            return null;
        const dock = this.#dock;
        const fit = dock?.querySelector('button[value="fit"]');
        if (dock === null || fit == null)
            return null;
        const proposal = this.#fitViewport(map);
        const disabled = proposal === null;
        if (fit.disabled === disabled)
            return proposal;
        const ownedFocus = this.shadowRoot?.activeElement === fit;
        fit.disabled = disabled;
        if (disabled && ownedFocus) {
            this.#recoverIfFocusStillOwned(fit, () => {
                const zoom = [...dock.querySelectorAll("button:enabled")].find((button) => this.#canFocusControl(button));
                if (zoom === undefined)
                    this.#focusNamed(this.#navigator);
                else
                    zoom.focus(withoutScroll);
            });
        }
        return proposal;
    }
    #fitViewport(map) {
        const projection = this.layout === this.#renderedLayout ? this.#projection : projectWorkflowCanvasGraph(this.graph, this.layout);
        const frame = canvasGestureFrame(map);
        if (frame === null)
            return null;
        const inverse = frame.inverse;
        const mapSize = { width: frame.width, height: frame.height };
        const transform = map.getScreenCTM();
        const navigator = this.#navigator;
        const paint = map.querySelector(".paint-units");
        if (transform === null || navigator === null || paint === null)
            return null;
        const arrowSize = Number.parseFloat(getComputedStyle(paint).height) || 0;
        const borderWidth = Number.parseFloat(getComputedStyle(map).getPropertyValue("--ocelle-border-width")) || 0;
        const routeStroke = borderWidth / 2;
        const padding = Number.parseFloat(getComputedStyle(navigator).paddingInlineStart) || 0;
        const loops = new Set(projection.drawableConnections.filter(({ source, destination }) => source.id === destination.id).map(({ source }) => source.id));
        const nodes = this.#measureFitNodes(map, projection.positions, loops, { transform, inverse, arrowSize, routeStroke });
        if (nodes === null)
            return null;
        const painted = this.#paintedNodes(projection.nodes);
        const panel = this.#openPanelBounds;
        return this.#withLiveClip(map, (clip) => {
            const local = transformBounds(clip.bounds, inverse);
            const available = { left: Math.max(0, local.left), top: Math.max(0, local.top),
                right: Math.min(mapSize.width, local.right), bottom: Math.min(mapSize.height, local.bottom) };
            // The leading extent is a fixed offset, even as the distance between origins scales.
            // With no footprints the solver returns null before either offset is used.
            const leadingX = Math.min(...nodes.map(({ footprint }) => footprint.left));
            const leadingY = Math.min(...nodes.map(({ footprint }) => footprint.top));
            const footprints = nodes.map(({ position, footprint }) => ({
                ...position, width: footprint.right - leadingX, height: footprint.bottom - leadingY,
            }));
            const validate = (view) => {
                const faces = new Map();
                const fits = (bounds) => {
                    const screen = transformBounds(bounds, transform);
                    return clip.contains(screen) && (panel === undefined || !canvasBoundsOverlap(panel, screen));
                };
                for (const { id, position, face, parts } of nodes) {
                    const point = canvasViewportPoint(position, view);
                    if (parts.some((part) => !fits(translateBounds(part, point))))
                        return false;
                    faces.set(id, faceBounds(point, face));
                }
                for (const { source, destination } of projection.drawableConnections) {
                    const route = this.#edgeRoute(source.id, destination.id, faces.get(source.id), faces.get(destination.id), painted, arrowSize, mapSize);
                    if (route !== undefined && (!fits(padBounds(route.bounds, routeStroke))
                        || !fits(pointBounds(arrowVertices(route, arrowSize)))))
                        return false;
                }
                return true;
            };
            const rooms = canvasFitRooms(available, panel === undefined ? undefined : transformBounds(panel, inverse));
            // Try the usual breathing room, the detour allowance, then only the painted border.
            const detourPadding = Math.max(padding, 2 * arrowSize + routeStroke);
            const margins = new Set([padding, detourPadding, borderWidth]);
            for (const { left, top, right, bottom } of rooms) {
                for (const margin of margins) {
                    const candidate = canvasFitViewport(footprints, right - left, bottom - top, margin);
                    if (candidate === null)
                        continue;
                    const view = { x: candidate.x + left - leadingX, y: candidate.y + top - leadingY, scale: candidate.scale };
                    if (validate(view))
                        return view;
                }
            }
            return null;
        });
    }
    #measureFitNodes(map, positions, loops, { transform, inverse, arrowSize, routeStroke }) {
        const handle = this.mode === "author" ? map.querySelector(".move-handle") : null;
        const target = handle?.getBBox();
        if (this.mode === "author" && (target === undefined || target.width === 0 || target.height === 0))
            return null;
        const hitStroke = handle === null ? 0 : (Number.parseFloat(getComputedStyle(handle).strokeWidth) || 0) / 2;
        const actions = new Map(this.#actions().map((action) => [action.node.nodeId, action]));
        const nodes = [];
        for (const [id, position] of positions) {
            const action = actions.get(id);
            if (action === undefined)
                return null;
            const size = { width: action.face.offsetWidth, height: action.face.offsetHeight };
            if (Math.min(size.width, size.height) === 0)
                return null;
            const origin = { x: 0, y: 0 };
            const card = faceBounds(origin, size);
            // The native outline has a fixed size and inset relative to its rendered card origin.
            const outline = transformBounds(canvasActionBounds(action.button, transform), inverse);
            const object = action.object;
            const parts = [card, translateBounds(outline, { x: -object.x.baseVal.value, y: -object.y.baseVal.value })];
            if (target !== undefined) {
                parts.push(padBounds(faceBounds({ x: size.width, y: 0 }, target), hitStroke));
                action.node.outcomes.forEach((_, index) => {
                    const handle = outcomeOrigin(origin, size.height, size.width / 4, index);
                    parts.push(padBounds(faceBounds(handle, target), hitStroke));
                });
            }
            const pieces = [...parts];
            if (loops.has(id)) {
                const loop = loopRoute(card);
                pieces.push(padBounds(loop.bounds, routeStroke), pointBounds(arrowVertices(loop, arrowSize)));
            }
            nodes.push({ id, position, face: size, footprint: unionBounds(pieces), parts });
        }
        return nodes;
    }
    #emitViewport(viewport) {
        if (canvasViewport(viewport) !== viewport)
            return;
        this.dispatchEvent(new CustomEvent("ocelle-workflow-canvas-viewport-request", {
            detail: { viewport },
            bubbles: true,
            composed: true,
        }));
    }
    #emitPosition(nodeId, position) {
        if (this.mode !== "author" || ![position.x, position.y].every(Number.isFinite))
            return;
        this.dispatchEvent(new CustomEvent("ocelle-workflow-canvas-position-request", {
            detail: { nodeId, position },
            bubbles: true,
            composed: true,
        }));
    }
    #requestNamedPosition(event) {
        event.preventDefault();
        const form = event.currentTarget;
        if (!(form instanceof HTMLFormElement))
            return;
        // An enclosing native submit listener can change the graph and rerender the picker.
        const subject = this.graph.nodes.find(({ id }) => id === form.dataset.nodeId);
        if (subject === undefined)
            return;
        const supplied = this.layout.find(({ nodeId }) => nodeId === subject.id);
        if (supplied === undefined)
            return;
        const x = form.querySelector('input[name="x"]');
        const y = form.querySelector('input[name="y"]');
        if (x === null || y === null)
            return;
        const position = { x: x.valueAsNumber, y: y.valueAsNumber };
        // Restore the supplied values on rejection. A synchronous host acceptance replaces them at the next render.
        x.value = String(supplied.x);
        y.value = String(supplied.y);
        if (position.x !== supplied.x || position.y !== supplied.y)
            this.#emitPosition(subject.id, position);
    }
    #hasGestureBasis(gesture) {
        return this.viewport === gesture.suppliedView && this.layout === gesture.layout && this.graph === gesture.graph
            && (gesture.nodeId === null || this.mode === "author");
    }
    #startGesture(event) {
        const map = event.currentTarget;
        const target = event.target;
        if (!(map instanceof SVGSVGElement) || this.#gesture !== null || this.#connectionGesture !== null || !event.isPrimary || event.button !== 0)
            return;
        if (target instanceof SVGRectElement && target.matches(".outcome-handle")) {
            this.#startConnectionGesture(map, target, event);
            return;
        }
        const view = canvasViewport(this.viewport);
        let nodeId = null;
        let origin = view;
        let source = null;
        if (target !== map) {
            if (this.mode !== "author" || !(target instanceof SVGRectElement) || !target.matches(".move-handle"))
                return;
            this.#refresh();
            if (!target.hasAttribute("data-ready"))
                return;
            const id = target.dataset.nodeId;
            const position = this.layout.find(({ nodeId }) => nodeId === id);
            if (id === undefined || position === undefined || !this.graph.nodes.some((node) => node.id === id))
                return;
            const action = this.#actions().find(({ node }) => node.nodeId === id);
            if (action === undefined)
                return;
            source = { action: canvasActionBounds(action.button, map.getScreenCTM()), handle: handleHitBounds(target) };
            nodeId = id;
            origin = position;
        }
        const frame = canvasGestureFrame(map);
        if (frame === null)
            return;
        map.setPointerCapture(event.pointerId);
        this.#gesture = {
            pointerId: event.pointerId, map, frame, start: canvasGesturePoint(frame, event), nodeId, origin, view,
            suppliedView: this.viewport, layout: this.layout, graph: this.graph, source,
        };
        this.#monitorGestureFrame();
    }
    #monitorGestureFrame = () => {
        this.#frameRequest = undefined;
        const connection = this.#connectionGesture;
        if (connection !== null) {
            if (!this.#hasConnectionBasis(connection) || !sameCanvasGestureFrame(connection.frame, connection.map)) {
                this.#clearConnectionGesture();
                return;
            }
        }
        else {
            const gesture = this.#gesture;
            if (gesture === null)
                return;
            if (!this.#hasGestureBasis(gesture) || !sameCanvasGestureFrame(gesture.frame, gesture.map)) {
                this.#clearGesture();
                return;
            }
        }
        this.#frameRequest = this.ownerDocument.defaultView?.requestAnimationFrame(this.#monitorGestureFrame);
    };
    #gestureProposal(event, gesture) {
        if (!this.#hasGestureBasis(gesture) || !sameCanvasGestureFrame(gesture.frame, gesture.map))
            return null;
        const { source } = gesture;
        if (source !== null && !this.#withLiveClip(gesture.map, (clip) => clip.contains(source.action) && clip.contains(source.handle)))
            return null;
        const current = canvasGesturePoint(gesture.frame, event);
        const scale = gesture.nodeId === null ? 1 : gesture.view.scale;
        return {
            x: gesture.origin.x + (current.x - gesture.start.x) / scale,
            y: gesture.origin.y + (current.y - gesture.start.y) / scale,
        };
    }
    #moveGesture(event) {
        const connection = this.#connectionGesture;
        if (connection?.pointerId === event.pointerId) {
            if (!this.#hasConnectionBasis(connection) || !sameCanvasGestureFrame(connection.frame, connection.map)) {
                this.#clearConnectionGesture();
                return;
            }
            connection.point = canvasGesturePoint(connection.frame, event);
            connection.edit = { ...connection.edit, destinationId: this.#connectionTarget(event) };
            this.requestUpdate();
            return;
        }
        const gesture = this.#gesture;
        if (gesture?.pointerId !== event.pointerId)
            return;
        const proposal = this.#gestureProposal(event, gesture);
        if (proposal === null) {
            this.#clearGesture();
            return;
        }
        this.#preview = proposal;
        this.requestUpdate();
    }
    #finishGesture(event) {
        const connection = this.#connectionGesture;
        if (connection?.pointerId === event.pointerId) {
            this.#finishConnectionGesture(connection, event);
            return;
        }
        const gesture = this.#gesture;
        if (gesture?.pointerId !== event.pointerId)
            return;
        const proposal = this.#gestureProposal(event, gesture);
        this.#clearGesture();
        if (proposal === null || (proposal.x === gesture.origin.x && proposal.y === gesture.origin.y))
            return;
        if (gesture.nodeId === null)
            this.#emitViewport({ ...proposal, scale: gesture.view.scale });
        else
            this.#emitPosition(gesture.nodeId, proposal);
    }
    #loseGesture(event) {
        if (this.#gesture?.pointerId === event.pointerId)
            this.#clearGesture();
        if (this.#connectionGesture?.pointerId === event.pointerId)
            this.#clearConnectionGesture();
    }
    #cancelOnEscape = (event) => {
        if (event.key !== "Escape")
            return;
        const active = this.shadowRoot?.activeElement;
        const named = this.#editorOpen && Boolean(active?.closest(".connection-editor, .connection-trigger"));
        if (this.#gesture === null && this.#connectionGesture === null && !named)
            return;
        event.preventDefault();
        this.#clearGesture();
        this.#clearConnectionGesture();
        if (named)
            this.#cancelNamedEdit();
    };
    #clearGesture() {
        const gesture = this.#gesture;
        if (gesture === null)
            return;
        this.#gesture = null;
        this.#preview = null;
        this.#releaseCapturedPointer(gesture.map, gesture.pointerId);
    }
    #releaseCapturedPointer(map, pointerId) {
        if (this.#frameRequest !== undefined) {
            this.ownerDocument.defaultView?.cancelAnimationFrame(this.#frameRequest);
            this.#frameRequest = undefined;
        }
        this.requestUpdate();
        if (map.hasPointerCapture(pointerId))
            map.releasePointerCapture(pointerId);
    }
    #startConnectionGesture(map, handle, event) {
        if (this.mode !== "author")
            return;
        this.#refresh();
        const { nodeId, outcomeId } = handle.dataset;
        if (!handle.hasAttribute("data-ready") || nodeId === undefined || outcomeId === undefined)
            return;
        const edit = startWorkflowCanvasEdit(this.graph, nodeId, outcomeId);
        const frame = canvasGestureFrame(map);
        if (edit === null || frame === null)
            return;
        event.preventDefault();
        map.setPointerCapture(event.pointerId);
        this.#connectionGesture = {
            pointerId: event.pointerId, map, handle, frame, edit,
            layout: this.layout, view: this.viewport, point: canvasGesturePoint(frame, event),
        };
        this.requestUpdate();
        this.#monitorGestureFrame();
    }
    #hasConnectionBasis(gesture) {
        return this.mode === "author" && this.viewport === gesture.view && this.layout === gesture.layout
            && gesture.handle.isConnected && gesture.handle.hasAttribute("data-ready") && isWorkflowCanvasEditCurrent(this.graph, gesture.edit);
    }
    #connectionTarget(event) {
        const hit = this.shadowRoot?.elementFromPoint(event.clientX, event.clientY);
        const node = hit?.closest("ocelle-workflow-node") ?? hit?.closest("foreignObject")?.querySelector("ocelle-workflow-node");
        const action = this.#action(node);
        // A host update can remove a destination before the rendered card disappears.
        return action?.face.inert === false && this.graph.nodes.some(({ id }) => id === action.node.nodeId)
            ? action.node.nodeId : null;
    }
    #finishConnectionGesture(gesture, event) {
        this.#refresh();
        this.#clearConnectionGesture();
        const valid = this.#hasConnectionBasis(gesture) && sameCanvasGestureFrame(gesture.frame, gesture.map);
        const edit = { ...gesture.edit, destinationId: valid ? this.#connectionTarget(event) : null };
        const request = workflowCanvasEditRequest(edit, false);
        if (request !== null)
            this.#publishConnection(request);
    }
    #clearConnectionGesture() {
        const gesture = this.#connectionGesture;
        if (gesture === null)
            return;
        this.#connectionGesture = null;
        this.#releaseCapturedPointer(gesture.map, gesture.pointerId);
    }
    #action(target) {
        // A standalone node may already own the tag when the browser aggregate loads.
        if (!(target instanceof HTMLElement) || target.localName !== "ocelle-workflow-node" || target.getRootNode() !== this.renderRoot)
            return;
        const node = target;
        const face = node.parentElement;
        const button = node.shadowRoot?.querySelector("button");
        const object = face?.parentElement;
        const focusBounds = object?.nextElementSibling;
        if (face === null || button == null || !(object instanceof SVGForeignObjectElement) || !(focusBounds instanceof SVGRectElement))
            return;
        return { node, face, object, button, focusBounds };
    }
    #actions() {
        return [...this.renderRoot.querySelectorAll("ocelle-workflow-node")].flatMap((node) => this.#action(node) ?? []);
    }
    #focusedAction() {
        // The managed workflow node's native button is its only focusable control.
        return this.#action(this.shadowRoot?.activeElement);
    }
    #eventAction(event) {
        const path = event.composedPath();
        for (const target of path) {
            const action = this.#action(target);
            if (action !== undefined && path.includes(action.button))
                return action;
        }
    }
    #focusAction(action) {
        if (action === undefined)
            return;
        // A live measurement can expose this action before the observers clear its wrapper.
        this.#enableAction(action.face);
        action.button.focus(withoutScroll);
    }
    #enableAction(face) {
        face.inert = false;
        face.removeAttribute("aria-hidden");
    }
    #measureEligibility(actions, map) {
        return this.#withLiveClip(map, (clip) => {
            const move = this.#gesture?.source;
            if (move != null && (!clip.contains(move.action) || !clip.contains(move.handle)))
                this.#clearGesture();
            const contained = new Set();
            const eligible = new Set();
            const transform = map.getScreenCTM();
            const handlesByNode = new Map();
            for (const handle of [...map.querySelectorAll(".move-handle, .outcome-handle")].reverse()) {
                const { nodeId } = handle.dataset;
                if (nodeId === undefined)
                    continue;
                const handles = handlesByNode.get(nodeId);
                if (handles === undefined)
                    handlesByNode.set(nodeId, [handle]);
                else
                    handles.push(handle);
            }
            const painted = actions.filter(({ node }) => this.#projection.positions.has(node.nodeId))
                .map(({ node, face, button }) => ({
                id: node.nodeId,
                outline: canvasActionBounds(button, transform),
                card: face.getBoundingClientRect(),
                handles: handlesByNode.get(node.nodeId) ?? [],
            }));
            const bounds = new Map(painted.map(({ id, outline }) => [id, outline]));
            const panel = this.#openPanelBounds;
            const covering = panel === undefined ? [] : [panel];
            const covered = (outline) => covering.some((box) => canvasBoundsOverlap(outline, box));
            // Preserve the existing paint order when a custom clip removes an action without cutting its handle area.
            for (const { id, outline, card, handles } of painted.reverse()) {
                const inside = clip.contains(outline);
                const exposed = !covered(outline);
                if (inside) {
                    contained.add(id);
                    if (exposed)
                        eligible.add(id);
                }
                const reserveHandle = !inside && exposed && clip.hasCustomClip && isInsideCanvasClip(clip.bounds, outline)
                    && !clip.contours.some((contour) => canvasContourCrossesOutline(contour, outline));
                for (const handle of handles) {
                    // Pointer-events also admit the transparent stroke, including outside the fill rectangle.
                    const handleBounds = handleHitBounds(handle);
                    const clears = (eligible.has(id) || reserveHandle) && clip.contains(handleBounds) && !covered(handleBounds);
                    handle.toggleAttribute("data-ready", eligible.has(id) && clears);
                    if (clears)
                        covering.push(handleBounds);
                }
                covering.push(card);
            }
            return { contained, eligible, bounds };
        }, { observe: true });
    }
    #withLiveClip(surface, read, { candidate, observe = false, legacy = false } = {}) {
        const clipping = canvasClipping(candidate ?? surface, { includeSurfaceBounds: candidate === undefined });
        const { bounds, contours, ellipses, hasConvexClip, hasCustomClip } = clipping;
        if (observe)
            this.#watchClipDefinitions(surface, clipping.customClipInputs, clipping.customClipReferences);
        const needsProbe = hasConvexClip || contours.length > 0 || (!legacy && hasCustomClip);
        let temporary;
        let probe;
        const nativeWitness = (outline) => {
            if (!needsProbe)
                return true;
            if (probe !== undefined)
                return this.#clipCornersHit(probe, outline);
            probe = this.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "rect");
            probe.setAttribute("width", "100%");
            probe.setAttribute("height", "100%");
            probe.setAttribute("pointer-events", "all");
            temporary = probe;
            if (!(surface instanceof SVGSVGElement)) {
                const overlay = this.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
                // Map probes attach directly to the SVG. Only HTML controls need an overlay.
                overlay.classList.add("clip-probe", "control-clip-probe");
                overlay.append(probe);
                temporary = overlay;
            }
            this.#clipProbes.add(temporary);
            surface.append(temporary);
            if (temporary instanceof SVGSVGElement) {
                const inverse = canvasScreenInverse(temporary);
                if (inverse === null)
                    return false;
                // A visible focus outline can extend outside its containing box without crossing a clip.
                this.#placeFocusBounds(probe, padBounds(outline, 1), inverse);
            }
            return this.#clipCornersHit(probe, outline);
        };
        try {
            // The full outline must avoid every resolved boundary before checking native paint.
            return read({
                bounds,
                contours,
                ellipses,
                hasCustomClip,
                contains: (outline) => isInsideCanvasClip(bounds, outline)
                    && !contours.some((contour) => canvasContourCrossesOutline(contour, outline))
                    && (legacy || clipping.containsCustomOutline(outline)) && nativeWitness(outline),
            });
        }
        finally {
            // The target exists only during the synchronous measurement and is removed before paint.
            temporary?.remove();
        }
    }
    #clipCornersHit(probe, { left, top, right, bottom }) {
        // The geometric proof handles straight edges and interior holes. These hits witness its native paint.
        const root = this.shadowRoot;
        const corners = [[left, top], [right, top], [left, bottom], [right, bottom]];
        return corners.every(([x, y]) => root?.elementFromPoint(x, y) === probe);
    }
    #refresh() {
        if (!this.isConnected)
            return;
        const map = this.#map;
        if (map === null)
            return;
        const { clientWidth: width, clientHeight: height } = map;
        if (this.#mapSize.width !== width || this.#mapSize.height !== height) {
            this.#mapSize = { width, height };
            this.requestUpdate();
        }
        // Both panel views start at the map's leading edge and must end before the reserved dock.
        const panelStyle = this.#panelSheet.cssRules[0].style;
        const blockSize = getComputedStyle(map).blockSize;
        panelStyle.setProperty("--canvas-panel-block-limit", `min(${blockSize}, var(--canvas-editor-block-limit, ${blockSize}))`);
        const units = map.querySelector(".paint-units");
        if (units !== null) {
            const size = getComputedStyle(units);
            const gridPitch = Number.parseFloat(size.width) || 0;
            const arrowSize = Number.parseFloat(size.height) || 0;
            if (gridPitch !== this.#paintSizes.gridPitch || arrowSize !== this.#paintSizes.arrowSize) {
                this.#paintSizes = { gridPitch, arrowSize };
                this.requestUpdate();
            }
        }
        const actions = this.#actions();
        this.#watchGeometry(map, actions);
        const focused = this.#focusedAction();
        const previous = this.#retainedFocus;
        this.#retainedFocus = null;
        const { contained, eligible, bounds } = this.#measureEligibility(actions, map);
        const inverse = canvasScreenInverse(map);
        const ownsFocusLoss = previous !== null && this.#documentFocusIsUnclaimed();
        const currentId = focused?.node.nodeId ?? (ownsFocusLoss ? previous.id : null);
        const entry = currentId !== null && eligible.has(currentId)
            ? currentId : workflowCanvasEntryId(this.#order, eligible, this.selectedNodeId);
        for (const { face, node, button, focusBounds } of actions) {
            const tabIndex = node.nodeId === entry ? 0 : -1;
            node.selectionTabIndex = tabIndex;
            button.tabIndex = tabIndex;
            if (eligible.has(node.nodeId))
                this.#enableAction(face);
            else
                face.inert = true;
            const outline = bounds.get(node.nodeId);
            if (outline !== undefined && inverse !== null)
                this.#placeFocusBounds(focusBounds, outline, inverse);
            if (!this.#projection.positions.has(node.nodeId))
                continue;
            const size = this.#sizes.get(node.nodeId);
            if (size?.width !== face.offsetWidth || size.height !== face.offsetHeight) {
                this.#sizes.set(node.nodeId, { width: face.offsetWidth, height: face.offsetHeight });
                this.requestUpdate();
            }
        }
        if (currentId !== null && (focused === undefined || !eligible.has(currentId))) {
            const recoveryId = recoverWorkflowCanvasFocus(previous?.order ?? this.#order, eligible, currentId);
            const recovery = actions.find(({ node }) => node.nodeId === recoveryId);
            if (recovery === undefined)
                this.#focusNamed(this.#navigator);
            else
                recovery.node.focus(withoutScroll);
        }
        for (const { face } of actions) {
            if (face.inert && !face.hasAttribute("aria-hidden"))
                face.setAttribute("aria-hidden", "true");
        }
        this.#recoverNamedEditFocus(actions, eligible);
        this.#completeReveal(actions, contained, eligible);
        this.#syncFit(map);
    }
    #recoverNamedEditFocus(actions, eligible) {
        const recovery = this.#retainedEditFocus;
        this.#retainedEditFocus = null;
        if (recovery === null)
            return;
        this.#recoverIfFocusStillOwned(recovery.previous, () => {
            const { sourceId, initiator } = recovery;
            if (initiator !== null && this.#canFocusControl(initiator)) {
                initiator.focus(withoutScroll);
                return;
            }
            const id = sourceId === null || eligible.has(sourceId) ? sourceId : recoverWorkflowCanvasFocus(recovery.order, eligible, sourceId);
            const action = actions.find(({ node }) => node.nodeId === id);
            if (action === undefined)
                this.#focusNamed(this.#navigator);
            else
                action.node.focus(withoutScroll);
        });
    }
    #placeFocusBounds(marker, bounds, inverse) {
        const first = new DOMPoint(bounds.left, bounds.top).matrixTransform(inverse);
        const last = new DOMPoint(bounds.right, bounds.bottom).matrixTransform(inverse);
        const attributes = { x: first.x, y: first.y, width: last.x - first.x, height: last.y - first.y };
        for (const [name, value] of Object.entries(attributes)) {
            const next = String(value);
            if (Number.isFinite(value) && marker.getAttribute(name) !== next)
                marker.setAttribute(name, next);
        }
    }
    #documentFocusIsUnclaimed() {
        // activeElement can fall back to the body or document element when neither has focus.
        return !this.ownerDocument.activeElement?.matches(":focus");
    }
    #recoverIfFocusStillOwned(previous, recover) {
        if (this.shadowRoot?.activeElement === previous || this.#documentFocusIsUnclaimed())
            recover();
    }
    #queueClipRefresh() {
        const subscription = this.#clipSubscription;
        if (subscription.queued)
            return;
        subscription.queued = true;
        queueMicrotask(() => {
            if (subscription !== this.#clipSubscription)
                return;
            subscription.queued = false;
            this.#refresh();
        });
    }
    #watchClipDefinitions(surface, inputs, references) {
        const subscription = this.#clipSubscription;
        const elements = new Set(inputs);
        const idsByTree = new Map();
        // A newly attached definition can be the first live clip on a composed pane.
        for (const element of [surface, ...this.#scrollAncestors]) {
            const root = element.getRootNode();
            if ((root instanceof Document || root instanceof ShadowRoot) && !idsByTree.has(root))
                idsByTree.set(root, new Set());
        }
        for (const { root, id } of references) {
            const ids = idsByTree.get(root);
            if (ids === undefined)
                idsByTree.set(root, new Set([id]));
            else
                ids.add(id);
        }
        if (elements.size === subscription.inputs.size && [...elements].every((element) => subscription.inputs.has(element))
            && idsByTree.size === subscription.references.size && [...idsByTree].every(([root, ids]) => {
            const current = subscription.references.get(root);
            return current?.size === ids.size && [...ids].every((id) => current.has(id));
        }))
            return;
        this.#clipDefinitions.disconnect();
        subscription.inputs = elements;
        subscription.references.clear();
        for (const element of elements) {
            // The path and its ancestors contribute computed style. The definition also owns its bounded child list.
            this.#clipDefinitions.observe(element, { attributes: true, childList: element instanceof SVGClipPathElement });
        }
        for (const [root, ids] of idsByTree) {
            const targets = new Map([...ids].map((id) => [id, [...root.querySelectorAll(`#${CSS.escape(id)}`)]]));
            subscription.references.set(root, targets);
            this.#clipDefinitions.observe(root, ids.size > 0
                ? { subtree: true, childList: true, attributes: true, attributeFilter: ["id"] }
                : { subtree: true, childList: true });
        }
    }
    #onClipDefinitionsChanged(records) {
        const subscription = this.#clipSubscription;
        const trees = new Set();
        for (const { target, type, addedNodes, removedNodes } of records) {
            if (type === "childList") {
                const children = [...addedNodes, ...removedNodes].filter((node) => node instanceof Element && !this.#clipProbes.has(node));
                if (children.length === 0)
                    continue;
                if (children.some((node) => node instanceof SVGClipPathElement || node.querySelector("clipPath[id]") !== null))
                    this.#queueClipRefresh();
            }
            if (target instanceof Element && subscription.inputs.has(target))
                this.#queueClipRefresh();
            const root = target.getRootNode();
            if (root instanceof Document || root instanceof ShadowRoot)
                trees.add(root);
        }
        for (const root of trees) {
            for (const [id, previous] of subscription.references.get(root) ?? []) {
                const current = [...root.querySelectorAll(`#${CSS.escape(id)}`)];
                if (current.length === previous.length && current.every((element, index) => element === previous[index]))
                    continue;
                subscription.references.get(root)?.set(id, current);
                this.#queueClipRefresh();
            }
        }
    }
    #watchGeometry(map, actions) {
        const signal = this.#listeners?.signal;
        if (signal === undefined)
            return;
        const ancestors = new Set(composedAncestors(map));
        if (!this.#watched.has(map))
            this.#clipAttributes.disconnect();
        for (const element of this.#scrollAncestors) {
            if (!ancestors.has(element)) {
                this.#clipAttributes.disconnect();
                element.removeEventListener("scroll", this.#onGeometryChange);
            }
        }
        this.#clipAttributes.observe(map, { attributes: true });
        for (const element of ancestors) {
            // A corner can change without changing the IntersectionObserver's rectangular intersection.
            this.#clipAttributes.observe(element, { attributes: true });
            if (!this.#scrollAncestors.has(element))
                element.addEventListener("scroll", this.#onGeometryChange, { signal });
        }
        this.#scrollAncestors = ancestors;
        const elements = new Set([map, ...ancestors]);
        for (const control of this.#navigator?.querySelectorAll("select, button") ?? [])
            elements.add(control);
        const panel = this.#openPanel;
        if (panel !== null)
            elements.add(panel);
        const dock = this.#dock;
        if (dock !== null)
            elements.add(dock);
        for (const { face, button, focusBounds } of actions) {
            elements.add(face);
            elements.add(button);
            elements.add(focusBounds);
        }
        for (const element of this.#watched) {
            if (elements.has(element))
                continue;
            this.#resize.unobserve(element);
            this.#intersection.unobserve(element);
        }
        for (const element of elements) {
            if (this.#watched.has(element))
                continue;
            this.#resize.observe(element);
            this.#intersection.observe(element);
        }
        this.#watched = elements;
    }
    #canFocusControl(control) {
        if (control.matches(":disabled") || !control.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true }))
            return false;
        const outline = canvasControlOutline(control);
        const surface = control.closest(".command-panel, .zoom-dock, .relationship, .navigator");
        return outline !== undefined && surface !== null
            && this.#withLiveClip(surface, (clip) => clip.contains(outline), { candidate: control });
    }
    #focusNamed(navigator, controls = ":scope > label select, :scope > button") {
        if (navigator === null)
            return;
        const visible = [...navigator.querySelectorAll(controls)].find((control) => this.#canFocusControl(control));
        if (visible !== undefined)
            visible.focus(withoutScroll);
        else if (this.shadowRoot?.activeElement instanceof HTMLElement)
            this.shadowRoot.activeElement.blur();
    }
    #onActionClick = (event) => {
        const action = this.#eventAction(event);
        if (action === undefined)
            return;
        this.#refresh();
        if (action.face.inert) {
            event.preventDefault();
            event.stopImmediatePropagation();
            // A same-task host restore can leave no intersection transition for the observer.
            this.ownerDocument.defaultView?.requestAnimationFrame(this.#onGeometryChange);
        }
    };
    #onActionFocus = (event) => {
        if (this.#eventAction(event) !== undefined)
            this.#refresh();
    };
    #onActionBlur = (event) => {
        if (this.#eventAction(event) !== undefined)
            queueMicrotask(this.#onGeometryChange);
    };
    #onLocalActionFocus = (event) => {
        if (event.composedPath().includes(this))
            return;
        if (event.type === "focusin")
            this.#onActionFocus(event);
        else
            this.#onActionBlur(event);
    };
    #onActionKey = (event) => {
        const action = this.#eventAction(event);
        if (action === undefined || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !navigationKeys.has(event.key))
            return;
        const map = this.#map;
        if (map === null)
            return;
        const actions = this.#actions();
        const { eligible } = this.#measureEligibility(actions, map);
        const next = navigateWorkflowCanvas(this.#order, eligible, action.node.nodeId, event.key);
        event.preventDefault();
        this.#focusAction(actions.find(({ node }) => node.nodeId === next));
    };
    #chooseNamed(event) {
        if (!(event.currentTarget instanceof HTMLSelectElement))
            return;
        this.#namedId = event.currentTarget.value;
        this.requestUpdate();
    }
    #loseRevealFocus() {
        // Stryker disable next-line AssignmentOperator: either direction is equivalent because the pending reveal is discarded immediately.
        this.#focusEpoch += 1;
        this.#pendingReveal = null;
    }
    #relationshipDestination(sourceId, outcomeId) {
        return startWorkflowCanvasEdit(this.graph, sourceId, outcomeId)?.currentDestinationId ?? null;
    }
    #recoverUnavailableFollow(control) {
        if (!(control instanceof HTMLButtonElement))
            return;
        const { followSource, followOutcome } = control.dataset;
        if (followSource === undefined || followOutcome === undefined)
            return;
        const id = this.#relationshipDestination(followSource, followOutcome);
        if (id !== null && this.#projection.positions.has(id))
            return;
        this.#focusNamed(this.renderRoot.querySelector(".navigator"));
    }
    #canReveal(id, relationship) {
        const position = this.#projection.positions.get(id);
        return position !== undefined && (relationship === null
            ? this.graph.nodes.some(({ id: nodeId }) => nodeId === id)
            : this.#relationshipDestination(relationship.source.id, relationship.outcome.id) === id)
            && this.layout.some(({ nodeId, x, y }) => nodeId === id && x === position.x && y === position.y);
    }
    #revealNamed(event, id = this.#namedId, relationship = null) {
        const initiator = event.currentTarget;
        if (!(initiator instanceof HTMLButtonElement))
            return;
        const map = this.#map;
        if (id === null || map === null || !this.#canReveal(id, relationship))
            return;
        const action = this.#actions().find(({ node }) => node.nodeId === id)?.button;
        if (action === undefined)
            return;
        const generation = this.#generation;
        const verified = this.#canFocusControl(initiator);
        if (verified)
            initiator.focus(withoutScroll);
        else if (this.shadowRoot?.activeElement === initiator)
            this.#focusNamed(this.#navigator);
        if (generation !== this.#generation)
            return;
        const focused = verified && this.shadowRoot?.activeElement === initiator ? initiator : null;
        // A scripted Step reveal can request a viewport without acquiring focus.
        if (focused === null && (event.isTrusted || relationship !== null))
            return;
        // Stryker disable next-line UpdateOperator: either direction stores the same current value in the sole pending reveal.
        const pending = { nodeId: id, generation: ++this.#generation, focusEpoch: this.#focusEpoch, action, initiator: focused, relationship };
        this.#pendingReveal = pending;
        this.#continueReveal(pending, map);
    }
    #keepRevealFocus(initiator) {
        const ownsFocus = this.shadowRoot?.activeElement === initiator;
        if (ownsFocus && this.#canFocusControl(initiator))
            return true;
        this.#pendingReveal = null;
        if (ownsFocus)
            this.#focusNamed(this.#navigator);
        return false;
    }
    #continueReveal(pending, map) {
        const { nodeId: id, relationship, initiator, action } = pending;
        if (this.#pendingReveal !== pending)
            return;
        if (initiator !== null && !this.#keepRevealFocus(initiator))
            return;
        if (!this.#canReveal(id, relationship)) {
            this.#pendingReveal = null;
            if (initiator !== null)
                this.#focusNamed(initiator.closest(".navigator"), "select");
            return;
        }
        if (this.#renderedViewport !== this.viewport) {
            void this.updateComplete.then(() => { this.#continueReveal(pending, map); });
            return;
        }
        const actions = this.#actions();
        if (!actions.some(({ button }) => button === action)) {
            this.#pendingReveal = null;
            return;
        }
        const { contained, eligible, bounds } = this.#measureEligibility(actions, map);
        if (contained.has(id)) {
            this.#completeReveal(actions, contained, eligible);
            return;
        }
        const visible = [...bounds].flatMap(([nodeId, outline]) => eligible.has(nodeId) ? [outline] : []);
        const viewport = this.#withLiveClip(map, (clip) => canvasRevealViewport(canvasViewport(this.viewport), map, action, clip, visible), { legacy: true });
        if (viewport === null) {
            this.#pendingReveal = null;
            return;
        }
        this.#emitViewport(viewport);
    }
    #completeReveal(actions, contained, eligible) {
        const pending = this.#pendingReveal;
        if (pending === null)
            return;
        const { initiator, nodeId, relationship } = pending;
        if (initiator === null || !this.#keepRevealFocus(initiator))
            return;
        if (this.#renderedViewport !== this.viewport)
            return;
        const action = actions.find(({ button, node }) => button === pending.action && node.nodeId === nodeId);
        if (action === undefined || !this.#canReveal(nodeId, relationship)) {
            this.#pendingReveal = null;
            return;
        }
        const ready = workflowCanvasRevealTarget(pending, eligible, this.#generation, this.#focusEpoch);
        if (ready !== null) {
            this.#pendingReveal = null;
            this.#focusAction(action);
        }
        else if (contained.has(nodeId) && this.#raisedId !== nodeId) {
            this.#raisedId = nodeId;
            this.requestUpdate();
        }
    }
}
define("ocelle-workflow-canvas", OcelleWorkflowCanvas);
//# sourceMappingURL=ocelle-workflow-canvas.js.map