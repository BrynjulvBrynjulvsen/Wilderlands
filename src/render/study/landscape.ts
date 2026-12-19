import { size, tile, x, y, type View } from "../../core/valley";
import type { DistrictBuilding } from "./city/structures";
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

// All dimensions are logical world pixels. The painted tower is ten pixels
// from the west edge of its frame. Both placement and clearance use this anchor.
export function towerOffset(view: View, at: number) {
  return at === view.fortress || view.reports.some((report) => report.at === at)
    ? 0
    : 5;
}

interface Foundation {
  centerX: number;
  baseY: number;
  halfWidth: number;
  passage: number;
}

function towerFoundation(view: View, at: number): Foundation {
  return {
    centerX: x(at) * tilePixels + towerOffset(view, at) + 10,
    baseY: y(at) * tilePixels + 39,
    halfWidth: 9,
    passage: 4,
  };
}

function foundations(
  view: View,
  districtBuildings: readonly DistrictBuilding[],
): Foundation[] {
  const buildings = [
    view.fortress,
    ...view.reports
      .filter((site) => !isNodeRidge(view, site))
      .map((site) => site.at),
  ];
  return [
    ...buildings.map((at) => ({
      centerX: x(at) * tilePixels + half,
      baseY: y(at) * tilePixels + 40,
      halfWidth: 22,
      passage: 7,
    })),
    ...districtBuildings.map(({ centerX, centerY, diameter, frame }) => ({
      centerX,
      baseY: centerY + Math.floor(diameter / 4),
      halfWidth: Math.floor(diameter / 3),
      passage: frame === "treehouse" || frame === "lumberMill" ? 8 : 3,
    })),
    ...view.wardstones.map(({ at }) => towerFoundation(view, at)),
  ];
}

// The atlas includes a ground shadow below the trunk or the foot of the rocks.
export function groundContact(detail: Detail) {
  const inset = detail.frame === "outcrop" ? 0.34 : 0.4;
  return detail.centerY + Math.round(detail.diameter * inset);
}

function overlapsFront(detail: Detail, foundation: Foundation) {
  // Only the middle of an outcrop reaches its full height.
  const radius = detail.diameter * (detail.frame === "outcrop" ? 0.29 : 0.5);
  return (
    groundContact(detail) > foundation.baseY &&
    detail.centerY - radius < foundation.baseY + 4 &&
    Math.abs(detail.centerX - foundation.centerX) <
      foundation.halfWidth + radius
  );
}

// Scale about the trunk or rock base so that the drawing order stays valid.
function rootedGroup(detail: Detail, centerX: number, diameter: number) {
  const group = { ...detail, diameter, centerX };
  group.centerY += groundContact(detail) - groundContact(group);
  return group;
}

// A cluster spanning a threshold can have a low group south of the steps
// and a taller group on the wider flank. Stay within the original footprint.
function clearApproach(detail: Detail, foundation: Foundation): Detail[] {
  const left = detail.centerX - Math.floor(detail.diameter / 2);
  const right = left + detail.diameter;
  const west = foundation.centerX - foundation.passage;
  const east = foundation.centerX + foundation.passage;
  if (right <= west || left >= east) return [detail];
  const groups: Detail[] = [];
  const clearance = groundContact(detail) - (foundation.baseY + 1);
  const lowDiameter = Math.min(detail.diameter, clearance);
  if (lowDiameter >= 10)
    groups.push(rootedGroup(detail, detail.centerX, lowDiameter));
  const westRoom = west - left;
  const eastRoom = right - east;
  const diameter = Math.max(westRoom, eastRoom);
  if (diameter >= 10 && diameter > lowDiameter - 3) {
    const centerX =
      westRoom > eastRoom
        ? left + Math.floor(diameter / 2)
        : east + Math.floor(diameter / 2);
    groups.push(rootedGroup(detail, centerX, diameter));
  }
  return groups;
}

function reliefOrder(detail: Detail) {
  if (detail.frame === "summit") return 2;
  if (detail.frame === "node") return 1;
  return 0;
}

function compareDepth(back: Detail, front: Detail) {
  return (
    reliefOrder(back) - reliefOrder(front) ||
    groundContact(back) - groundContact(front)
  );
}

// Replant low growth or rubble beside the steps, within the same tile.
// At a shared site the building needs the eastern side for its own doorway.
function foundationDetails(view: View): Detail[] {
  const edging: Detail[] = [];
  for (const { at } of view.wardstones) {
    const terrain = view.terrain[at];
    if (terrain !== "Forest" && terrain !== "Ridge") continue;
    const { centerX: base, passage } = towerFoundation(view, at);
    const sample = variation(base, y(at));
    function add(centerX: number, diameter: number) {
      const frame =
        terrain === "Ridge"
          ? "outcrop"
          : sample(3) === 0
            ? "pineCrown"
            : "oakCrown";
      edging.push({
        centerX,
        centerY: y(at) * tilePixels + tilePixels - Math.ceil(diameter / 2),
        diameter,
        frame,
        remembered: !view.visible.has(at),
        mirrored: sample(2) === 0,
      });
    }
    const westRoom = base - passage - x(at) * tilePixels;
    add(base - passage - Math.ceil(westRoom / 2), westRoom);
    if (towerOffset(view, at) > 0) {
      const diameter = 14 + sample(6);
      add(base + passage + Math.floor(diameter / 2), diameter);
    }
  }
  return edging;
}

// When a central cluster straddles the foundation, preserve its northern edge
// and keep the remaining trunks behind the building.
function trimBehind(detail: Detail, foundation: Foundation) {
  const overlap = groundContact(detail) - foundation.baseY;
  const diameter = detail.diameter - overlap - 4;
  return {
    ...detail,
    diameter,
    centerY: detail.centerY - Math.ceil((detail.diameter - diameter) / 2),
  };
}

export function planForeground(
  view: View,
  details: readonly Detail[],
  districtBuildings: readonly DistrictBuilding[] = [],
) {
  const structures = foundations(view, districtBuildings);
  const treehouses = districtBuildings.filter(
    (piece) => piece.frame === "treehouse",
  );
  const foreground = foundationDetails(view);
  const background: Detail[] = [];
  for (const detail of details) {
    // An impassable summit and a node must retain their identifying silhouette.
    if (detail.frame === "summit" || detail.frame === "node") {
      background.push(detail);
      continue;
    }
    // Treehouses sit in the crown. Keep their supporting trees intact
    // behind the roof, even when the trunk is south of the platform.
    if (
      treehouses.some(
        (house) =>
          Math.abs(house.centerX - detail.centerX) < detail.diameter / 2 + 6 &&
          Math.abs(house.centerY - detail.centerY) < detail.diameter / 2 + 6,
      )
    ) {
      background.push(detail);
      continue;
    }
    const first = structures.findIndex((foundation) =>
      overlapsFront(detail, foundation),
    );
    if (first < 0) {
      background.push(detail);
      continue;
    }
    const foundation = structures[first];
    if (detail.centerY < foundation.baseY - 10) {
      background.push(trimBehind(detail, foundation));
      continue;
    }
    // A landmark and its tower can share an approach. Clear both entrances.
    let groups = clearApproach(detail, foundation);
    for (let index = first + 1; index < structures.length; index++) {
      const neighbor = structures[index];
      if (!overlapsFront(detail, neighbor)) continue;
      groups = groups.flatMap((group) => clearApproach(group, neighbor));
    }
    foreground.push(...groups);
  }
  return {
    background: background.sort(compareDepth),
    foreground: foreground.sort(compareDepth),
  };
}
