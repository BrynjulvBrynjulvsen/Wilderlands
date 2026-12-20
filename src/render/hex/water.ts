import {
  hexCenter,
  hexWidth,
  rowPitch,
  hexEdges,
  type Point,
} from "../../core/hex";
import type { View } from "../../core/valley";
import { variation } from "../study/landscape";
import { stipple } from "./regions";

// Join only charted banks. A one-row pass between offset banks can
// support a crossing. Give a straight gap to the eastern candidate once.
function crossings(view: View, water: ReadonlySet<number>) {
  const bridges: Point[] = [];
  for (const [at, terrain] of view.terrain.entries()) {
    if (
      (terrain !== "Meadow" && terrain !== "Forest") ||
      view.city.project?.at === at ||
      view.city.districts.some((d) => d.at === at)
    )
      continue;
    const [ne, e, se, sw, w, nw] = hexEdges(at).map(
      (next) => next !== null && water.has(next),
    );
    if (e || w || !((nw && sw) || (nw && se) || (ne && sw))) continue;
    const p = hexCenter(at);
    if (nw && sw) p.x -= hexWidth * 0.25;
    bridges.push(p);
  }
  return bridges;
}
function bridge(brush: CanvasRenderingContext2D, p: Point) {
  const top = Math.round(p.y),
    left = Math.round(p.x) - 51;
  brush.fillStyle = "#14203693";
  brush.fillRect(left + 3, top - 5, 102, 19);
  brush.fillStyle = "#57362a";
  brush.fillRect(left, top - 8, 102, 16);
  const sample = variation(left, top);
  for (let dx = 0; dx < 102; dx += 4) {
    brush.fillStyle = ["#bc8048", "#cf9550", "#d7a763"][sample(3)];
    brush.fillRect(left + dx, top - 5, 3, 11);
  }
  for (const y of [top - 8, top + 5]) {
    brush.fillStyle = "#efc37b";
    brush.fillRect(left, y, 102, 2);
    for (let dx = 0; dx < 102; dx += 14) {
      brush.fillStyle = "#482e29";
      brush.fillRect(left + dx, y - 4, 5, 8);
      brush.fillStyle = "#e3bc89";
      brush.fillRect(left + dx, y - 4, 4, 3);
    }
  }
}

// Merge overlapping horizontal slices so a branching river cannot flood
// an island. Nearby rows soften the alternating offset at the shoreline.
function bankSlices(points: Point[]) {
  const slices = new Map<number, { left: number; right: number }[]>();
  for (const p of points) {
    for (let dy = -44; dy <= 44; dy += 2) {
      const y = 2 * Math.round(p.y / 2) + dy;
      const span = 36;
      const intervals = slices.get(y) ?? [];
      intervals.push({ left: p.x - span, right: p.x + span });
      slices.set(y, intervals);
    }
  }
  for (const [y, spans] of slices) {
    spans.sort((a, b) => a.left - b.left);
    const merged: typeof spans = [];
    for (const span of spans) {
      const prior = merged.at(-1);
      if (prior && span.left - prior.right < hexWidth * 0.37)
        prior.right = Math.max(prior.right, span.right);
      else merged.push(span);
    }
    slices.set(y, merged);
  }
  return slices;
}
export function drawRiver(
  brush: CanvasRenderingContext2D,
  view: View,
  water: Set<number>,
) {
  if (!water.size) return [];
  const bridges = crossings(view, water);
  const slices = bankSlices([...Array.from(water, hexCenter), ...bridges]);
  const sand = stipple(brush, "#b3a362", 7);
  for (const [y, spans] of slices) {
    for (const span of spans) {
      let left = 0,
        right = 0,
        total = 0;
      for (let dy = -84; dy <= 84; dy += 2) {
        const near = slices
          .get(y + dy)
          ?.find((s) => s.left < span.right + 40 && s.right > span.left - 40);
        if (!near) continue;
        const weight = rowPitch - Math.abs(dy);
        left += near.left * weight;
        right += near.right * weight;
        total += weight;
      }
      const sample = variation(y, Math.round(left / total));
      const ripple = 4 * Math.sin(y * 0.074) + 2 * Math.sin(y * 0.21);
      const start = Math.round(left / total + ripple + sample(4));
      const end = Math.round(
        right / total + ripple + Math.sin(y * 0.13) * 4 - sample(4),
      );
      const width = end - start;
      function stripe(extra: number, color: string | CanvasPattern) {
        brush.fillStyle = color;
        brush.fillRect(start - extra, y, width + 2 * extra, 2);
      }
      stripe(8, sand);
      stripe(4, "#bfaa6c");
      stripe(2, "#78bca1");
      stripe(0, "#338990");
      if (width > 12) stripe(-5, "#296782");
      if (width > 22) stripe(-10, "#205e79");
      if (width > 25 && sample(4) === 0) {
        brush.fillStyle = sample(2) ? "#4392a4" : "#1a536b";
        brush.fillRect(start + 9 + sample(width - 23), y, 3 + sample(8), 2);
      }
    }
  }
  for (const crossing of bridges) bridge(brush, crossing);
  return bridges;
}
