import { hexCenter, hexEdges, hexRadius, type Point } from "../../core/hex";
import { thresholds } from "../dither";

export function corner(at: number, index: number, radius = hexRadius) {
  const p = hexCenter(at),
    angle = (index * Math.PI) / 3;
  return {
    x: p.x + radius * Math.sin(angle),
    y: p.y - radius * Math.cos(angle),
  };
}
// Use integer corner IDs so adjacent cells can join without float equality.
const key = (point: Point) => Math.round(point.y) * 10000 + Math.round(point.x);
function midpoint(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
// Three hexes meet at any vertex. Every exposed edge therefore has
// exactly one successor, including around holes and at the map boundary.
export function traceRegion(
  brush: CanvasRenderingContext2D,
  region: ReadonlySet<number>,
) {
  const edges = new Map<number, Point>();
  for (const at of region)
    hexEdges(at).forEach((neighbor, index) => {
      if (neighbor === null || !region.has(neighbor))
        edges.set(key(corner(at, index)), corner(at, index + 1));
    });
  brush.beginPath();
  while (edges.size) {
    const start = edges.values().next().value!;
    const first = edges.get(key(start))!;
    const half = midpoint(start, first);
    brush.moveTo(half.x, half.y);
    edges.delete(key(start));
    let here = first;
    while (key(here) !== key(start)) {
      const next = edges.get(key(here))!;
      const end = midpoint(here, next);
      brush.quadraticCurveTo(here.x, here.y, end.x, end.y);
      edges.delete(key(here));
      here = next;
    }
    brush.quadraticCurveTo(start.x, start.y, half.x, half.y);
    brush.closePath();
  }
}

export function stipple(
  brush: CanvasRenderingContext2D,
  color: string,
  limit: number,
) {
  // A pattern belongs to the drawing session. The proof renderer and browser
  // provide different canvas implementations.
  const tile = new OffscreenCanvas(8, 8);
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = color;
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++)
      if (thresholds[y][x] < limit) ctx.fillRect(x * 2, y * 2, 2, 2);
  return brush.createPattern(tile, "repeat")!;
}

// The domain tint covers all known holdings, but the rim needs evidence
// on both sides. Stop a quarter-edge early where the next cell is uncharted.
export function traceFrontier(
  brush: CanvasRenderingContext2D,
  held: ReadonlySet<number>,
  wild: ReadonlySet<number>,
) {
  const edges = new Map<number, { from: Point; to: Point }>();
  for (const at of held) {
    hexEdges(at).forEach((neighbor, index) => {
      if (neighbor === null || !wild.has(neighbor)) return;
      const from = corner(at, index);
      edges.set(key(from), { from, to: corner(at, index + 1) });
    });
  }
  brush.beginPath();
  for (const { from, to } of edges.values()) {
    const next = edges.get(key(to));
    if (!next) {
      const middle = midpoint(from, to);
      const end = midpoint(middle, to);
      brush.moveTo(middle.x, middle.y);
      brush.lineTo(end.x, end.y);
      continue;
    }
    const start = midpoint(from, to);
    const end = midpoint(to, next.to);
    brush.moveTo(start.x, start.y);
    brush.quadraticCurveTo(to.x, to.y, end.x, end.y);
  }
}
