import { hexCenter, hexNeighbors, type Point } from "../../core/hex";
import type { View } from "../../core/valley";
import { variation } from "../study/landscape";

type Street = { from: Point; to: Point; bend: Point; kind: "road" | "path" };

// A plot near a border gets the same clearance from either endpoint.
// Keep bends shallow so an investment between two spokes remains accessible.
function street(start: number, end: number, kind: Street["kind"]): Street {
  const from = hexCenter(start);
  const to = hexCenter(end);
  const sample = variation(start, end);
  const offset = (sample(17) - 8) / (kind === "path" ? 60 : 80);
  const bend = {
    x: (from.x + to.x) / 2 + (to.y - from.y) * offset,
    y: (from.y + to.y) / 2 - (to.x - from.x) * offset,
  };
  return { from, to, bend, kind };
}

export function planStreets(view: View) {
  const streets: Street[] = [];
  const roads = new Set([...view.roads].filter((at) => view.terrain[at]));
  const districts = new Set(
    view.city.districts
      .map((block) => block.at)
      .filter((at) => view.terrain[at]),
  );
  const connected = new Set<number>();
  function connect(start: number, end: number, kind: Street["kind"]) {
    streets.push(street(start, end, kind));
    connected.add(start);
    connected.add(end);
  }
  for (const at of roads) {
    for (const neighbor of hexNeighbors(at)) {
      if (neighbor === view.fortress || (roads.has(neighbor) && neighbor > at))
        connect(at, neighbor, "road");
    }
  }
  for (const at of roads) {
    if (connected.has(at)) continue;
    const center = hexCenter(at);
    streets.push({
      from: { ...center, x: center.x - 12 },
      to: { ...center, x: center.x + 12 },
      bend: center,
      kind: "road",
    });
  }
  // Each holding opens at most one approach. Prefer existing infrastructure
  // and let the rest of the roofs flow continuously across shared edges.
  for (const at of districts) {
    if (roads.has(at)) continue;
    const options = hexNeighbors(at);
    const entrance = options.find(
      (next) => next === view.fortress || roads.has(next),
    );
    if (entrance !== undefined) {
      connect(at, entrance, "path");
      continue;
    }
    if (connected.has(at)) continue;
    const neighbors = options.filter((next) => districts.has(next));
    if (neighbors.length)
      connect(at, neighbors[variation(at, 41)(neighbors.length)], "path");
  }
  return streets;
}

export function onStreet(p: Point, streets: Street[]) {
  for (const { from, to, bend, kind } of streets) {
    if (Math.abs(from.x - p.x) > 120 || Math.abs(from.y - p.y) > 120) continue;
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const along =
      ((p.x - from.x) * dx + (p.y - from.y) * dy) / (dx * dx + dy * dy);
    const t = Math.max(0, Math.min(1, along));
    const offset = 2 * t * (1 - t);
    const distance = Math.hypot(
      p.x - from.x - dx * t - offset * (bend.x - from.x - dx / 2),
      p.y - from.y - dy * t - offset * (bend.y - from.y - dy / 2),
    );
    if (distance < (kind === "road" ? 11 : 8)) return true;
  }
  return false;
}

export function drawStreets(
  brush: CanvasRenderingContext2D,
  streets: Street[],
) {
  brush.lineCap = "round";
  for (const kind of ["path", "road"] as const) {
    brush.beginPath();
    for (const lane of streets) {
      if (lane.kind !== kind) continue;
      brush.moveTo(lane.from.x, lane.from.y);
      brush.quadraticCurveTo(lane.bend.x, lane.bend.y, lane.to.x, lane.to.y);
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
  for (const { from, to, bend, kind } of streets) {
    const sample = variation(from.x, to.y);
    const width = kind === "road" ? 8 : 4;
    for (let i = 0; i < 60; i++) {
      const t = sample(100) / 100;
      const x = from.x * (1 - t) ** 2 + 2 * bend.x * t * (1 - t) + to.x * t * t;
      const y = from.y * (1 - t) ** 2 + 2 * bend.y * t * (1 - t) + to.y * t * t;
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
