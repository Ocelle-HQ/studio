import { effectiveBoundaries, maxWork, outlineWinding, segmentBounds } from "./workflow-canvas-clip-geometry.js";
const svgNamespace = "http://www.w3.org/2000/svg";
const coordinateLimit = 1e7;
const pathLimit = 12_000;
const segmentLimit = 128;
const noProof = () => false;
const unappliedCanvasClip = { kind: "unapplied", inputs: [], references: [], contains: noProof };
export const unverifiedCanvasClip = { kind: "unverified", inputs: [], references: [], contains: noProof };
function samePoint(a, b) {
    return a.x === b.x && a.y === b.y;
}
function line(first, last) {
    return { kind: "bezier", points: [first, last] };
}
function ellipseArc(first, last, radiusX, radiusY, degrees, large, sweepForward) {
    if (samePoint(first, last))
        return undefined;
    let rx = Math.abs(radiusX);
    let ry = Math.abs(radiusY);
    if (rx === 0 || ry === 0)
        return line(first, last);
    const rotation = degrees * Math.PI / 180;
    const cosine = Math.cos(rotation);
    const sine = Math.sin(rotation);
    const dx = (first.x - last.x) / 2;
    const dy = (first.y - last.y) / 2;
    const x = cosine * dx + sine * dy;
    const y = -sine * dx + cosine * dy;
    const scale = Math.max(1, Math.hypot(x / rx, y / ry));
    rx *= scale;
    ry *= scale;
    const nx = x / rx;
    const ny = y / ry;
    const length = nx * nx + ny * ny;
    const factor = (large === sweepForward ? -1 : 1) * Math.sqrt(Math.max(0, (1 - length) / length));
    const offsetX = factor * rx * ny;
    const offsetY = -factor * ry * nx;
    const center = {
        x: (first.x + last.x) / 2 + cosine * offsetX - sine * offsetY,
        y: (first.y + last.y) / 2 + sine * offsetX + cosine * offsetY,
    };
    const angle = Math.atan2((y - offsetY) / ry, (x - offsetX) / rx);
    const finish = Math.atan2((-y - offsetY) / ry, (-x - offsetX) / rx);
    // Cross the branch cut only when the angular delta opposes the requested direction.
    const direction = sweepForward ? 1 : -1;
    let sweep = finish - angle;
    if (Math.sign(sweep) === -direction)
        sweep += direction * 2 * Math.PI;
    return {
        kind: "arc", first, last, center, angle, sweep,
        u: { x: rx * cosine, y: rx * sine }, v: { x: -ry * sine, y: ry * cosine },
    };
}
function normalizePath(data) {
    const contours = [];
    let segments;
    let cursor = 0;
    let command;
    let relative;
    let started = false;
    let current = { x: 0, y: 0 };
    let origin;
    let cubic;
    let quadratic;
    let count = 0;
    const number = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
    const flag = /[01]/y;
    const separator = /[\t\r\n ,]*/y;
    const skip = () => {
        separator.lastIndex = cursor;
        cursor += separator.exec(data)?.[0].length ?? 0;
    };
    const read = (pattern = number) => {
        skip();
        pattern.lastIndex = cursor;
        const match = pattern.exec(data);
        if (match === null)
            throw new SyntaxError();
        cursor = pattern.lastIndex;
        const value = Number(match[0]);
        if (!(Math.abs(value) < coordinateLimit))
            throw new RangeError();
        return value;
    };
    const append = (segment) => {
        count++;
        if (count > segmentLimit)
            throw new RangeError();
        if (segment.kind === "bezier" && segment.points.every((point) => samePoint(point, segment.points[0])))
            return;
        if (segments === undefined)
            segments = [segment];
        else
            segments.push(segment);
    };
    const close = () => {
        if (origin === undefined)
            return;
        if (!samePoint(current, origin))
            append(line(current, origin));
        if (segments !== undefined)
            contours.push(segments);
        segments = undefined;
        current = origin;
        origin = undefined;
    };
    try {
        for (;;) {
            skip();
            const token = data.charAt(cursor);
            if (!token)
                break;
            if (/[a-z]/i.test(token)) {
                command = token.toUpperCase();
                relative = command !== token;
                cursor++;
            }
            if (!started && command !== "M")
                return undefined;
            const xy = (x, y) => relative ? { x: x + current.x, y: y + current.y } : { x, y };
            const point = () => xy(read(), read());
            const reflect = (control) => control === undefined
                ? current : { x: 2 * current.x - control.x, y: 2 * current.y - control.y };
            const draw = (next, control, second) => {
                origin ??= current;
                const points = control === undefined ? [current, next]
                    : second === undefined ? [current, control, next] : [current, control, second, next];
                append({ kind: "bezier", points });
                current = next;
            };
            const previousCubic = cubic;
            const previousQuadratic = quadratic;
            cubic = undefined;
            quadratic = undefined;
            switch (command) {
                case "M": {
                    const next = point();
                    close();
                    origin = current = next;
                    started = true;
                    command = "L";
                    break;
                }
                case "Z":
                    close();
                    command = undefined;
                    break;
                case "L":
                    draw(point());
                    break;
                case "H": {
                    const value = read();
                    draw({ x: relative ? current.x + value : value, y: current.y });
                    break;
                }
                case "V": {
                    const value = read();
                    draw({ x: current.x, y: relative ? current.y + value : value });
                    break;
                }
                case "C": {
                    const first = point();
                    cubic = point();
                    draw(point(), first, cubic);
                    break;
                }
                case "S":
                    cubic = point();
                    draw(point(), reflect(previousCubic), cubic);
                    break;
                case "Q":
                    quadratic = point();
                    draw(point(), quadratic);
                    break;
                case "T":
                    quadratic = reflect(previousQuadratic);
                    draw(point(), quadratic);
                    break;
                case "A": {
                    const rx = read();
                    const ry = read();
                    const rotation = read();
                    const large = read(flag) === 1;
                    const sweep = read(flag) === 1;
                    const next = point();
                    const arc = ellipseArc(current, next, rx, ry, rotation, large, sweep);
                    origin ??= current;
                    if (arc !== undefined)
                        append(arc);
                    current = next;
                    break;
                }
                default: return undefined;
            }
        }
        close();
    }
    catch {
        return undefined;
    }
    return contours;
}
// Cache in local coordinates only. References, transforms and bounds remain
// live. Failed proofs occupy the same bounded FIFO as verified paths.
export class CanvasPathCache {
    #paths = new Map();
    read(data, rule) {
        if (data.length > pathLimit)
            return undefined;
        const key = `${rule}:${data}`;
        if (this.#paths.has(key))
            return this.#paths.get(key);
        if (this.#paths.size === 32) {
            // At capacity the first key is guaranteed to exist. Map preserves insertion order.
            const oldest = this.#paths.keys().next();
            this.#paths.delete(oldest.value);
        }
        const contours = normalizePath(data);
        const finite = contours?.every((contour) => contour.every((segment) => bounded(segmentBounds(segment)))) === true;
        const boundaries = finite ? effectiveBoundaries(contours, rule) : undefined;
        this.#paths.set(key, boundaries);
        return boundaries;
    }
}
const normalizedPaths = new CanvasPathCache();
function mapSegment(segment, matrix) {
    const point = ({ x, y }) => ({ x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f });
    const vector = ({ x, y }) => ({ x: matrix.a * x + matrix.c * y, y: matrix.b * x + matrix.d * y });
    return segment.kind === "arc"
        ? { ...segment, first: point(segment.first), last: point(segment.last), center: point(segment.center), u: vector(segment.u), v: vector(segment.v) }
        : { kind: "bezier", points: segment.points.map(point) };
}
function shapeProof(data, rule, matrix, inputs, references) {
    const local = normalizedPaths.read(data, rule);
    const unverified = { ...unverifiedCanvasClip, inputs, references };
    if (local === undefined || !validMatrix(matrix))
        return unverified;
    const contours = local.map((contour) => contour.map((part) => {
        const segment = mapSegment(part, matrix);
        return { segment, bounds: segmentBounds(segment) };
    }));
    if (contours.some((geometry) => geometry.some(({ bounds }) => !bounded(bounds))))
        return unverified;
    return {
        kind: "shape", inputs, references,
        contains(outline) {
            if (!bounded(outline))
                return false;
            const work = { left: maxWork };
            // Each simple effective boundary toggles fill, regardless of orientation.
            let inside = false;
            for (const geometry of contours) {
                const value = outlineWinding(geometry, outline, work);
                if (value === undefined)
                    return false;
                inside = inside !== (value !== 0);
            }
            return inside;
        },
    };
}
function bounded(bounds) {
    return [bounds.left, bounds.right, bounds.top, bounds.bottom].every((number) => Math.abs(number) < coordinateLimit);
}
function validMatrix(matrix) {
    // A finite determinant requires four finite linear coefficients.
    const determinant = matrix.a * matrix.d - matrix.b * matrix.c;
    return matrix.is2D && Number.isFinite(determinant) && determinant !== 0
        && Number.isFinite(matrix.e) && Number.isFinite(matrix.f);
}
function localReference(element, clipPath) {
    const match = /^url\((?:"(#[^"\\]+)"|'(#[^'\\]+)'|(#[^\s"'()\\]+))\)$/.exec(clipPath);
    const fragment = match?.[1] ?? match?.[2] ?? match?.[3];
    if (!element.isConnected || fragment === undefined)
        return undefined;
    const root = element.getRootNode();
    if (root !== element.ownerDocument && !(root instanceof ShadowRoot))
        return undefined;
    try {
        // All three spellings require a nonempty fragment after the hash.
        const id = decodeURIComponent(fragment.slice(1));
        return { root: root, id };
    }
    catch {
        // Malformed percent encoding cannot name a verified resource.
    }
}
function referenceTarget({ root, id }) {
    const nodes = root.querySelectorAll(`#${CSS.escape(id)}`);
    // A same-tree duplicate has no verified resolution model.
    if (nodes.length > 1)
        return undefined;
    return nodes.item(0);
}
function definitionAncestors(element) {
    const ancestors = [];
    let current = element;
    while (current !== null) {
        ancestors.push(current);
        const root = current.getRootNode();
        current = current.assignedSlot ?? current.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    }
    return ancestors;
}
export function hasUnverifiedCanvasPaint(style, allowVerifiedHostFilter = false) {
    const { filter } = style;
    // These exact computed effects change neither the silhouette nor the alpha of the host's pixels.
    const unverifiedFilter = filter !== "none" && (!allowVerifiedHostFilter || (filter !== "grayscale(1)" && filter !== "opacity(1)"));
    return style.maskImage !== "none" || unverifiedFilter || style.opacity === "0" || style.contentVisibility === "hidden";
}
function hasIndependentSvgTransform(style) {
    return [style.rotate, style.scale, style.translate, style.perspective, style.offsetPath].some((value) => value !== "none")
        || style.zoom !== "1";
}
function svgMatrix(style) {
    if (hasIndependentSvgTransform(style))
        return undefined;
    if (style.transform === "none")
        return new DOMMatrixReadOnly();
    if (style.transformBox !== "view-box" || style.transformOrigin !== "0px 0px")
        return undefined;
    const matrix = new DOMMatrixReadOnly(style.transform);
    return validMatrix(matrix) ? matrix : undefined;
}
function unmodifiedSvgPaint(style) {
    return style.display !== "none" && style.visibility === "visible" && style.opacity === "1" && !hasUnverifiedCanvasPaint(style);
}
function missingSecondary(element, style, references) {
    if (style.clipPath === "none")
        return true;
    const reference = localReference(element, style.clipPath);
    if (reference === undefined)
        return false;
    references.push(reference);
    return referenceTarget(reference) === null;
}
function length(value) {
    return /^-?(?:\d+(?:\.\d*)?|\.\d+)px$/.test(value) ? Number.parseFloat(value) : undefined;
}
function ellipsePath(x, y, rx, ry) {
    if (!(rx > 0 && ry > 0))
        return "";
    return ["M", x - rx, y, "A", rx, ry, 0, 1, 1, x + rx, y, "A", rx, ry, 0, 1, 1, x - rx, y, "Z"].join(" ");
}
function rectPath(property) {
    const x = length(property("x"));
    const y = length(property("y"));
    const width = length(property("width"));
    const height = length(property("height"));
    if (x === undefined || y === undefined || width === undefined || height === undefined)
        return undefined;
    if (!(width > 0 && height > 0))
        return "";
    const propertyX = property("rx");
    const propertyY = property("ry");
    const valueX = length(propertyX);
    const valueY = length(propertyY);
    if ((propertyX !== "auto" && valueX === undefined) || (propertyY !== "auto" && valueY === undefined))
        return undefined;
    const right = x + width;
    const bottom = y + height;
    const rx = Math.min(width / 2, valueX ?? valueY ?? 0);
    const ry = Math.min(height / 2, valueY ?? valueX ?? 0);
    if (!(rx > 0 && ry > 0))
        return ["M", x, y, "H", right, "V", bottom, "H", x, "Z"].join(" ");
    return [
        "M", x + rx, y, "H", right - rx, "A", rx, ry, 0, 0, 1, right, y + ry,
        "V", bottom - ry, "A", rx, ry, 0, 0, 1, right - rx, bottom,
        "H", x + rx, "A", rx, ry, 0, 0, 1, x, bottom - ry,
        "V", y + ry, "A", rx, ry, 0, 0, 1, x + rx, y, "Z",
    ].join(" ");
}
function svgPath(geometry, property) {
    if (geometry.namespaceURI !== svgNamespace)
        return undefined;
    switch (geometry.localName) {
        case "path": {
            const d = property("d");
            return d === "none" ? "" : /^path\("([^"\\]*)"\)$/.exec(d)?.[1];
        }
        case "rect":
            return rectPath(property);
        case "circle":
        case "ellipse": {
            const x = length(property("cx"));
            const y = length(property("cy"));
            const circular = geometry.localName === "circle";
            const rx = length(property(circular ? "r" : "rx"));
            const ry = circular ? rx : length(property("ry"));
            return x === undefined || y === undefined || rx === undefined || ry === undefined ? undefined : ellipsePath(x, y, rx, ry);
        }
        case "polygon":
        case "polyline": {
            if (!(geometry instanceof SVGPolygonElement || geometry instanceof SVGPolylineElement))
                return undefined;
            const { animatedPoints } = geometry;
            if (animatedPoints.numberOfItems > segmentLimit)
                return undefined;
            const points = Array.from({ length: animatedPoints.numberOfItems }, (_, index) => {
                const { x, y } = animatedPoints.getItem(index);
                return [x, y].join(" ");
            });
            return points.length === 0 ? "" : `M ${points.join(" L ")} Z`;
        }
    }
}
// Parse the geometry and its fill rule from the same computed style.
export function readCanvasSvgPath(geometry, property) {
    const rule = property("clip-rule");
    if (rule !== "nonzero" && rule !== "evenodd")
        return undefined;
    const data = svgPath(geometry, property);
    return data === undefined ? undefined : { data, rule };
}
function readSvgShape(element, clipPath, border, scale) {
    const primary = localReference(element, clipPath);
    if (primary === undefined)
        return unverifiedCanvasClip;
    const target = referenceTarget(primary);
    const references = [primary];
    if (target === undefined)
        return { ...unverifiedCanvasClip, references };
    if (!(target instanceof SVGClipPathElement))
        return { ...unappliedCanvasClip, references };
    const inputs = definitionAncestors(target);
    const unverified = { ...unverifiedCanvasClip, inputs, references };
    const geometry = target.firstElementChild;
    if (geometry === null)
        return unverified;
    inputs.unshift(geometry);
    if (target.childElementCount !== 1 || scale === undefined || !(element instanceof HTMLElement))
        return unverified;
    const view = target.ownerDocument.defaultView;
    if (view === null)
        return unverified;
    const clipStyle = view.getComputedStyle(target);
    const pathStyle = view.getComputedStyle(geometry);
    // Evaluate both sites even when either one fails, so both dependency IDs stay current.
    const clipSecondary = missingSecondary(target, clipStyle, references);
    const shapeSecondary = missingSecondary(geometry, pathStyle, references);
    const ancestorsSafe = inputs.slice(2).every((ancestor) => {
        if (ancestor.namespaceURI !== svgNamespace)
            return true;
        const style = view.getComputedStyle(ancestor);
        return unmodifiedSvgPaint(style) && style.clipPath === "none" && style.transform === "none" && !hasIndependentSvgTransform(style);
    });
    if (!clipSecondary || !shapeSecondary || !ancestorsSafe || !unmodifiedSvgPaint(clipStyle) || !unmodifiedSvgPaint(pathStyle))
        return unverified;
    const units = target.getAttribute("clipPathUnits");
    if (units !== null && units !== "userSpaceOnUse" && units !== "objectBoundingBox")
        return unverified;
    if (target.clipPathUnits.baseVal !== target.clipPathUnits.animVal)
        return unverified;
    const path = readCanvasSvgPath(geometry, (name) => pathStyle.getPropertyValue(name));
    const clipMatrix = svgMatrix(clipStyle);
    const pathMatrix = svgMatrix(pathStyle);
    if (path === undefined || clipMatrix === undefined || pathMatrix === undefined)
        return unverified;
    const x = units === "objectBoundingBox" ? border.right - border.left : scale.x;
    const y = units === "objectBoundingBox" ? border.bottom - border.top : scale.y;
    const screen = new DOMMatrixReadOnly([x, 0, 0, y, border.left, border.top]);
    return shapeProof(path.data, path.rule, screen.multiply(clipMatrix).multiply(pathMatrix), inputs, references);
}
export function readCanvasCustomClip(element, clipPath, border, scale, referenceBox) {
    if (clipPath.startsWith("url("))
        return readSvgShape(element, clipPath, border, scale);
    if (scale === undefined || !(element instanceof HTMLElement))
        return unverifiedCanvasClip;
    const path = /^(?:(border-box|padding-box|content-box|margin-box|fill-box|stroke-box|view-box) )?path\((?:(evenodd|nonzero), )?"([^"\\]*)"\)(?: (border-box|padding-box|content-box|margin-box|fill-box|stroke-box|view-box))?$/.exec(clipPath);
    if (path === null || (path[1] !== undefined && path[4] !== undefined))
        return unverifiedCanvasClip;
    const [, before, rule, data, after] = path;
    const box = referenceBox(before ?? after);
    if (data === undefined || box === undefined)
        return unverifiedCanvasClip;
    const matrix = new DOMMatrixReadOnly([scale.x, 0, 0, scale.y, box.left, box.top]);
    return shapeProof(data, rule === "evenodd" ? "evenodd" : "nonzero", matrix, [], []);
}
//# sourceMappingURL=workflow-canvas-custom-clip.js.map