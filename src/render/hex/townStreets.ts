import {
  hexCenter,
  hexEdges,
  hexNeighbors,
  hexWidth,
  type Point,
} from "../../core/hex";
import type { View } from "../../core/valley";
import { variation } from "../study/landscape";

type Link = { start: number; end: number; kind: "road" | "path" };
type Street = Link & { points: Point[] };

type AddPath = (start: number, end: number) => void;

function traceOuterLanes(
  view: View,
  districts: Set<number>,
  roads: Set<number>,
  addPath: AddPath,
) {
  // Follow the outer row of houses around the neighborhood. Fields
  // keep individual approaches so lanes don't divide continuous crops.
  const houses = new Set(
    view.city.districts
      .filter(
        (block) =>
          districts.has(block.at) &&
          !roads.has(block.at) &&
          block.kind !== "farm",
      )
      .map((block) => block.at),
  );
  function outside(at: number) {
    return !houses.has(at) && !roads.has(at) && at !== view.fortress;
  }
  for (const at of houses) {
    const neighbors = hexNeighbors(at);
    const open = neighbors.filter(outside);
    for (const next of neighbors) {
      if (
        next > at &&
        houses.has(next) &&
        hexNeighbors(next).some((edge) => open.includes(edge))
      )
        addPath(at, next);
    }
  }
  return houses;
}

function traceInteriorLanes(interior: Set<number>, addPath: AddPath) {
  // Run a lane along the interior blocks before joining the ends to
  // nearby roads. Avoid parallel dead ends at each house on a long road.
  // In a deep city, linking every adjacent pair would draw a triangular
  // mesh. Keep interior runs to two arms and skip tight triangles.
  const lanes = new Map<number, number[]>();
  function canExtend(at: number, next: number) {
    const arms = lanes.get(at) ?? [];
    return (
      arms.length < 2 && !arms.some((arm) => hexNeighbors(next).includes(arm))
    );
  }
  for (const at of interior) {
    for (const next of hexNeighbors(at)) {
      if (
        next <= at ||
        !interior.has(next) ||
        !canExtend(at, next) ||
        !canExtend(next, at)
      )
        continue;
      addPath(at, next);
      lanes.set(at, [...(lanes.get(at) ?? []), next]);
      lanes.set(next, [...(lanes.get(next) ?? []), at]);
    }
  }
}

function streetLinks(view: View) {
  const links: Link[] = [];
  const roads = new Set([...view.roads].filter((at) => view.terrain[at]));
  const districts = new Set(
    view.city.districts
      .map((block) => block.at)
      .filter((at) => view.terrain[at]),
  );
  const degree = new Map<number, number>();
  function connect(start: number, end: number, kind: Link["kind"]) {
    links.push({ start, end, kind });
    degree.set(start, (degree.get(start) ?? 0) + 1);
    degree.set(end, (degree.get(end) ?? 0) + 1);
  }
  for (const at of roads) {
    for (const neighbor of hexNeighbors(at)) {
      if (neighbor === view.fortress || (roads.has(neighbor) && neighbor > at))
        connect(at, neighbor, "road");
    }
  }
  for (const at of roads) {
    if (!degree.has(at)) connect(at, at, "road");
  }
  function addPath(start: number, end: number) {
    connect(start, end, "path");
  }
  const houses = traceOuterLanes(view, districts, roads, addPath);
  traceInteriorLanes(
    new Set([...houses].filter((at) => !degree.has(at))),
    addPath,
  );
  const gates = hexEdges(view.fortress);
  function continuesRoad(at: number) {
    const opposite = gates[(gates.indexOf(at) + 3) % 6];
    return opposite !== null && roads.has(opposite);
  }
  for (const at of districts) {
    if (roads.has(at)) continue;
    const options = hexNeighbors(at);
    const entrance = options.find(
      (next) => next === view.fortress || roads.has(next),
    );
    if (
      entrance !== undefined &&
      ((degree.get(at) ?? 0) < 2 ||
        (entrance === view.fortress && continuesRoad(at)))
    ) {
      connect(at, entrance, "path");
      continue;
    }
    if (degree.has(at)) continue;
    const neighbors = options.filter((next) => districts.has(next));
    if (neighbors.length)
      connect(at, neighbors[variation(at, 41)(neighbors.length)], "path");
  }
  return links;
}

function junction(at: number, view: View) {
  const center = hexCenter(at);
  if (at === view.fortress) return center;
  const sample = variation(at, 135);
  const radius = view.roads.has(at) ? 5 : 9;
  return {
    x: center.x + sample(radius * 2 + 1) - radius,
    y: center.y + sample(radius * 2 + 1) - radius,
  };
}

// Favor the through road even where a footpath enters. On a bend, both
// handles follow the chord between neighbors, in opposite directions.
function handle(at: number, next: number, origin: Point, arms: number[]) {
  const center = hexCenter(at);
  const target = hexCenter(next);
  let dx = target.x - center.x,
    dy = target.y - center.y;
  if (arms.includes(next) && arms.length === 2) {
    const opposite = hexCenter(arms[0] === next ? arms[1] : arms[0]);
    dx = target.x - opposite.x;
    dy = target.y - opposite.y;
  } else {
    // Ease a side street away from the nearest branch. Opposing arms
    // get the same small rotation to keep the main track continuous.
    const edges = hexEdges(at);
    const index = edges.indexOf(next);
    function occupied(offset: number) {
      const other = edges[(index + offset) % 6];
      return other !== null && arms.includes(other);
    }
    const opposite = occupied(3);
    let angle = (variation(at, opposite ? 43 : next)(21) - 10) * 0.023;
    if (!opposite) {
      if (occupied(1)) angle -= 0.72;
      if (occupied(5)) angle += 0.72;
    }
    dx -= angle * (target.y - center.y);
    dy += angle * (target.x - center.x);
  }
  const scale = (hexWidth * 0.34) / Math.hypot(dx, dy);
  return { x: origin.x + dx * scale, y: origin.y + dy * scale };
}

// Sample once at terrain paint time. Shoulders, grit, houses and forest
// clearance all use this same polyline at either display density.
function sampleCubic({
  from,
  first,
  last,
  to,
}: {
  from: Point;
  first: Point;
  last: Point;
  to: Point;
}) {
  const points: Point[] = [];
  for (let step = 0; step <= 16; step++) {
    const t = step / 16;
    const u = 1 - t;
    points.push({
      x:
        u ** 3 * from.x +
        3 * u * u * t * first.x +
        3 * u * t * t * last.x +
        t ** 3 * to.x,
      y:
        u ** 3 * from.y +
        3 * u * u * t * first.y +
        3 * u * t * t * last.y +
        t ** 3 * to.y,
    });
  }
  return points;
}

export function planStreets(view: View): Street[] {
  const links = streetLinks(view);
  const arms = new Map<number, number[]>();
  function addArm(at: number, next: number, kind: Link["kind"]) {
    if (kind === "path" && (view.roads.has(at) || at === view.fortress)) return;
    const neighbors = arms.get(at) ?? [];
    neighbors.push(next);
    arms.set(at, neighbors);
  }
  for (const { start, end, kind } of links) {
    if (start === end) continue;
    addArm(start, end, kind);
    addArm(end, start, kind);
  }
  return links.map((link) => {
    const { start, end } = link;
    if (start === end) {
      const center = junction(start, view);
      return {
        ...link,
        points: [
          { ...center, x: center.x - 12 },
          { ...center, x: center.x + 12 },
        ],
      };
    }
    const from = junction(start, view),
      to = junction(end, view);
    const first = handle(start, end, from, arms.get(start) ?? []);
    const last = handle(end, start, to, arms.get(end) ?? []);
    return { ...link, points: sampleCubic({ from, first, last, to }) };
  });
}

export function onStreet(p: Point, streets: Street[], clearance?: number) {
  for (const { points, kind } of streets) {
    if (Math.abs(points[0].x - p.x) > 140 || Math.abs(points[0].y - p.y) > 140)
      continue;
    const radius = clearance ?? (kind === "road" ? 11 : 8);
    for (let i = 1; i < points.length; i++) {
      const start = points[i - 1],
        end = points[i];
      const dx = end.x - start.x,
        dy = end.y - start.y;
      const along = Math.max(
        0,
        Math.min(
          1,
          ((p.x - start.x) * dx + (p.y - start.y) * dy) / (dx * dx + dy * dy),
        ),
      );
      if (
        (p.x - start.x - along * dx) ** 2 + (p.y - start.y - along * dy) ** 2 <
        radius ** 2
      )
        return true;
    }
  }
  return false;
}

export function drawStreets(
  brush: CanvasRenderingContext2D,
  streets: Street[],
) {
  brush.lineJoin = "round";
  brush.lineCap = "round";
  for (const kind of ["path", "road"] as const) {
    brush.beginPath();
    for (const lane of streets) {
      if (lane.kind !== kind) continue;
      brush.moveTo(lane.points[0].x, lane.points[0].y);
      for (let i = 1; i < lane.points.length; i++)
        brush.lineTo(lane.points[i].x, lane.points[i].y);
    }
    const wagon = kind === "road";
    const width = wagon ? 8 : 4;
    for (const [extra, color] of [
      [4, "#77472964"],
      [1, "#815038a8"],
      [0, wagon ? "#c4915d" : "#ba8657"],
      [-2, wagon ? "#d7aa71" : "#cea06d"],
    ] as const) {
      brush.strokeStyle = color;
      brush.lineWidth = width + extra;
      brush.stroke();
    }
  }
  for (const { points, start, end, kind } of streets) {
    const sample = variation(start, end);
    const width = kind === "road" ? 8 : 4;
    for (let i = 0; i < 60; i++) {
      const position = (sample(1000) / 1000) * (points.length - 1);
      const index = Math.floor(position),
        t = position - index;
      const from = points[index],
        to = points[index + 1];
      const x = from.x + (to.x - from.x) * t,
        y = from.y + (to.y - from.y) * t;
      brush.fillStyle = sample(2) ? "#84532c54" : "#ffd49373";
      brush.fillRect(
        Math.round(x) + sample(width) - width / 2,
        Math.round(y) + sample(width) - width / 2,
        1 + sample(2),
        1,
      );
    }
  }
}
