import { Graphics } from "pixi.js";
import { size, x, y } from "../../core/grid";
import type { View } from "../../core/valley";
import { tilePixels } from "../camera";

type RoadMap = Pick<View, "roads" | "fortress">;

// Dirt verges, two worn wheel tracks and irregular paving. Draw from tile
// center to edge so junctions agree even when a neighbor is still hidden.
function drawArm(
  layer: Graphics,
  at: number,
  direction: { dx: number; dy: number },
  turnOffset = 0,
) {
  const { dx, dy } = direction;
  const half = tilePixels / 2;
  const centerX = x(at) * tilePixels + half;
  const centerY = y(at) * tilePixels + half;
  // Both halves sample the same crossing, including the approach to Highkeep.
  const neighbor = at + dx + dy * size;
  const edgeSeed =
    Math.imul(Math.min(at, neighbor) + 1, 73856093) ^
    Math.imul(Math.max(at, neighbor) + 1, 19349663);
  const drift = ((edgeSeed >>> 0) % 7) - 3;
  function paving(
    distance: number,
    offset: number,
    width: number,
    color: number,
  ) {
    const left = centerX + dx * distance + dy * offset;
    const top = centerY + dy * distance + dx * offset;
    layer
      .rect(
        left - (dx ? 1 : width / 2),
        top - (dy ? 1 : width / 2),
        dx ? 2 : width,
        dy ? 2 : width,
      )
      .fill(color);
  }
  for (let distance = 1; distance < half; distance += 2) {
    const seed = (at * 37 + distance * 53 + dx * 31 + dy * 97) >>> 0;
    const crossing = (drift * (1 - Math.cos((Math.PI * distance) / half))) / 2;
    const corner = turnOffset * Math.max(0, 1 - distance / 14) ** 2;
    // Paving uses signed local axes. Convert the shared world offset to this arm.
    const bend = Math.round(crossing * (dx + dy) + corner);
    paving(distance, bend, seed % 3 ? 10 : 12, 0x716038);
    paving(distance, bend, 8, 0xa27d49);
    paving(distance, bend, 6, seed % 5 ? 0xc8a564 : 0xb99056);
    paving(distance, bend - 2, 2, seed % 3 ? 0x9b7549 : 0xb58e5c);
    paving(distance, bend + 2, 2, seed % 4 ? 0xaa8050 : 0xe1bf80);
    if (seed % 3 === 0) paving(distance, bend + 6, 2, 0xb19453);
    if (seed % 5 === 0) paving(distance, bend - 5, 2, 0xe6bf7c);
  }
}

export function drawRoads(layer: Graphics, view: RoadMap) {
  layer.clear();
  for (const at of view.roads) {
    const connections: { dx: number; dy: number }[] = [];
    for (const direction of [
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
    ]) {
      const { dx, dy } = direction;
      if (x(at) + dx < 0 || x(at) + dx >= size) continue;
      const adjacent = at + dx + dy * size;
      if (!view.roads.has(adjacent) && adjacent !== view.fortress) continue;
      connections.push(direction);
      if (adjacent === view.fortress)
        drawArm(layer, adjacent, { dx: -dx, dy: -dy });
    }
    // On an elbow, draw both tracks toward the inside of the turn.
    for (const direction of connections) {
      const other =
        connections.length === 2
          ? connections.find((arm) => arm !== direction)
          : undefined;
      const turnOffset = other
        ? 5 * (direction.dx * other.dy + direction.dy * other.dx)
        : 0;
      drawArm(layer, at, direction, turnOffset);
    }
    if (connections.length === 1) {
      // Break up the end of a road where the tracks run out into the grass.
      const { dx, dy } = connections[0];
      for (let distance = 0; distance < 10; distance += 2) {
        for (const offset of [-3, 2]) {
          if (distance === 6 && offset === 2) continue;
          const left = (x(at) + 0.5) * tilePixels - dx * distance + dy * offset;
          const top = (y(at) + 0.5) * tilePixels - dy * distance + dx * offset;
          layer.rect(left, top, 2, 2).fill(distance < 4 ? 0xbb9558 : 0x998c4e);
        }
      }
    }
    if (!connections.length) {
      drawArm(layer, at, { dx: -1, dy: 0 });
      drawArm(layer, at, { dx: 1, dy: 0 });
    }
  }
}

export function sameRoads(before: RoadMap | undefined, after: RoadMap) {
  if (
    !before ||
    before.fortress !== after.fortress ||
    before.roads.size !== after.roads.size
  )
    return false;
  for (const at of after.roads) if (!before.roads.has(at)) return false;
  return true;
}
