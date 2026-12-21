const epsilon = 1e-7;
const maxDepth = 16;
export const maxWork = 12_000;
function mix(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
function subtract(a, b) {
    return { x: a.x - b.x, y: a.y - b.y };
}
function cross(a, b) {
    return a.x * b.y - a.y * b.x;
}
function start(segment) {
    return segment.kind === "arc" ? segment.first : segment.points[0];
}
function end(segment) {
    return segment.kind === "arc" ? segment.last : segment.points.at(-1) ?? segment.points[1];
}
function arcPoint(segment, angle) {
    return {
        x: segment.center.x + segment.u.x * Math.cos(angle) + segment.v.x * Math.sin(angle),
        y: segment.center.y + segment.u.y * Math.cos(angle) + segment.v.y * Math.sin(angle),
    };
}
export function split(segment, fraction) {
    if (segment.kind === "arc") {
        const sweep = segment.sweep * fraction;
        const angle = segment.angle + sweep;
        const midpoint = arcPoint(segment, angle);
        return [
            { ...segment, sweep, last: midpoint },
            { ...segment, angle, sweep: segment.sweep - sweep, first: midpoint },
        ];
    }
    const lo = [segment.points[0]];
    const hi = [end(segment)];
    let row = segment.points;
    // De Casteljau has one interpolation level per control after the start.
    // Each level has at least one result, ending with the shared split point.
    segment.points.slice(1).forEach(() => {
        row = row.slice(0, -1).map((point, index) => mix(point, row[index + 1] ?? point, fraction));
        lo.push(row[0]);
        hi.unshift(row.at(-1) ?? row[0]);
    });
    return [
        { kind: "bezier", points: lo },
        { kind: "bezier", points: hi },
    ];
}
// Only interior roots partition the segment. A zero denominator gives
// a nonfinite quotient, as does a square root with no real solutions.
function interior(roots) {
    return [...new Set(roots)].filter((value) => value > 0 && value < 1).sort((a, b) => a - b);
}
export function stationaryFractions(segment, axis) {
    if (segment.kind === "arc") {
        const phase = Math.atan2(segment.v[axis], segment.u[axis]);
        // The sweep is at most one turn. Starting between consecutive
        // extrema, it can reach the next two in either direction.
        const base = Math.floor((segment.angle - phase) / Math.PI);
        return interior([-1, 0, 1, 2].map((offset) => (phase + (base + offset) * Math.PI - segment.angle) / segment.sweep));
    }
    const [a, b, c, d] = segment.points;
    if (c === undefined)
        return [];
    const first = b[axis] - a[axis];
    const second = c[axis] - b[axis];
    if (d === undefined)
        return interior([-first / (second - first)]);
    const last = d[axis] - c[axis];
    const slope = 2 * (second - first);
    const quadratic = first - 2 * second + last;
    // With a linear derivative the first quotient below is nonfinite,
    // and the second yields the linear root -first / slope.
    const root = Math.sqrt(slope * slope - 4 * quadratic * first);
    // Avoid cancellation in the small root by using the product of roots.
    const stable = -(slope + (Math.sign(slope) || 1) * root) / 2;
    return interior([stable / quadratic, first / stable]);
}
function boundsOfPoints(points) {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const point of points) {
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        top = Math.min(top, point.y);
        bottom = Math.max(bottom, point.y);
    }
    return { left, top, right, bottom };
}
export function segmentBounds(segment) {
    if (segment.kind === "bezier")
        return boundsOfPoints(segment.points);
    const roots = [...stationaryFractions(segment, "x"), ...stationaryFractions(segment, "y")];
    return boundsOfPoints([
        segment.first, segment.last,
        ...roots.map((fraction) => arcPoint(segment, segment.angle + fraction * segment.sweep)),
    ]);
}
function separate(a, b) {
    return a.right + epsilon < b.left || b.right + epsilon < a.left
        || a.bottom + epsilon < b.top || b.bottom + epsilon < a.top;
}
function isLine(segment) {
    return segment.kind === "bezier" && segment.points.length === 2;
}
// The two axis projections already overlap, so a constant coordinate
// cannot rule out intersection. Clip only on the remaining axes.
function hitsOutline(first, last, outline) {
    let low = 0;
    let high = 1;
    const slabs = [
        [first.x, last.x - first.x, outline.left - epsilon, outline.right + epsilon],
        [first.y, last.y - first.y, outline.top - epsilon, outline.bottom + epsilon],
    ];
    for (const [initial, delta, min, max] of slabs) {
        if (delta === 0)
            continue;
        const before = (min - initial) / delta;
        const after = (max - initial) / delta;
        low = Math.max(low, Math.min(before, after));
        high = Math.min(high, Math.max(before, after));
    }
    return low <= high;
}
function lineWinding(first, last, point) {
    const below = Number(first.y <= point.y) - Number(last.y <= point.y);
    const side = cross(subtract(last, first), subtract(point, first));
    return Math.sign(side) === below ? below : 0;
}
function measure(segment) {
    return { segment, bounds: segmentBounds(segment) };
}
// Winding is constant on a rectangle disjoint from the boundary. When
// the whole control box misses, replacing the curve with its chord cannot
// change that winding. A line crossing a box projection gets an exact test.
export function outlineWinding(geometry, outline, work) {
    const point = { x: outline.left, y: outline.top };
    let total = 0;
    const contribute = ({ segment, bounds }, depth) => {
        if (--work.left < 0)
            return false;
        if (!separate(bounds, outline)) {
            if (!isLine(segment)) {
                if (depth === maxDepth)
                    return false;
                return split(segment, 0.5).every((part) => contribute(measure(part), depth + 1));
            }
            if (hitsOutline(start(segment), end(segment), outline))
                return false;
        }
        total += lineWinding(start(segment), end(segment), point);
        return true;
    };
    return geometry.every((part) => contribute(part, 0)) ? total : undefined;
}
function monotonePieces(segment) {
    const fractions = [...new Set([...stationaryFractions(segment, "x"), ...stationaryFractions(segment, "y")])]
        .sort((a, b) => a - b);
    const pieces = [];
    let remaining = segment;
    let previous = 0;
    for (const fraction of fractions) {
        const [first, last] = split(remaining, (fraction - previous) / (1 - previous));
        pieces.push(first);
        remaining = last;
        previous = fraction;
    }
    return [...pieces, remaining];
}
function sideOfLine(first, last, a, b) {
    const edge = subtract(last, first);
    const x = cross(edge, subtract(a, first));
    const y = cross(edge, subtract(b, first));
    return Math.sign(x) === Math.sign(y) && Math.min(Math.abs(x), Math.abs(y)) > epsilon * Math.hypot(edge.x, edge.y);
}
function separatesAtJoin(before, after, join) {
    const a = subtract(start(before), join);
    const b = subtract(end(after), join);
    // Opposite half-planes, allowing one piece to lie on the axis itself.
    return ["x", "y"].some((axis) => Math.sign(a[axis]) * Math.sign(b[axis]) <= 0
        && Math.max(Math.abs(a[axis]), Math.abs(b[axis])) > epsilon);
}
export function separatedPieces(a, b, work, join, depth = 0) {
    if (--work.left < 0)
        return false;
    // Each piece was split at its axis extrema. Endpoints bound the piece,
    // including every subpiece created below.
    const aBounds = boundsOfPoints([start(a), end(a)]);
    const bBounds = boundsOfPoints([start(b), end(b)]);
    if (separate(aBounds, bBounds))
        return true;
    if (join !== undefined && separatesAtJoin(a, b, join))
        return true;
    if (isLine(a) && isLine(b)) {
        if (join !== undefined) {
            const first = subtract(start(a), join);
            const last = subtract(end(b), join);
            return Math.abs(cross(first, last)) > epsilon * Math.hypot(first.x, first.y, last.x, last.y);
        }
        return sideOfLine(start(a), end(a), start(b), end(b)) || sideOfLine(start(b), end(b), start(a), end(a));
    }
    if (depth === maxDepth)
        return false;
    if (Math.max(aBounds.right - aBounds.left, aBounds.bottom - aBounds.top)
        > Math.max(bBounds.right - bBounds.left, bBounds.bottom - bBounds.top)) {
        const [first, last] = split(a, 0.5);
        return separatedPieces(first, b, work, undefined, depth + 1) && separatedPieces(last, b, work, join, depth + 1);
    }
    const [first, last] = split(b, 0.5);
    return separatedPieces(a, first, work, join, depth + 1) && separatedPieces(a, last, work, undefined, depth + 1);
}
function simpleContours(contours, work) {
    const pieces = contours.flatMap((contour, id) => {
        const ordered = contour.flatMap(monotonePieces);
        return ordered.map((segment, index) => ({ segment, id, index, length: ordered.length }));
    });
    for (const [index, first] of pieces.entries()) {
        for (const next of pieces.slice(index + 1)) {
            if (first.id === next.id) {
                if (next.index === first.index + 1) {
                    if (!separatedPieces(first.segment, next.segment, work, end(first.segment)))
                        return false;
                    continue;
                }
                if (first.index === 0 && next.index === next.length - 1) {
                    if (!separatedPieces(next.segment, first.segment, work, end(next.segment)))
                        return false;
                    continue;
                }
            }
            if (!separatedPieces(first.segment, next.segment, work))
                return false;
        }
    }
    return true;
}
function signedArea(segment, origin) {
    if (segment.kind === "arc") {
        return cross(subtract(segment.center, origin), subtract(segment.last, segment.first)) + cross(segment.u, segment.v) * segment.sweep;
    }
    const [a, b, c, d] = segment.points;
    const first = subtract(b, a);
    const vectors = [subtract(a, origin), first];
    if (c !== undefined) {
        const next = subtract(c, b);
        const second = subtract(next, first);
        const degree = d === undefined ? 2 : 3;
        vectors[1] = { x: degree * first.x, y: degree * first.y };
        vectors.push({ x: (degree === 2 ? 1 : 3) * second.x, y: (degree === 2 ? 1 : 3) * second.y });
        if (d !== undefined)
            vectors.push(subtract(subtract(subtract(d, c), next), second));
    }
    let area = 0;
    for (const [i, first] of vectors.entries()) {
        for (const [j, second] of vectors.entries()) {
            if (i + j > 0)
                area += cross(first, second) * j / (i + j);
        }
    }
    return area;
}
export function effectiveBoundaries(contours, rule) {
    const work = { left: maxWork };
    if (!simpleContours(contours, work))
        return undefined;
    const boundaries = [];
    for (const contour of contours) {
        const origin = start(contour[0]);
        const area = contour.reduce((sum, part) => sum + signedArea(part, origin), 0);
        const span = contour.reduce((largest, part) => {
            const box = segmentBounds(part);
            return Math.max(largest, Math.abs(box.left - origin.x), Math.abs(box.right - origin.x), Math.abs(box.top - origin.y), Math.abs(box.bottom - origin.y));
        }, 0);
        const roundoff = Number.EPSILON * span * span * 128 * contour.length;
        if (!Number.isFinite(area) || Math.abs(area) <= Math.max(epsilon, roundoff))
            return undefined;
        if (rule === "evenodd") {
            boundaries.push(contour);
            continue;
        }
        let outside = 0;
        for (const other of contours) {
            if (other === contour)
                continue;
            const point = { left: origin.x, top: origin.y, right: origin.x, bottom: origin.y };
            const value = outlineWinding(other.map(measure), point, work);
            if (value === undefined)
                return undefined;
            outside += value;
        }
        // Disjoint simple contours have constant winding immediately outside.
        // An enclosed contour surrounded by fill on both sides cannot cut a ring.
        const inside = outside + Math.sign(area);
        if ((inside === 0) !== (outside === 0))
            boundaries.push(contour);
    }
    return boundaries;
}
//# sourceMappingURL=workflow-canvas-clip-geometry.js.map