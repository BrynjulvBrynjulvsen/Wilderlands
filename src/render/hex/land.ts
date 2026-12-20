import {
  hexCenter,
  hexNeighbors,
  worldHeight,
  worldWidth,
  type Point,
} from "../../core/hex";
import { inspectDomain } from "../../core/domain";
import type { View } from "../../core/valley";
import { variation } from "../study/landscape";
import { columns, frames } from "../study/frames";
import { managedStands } from "../study/city/woodland";
import { traceRegion, traceFrontier, stipple } from "./regions";
import { drawRiver } from "./water";
import { drawTown } from "./town";

type Detail = Point & { frame: string; size: number; flip?: boolean };
type Brush = CanvasRenderingContext2D;
const indices = new Map(frames.map((frame, index) => [frame, index]));
export function drawFrame(
  brush: Brush,
  atlas: CanvasImageSource,
  prop: Detail,
) {
  const index = indices.get(prop.frame);
  if (index === undefined) throw Error("Unknown frame " + prop.frame);
  const half = Math.floor(prop.size / 2);
  const x = Math.round(prop.x),
    y = Math.round(prop.y);
  if (prop.flip) {
    brush.save();
    brush.translate(x * 2, 0);
    brush.scale(-1, 1);
  }
  brush.drawImage(
    atlas,
    (index % columns) * 96,
    Math.floor(index / columns) * 96,
    96,
    96,
    x - half,
    y - half,
    prop.size,
    prop.size,
  );
  if (prop.flip) brush.restore();
}
function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function roadClearance(at: number, view: View) {
  if (!view.roads.has(at)) return () => false;
  const center = hexCenter(at);
  const arms = hexNeighbors(at)
    .filter((next) => view.roads.has(next) || next === view.fortress)
    .map(hexCenter);
  return (p: Point) => {
    if (distance(p, center) < 22) return true;
    return arms.some((end) => {
      const dx = (end.x - center.x) / 2,
        dy = (end.y - center.y) / 2;
      const along = Math.min(
        1,
        Math.max(
          0,
          ((p.x - center.x) * dx + (p.y - center.y) * dy) / (dx * dx + dy * dy),
        ),
      );
      return (
        Math.hypot(p.x - center.x - along * dx, p.y - center.y - along * dy) <
        18
      );
    });
  };
}

function planRelief(view: View, bridges: Point[]) {
  const details: Detail[] = [];
  const sites = new Set(view.reports.map((report) => report.at));
  const stands = managedStands(view);
  const canopy = new Set(
    view.city.districts
      .filter((district) => district.kind === "canopy")
      .map((district) => district.at),
  );
  const towers = new Map(view.wardstones.map((stone) => [stone.at, stone]));
  const parcels = new Set(view.city.districts.map((d) => d.at));
  const landmarks: Detail[] = [];
  for (const report of view.reports) {
    landmarks.push({
      ...hexCenter(report.at),
      frame: report.kind,
      size: report.kind === "node" ? 96 : 78,
    });
  }
  for (const [at, stone] of towers) {
    const p = hexCenter(at);
    landmarks.push({
      x: p.x - (sites.has(at) ? 33 : 12),
      y: p.y + 4,
      size: 90,
      frame: stone.status === "active" ? "wardstone" : "wardstoneDisabled",
    });
  }
  landmarks.push({ ...hexCenter(view.fortress), frame: "fortress", size: 96 });
  details.push(...landmarks);
  for (const [at, kind] of view.terrain.entries()) {
    if (kind !== "Forest" && kind !== "Peak" && kind !== "Ridge") continue;
    const center = hexCenter(at),
      sample = variation(at, 73);
    const clearRoad = roadClearance(at, view);
    const neighbors = hexNeighbors(at);
    const forest = kind === "Forest";
    const managed = stands.has(at) || canopy.has(at);
    if (!forest && !sites.has(at) && !towers.has(at) && !view.roads.has(at)) {
      details.push({
        ...center,
        frame: kind === "Peak" ? "summit" : "outcrop",
        size: kind === "Peak" ? 96 : 82,
        flip: sample(2) === 1,
      });
    }
    const pine =
      58 +
      22 * Math.sin(center.x * 0.025 + center.y * 0.012) +
      19 * Math.cos(center.y * 0.027 - center.x * 0.007);
    // Stagger rows across the six seams. A smaller fringe gives way to
    // settlements, waterways and dissimilar terrain.
    for (let row = -3; row <= 3; row++)
      for (let col = -3; col <= 3; col++) {
        const dx = col * 16 + sample(13) - 6,
          dy = row * 15 + sample(11) - 5;
        const p = { x: center.x + dx, y: center.y + dy };
        const radius = Math.hypot(dx, dy);
        const roll = sample(100),
          variant = sample(100),
          flip = sample(2) === 1;
        if (radius > 60 || clearRoad(p)) continue;
        if (
          bridges.some(
            (deck) =>
              Math.abs(deck.x - p.x) < 69 && Math.abs(deck.y - p.y) < 24,
          )
        )
          continue;
        if (managed && radius < 30) continue;
        if (!forest && ((radius < 31 && !towers.has(at)) || roll > 36))
          continue;
        if (managed && Math.hypot(Math.abs(dx) - 26, Math.abs(dy) - 15) < 18)
          continue;
        if (
          landmarks.some(
            (mark) =>
              Math.abs(mark.x - p.x) <
                (mark.frame.startsWith("wardstone") ? 24 : 38) &&
              p.y > mark.y - 30 &&
              p.y < mark.y + 44,
          )
        )
          continue;
        const adjacent = neighbors.find(
          (next) => distance(hexCenter(next), p) < 60,
        );
        const connected =
          adjacent !== undefined &&
          (forest
            ? view.terrain[adjacent] === "Forest"
            : ["Ridge", "Peak"].includes(view.terrain[adjacent] ?? ""));
        if (!connected && radius > 36 + roll * 0.16) continue;
        if (
          adjacent !== undefined &&
          (parcels.has(adjacent) || view.terrain[adjacent] === "River") &&
          radius > 40
        )
          continue;
        const recovery = stands.get(at) ?? 0;
        if (recovery && roll < recovery * 13) continue;
        const size = forest
          ? 34 + (variant % 18) - recovery * 3
          : 31 + (variant % 22);
        details.push({
          ...p,
          size,
          frame: forest
            ? variant < pine
              ? "pineCrown"
              : "oakCrown"
            : "outcrop",
          flip,
        });
      }
  }
  return details.sort((a, b) => a.y + a.size * 0.37 - (b.y + b.size * 0.37));
}

function shade(brush: Brush, region: Set<number>, color: string) {
  if (!region.size) return;
  traceRegion(brush, region);
  brush.fillStyle = color;
  brush.fill();
  for (const [width, density] of [
    [28, 4],
    [16, 8],
    [6, 12],
  ]) {
    brush.strokeStyle = stipple(brush, color, density);
    brush.lineWidth = width;
    brush.stroke();
  }
}
export function paintLand(brush: Brush, atlas: CanvasImageSource, view: View) {
  brush.imageSmoothingEnabled = false;
  for (let top = 48; top < worldHeight + 48; top += 96)
    for (let left = 48; left < worldWidth + 48; left += 96) {
      drawFrame(brush, atlas, {
        x: left,
        y: top,
        size: 96,
        frame: "grass" + variation(left, top)(4),
      });
    }
  const water = new Set<number>(),
    memory = new Set<number>(),
    unknown = new Set<number>();
  for (const [at, terrain] of view.terrain.entries()) {
    if (!terrain) {
      unknown.add(at);
      continue;
    }
    if (!view.visible.has(at)) memory.add(at);
    if (terrain === "River") water.add(at);
    if (terrain === "Forest" || terrain === "Peak" || terrain === "Ridge")
      drawFrame(brush, atlas, {
        ...hexCenter(at),
        size: 148,
        frame: terrain === "Forest" ? "duff" : "scree",
      });
  }
  const bridges = drawRiver(brush, view, water);
  drawTown(brush, atlas, view);
  for (const detail of planRelief(view, bridges))
    drawFrame(brush, atlas, detail);
  shade(brush, memory, "#10233266");
  shade(brush, unknown, "#15292f");
  // Mask the sawtooth edge instead of allowing grass outside the board.
  traceRegion(brush, new Set(view.terrain.keys()));
  brush.rect(0, 0, worldWidth, worldHeight);
  brush.fillStyle = "#101920";
  brush.fill("evenodd");
}
export function paintDomain(brush: Brush, view: View) {
  const held = new Set<number>();
  const wild = new Set<number>();
  for (const at of view.terrain.keys()) {
    const field = inspectDomain(view, at);
    if (!field) continue;
    if (field.controlled) held.add(at);
    else wild.add(at);
  }
  traceRegion(brush, held);
  brush.fillStyle = "#21afb921";
  brush.fill();
  traceFrontier(brush, held, wild);
  brush.lineCap = "round";
  brush.strokeStyle = stipple(brush, "#73fff2", 6);
  brush.lineWidth = 17;
  brush.stroke();
  brush.strokeStyle = "#103f46";
  brush.lineWidth = 7;
  brush.stroke();
  brush.strokeStyle = "#9ffff1";
  brush.lineWidth = 3;
  brush.stroke();
}
