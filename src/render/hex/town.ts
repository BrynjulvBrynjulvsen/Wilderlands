import {
  hexCenter,
  hexEdges,
  hexWidth,
  hexRadius,
  type Point,
} from "../../core/hex";
import { keepsForest } from "../../core/city/woodland";
import type { District, DistrictKind } from "../../core/city/placement";
import type { View } from "../../core/valley";
import { columns, frames } from "../study/frames";
import { variation } from "../study/landscape";
import { belfry, homes, rooftop, type Prop } from "./townRoofs";
import { drawStreets, planStreets, onStreet } from "./townStreets";

type Block = Point & District;
type Brush = CanvasRenderingContext2D;
const pitch = 96;
const density: Record<DistrictKind, number> = {
  cottages: 0.54,
  terraces: 0.87,
  tenements: 1,
  shops: 0.94,
  market: 0.77,
  smithies: 0.76,
  industry: 0.68,
  farm: 0,
  forestry: 0,
  canopy: 0,
};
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
  for (const inset of [-3, 2, 6]) {
    brush.save();
    fieldOutline(brush, block, edges, inset);
    brush.clip();
    brush.globalAlpha = inset === -3 ? 0.35 : inset === 2 ? 0.66 : 1;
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

function pave(brush: Brush, block: Block) {
  const surface = brush.createRadialGradient(
    block.x,
    block.y,
    0,
    block.x,
    block.y,
    66,
  );
  surface.addColorStop(0, "#87664a");
  surface.addColorStop(0.66, "#755541ed");
  surface.addColorStop(1, "#704c3500");
  brush.fillStyle = surface;
  brush.globalAlpha = density[block.kind];
  brush.fillRect(block.x - 66, block.y - 66, 132, 132);
  brush.globalAlpha = 1;
  const sample = variation(block.at, 23);
  for (let i = 0; i < 320; i++) {
    const dx = sample(108) - 54,
      dy = sample(108) - 54;
    if (dx * dx + dy * dy > 2800) continue;
    brush.fillStyle = sample(2) ? "#dca46563" : "#422b324d";
    brush.fillRect(
      Math.round(block.x) + dx,
      Math.round(block.y) + dy,
      2 + sample(4),
      1 + sample(2),
    );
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
    place(frame, size, slot === 0 ? -26 : 26, -15);
  });
  switch (block.kind) {
    case "farm":
      place("farmhouse", 19, 26, 15);
      break;
    case "forestry":
      place("workshop", 25, 26, 15);
      place("lumber", 22, -26, 15);
      break;
    case "canopy":
      place("treehouse", 35, -26, 15);
      place("treehouse", 35, 26, 15);
      break;
    case "market":
      for (const side of [-1, 1]) {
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
function frontage(
  block: Block,
  adjacent: Block[],
  streets: ReturnType<typeof planStreets>,
) {
  const props = plots(block);
  if (!density[block.kind]) return props;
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
      let intensity = density[kind];
      let nearest = Infinity;
      for (const neighbor of adjacent) {
        const distance = Math.hypot(p.x - neighbor.x, p.y - neighbor.y);
        if (distance >= nearest) continue;
        nearest = distance;
        const share = Math.max(0, (86 - distance) / 72);
        intensity =
          density[block.kind] * (1 - share) + density[neighbor.kind] * share;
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
): void {
  const blocks = new Map<number, Block>();
  for (const district of view.city.districts) {
    if (view.terrain[district.at])
      blocks.set(district.at, { ...district, ...hexCenter(district.at) });
  }
  const streets = planStreets(view);
  const props: Prop[] = [];
  brush.save();
  brush.imageSmoothingEnabled = true;
  brush.imageSmoothingQuality = "high";
  for (const block of blocks.values()) {
    const edges = hexEdges(block.at).map((at) =>
      at === null ? undefined : blocks.get(at),
    );
    if (block.kind === "farm") sow(brush, atlas, block, edges);
    else if (!keepsForest(block.kind)) pave(brush, block);
    const urban = edges.filter(
      (edge): edge is Block => !!edge && density[edge.kind] > 0,
    );
    props.push(...frontage(block, urban, streets));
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
