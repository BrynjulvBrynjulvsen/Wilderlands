import { densityOf } from "../../core/city/density";
import { keepsForest } from "../../core/city/woodland";
import type { Point } from "../../core/hex";
import type { District } from "../../core/city/placement";
import { variation } from "../study/landscape";

type DistrictCenter = Point & District;
type Brush = CanvasRenderingContext2D;
const surfaces = {
  low: { cover: 0.55, earth: "#805234", stone: 0, roofs: 0.54 },
  medium: { cover: 0.92, earth: "#785745", stone: 0.38, roofs: 0.82 },
  dense: { cover: 1, earth: "#635458", stone: 1, roofs: 0.99 },
};

function surface(block: DistrictCenter) {
  if (block.kind === "farm" || keepsForest(block.kind)) return;
  return surfaces[densityOf(block)];
}
export function roofCoverage(block: DistrictCenter) {
  return surface(block)?.roofs ?? 0;
}

function wash(
  brush: Brush,
  center: Point,
  radius: number,
  color: string,
  opacity: number,
) {
  const { x, y } = center;
  const gradient = brush.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.64, color + "f5");
  gradient.addColorStop(1, color + "00");
  brush.fillStyle = gradient;
  brush.globalAlpha = opacity;
  brush.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  brush.globalAlpha = 1;
}

// Lay broken courses in world coordinates. The pattern continues through
// shared yards, thinning to individual chips where the ground turns to soil.
function cobbles(
  brush: Brush,
  center: Point,
  radius: number,
  coverage: number,
) {
  if (!coverage) return;
  const stones = ["#948175", "#827573", "#89766c", "#97887c", "#807071"];
  const firstRow = Math.floor((center.y - radius) / 4);
  const firstColumn = Math.floor((center.x - radius) / 7) - 1;
  for (let row = firstRow; row * 4 < center.y + radius; row++) {
    const course = row * 4;
    for (let col = firstColumn; col * 7 < center.x + radius; col++) {
      const sample = variation(col, row);
      const x = col * 7 + (row % 2) * 3 + sample(2);
      const y = course + Math.round(1.8 * Math.sin(x / 25 + row * 0.19));
      const distance = Math.hypot(x + 3 - center.x, y + 2 - center.y);
      const chance = coverage * Math.min(1, (radius - distance) / 19);
      if (sample(100) >= chance * 100) continue;
      brush.fillStyle = stones[sample(stones.length)];
      brush.fillRect(x, y, 4 + sample(3), 3);
      brush.fillStyle = "#ffe2b62e";
      brush.fillRect(x, y, 2 + sample(4), 1);
    }
  }
}

export function paintYard(brush: Brush, block: DistrictCenter) {
  const ground = surface(block);
  if (!ground) return;
  wash(brush, block, 72, ground.earth, ground.cover);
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
  cobbles(brush, block, 65, ground.stone);
}

// A single neighbor wears a path toward its own edge. Several neighbors
// coalesce into a common square without assigning a district to the keep.
export function paintApproaches(
  brush: Brush,
  center: Point,
  neighbors: DistrictCenter[],
) {
  for (const neighbor of neighbors) {
    const ground = surface(neighbor);
    if (!ground) continue;
    const edge = {
      x: (neighbor.x + center.x) / 2,
      y: (neighbor.y + center.y) / 2,
    };
    wash(brush, edge, 54, ground.earth, ground.cover * 0.85);
    cobbles(brush, edge, 51, ground.stone);
  }
}
