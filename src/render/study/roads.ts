import { Graphics } from "pixi.js";
import { variation } from "./landscape";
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
  {
    turnOffset = 0,
    end = "junction",
  }: { turnOffset?: number; end?: "terminus" | "junction" } = {},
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
  const surface = variation(at, neighbor);
  const tail = variation(neighbor, at);
  // Draw the short fading tail with the same carriageway and rut spacing.
  const tailLength = end === "terminus" ? 7 : 0;
  for (let step = -tailLength; step < half; step++) {
    const sample = step < 0 ? tail : surface;
    const distance = step + 0.5;
    const progress = Math.max(0, distance);
    const crossing = (drift * (1 - Math.cos((Math.PI * progress) / half))) / 2;
    const corner = turnOffset * Math.max(0, 1 - progress / 14) ** 2;
    // The crossing is world-relative. The elbow bends in local coordinates.
    const offset = Math.round((crossing * (dx + dy) + corner) * 2) / 2;
    const left = centerX + dx * distance + dy * offset;
    const top = centerY + dy * distance + dx * offset;
    const opacity = step < 0 ? (tailLength + step + 1) / (tailLength + 1) : 1;

    function strip(width: number, color: number, alpha = 1, shift = 0) {
      const across = dx ? 1 : width;
      const down = dy ? 1 : width;
      layer
        .rect(
          left - across / 2 + dy * shift,
          top - down / 2 + dx * shift,
          across,
          down,
        )
        .fill({ color, alpha: alpha * opacity });
    }
    // Half a logical pixel is one painted atlas pixel. Only secondary
    // marks may disappear when the map is sampled at normal density.
    strip(5 + sample(2), 0x775837, 0.45 + sample(3) * 0.1);
    strip(4, sample(4) ? 0xbd995d : 0xc9a56b);
    if (sample(5)) strip(0.5, 0x805933, 0.45 + sample(4) * 0.1, -1.25);
    if (sample(5)) strip(0.5, 0x916439, 0.5 + sample(4) * 0.1, 1.25);
    if (sample(2)) {
      const fleck = (sample(13) - 6) * 0.5;
      layer.rect(left + dy * fleck, top + dx * fleck, 0.5, 0.5).fill({
        color: sample(3) ? 0xf1cd89 : 0x805d36,
        alpha: 0.72 * opacity,
      });
    }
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
        ? 3 * (direction.dx * other.dy + direction.dy * other.dx)
        : 0;
      drawArm(layer, at, direction, {
        turnOffset,
        end: connections.length === 1 ? "terminus" : "junction",
      });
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
