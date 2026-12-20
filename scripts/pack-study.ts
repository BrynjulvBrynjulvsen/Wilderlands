import { paintHighkeep } from "./highkeep.ts";
import { paintWoodland } from "./woodland-art.ts";
import { paintPaving } from "./paving.ts";
import { paintHousing } from "./housing-art.ts";
import { paintWorkshop } from "./workshop-art.ts";
import {
  paintFarmhouse,
  paintGranary,
  paintField,
  paintMarketYard,
  paintMarketHall,
  paintMarketStall,
  paintWindmill,
  paintWarehouse,
  paintWell,
} from "./district-art.ts";
import { paintNode, paintWardstone } from "./magic-sites.ts";
import { thresholds } from "../src/render/dither.ts";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFile } from "node:fs/promises";
import { harmonize, paintedStrength } from "./palette.ts";
import {
  frames,
  columns,
  bank,
  shore,
  shoreCount,
  type VeilShape,
} from "../src/render/study/frames.ts";

// The generated sheet has unequal margins. Keep source measurements outside the game.
const crops = {
  fortress: [55, 0, 351, 408],
  mine: [433, 27, 389, 381],
  lair: [835, 56, 389, 341],
  observatory: [48, 413, 356, 411],
  hero: [444, 443, 331, 365],
  pine: [833, 415, 411, 409],
  oak: [20, 832, 406, 391],
  ridge: [428, 845, 403, 370],
  peak: [820, 831, 423, 391],
} as const;
type Illustration = keyof typeof crops;
const sheet = await loadImage("art/source/northvale.png");
const size = 96;
const atlas = createCanvas(
  size * columns,
  size * Math.ceil(frames.length / columns),
);
const brush = atlas.getContext("2d");
brush.imageSmoothingQuality = "high";

function placeIllustration(name: Illustration, limit: number) {
  const [left, top, width, height] = crops[name];
  const scale = limit / Math.max(width, height);
  const w = Math.round(width * scale),
    h = Math.round(height * scale);
  const bottom = Math.round((size + h) / 2);
  brush.fillStyle = "rgba(20,24,25,.38)";
  brush.beginPath();
  brush.ellipse(49, bottom - 9, w * 0.46, 8, 0, 0, 2 * Math.PI);
  brush.fill();
  brush.drawImage(
    sheet,
    left,
    top,
    width,
    height,
    Math.round((size - w) / 2),
    bottom - h,
    w,
    h,
  );
}

// Repeatable cosmetic variation, independent of the simulation.
let seed = 73;
function sample(range: number) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 2 ** 32) * range);
}

function fill(color: string) {
  brush.fillStyle = color;
  brush.fillRect(0, 0, size, size);
}

function meadow() {
  fill("#799649");
  for (let patch = 0; patch < 160; patch++) {
    const x = sample(48) * 2,
      y = sample(48) * 2;
    brush.fillStyle = ["#6c903f", "#849e4c", "#80a049", "#739344"][sample(4)];
    brush.fillRect(x, y, 4 + sample(10) * 2, 2 + sample(4) * 2);
  }
  for (let tuft = 0; tuft < 32; tuft++) {
    const x = sample(45) * 2,
      y = sample(44) * 2 + 4;
    brush.fillStyle = "#55783b";
    brush.fillRect(x, y, 4, 2);
    brush.fillStyle = tuft % 15 ? "#a6b95a" : "#e0ce73";
    brush.fillRect(x + 2, y - 2, 2, 2);
  }
}

function river(mask: number) {
  fill("#235b80");
  for (let ripple = 0; ripple < 80; ripple++) {
    brush.fillStyle = ["#36779b", "#28688f", "#498da4", "#205579"][sample(4)];
    brush.fillRect(sample(48) * 2, sample(48) * 2, 4 + sample(6) * 2, 2);
  }
  for (const side of [bank.north, bank.east, bank.south, bank.west]) {
    if (mask & side) {
      for (let x = 0; x < size; x += 4) {
        const depth = 6 + sample(3) * 2;
        brush.fillStyle = "#48a196";
        brush.fillRect(x, 0, 4, depth + 6);
        brush.fillStyle = "#c2ce9b";
        brush.fillRect(x, 0, 4, depth + 2);
        brush.fillStyle = "#a18a50";
        brush.fillRect(x, 0, 4, depth);
        brush.fillStyle = "#799649";
        brush.fillRect(x, 0, 4, depth - 4);
      }
    }
    brush.translate(size, 0);
    brush.rotate(Math.PI / 2);
  }
}

// Distances in logical pixels from the nearest two sides of a tile.
function bankDistance(shape: number, x: number, y: number) {
  if (shape === shore.vertical) return x - 6;
  if (shape === shore.horizontal) return y - 6;
  if (shape === shore.cove) return Math.hypot(x, y) - 6;
  if (shape === shore.bend) return 18 - Math.hypot(24 - x, 24 - y);
  return 24;
}

function shorelineColor(depth: number) {
  if (depth < -1) return "#647e38";
  if (depth < 0) return "#99703d";
  if (depth < 1) return "#d7ca86";
  if (depth < 2) return "#acd7b1";
  if (depth < 4) return "#459e98";
  return "#318698";
}

function paintChannel(index: number) {
  const shape = index % shoreCount;
  const variant = Math.floor(index / shoreCount);
  river(0);
  for (let row = 0; row < 48; row++) {
    for (let column = 0; column < 48; column++) {
      const x = Math.min(column, 47 - column);
      const y = Math.min(row, 47 - row);
      // Keep endpoints fixed where the next quarter takes over.
      const along = shape === shore.horizontal ? x : y;
      const phase = variant * 1.6 + (column > 23 ? 2 : 0) + (row > 23 ? 1 : 0);
      let noise =
        Math.sin((Math.PI * along) / 23) *
        (Math.sin(along / 9 + phase) * 3.3 + sample(3) - 1);
      if (shape === shore.bend || shape === shore.cove) {
        const distanceToJoin =
          shape === shore.bend ? 23 - Math.max(x, y) : Math.min(x, y);
        noise =
          Math.min(1, distanceToJoin / 6) *
          (Math.sin((x - y) / 5 + phase) * 1.8 + sample(3) - 1);
      }
      const depth = bankDistance(shape, x, y) + noise;
      // The ground beneath the channel supplies the dry bank material.
      if (depth < -2) {
        brush.clearRect(column * 2, row * 2, 2, 2);
        continue;
      }
      if (depth > 5) continue;
      brush.fillStyle = shorelineColor(depth);
      brush.fillRect(column * 2, row * 2, 2, 2);
    }
  }
}

function paintGroundPatch(palette: string[]) {
  for (let row = 0; row < 48; row++) {
    for (let column = 0; column < 48; column++) {
      const distance = Math.hypot(column - 23.5, row - 23.5);
      const opacity = (24 - distance + sample(4) - 2) / 9;
      if (opacity <= 0) continue;
      brush.globalAlpha = Math.min(1, opacity);
      brush.fillStyle = palette[sample(palette.length)];
      brush.fillRect(column * 2, row * 2, 2, 2);
    }
  }
}

// Keep the footprint inside the transparent landmark sprite. The terrain and
// its neighbors remain identical before and after a discovery.
function paintLandmark(name: "fortress" | "mine" | "lair" | "observatory") {
  const rubble = name === "mine" || name === "lair";
  const palette = rubble
    ? ["#534532", "#766149", "#897657", "#534b40"]
    : ["#645333", "#887241", "#ac955f", "#81734a"];
  brush.save();
  for (let row = 12; row < 48; row++) {
    for (let column = 0; column < 48; column++) {
      const distance = Math.hypot(column - 24, (row - 34) * 1.65);
      const grain = Math.imul(row * 48 + column, 0x9e3779b1) >>> 28;
      const opacity = (24 - distance + grain / 4 - 2) / 9;
      if (opacity <= 0) continue;
      brush.globalAlpha = Math.min(1, opacity);
      brush.fillStyle = palette[grain % palette.length];
      brush.fillRect(column * 2, row * 2, 2, 2);
    }
  }
  brush.restore();
  brush.translate(0, -4);
  placeIllustration(name, 86);
}

function veilDistance(shape: VeilShape, x: number, y: number) {
  switch (shape) {
    case "vertical":
      return x;
    case "horizontal":
      return y;
    case "diagonal":
      return Math.hypot(x, y);
    case "corner":
      return 24 - Math.hypot(24 - x, 24 - y);
    case "solid":
      return 0;
  }
}

function paintVeil(shape: VeilShape) {
  brush.fillStyle = "#1a2932";
  for (let row = 0; row < 48; row++) {
    for (let column = 0; column < 48; column++) {
      const x = Math.min(column, 47 - column);
      const y = Math.min(row, 47 - row);
      const distance = veilDistance(shape, x, y);
      const coverage = (19 - distance) / 18;
      if (coverage * 16 > thresholds[row % 4][column % 4] + 0.5)
        brush.fillRect(column * 2, row * 2, 2, 2);
    }
  }
}

function paintFrame(name: string) {
  if (name === "highkeep") return paintHighkeep(brush);
  if (paintWoodland(brush, name)) return;
  if (name === "paving") return paintPaving(brush);
  if (paintHousing(brush, name) || paintWorkshop(brush, name)) return;
  if (name === "farmhouse") return paintFarmhouse(brush);
  if (name === "granary") return paintGranary(brush);
  if (name === "barley" || name === "oats" || name === "vegetables")
    return paintField(brush, name);
  if (name === "marketYard") return paintMarketYard(brush);
  if (name === "marketHall") return paintMarketHall(brush);
  if (name === "marketStall") return paintMarketStall(brush);
  if (name === "windmill") return paintWindmill(brush);
  if (name === "warehouse") return paintWarehouse(brush);
  if (name === "well") return paintWell(brush);
  if (name === "wardstone") return paintWardstone(brush, "active");
  if (name === "wardstoneDisabled") return paintWardstone(brush, "disabled");
  if (name.startsWith("veil-")) return paintVeil(name.slice(5) as VeilShape);
  if (
    name === "fortress" ||
    name === "mine" ||
    name === "lair" ||
    name === "observatory"
  )
    return paintLandmark(name);
  if (name === "duff")
    return paintGroundPatch([
      "#32452a",
      "#3e522a",
      "#475b2c",
      "#445229",
      "#586335",
    ]);
  if (name === "woodedSlope")
    return paintGroundPatch([
      "#524932",
      "#575531",
      "#615437",
      "#3e4827",
      "#716344",
    ]);
  if (name === "scree")
    return paintGroundPatch([
      "#826844",
      "#726042",
      "#927349",
      "#766045",
      "#6d5843",
    ]);
  if (name.startsWith("channel")) return paintChannel(Number(name.slice(7)));
  if (name === "node") {
    // Two staggered crags keep this pass distinct from a single blocked peak.
    const mountain = createCanvas(size, size);
    const surface = mountain.getContext("2d");
    const [left, top, width, height] = crops.peak;
    surface.drawImage(sheet, left, top, width, height, 0, 5, 75, 78);
    surface.drawImage(sheet, left, top, width, height, 21, 20, 75, 65);
    paintNode(surface);
    brush.drawImage(mountain, 0, 0);
    return;
  }
  if (name === "summit" || name === "outcrop") {
    const scree = brush.createRadialGradient(48, 48, 22, 48, 48, 48);
    scree.addColorStop(0, "#584633");
    scree.addColorStop(0.7, "#8c693bb0");
    scree.addColorStop(1, "#93733d00");
    brush.fillStyle = scree;
    brush.fillRect(0, 0, size, size);
    placeIllustration(name === "summit" ? "peak" : "ridge", size);
    return;
  }
  if (name === "pineCrown" || name === "oakCrown") {
    const shade = brush.createRadialGradient(48, 51, 24, 48, 51, 47);
    shade.addColorStop(0, "#203820");
    shade.addColorStop(0.62, "#28492ccc");
    shade.addColorStop(1, "#40592900");
    brush.fillStyle = shade;
    brush.fillRect(0, 0, size, size);
    placeIllustration(name === "pineCrown" ? "pine" : "oak", size);
    return;
  }
  if (name === "glade") {
    meadow();
    const light = brush.createRadialGradient(48, 44, 8, 48, 48, 56);
    light.addColorStop(0, "rgba(255,223,93,.34)");
    light.addColorStop(0.6, "rgba(185,201,61,.10)");
    light.addColorStop(1, "rgba(20,57,32,.58)");
    brush.fillStyle = light;
    brush.fillRect(0, 0, size, size);
    return;
  }
  if (name === "fog") return fill("#1a2932");
  if (name.startsWith("river")) return river(Number(name.slice(5)));
  if (name.startsWith("grass")) return meadow();
  if (
    name === "pine" ||
    name === "oak" ||
    name === "ridge" ||
    name === "peak"
  ) {
    meadow();
    placeIllustration(name, 96);
    return;
  }
  placeIllustration(name as Illustration, name === "hero" ? 84 : 92);
}

frames.forEach((name, index) => {
  brush.save();
  brush.translate((index % columns) * size, Math.floor(index / columns) * size);
  brush.beginPath();
  brush.rect(0, 0, size, size);
  brush.clip();
  paintFrame(name);
  if (name.startsWith("grass") || name === "fog" || name.startsWith("river")) {
    brush.fillStyle = "#142c3333";
    brush.fillRect(0, 0, 2, 2);
  }
  brush.restore();
});
await writeFile("src/render/study/northvale.png", atlas.toBuffer("image/png"));
// Bake once so camera movement and playback never run a colour filter.
const painted = harmonize(atlas, paintedStrength);
await writeFile(
  "src/render/study/northvale-painted.png",
  painted.toBuffer("image/png"),
);
