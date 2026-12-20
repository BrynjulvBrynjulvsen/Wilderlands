import { densityOf } from "../../core/city/density";
import {
  hexCenter,
  hexEdges,
  hexWidth,
  hexRadius,
  type Point,
} from "../../core/hex";
import { roofCoverage, paintYard, paintApproaches } from "./townGround";
import type { District, DistrictKind } from "../../core/city/placement";
import type { View } from "../../core/valley";
import { columns, frames } from "../study/frames";
import { variation } from "../study/landscape";
import { belfry, homes, rooftop, type Prop } from "./townRoofs";
import { drawStreets, planStreets, onStreet } from "./townStreets";

type Block = Point & District;
type Brush = CanvasRenderingContext2D;
const pitch = 96;
const scenery: Partial<Record<DistrictKind, string[]>> = {
  cottages: ["cottage", "farmhouse", "villa", "garden"],
  terraces: ["rowhouse", "townhouse", "villa", "townhouse"],
  tenements: ["tenement", "tenement", "rowhouse", "townhouse"],
  shops: ["shop", "merchant", "rowhouse", "townhouse"],
  market: ["shop", "marketStall", "merchant"],
  smithies: ["smithy", "workshop", "lumber", "rowhouse"],
  industry: ["furnace", "workshop", "workshop", "warehouse"],
};

function drawProp(brush: Brush, atlas: CanvasImageSource, prop: Prop) {
  if (prop.frame === "belfry") return belfry(brush, prop);
  if (homes.has(prop.frame)) return rooftop(brush, prop);
  const index = frames.indexOf(prop.frame);
  if (index < 0) throw new Error("Missing town frame " + prop.frame);
  brush.save();
  brush.translate(Math.round(prop.x), Math.round(prop.y));
  if (prop.flip) brush.scale(-1, 1);
  const offset = -Math.floor(prop.size / 2);
  brush.drawImage(
    atlas,
    (index % columns) * pitch,
    Math.floor(index / columns) * pitch,
    pitch,
    pitch,
    offset,
    offset,
    prop.size,
    prop.size,
  );
  brush.restore();
}

// Cut only exposed edges back from the mathematical hex. A pair of
// adjoining holdings always shares the exact edge and the same furrows.
function fieldOutline(
  brush: Brush,
  block: Block,
  edges: (Block | undefined)[],
  inset: number,
) {
  const sample = variation(block.at, 91);
  brush.beginPath();
  for (let edge = 0; edge < 6; edge++) {
    const angle = (edge * Math.PI) / 3;
    const next = angle + Math.PI / 3;
    for (let segment = 0; segment < 10; segment++) {
      const t = segment / 10;
      const x = hexRadius * ((1 - t) * Math.sin(angle) + t * Math.sin(next));
      const y = -hexRadius * ((1 - t) * Math.cos(angle) + t * Math.cos(next));
      const shared = edges[edge]?.kind === "farm";
      const cut = shared ? -1 : segment === 0 ? 0 : inset + sample(6) - 3;
      brush.lineTo(
        block.x + x * (1 - cut / hexRadius),
        block.y + y * (1 - cut / hexRadius),
      );
    }
  }
  brush.closePath();
}
function sow(
  brush: Brush,
  atlas: CanvasImageSource,
  block: Block,
  edges: (Block | undefined)[],
) {
  const left = Math.floor(block.x) - 54;
  const top = Math.floor((block.y - hexRadius) / 12) * 12;
  const intensity = densityOf(block);
  for (const inset of [-3, 2, 6]) {
    brush.save();
    fieldOutline(brush, block, edges, inset);
    brush.clip();
    brush.globalAlpha = inset === -3 ? 0.35 : inset === 2 ? 0.66 : 1;
    if (intensity === "low") brush.globalAlpha *= 0.55;
    const sample = variation(block.at, 107);
    const split = 36 + sample(36);
    for (let row = 0; row < 3; row++) {
      const crop = frames.indexOf(["oats", "barley", "vegetables"][sample(3)]);
      for (const [offset, width] of [
        [0, split],
        [split, 108 - split],
      ]) {
        brush.drawImage(
          atlas,
          (crop % columns) * pitch + 12,
          Math.floor(crop / columns) * pitch + 12,
          width,
          48,
          left + offset,
          top + row * 48,
          width,
          48,
        );
      }
    }
    brush.restore();
  }
}

function plots(block: Block) {
  const fixed: Prop[] = [];
  function place(frame: string, size: number, dx: number, dy: number) {
    fixed.push({ x: block.x + dx, y: block.y + dy, frame, size });
  }
  // Buildings occupy the wedges between potential road arms so adding a
  // branch cannot shift an established investment into a different plot.
  block.buildings.forEach((frame, slot) => {
    const size = frame === "well" ? 19 : frame === "lumberMill" ? 35 : 30;
    if (slot === 2) place(frame, size, -26, 15);
    else place(frame, size, slot === 0 ? -26 : 26, -15);
  });
  const density = densityOf(block);
  switch (block.kind) {
    case "farm":
      place("farmhouse", 19, 26, 15);
      if (density === "dense") place("farmhouse", 15, 0, 30);
      break;
    case "forestry":
      place("workshop", 25, 26, 15);
      if (density !== "low" && block.buildings.length < 3)
        place("lumber", 22, -26, 15);
      if (density === "dense") place("workshop", 19, 0, 31);
      break;
    case "canopy":
      if (density !== "low" && block.buildings.length < 3)
        place("treehouse", 35, -26, 15);
      if (density === "dense") place("treehouse", 26, 0, -29);
      place("treehouse", 35, 26, 15);
      break;
    case "market":
      for (const side of [-1, 1]) {
        if (side > 0 || block.buildings.length < 3)
          place("marketStall", 17, 26 * side, 15);
        place("marketStall", 17, 0, side * 29);
      }
      break;
  }
  return fixed;
}
function inside(p: Point, block: Point) {
  const dx = Math.abs(p.x - block.x),
    dy = Math.abs(p.y - block.y);
  return dx <= hexWidth / 2 && dx + Math.sqrt(3) * dy <= hexWidth;
}
function keepFrontage(
  center: Point,
  neighbors: Block[],
  streets: ReturnType<typeof planStreets>,
) {
  const props: Prop[] = [];
  for (const neighbor of neighbors) {
    const sample = variation(neighbor.at, 82);
    const direction = Math.atan2(neighbor.y - center.y, neighbor.x - center.x);
    // Continue the nearest street frontage just inside Highkeep's edge.
    // Leave the south steps, east approach and spire free of rooftops.
    for (const offset of [-0.31, 0, 0.31]) {
      const angle = direction + offset;
      const radius = 42 + sample(8);
      const dx = Math.cos(angle) * radius,
        dy = Math.sin(angle) * radius;
      if (Math.abs(dx) < 17 || (dx > 27 && dy > 0)) continue;
      const point = { x: center.x + dx, y: center.y + dy };
      if (
        onStreet(point, streets) ||
        sample(100) > roofCoverage(neighbor) * 100
      )
        continue;
      const choices = scenery[neighbor.kind]!;
      props.push({
        ...point,
        frame: choices[sample(choices.length)],
        size: 15 + sample(5),
      });
    }
  }
  return props;
}

function frontage(
  block: Block,
  adjacent: Block[],
  streets: ReturnType<typeof planStreets>,
) {
  const props = plots(block);
  if (!roofCoverage(block)) return props;
  const reserved = props.slice();
  let tower = block.kind === "tenements" && variation(block.at, 56)(2) === 0;
  // Each hex owns the roots inside its perimeter. Sample the same warped
  // lattice on both sides of a boundary so the roof rows never restart.
  const rowOrigin = Math.floor(block.y / 9),
    columnOrigin = Math.floor(block.x / 12);
  for (let row = rowOrigin - 8; row <= rowOrigin + 8; row++)
    for (let col = columnOrigin - 6; col <= columnOrigin + 6; col++) {
      const sample = variation(col, row);
      const p = {
        x: col * 12 + Math.sin(row * 0.48 + col * 0.12) * 9 + sample(6),
        y: row * 9 + Math.sin(col * 0.48 + row * 0.17) * 7 + sample(5),
      };
      if (!inside(p, block) || onStreet(p, streets)) continue;
      const radius = Math.hypot(p.x - block.x, p.y - block.y);
      if (block.kind === "market" && radius < 34) continue;
      if (
        reserved.some(
          (prop) =>
            Math.hypot(p.x - prop.x, p.y - prop.y) < prop.size * 0.52 + 3,
        )
      )
        continue;
      let kind = block.kind;
      let intensity = roofCoverage(block);
      let nearest = Infinity;
      for (const neighbor of adjacent) {
        const distance = Math.hypot(p.x - neighbor.x, p.y - neighbor.y);
        if (distance >= nearest) continue;
        nearest = distance;
        const share = Math.max(0, (86 - distance) / 72);
        intensity =
          roofCoverage(block) * (1 - share) + roofCoverage(neighbor) * share;
        kind = sample(100) < share * 100 ? neighbor.kind : block.kind;
      }
      if (nearest > 72 && radius > 40 + sample(16)) continue;
      const trees = sample(100) > intensity * 99;
      if (trees && sample(100) > 40) continue;
      const choices = scenery[kind]!;
      const frame = trees
        ? sample(2)
          ? "oakCrown"
          : "pineCrown"
        : choices[sample(choices.length)];
      const size = trees
        ? 21 + sample(14)
        : Math.round(12 + 5 * intensity + sample(6));
      if (tower && !trees && radius < 23) {
        props.push({ ...p, frame: "belfry", size: 23 });
        tower = false;
      } else props.push({ ...p, frame, size, flip: sample(2) === 1 });
    }
  return props;
}

export function drawTown(
  brush: Brush,
  atlas: CanvasImageSource,
  view: View,
  streets = planStreets(view),
): void {
  const blocks = new Map<number, Block>();
  for (const district of view.city.districts) {
    if (view.terrain[district.at])
      blocks.set(district.at, { ...district, ...hexCenter(district.at) });
  }

  const props: Prop[] = [];
  brush.save();
  brush.imageSmoothingEnabled = true;
  brush.imageSmoothingQuality = "high";
  function edgesOf(at: number) {
    return hexEdges(at).map((edge) =>
      edge === null ? undefined : blocks.get(edge),
    );
  }
  function urbanEdges(edges: (Block | undefined)[]) {
    return edges.filter(
      (edge): edge is Block => !!edge && roofCoverage(edge) > 0,
    );
  }
  // Paint mixed urban surfaces in map order so the last build cannot dominate.
  const ordered = [...blocks.values()].sort((a, b) => a.at - b.at);
  for (const block of ordered) {
    paintYard(brush, block);
    props.push(...frontage(block, urbanEdges(edgesOf(block.at)), streets));
  }
  for (const at of [view.fortress, ...view.roads].sort((a, b) => a - b)) {
    if (blocks.has(at) || view.terrain[at] !== "Meadow") continue;
    const neighbors = urbanEdges(edgesOf(at));
    if (!neighbors.length) continue;
    const center = hexCenter(at);
    paintApproaches(brush, center, neighbors);
    if (at === view.fortress)
      props.push(...keepFrontage(center, neighbors, streets));
  }
  // Crop edges cover any stone that would otherwise spill onto the fields.
  for (const block of blocks.values()) {
    if (block.kind === "farm") sow(brush, atlas, block, edgesOf(block.at));
  }
  const project = view.city.project;
  if (project && view.terrain[project.at] && !blocks.has(project.at)) {
    const center = hexCenter(project.at);
    props.push({
      frame: "clearing",
      size: 40,
      x: center.x - 24,
      y: center.y + 15,
    });
  }
  drawStreets(brush, streets);
  props.sort((a, b) => a.y + a.size * 0.35 - (b.y + b.size * 0.35));
  for (const prop of props) drawProp(brush, atlas, prop);
  brush.restore();
}
