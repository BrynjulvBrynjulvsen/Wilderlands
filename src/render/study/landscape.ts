import { size, tile, x, y, type View } from "../../core/valley";
import { tilePixels } from "../camera";

export interface Detail {
  centerX: number;
  centerY: number;
  diameter: number;
  frame: "pineCrown" | "oakCrown" | "summit" | "outcrop" | "node";
  remembered: boolean;
  mirrored?: boolean;
}

// A site occupies its underlying terrain. Cutting a hole here would change
// neighboring trees, banks and slopes as soon as a report arrives.
export function knownGround(view: View) {
  return function terrain(column: number, row: number) {
    if (column < 0 || row < 0 || column >= size || row >= size) return null;
    return view.terrain[tile(column, row)];
  };
}

// Location-based variation keeps details still when scouting elsewhere.
export function variation(x: number, y: number) {
  let seed = Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663);
  return (range: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * range);
  };
}

const half = tilePixels / 2;
const neighbors = [
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 },
  { dx: 1, dy: 1 },
  { dx: -1, dy: 1 },
];

export function isNodeRidge(view: View, report: View["reports"][number]) {
  return report.kind === "node" && view.terrain[report.at] === "Ridge";
}

export function planHighlands(view: View) {
  const rocks: Detail[] = [];
  const nodeRidges = new Set(
    view.reports
      .filter((report) => isNodeRidge(view, report))
      .map((report) => report.at),
  );
  const terrain = knownGround(view);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const ground = terrain(column, row);
      if (ground !== "Ridge" && ground !== "Peak") continue;
      const cx = column * tilePixels + half;
      const cy = row * tilePixels + half;
      const sample = variation(cx, cy);
      const at = tile(column, row);
      const remembered = !view.visible.has(at);
      rocks.push({
        centerX: cx,
        centerY: cy,
        remembered,
        diameter: ground === "Peak" ? tilePixels : 41 + sample(7),
        frame:
          ground === "Peak"
            ? "summit"
            : nodeRidges.has(at)
              ? "node"
              : "outcrop",
        mirrored: sample(2) === 1,
      });
      for (const { dx, dy } of neighbors) {
        const adjacent = terrain(column + dx, row + dy);
        const diagonal = dx !== 0 && dy !== 0;
        const connected = adjacent === "Peak" || adjacent === "Ridge";
        if (diagonal) {
          // Only bridge a diagonal across two known meadow shoulders.
          if (
            !connected ||
            terrain(column + dx, row) !== "Meadow" ||
            terrain(column, row + dy) !== "Meadow"
          )
            continue;
        } else if (connected) {
          if (dx < 0 || dy < 0) continue;
        } else if (adjacent === null) continue;

        const edgeX = cx + dx * half;
        const edgeY = cy + dy * half;
        const edge = variation(edgeX, edgeY);
        const offset = diagonal ? 0 : edge(11) - 5;
        const inset = connected
          ? 0
          : adjacent === "Forest"
            ? 2 + edge(4)
            : 6 + edge(6);
        rocks.push({
          centerX: edgeX - dx * inset - dy * offset,
          centerY: edgeY - dy * inset + dx * offset,
          diameter: connected ? 31 + edge(5) : 19 + edge(8),
          frame: "outcrop",
          remembered,
          mirrored: edge(2) === 1,
        });
      }
    }
  }
  return rocks;
}

interface GroundPatch {
  centerX: number;
  centerY: number;
  frame: "duff" | "scree" | "woodedSlope";
}

// A patch spans at most half a tile on each side of its anchor. Every
// quadrant it touches must be known and outside the meadow.
export function planGroundPatches(view: View) {
  const terrain = knownGround(view);
  const patches: GroundPatch[] = [];
  function cover(
    centerX: number,
    centerY: number,
    touching: ReturnType<typeof terrain>[],
  ) {
    if (touching.some((ground) => ground === null || ground === "Meadow"))
      return;
    const forest = touching.includes("Forest");
    const rock = touching.includes("Peak") || touching.includes("Ridge");
    // The canopy already covers pure woodland.
    if (!rock && !(forest && touching.includes("River"))) return;
    const frame = forest ? (rock ? "woodedSlope" : "duff") : "scree";
    patches.push({
      centerX,
      centerY,
      frame,
    });
  }

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const ground = terrain(column, row);
      if (!ground || ground === "Meadow") continue;
      const left = column * tilePixels;
      const top = row * tilePixels;
      const west = terrain(column - 1, row);
      const north = terrain(column, row - 1);
      cover(left + half, top + half, [ground]);
      cover(left, top + half, [ground, west]);
      cover(left + half, top, [ground, north]);
      cover(left, top, [ground, west, north, terrain(column - 1, row - 1)]);
    }
  }
  return patches;
}

// Keep the central tree behind the roof even at the maximum placement offset.
export const centerJitterPixels = 2;

// Estimates for the current atlas, in logical pixels from the tile's top edge.
// Recheck the Ironfall proof if the tree or building crops change.
const foundationY = 40;
const entranceHalfWidth = 7;
const trunkOffsetPerDiameter = 0.4;

// Partition the sorted draw list without changing the underlying placements.
// Only a known building can move a crown into the foreground pass.
export function planForeground(view: View, details: Detail[]) {
  const buildings = [
    view.fortress,
    ...view.reports
      .filter((site) => !isNodeRidge(view, site))
      .map((site) => site.at),
  ];
  const foreground: Detail[] = [];
  const background: Detail[] = [];
  for (const detail of details) {
    const tree = detail.frame === "pineCrown" || detail.frame === "oakCrown";
    const building = tree
      ? buildings.find((at) => overlapsFoundation(detail, at))
      : undefined;
    if (building === undefined) background.push(detail);
    else foreground.push(clearDoorway(detail, building));
  }
  return { background, foreground };
}

function overlapsFoundation(tree: Detail, at: number) {
  const radius = tree.diameter / 2;
  const distanceX = Math.abs(tree.centerX - (x(at) * tilePixels + half));
  const centerY = tree.centerY - y(at) * tilePixels;
  // The bottom few pixels are the painted shadow below the trunk.
  const trunkY = centerY + tree.diameter * trunkOffsetPerDiameter;
  return (
    centerY > half + centerJitterPixels &&
    distanceX < half + radius &&
    centerY - radius < tilePixels &&
    trunkY > foundationY
  );
}

function clearDoorway(tree: Detail, at: number): Detail {
  const offset = tree.centerX - (x(at) * tilePixels + half);
  const radius = tree.diameter / 2;
  if (Math.abs(offset) >= radius + entranceHalfWidth) return tree;
  // Keep the tree on its side of the entrance and within the site's width.
  const side = offset < 0 ? -1 : 1;
  const diameter = Math.min(tree.diameter, half - entranceHalfWidth);
  const centerX =
    x(at) * tilePixels +
    half +
    side * entranceHalfWidth +
    Math.floor((side * diameter) / 2);
  const shrink = tree.diameter - diameter;
  return {
    ...tree,
    diameter,
    centerX,
    // Keep the trunk at the same depth when the crown shrinks.
    centerY: tree.centerY + Math.round(shrink * trunkOffsetPerDiameter),
  };
}
