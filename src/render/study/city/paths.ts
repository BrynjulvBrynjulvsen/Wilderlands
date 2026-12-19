import { isDenseDistrict } from "./neighborhoods";
import type { Graphics } from "pixi.js";
import { tile, x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { knownGround, variation } from "../landscape";

type Mode = "connected" | "study";
type Destination = "farm" | "frontage" | "yard" | "road" | "keep";
type Link = { from: number; to: number; destination: Destination };
const half = tilePixels / 2;

function yardLinks(view: View, yards: number[]) {
  const terrain = knownGround(view);
  const destinations = new Map<number, Destination>();
  for (const { at, kind } of view.city.districts)
    destinations.set(
      at,
      isDenseDistrict(kind) ? "frontage" : kind === "farm" ? "farm" : "yard",
    );
  for (const road of view.roads) destinations.set(road, "road");
  destinations.set(view.fortress, "keep");

  const links: Link[] = [];
  for (const from of yards) {
    const approaches: Link[] = [];
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const column = x(from) + dx;
      const row = y(from) + dy;
      if (!terrain(column, row)) continue;
      const to = tile(column, row);
      const destination = destinations.get(to);
      // An existing road covers the link to a road or the keep. When only
      // one yard has a road, let the other draw the approach to it.
      if (
        view.roads.has(from) &&
        (destination === "road" ||
          destination === "keep" ||
          destination === "yard")
      )
        continue;
      // For two pedestrian yards the lower tile index owns the crossing.
      if (!destination || (destination === "yard" && from > to)) continue;
      approaches.push({ from, to, destination });
    }
    // Prefer existing transport links. Without one, start a single
    // wandering approach so neighboring gardens do not create a street grid.
    if (!approaches.length) continue;
    const access = approaches.filter(
      (link) => link.destination === "road" || link.destination === "keep",
    );
    if (access.length) {
      links.push(...access);
      continue;
    }
    const sample = variation(x(from), y(from));
    links.push(approaches[sample(approaches.length)]);
  }
  return links;
}

// Match the disconnected atlas tint. Connected scenes veil the whole layer.
function pigment(view: View, mode: Mode, at: number) {
  if (mode === "connected" || view.visible.has(at))
    return (color: number) => color;
  return (color: number) => {
    const red = Math.round(((color >> 16) * 0x84) / 255);
    const green = Math.round((((color >> 8) & 255) * 0x94) / 255);
    const blue = Math.round(((color & 255) * 0x99) / 255);
    return (red << 16) | (green << 8) | blue;
  };
}

type Paint = (color: number) => number;

// Loose patches of trampled turf beyond the paving, even on isolated yards.
function scuffYard(layer: Graphics, at: number, paint: Paint) {
  const sample = variation(x(at), y(at));
  for (let patch = 0; patch < 28; patch++) {
    const angle = (sample(360) * Math.PI) / 180;
    const radius = 13 + sample(7);
    const left =
      x(at) * tilePixels + half + Math.round(Math.cos(angle) * radius) - 3;
    const top =
      y(at) * tilePixels + half + Math.round(Math.sin(angle) * radius * 0.84);
    layer
      .rect(left, top, 4 + sample(4), 2 + sample(3))
      .fill({ color: paint(0x97713d), alpha: 0.32 });
    layer
      .rect(left + sample(5), top + sample(3), 2, 1)
      .fill({ color: paint(0xd8b872), alpha: 0.62 });
  }
}

const endDistance: Record<Destination, number> = {
  frontage: half + 8,
  farm: half + 6, // only the feathered headland
  yard: tilePixels - 10,
  road: tilePixels - 2,
  keep: tilePixels,
};

function drawLink(
  layer: Graphics,
  link: Link,
  paintFrom: Paint,
  paintTo: Paint,
) {
  const { from, to, destination } = link;
  const dx = x(to) - x(from);
  const dy = y(to) - y(from);
  const sample = variation(from, to);
  const bend = sample(15) - 7;
  const end = endDistance[destination];
  // Two-pixel slices meet exactly at the boundary, even across memory fog.
  for (let distance = 10; distance < end; distance += 2) {
    const paint = distance < half ? paintFrom : paintTo;
    const offset = Math.round(
      bend * Math.sin((Math.PI * distance) / tilePixels) +
        2 * Math.sin((2 * Math.PI * distance) / tilePixels),
    );
    const left =
      x(from) * tilePixels + half + dx * (distance + 1) + dy * offset;
    const top = y(from) * tilePixels + half + dy * (distance + 1) + dx * offset;
    function strip(width: number, color: number, alpha: number, shift = 0) {
      const across = dx ? 2 : width;
      const down = dy ? 2 : width;
      layer
        .rect(
          left - across / 2 + dy * shift,
          top - down / 2 + dx * shift,
          across,
          down,
        )
        .fill({ color: paint(color), alpha });
    }
    const taper =
      (destination === "farm" || destination === "frontage") && distance >= half
        ? (end - distance) / (end - half)
        : 1;
    strip(10 + 2 * sample(4), 0x95743f, 0.43 * taper, sample(3) - 1);
    strip(4 + 2 * sample(2), sample(3) ? 0xb39259 : 0xac8453, 0.86 * taper);
    strip(2, 0xd8b879, 0.75 * taper, sample(3) - 1);
    if (sample(3))
      strip(2, 0xc3a367, 0.68 * taper, (sample(2) ? 1 : -1) * (4 + sample(4)));
  }
}

export function drawCityPaths(
  layer: Graphics,
  view: View,
  mode: Mode = "connected",
) {
  layer.clear();
  const yards = view.city.districts
    .filter(
      ({ at, kind }) =>
        kind !== "farm" && !isDenseDistrict(kind) && view.terrain[at],
    )
    .map(({ at }) => at)
    .sort((a, b) => a - b);
  if (!yards.length) return;
  for (const at of yards) scuffYard(layer, at, pigment(view, mode, at));
  for (const link of yardLinks(view, yards)) {
    drawLink(
      layer,
      link,
      pigment(view, mode, link.from),
      pigment(view, mode, link.to),
    );
  }
}
