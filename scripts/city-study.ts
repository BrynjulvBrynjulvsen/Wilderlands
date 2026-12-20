// Offline composition study. All distances are pixels on the 2x painted sheet.
import { writeFileSync } from "node:fs";
import {
  createCanvas,
  loadImage,
  type Canvas,
  type Image,
  type SKRSContext2D,
} from "@napi-rs/canvas";
import type { District, DistrictKind } from "../src/core/city/placement";
import { tile, x, y } from "../src/core/grid";
import { frames, columns } from "../src/render/study/frames";
import { variation } from "../src/render/study/landscape";

import { keep, hexWidth, hexRadius, hexCenter } from "../art/hex-walk/geometry";
export type Grid = "square" | "hex";
type Layout = "separate" | "joined";
export type Point = { x: number; y: number };
type Block = Point & District;
export type Prop = Point & { frame: string; size: number; flip?: boolean };
const pitch = 96;
export function center(grid: Grid, at: number): Point {
  const row = y(at) - 16;
  const col = x(at) - 10;
  if (grid === "square")
    return { x: keep.x + pitch * col, y: keep.y + pitch * row };
  return hexCenter(at);
}
export function drawGrid(brush: SKRSContext2D, grid: Grid) {
  brush.beginPath();
  for (let row = 5; row <= 27; row++)
    for (let col = 0; col <= 28; col++) {
      const point = center(grid, tile(col, row));
      if (grid === "square") {
        brush.rect(point.x - 48, point.y - 48, 96, 96);
        continue;
      }
      for (let corner = 0; corner <= 6; corner++) {
        const angle = (corner * Math.PI) / 3;
        const left = point.x + Math.sin(angle) * hexRadius;
        const top = point.y + Math.cos(angle) * hexRadius;
        if (corner === 0) brush.moveTo(left, top);
        else brush.lineTo(left, top);
      }
    }
  for (const [width, color] of [
    [3, "#18132285"],
    [1, "#ffe690da"],
  ] as const) {
    brush.lineWidth = width;
    brush.strokeStyle = color;
    brush.stroke();
  }
}

// Broad planes carry the roof at 1x. Keep the light on the upper left
// even when the gable changes sides. All dimensions are native pixels.
const roofs = [
  ["#efac63", "#bd582e", "#733227"],
  ["#a1b9c6", "#526d8a", "#293953"],
  ["#df9051", "#a14329", "#632935"],
  ["#edbc75", "#b47642", "#6d412f"],
  ["#94b7ac", "#426b69", "#253d49"],
];
function rooftop(brush: SKRSContext2D, prop: Prop) {
  const sample = variation(Math.round(prop.x), Math.round(prop.y));
  const tall = prop.frame === "tenement";
  const modest = prop.frame === "cottage" || prop.frame === "farmhouse";
  const wall = modest ? 4 : tall ? 8 : 6;
  const width = 2 * Math.round(prop.size * 0.36);
  const rise = modest ? 5 : 6 + sample(3);
  const slate = prop.frame === "townhouse" || prop.frame === "villa";
  const [sun, tileColor, shadow] =
    roofs[slate ? 1 : sample(5) === 0 ? sample(5) : tall ? 2 : 0];
  brush.save();
  brush.translate(
    2 * Math.round(prop.x / 2) - width / 2,
    2 * Math.round(prop.y / 2) + 6,
  );
  const gable = prop.flip ? width - 4 : 4;
  function face(points: Point[], color: string | CanvasGradient) {
    brush.beginPath();
    for (const point of points) brush.lineTo(point.x, point.y);
    brush.closePath();
    brush.fillStyle = color;
    brush.fill();
  }
  function band(
    left: number,
    top: number,
    w: number,
    h: number,
    color: string,
  ) {
    brush.fillStyle = color;
    brush.fillRect(left, top, w, h);
  }
  band(0, -3, width + 3, 5, "#26192da0");
  band(0, -wall - 2, width, wall + 2, "#593131");
  band(0, -wall, width - 2, wall - 1, "#a06a46");
  band(gable - 4, -wall, 7, wall - 1, prop.flip ? "#ba8458" : "#d5a669");
  band(gable - 2, -4, 2, 4, "#563332");
  if (tall) band(prop.flip ? 2 : width - 5, -6, 2, 2, "#533335");
  const peak = -wall - rise;
  const slope = brush.createLinearGradient(0, peak, 0, -wall + 1);
  slope.addColorStop(0, sun);
  slope.addColorStop(0.48, tileColor);
  slope.addColorStop(1, shadow);
  face(
    [
      { x: -2, y: 1 - wall },
      { x: 4, y: peak },
      { x: width - 4, y: peak },
      { x: width + 2, y: 1 - wall },
    ],
    slope,
  );
  face(
    [
      { x: gable - 5, y: -wall },
      { x: gable, y: peak + 1 },
      { x: gable + 5, y: -wall },
    ],
    prop.flip ? "#8d5442" : "#c78958",
  );
  face(
    [
      { x: gable - 6, y: 1 - wall },
      { x: gable, y: peak },
      { x: gable + 1, y: peak + 1 },
      { x: gable - 4, y: 1 - wall },
    ],
    sun,
  );
  face(
    [
      { x: gable, y: peak },
      { x: gable + 6, y: 1 - wall },
      { x: gable + 4, y: 1 - wall },
    ],
    shadow,
  );
  band(4, peak, width - 8, 1, sun);
  const eave = prop.flip ? 1 : width - 7;
  band(eave, -wall, 6, 2, "#43273691");
  band(eave + 2, -wall - 3, 3, 1, "#f7ca8640");
  band(gable - 1, -wall - 2, 2, 2, "#623a36aa");
  if (tall) band(gable + 1, -6, 2, 2, "#fbd68b99");
  if (tall || sample(5) === 0) {
    const chimney = prop.flip ? 4 : width - 5;
    band(chimney, peak - 2, 2, 4, "#704438");
    band(chimney, peak - 2, 1, 3, "#dcab7e");
  }
  brush.restore();
}
const homes = new Set([
  "tenement",
  "rowhouse",
  "townhouse",
  "cottage",
  "villa",
  "farmhouse",
]);

// Punctuate large roof masses with a few shared civic landmarks.
function belfry(brush: SKRSContext2D, prop: Prop) {
  const sample = variation(Math.round(prop.x), Math.round(prop.y));
  const height = 24 + sample(7);
  brush.save();
  brush.translate(Math.round(prop.x), Math.round(prop.y) + 6);
  function bar(
    left: number,
    top: number,
    width: number,
    depth: number,
    color: string,
  ) {
    brush.fillStyle = color;
    brush.fillRect(left, top, width, depth);
  }
  const outline = "#443141";
  bar(-7, -height, 15, height + 1, outline);
  bar(-6, -height, 8, height, "#c89664");
  bar(-6, -height, 2, height, "#e6bd80");
  bar(2, -height, 5, height, "#936052");
  for (const offset of [-height + 3, -height + 14]) {
    bar(-7, offset - 2, 15, 2, "#734733");
    bar(-7, offset - 2, 11, 1, "#e5b778");
    for (const left of [-5, -1, 4]) {
      bar(left, offset, 2, 6, outline);
      bar(left, offset + 4, 1, 2, "#ffb451");
    }
  }
  bar(0, -height - 21, 1, 9, outline);
  bar(1, -height - 20, 6, 2, "#ec7732");
  bar(1, -height - 18, 4, 1, "#b13128");
  for (let row = 0; row < 17; row++) {
    const span = Math.floor(1 + row * 0.37 + Math.max(0, row - 12) * 0.8);
    const level = -height - 16 + row;
    bar(-span, level, span * 2 + 1, 1, outline);
    bar(1 - span, level, span, 1, "#557491");
    bar(1, level, span - 1, 1, "#354769");
    if (row > 4) bar(1 - span, level, 2, 1, "#8aa9b6");
  }
  bar(-1, -height - 18, 3, 3, "#ffc769");
  brush.restore();
}

export function sprite(brush: SKRSContext2D, atlas: Image, prop: Prop) {
  if (prop.frame === "belfry") return belfry(brush, prop);
  if (homes.has(prop.frame)) return rooftop(brush, prop);
  const index = frames.indexOf(prop.frame);
  if (index < 0) throw Error(prop.frame);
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
// Sample on a continuous surface. Nearby blocks contribute to both the
// extent of paving and the mix of roofs, including across diagonal seams.
function neighborhood(
  blocks: Block[],
  grid: Grid,
  layout: Layout,
  px: number,
  py: number,
) {
  let nearest = blocks[0],
    distance = Infinity,
    weight = 0,
    built = 0;
  let alternate = nearest,
    second = Infinity;
  for (const block of blocks) {
    const dx = Math.abs(px - block.x),
      dy = Math.abs(py - block.y);
    const radius = Math.sqrt(dx * dx + dy * dy);
    const edge =
      grid === "square"
        ? Math.max(dx, dy) - 48
        : Math.max(dx, 0.5 * dx + (Math.sqrt(3) / 2) * dy) - hexWidth / 2;
    const metric = layout === "joined" ? radius - 52 : edge;
    if (metric < distance) {
      alternate = nearest;
      second = distance;
      nearest = block;
      distance = metric;
    } else if (metric < second) {
      alternate = block;
      second = metric;
    }
    const proximity = Math.max(0, 1 - radius / 107) ** 2;
    weight += proximity;
    built += density[block.kind] * proximity;
  }
  const joined = layout === "joined";
  const intensity = joined
    ? built / Math.max(0.36, weight)
    : density[nearest.kind];
  const reach = joined ? Math.min(16, Math.max(0, 34 - second) * 0.58) : -5;
  return {
    nearest,
    alternate,
    contrast: second - distance,
    intensity,
    margin: reach - distance,
  };
}

// Art-directed routes through the same addresses on both grids.
// Interpolate the bends so a street can cut diagonally across a block.
function streetMask(canvas: Canvas, grid: Grid) {
  const streets = createCanvas(canvas.width, canvas.height);
  const brush = streets.getContext("2d");
  brush.lineCap = "round";
  brush.lineJoin = "round";
  type Stop = [column: number, row: number, offsetX?: number, offsetY?: number];
  function route(width: number, addresses: Stop[]) {
    const points = addresses.map(([col, row, dx = 0, dy = 0]) => {
      const point = center(grid, tile(col, row));
      return { x: point.x + dx, y: point.y + dy };
    });
    brush.beginPath();
    brush.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const here = points[i],
        next = points[i + 1];
      brush.quadraticCurveTo(
        here.x,
        here.y,
        (here.x + next.x) / 2,
        (here.y + next.y) / 2,
      );
    }
    const last = points.at(-1)!;
    brush.lineTo(last.x, last.y);
    brush.lineWidth = width;
    brush.stroke();
  }
  route(7, [
    [10, 16],
    [11, 16, 0, 9],
    [13, 16, 0, -10],
    [15, 16, 0, 6],
    [16, 16, 29],
  ]);
  route(7, [
    [13, 16],
    [13, 17, -18],
    [13, 18],
  ]);
  // Secondary streets and paths to the fields.
  route(4, [
    [9, 16, -12],
    [9, 15, 5, 4],
    [11, 15, -6, -20],
    [12, 15],
    [13, 16],
    [14, 17, -16, -6],
    [15, 17],
  ]);
  route(4, [
    [9, 16, -12],
    [9, 17],
    [10, 17, 22, 27],
    [11, 17, 20, -5],
    [13, 18],
    [14, 17],
  ]);
  route(3.5, [
    [10, 16],
    [11, 17, 18, -8],
    [12, 16, 0, 20],
    [12, 15],
    [12, 14],
  ]);
  route(3.5, [
    [10, 18],
    [10, 17, 14, 20],
    [11, 16],
    [10, 15],
  ]);
  route(3.5, [
    [13, 15],
    [14, 16, 9, 0],
    [15, 17],
  ]);
  route(3.5, [
    [12, 15],
    [13, 15, 0, -12],
    [14, 15],
  ]);
  route(3.5, [
    [11, 18],
    [11, 17, 25, 0],
  ]);
  return brush.getImageData(0, 0, canvas.width, canvas.height).data;
}

function paving(
  canvas: Canvas,
  blocks: Block[],
  grid: Grid,
  layout: Layout,
  atlas: Image,
  street: Uint8ClampedArray,
) {
  const brush = canvas.getContext("2d");
  const ground = brush.getImageData(0, 0, canvas.width, canvas.height);
  const crops = createCanvas(96, 288);
  const fields = crops.getContext("2d");
  ["oats", "barley", "vegetables"].forEach((frame, i) =>
    sprite(fields, atlas, { x: 48, y: 48 + i * 96, size: 96, frame }),
  );
  const samples = fields.getImageData(0, 0, 96, 288).data;
  const sample = variation(44, 52);
  for (let py = 156; py < 710; py++)
    for (let px = 181; px < canvas.width; px++) {
      const index = (py * canvas.width + px) * 4;
      const { nearest, intensity, margin } = neighborhood(
        blocks,
        grid,
        layout,
        px,
        py,
      );
      const grain = sample(28) - 14;
      const wobble =
        4 * Math.sin(px * 0.097 + py * 0.11) +
        3 * Math.sin(py * 0.16 - px * 0.04);
      const fade = Math.max(
        0,
        Math.min(1, (margin + wobble + grain * 0.43 + 7) / 18),
      );
      const road = street[index + 3] / 255;
      const court =
        Math.hypot(px - keep.x, py - keep.y) < 49 + wobble ||
        (nearest.kind === "market" &&
          Math.hypot(px - nearest.x, py - nearest.y) < 26);
      const farm = nearest.kind === "farm";
      const crop = (nearest.at + Math.floor(py / 60)) % 3;
      const source = ((crop * 96 + 12 + (py % 72)) * 96 + 12 + (px % 72)) * 4;
      const stone = road > 0 || court;
      const shade =
        grain +
        (stone
          ? py % 4 === 0 || (px + Math.floor(py / 4) * 3) % 8 === 0
            ? -25
            : 10
          : wobble);
      const surface = stone ? [186, 144, 95] : [125, 98, 72];
      const opacity = stone
        ? Math.max(road, court ? 1 : 0)
        : fade * (farm ? 1 : Math.min(1, intensity * 1.25));
      for (let channel = 0; channel < 3; channel++) {
        const color =
          farm && !stone ? samples[source + channel] : surface[channel] + shade;
        ground.data[index + channel] +=
          (color - ground.data[index + channel]) * opacity;
      }
    }
  brush.putImageData(ground, 0, 0);
}
const scenery: Partial<Record<DistrictKind, string[]>> = {
  cottages: ["cottage", "farmhouse", "villa", "garden"],
  terraces: ["rowhouse", "townhouse", "villa", "townhouse"],
  tenements: ["tenement", "tenement", "rowhouse", "townhouse"],
  shops: ["shop", "merchant", "rowhouse", "townhouse"],
  market: ["shop", "marketStall", "merchant"],
  smithies: ["smithy", "workshop", "lumber", "rowhouse"],
  industry: ["furnace", "workshop", "workshop", "warehouse"],
};
function landmarks(blocks: Block[]) {
  const props: Prop[] = [];
  for (const block of blocks) {
    if (block.kind === "farm")
      props.push({
        x: block.x + 19,
        y: block.y - 9,
        frame: "farmhouse",
        size: 18,
      });
    for (const [slot, frame] of block.buildings.entries()) {
      props.push({
        x: block.x + (slot === 0 ? -22 : 19),
        y: block.y - 20,
        frame,
        size: frame === "well" ? 16 : 31,
      });
    }
    if (block.kind === "market") {
      for (const side of [-1, 1])
        for (const dy of [3, 15])
          props.push({
            x: block.x + side * 16,
            y: block.y + dy,
            frame: "marketStall",
            size: 15,
          });
    }
  }
  return props;
}

function infill(
  canvas: Canvas,
  blocks: Block[],
  grid: Grid,
  layout: Layout,
  street: Uint8ClampedArray,
) {
  const fixed = landmarks(blocks);
  const steeples = new Set([tile(11, 15), tile(12, 17), tile(9, 16)]);
  const props = fixed.slice();
  // One warped lattice across the whole town keeps the same scatter seed
  // when switching grids. Reserve the street and investment silhouettes.
  for (let row = 0; row < 51; row++)
    for (let col = 0; col < 71; col++) {
      const sample = variation(col, row);
      const px =
        195 + col * 12 + Math.sin(row * 0.48 + col * 0.12) * 9 + sample(6);
      const py =
        216 + row * 9 + Math.sin(col * 0.48 + row * 0.17) * 7 + sample(5);
      if (
        px >= canvas.width - 16 ||
        px < 203 ||
        Math.hypot(px - keep.x, py - keep.y) < 46
      )
        continue;
      const { nearest, alternate, contrast, intensity, margin } = neighborhood(
        blocks,
        grid,
        layout,
        px,
        py,
      );
      if (nearest.kind === "farm" || margin < sample(13) - 4) continue;
      const mixed =
        layout === "joined" && contrast < sample(45) && sample(2) === 1;
      const block = mixed && alternate.kind !== "farm" ? alternate : nearest;
      if (
        nearest.kind === "market" &&
        Math.hypot(px - nearest.x, py - nearest.y) < 29
      )
        continue;
      if (
        fixed.some(
          (prop) => Math.hypot(px - prop.x, py - prop.y) < prop.size * 0.55 + 3,
        )
      )
        continue;
      let blocked = false;
      for (let dy = -4; dy <= 7; dy += 2)
        for (let dx = -5; dx <= 5; dx += 2) {
          if (
            street[
              (Math.round(py + dy) * canvas.width + Math.round(px + dx)) * 4 + 3
            ]
          )
            blocked = true;
        }
      if (blocked) continue;
      const trees = sample(100) > intensity * 99;
      if (trees && sample(100) > 40) continue;
      const choices = scenery[block.kind]!;
      const frame = trees
        ? sample(2)
          ? "oakCrown"
          : "pineCrown"
        : choices[sample(choices.length)];
      const size = trees
        ? 21 + sample(14)
        : Math.round(12 + 5 * intensity + sample(6));
      if (
        !trees &&
        Math.hypot(px - nearest.x, py - nearest.y) < 23 &&
        steeples.delete(nearest.at)
      ) {
        props.push({ x: px, y: py, frame: "belfry", size: 23 });
      } else props.push({ x: px, y: py, frame, size, flip: sample(2) === 1 });
    }
  return props.sort((a, b) => a.y + a.size * 0.35 - (b.y + b.size * 0.35));
}

export function paintCity(
  canvas: Canvas,
  atlas: Image,
  districts: readonly District[],
  grid: Grid,
  layout: Layout,
) {
  const brush = canvas.getContext("2d");
  // Fill the vacant hero tile at the crossroads in every study.
  const city: District[] = [
    ...districts,
    { at: tile(13, 16), kind: "terraces", buildings: [] },
  ];
  const blocks = city.map((district) => ({
    ...district,
    ...center(grid, district.at),
  }));
  const streets = streetMask(canvas, grid);
  paving(canvas, blocks, grid, layout, atlas, streets);
  brush.imageSmoothingQuality = "high";
  for (const prop of infill(canvas, blocks, grid, layout, streets))
    sprite(brush, atlas, prop);
  sprite(brush, atlas, { ...keep, size: 96, frame: "fortress" });
}
function save(canvas: Canvas, name: string) {
  writeFileSync(
    "art/proofs/city-" + name + ".png",
    canvas.toBuffer("image/png"),
  );
}
export async function drawCityStudy(
  valley: Canvas,
  districts: readonly District[],
) {
  const atlas = await loadImage("src/render/study/northvale-painted.png");
  const comparison = createCanvas(valley.width, valley.height / 2);
  for (const grid of ["square", "hex"] as const) {
    for (const layout of ["separate", "joined"] as const) {
      const canvas = createCanvas(valley.width, valley.height);
      const brush = canvas.getContext("2d");
      brush.drawImage(valley, 0, 0);
      paintCity(canvas, atlas, districts, grid, layout);
      save(canvas, grid + "-" + layout);
      if (layout === "joined") {
        comparison
          .getContext("2d")
          .drawImage(
            canvas,
            grid === "square" ? 0 : canvas.width / 2,
            0,
            canvas.width / 2,
            canvas.height / 2,
          );
      }
      drawGrid(brush, grid);
      save(canvas, grid + "-" + layout + "-grid");
    }
  }
  save(comparison, "comparison");
}
