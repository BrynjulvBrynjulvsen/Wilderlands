// Offline view of the whole settled valley. Keep the town and its road
// endpoints in city-study coordinates so both scales share the same streets.
import { writeFileSync } from "node:fs";
import {
  createCanvas,
  loadImage,
  type Canvas,
  type Image,
  type SKRSContext2D,
} from "@napi-rs/canvas";
import {
  center,
  drawGrid,
  paintCity,
  sprite,
  type Grid,
  type Point,
  type Prop,
} from "./city-study";
import { tile, y, size } from "../src/core/grid";
import { cityShowcase } from "../src/core/city/showcase";
import { variation } from "../src/render/study/landscape";

const world = cityShowcase();
import { width, height, offset } from "../art/hex-walk/geometry";
function position(grid: Grid, at: number): Point {
  const local = center(grid, at);
  return { x: local.x + offset.x, y: local.y + offset.y };
}
function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function mix(first: number, last: number, t: number) {
  return first + (last - first) * t;
}

function grass(brush: SKRSContext2D, atlas: Image) {
  for (let top = 48; top < height; top += 96)
    for (let left = 48; left < width; left += 96) {
      sprite(brush, atlas, {
        x: left,
        y: top,
        size: 96,
        frame: "grass" + variation(left, top)(4),
      });
    }
}

// Smooth the stagger but retain the wider bends of two-cell reaches.
function river(brush: SKRSContext2D, grid: Grid) {
  const sections = [];
  for (let row = 0; row < size; row++) {
    const cells = world.ground.flatMap((ground, at) =>
      ground === "River" && y(at) === row ? [position(grid, at)] : [],
    );
    if (!cells.length) continue;
    sections.push({
      x: (cells[0].x + cells.at(-1)!.x) / 2,
      y: cells[0].y,
      radius: cells.length > 1 ? 71 : 33,
    });
  }
  const water = brush.getImageData(0, 0, width, height);
  const sample = variation(71, 51);
  const banks: { left: number; right: number }[] = [];
  const ford = position(grid, tile(10, 23)).y;
  for (let py = 0; py < height; py++) {
    let total = 0,
      axis = 0,
      radius = 0;
    for (const section of sections) {
      const weight = Math.exp(-(((section.y - py) / 77) ** 2));
      total += weight;
      axis += weight * section.x;
      radius += weight * section.radius;
    }
    const ripple =
      5 * Math.sin(py * 0.038) + 2 * Math.sin(py * 0.093) + Math.sin(py * 0.22);
    const middle = axis / total + ripple;
    const half =
      radius / total + 4 * Math.cos(py * 0.065) + 2 * Math.sin(py * 0.177);
    banks.push({ left: middle - half, right: middle + half });
    for (
      let px = Math.floor(middle - half - 14);
      px < middle + half + 14;
      px++
    ) {
      const depth = half - Math.abs(px - middle) + sample(4) - 2;
      if (depth < -10) continue;
      const index = (py * width + px) * 4;
      const wave = variation(Math.floor(px / 8), py)(100);
      const shallows = Math.max(0, 1 - Math.abs(py - ford) / 24);
      const shallow = Math.max(shallows, 1 - depth / 28);
      let color = [28 + shallow * 16, 83 + shallow * 47, 113 + shallow * 21];
      if (depth < 0) color = [187, 158, 92];
      else if (depth < 2) color = [147, 199, 161];
      else if (shallows > 0.5 && sample(10) < 4) color = [155, 149, 107];
      else if (wave > 97) color = [68, 149, 161];
      const alpha = Math.min(1, 1 + depth / 10);
      const grain = depth < 3 ? sample(40) - 20 : wave * 0.06;
      for (let c = 0; c < 3; c++)
        water.data[index + c] = mix(
          water.data[index + c],
          color[c] + grain,
          alpha,
        );
    }
  }
  brush.putImageData(water, 0, 0);
  return banks;
}

type Stop = [col: number, row: number, dx?: number, dy?: number];
function bridge(
  brush: SKRSContext2D,
  bank: { left: number; right: number },
  row: number,
) {
  const start = Math.floor(bank.left) - 10;
  const span = Math.ceil(bank.right) - start + 10;
  brush.fillStyle = "#14203693";
  brush.fillRect(start + 3, row - 6, span, 20);
  brush.fillStyle = "#57362a";
  brush.fillRect(start, row - 8, span, 16);
  const sample = variation(start, row);
  for (let left = start; left < start + span; left += 4) {
    brush.fillStyle = ["#bc8048", "#cf9550", "#d7a763"][sample(3)];
    brush.fillRect(left, row - 5, 3, 11);
  }
  for (const top of [row - 8, row + 5]) {
    brush.fillStyle = "#efc37b";
    brush.fillRect(start, top, span, 2);
    for (let left = start; left < start + span; left += 14) {
      brush.fillStyle = "#482e29";
      brush.fillRect(left, top - 4, 5, 8);
      brush.fillStyle = "#e3bc89";
      brush.fillRect(left, top - 4, 4, 3);
    }
  }
}
function roads(brush: SKRSContext2D, grid: Grid) {
  const buffer = createCanvas(width, height);
  const lane = buffer.getContext("2d");
  function route(stops: Stop[], breadth: number) {
    const points = stops.map(([col, row, dx = 0, dy = 0]) => {
      const p = position(grid, tile(col, row));
      return { x: p.x + dx, y: p.y + dy };
    });
    lane.beginPath();
    lane.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const here = points[i],
        next = points[i + 1];
      lane.quadraticCurveTo(
        here.x,
        here.y,
        (here.x + next.x) / 2,
        (here.y + next.y) / 2,
      );
    }
    const end = points.at(-1)!;
    lane.lineTo(end.x, end.y);
    lane.lineCap = "round";
    for (const [extra, color] of [
      [6, "#83633467"],
      [2, "#8d623e"],
      [0, "#c7965a"],
      [-3, "#deb473"],
    ] as const) {
      lane.lineWidth = breadth + extra;
      lane.strokeStyle = color;
      lane.stroke();
    }
  }
  route(
    [
      [16, 16, 29],
      [17, 16, 8, -15],
      [18, 16, -6, 21],
      [19, 16, 14, 14],
      [20, 16, -8, -21],
      [21, 16],
    ],
    8,
  );
  route(
    [
      [13, 18],
      [13, 19, 18],
      [15, 20, 0, 23],
      [16, 20, 0, 16],
      [17, 20, 8, -16],
      [19, 20],
    ],
    6,
  );
  route(
    [
      [12, 14],
      [11, 13],
      [10, 13],
      [9, 13],
      [8, 13],
      [7, 13],
      [6, 13],
      [5, 14],
      [3, 15],
      [1, 14],
    ],
    7,
  );
  route(
    [
      [6, 13],
      [5, 12],
      [5, 10],
      [4, 9],
      [5, 7],
    ],
    4,
  );
  const tracks = lane.getImageData(0, 0, width, height);
  const dust = variation(22, 42);
  for (let index = 0; index < tracks.data.length; index += 4) {
    if (!tracks.data[index + 3]) continue;
    const grain = dust(48) - 24;
    for (let channel = 0; channel < 3; channel++)
      tracks.data[index + channel] += grain;
  }
  lane.putImageData(tracks, 0, 0);
  brush.drawImage(buffer, 0, 0);
  return tracks.data;
}
function landscape(brush: SKRSContext2D, atlas: Image, grid: Grid) {
  grass(brush, atlas);
  const details: Prop[] = [];
  const woods: Point[] = [];
  const sites = world.sites.map((site) => ({
    ...position(grid, site.at),
    frame: site.kind,
    size: site.kind === "node" ? 96 : 78,
  }));
  const town = world.city.districts.map((block) => position(grid, block.at));
  const stone: Point[] = [];
  for (const [at, kind] of world.terrain.entries()) {
    const p = position(grid, at);
    if (kind === "Forest") woods.push(p);
    if (kind === "Ridge" || kind === "Peak") {
      stone.push(p);
      const sample = variation(at, 6);
      const roadCut = y(at) === 16;
      details.push({
        ...p,
        x: p.x + sample(13) - 6,
        y: p.y - (roadCut ? 27 : 0),
        size: kind === "Peak" ? 96 : roadCut ? 64 : 88,
        frame: kind === "Peak" ? "summit" : "outcrop",
        flip: sample(2) === 0,
      });
    }
  }
  for (const p of [...woods, ...stone]) {
    const rocky = stone.includes(p);
    sprite(brush, atlas, { ...p, size: 157, frame: rocky ? "scree" : "duff" });
  }
  const banks = river(brush, grid);
  const paths = roads(brush, grid);
  const crossing = Math.round(position(grid, tile(8, 13)).y);
  bridge(brush, banks[crossing], crossing);
  function open(p: Point, radius: number) {
    const bank = banks[p.y];
    if (!bank || p.x < 0 || p.x >= width) return false;
    if (p.x > bank.left - radius && p.x < bank.right + radius) return false;
    if (sites.some((site) => distance(p, site) < radius + site.size * 0.36))
      return false;
    if (town.some((block) => distance(p, block) < radius + 46)) return false;
    for (let dy = -radius; dy <= radius; dy += 3)
      for (let dx = -radius; dx <= radius; dx += 3)
        if (paths[4 * ((p.y + dy) * width + p.x + dx) + 3] > 64) return false;
    return true;
  }
  for (const p of stone) {
    const sample = variation(p.x, p.y);
    for (let n = 0; n < 14; n++) {
      const angle = n * 2.4,
        span = 36 + sample(34);
      const rock = {
        x: Math.round(p.x + span * Math.cos(angle)),
        y: Math.round(p.y + span * Math.sin(angle)),
      };
      if (open(rock, 13) && stone.every((other) => distance(rock, other) > 32))
        details.push({
          ...rock,
          size: 30 + sample(24),
          frame: "outcrop",
          flip: sample(2) === 0,
        });
    }
  }
  // Join crowns across tile boundaries. The same candidate locations survive
  // on either lattice when the woods, clearings and roads still allow them.
  for (let row = 0; row < height; row += 13)
    for (let col = 0; col < width; col += 16) {
      const sample = variation(col, row);
      const p = { x: col + sample(14), y: row + sample(11) };
      let cover = 0;
      for (const tree of woods) {
        const dx = p.x - tree.x,
          dy = p.y - tree.y;
        cover += Math.max(0, 1 - (dx * dx + dy * dy) / 8100);
      }
      if (cover < 0.15 + sample(64) / 100 || !open(p, 14)) continue;
      if (stone.some((peak) => distance(p, peak) < 40)) continue;
      const pine =
        58 +
        22 * Math.sin(p.x * 0.025 + p.y * 0.012) +
        19 * Math.cos(p.y * 0.027 - p.x * 0.007);
      details.push({
        ...p,
        size: 32 + sample(20),
        frame: sample(100) < pine ? "pineCrown" : "oakCrown",
        flip: sample(2) === 1,
      });
    }
  details.push(...sites);
  details.sort((a, b) => a.y + 0.36 * a.size - (b.y + 0.36 * b.size));
  brush.imageSmoothingEnabled = false;
  for (const prop of details) sprite(brush, atlas, prop);
}

function save(canvas: Canvas, name: string) {
  writeFileSync(
    "art/proofs/valley-" + name + ".png",
    canvas.toBuffer("image/png"),
  );
}
export async function drawValleyStudy() {
  const atlas = await loadImage("src/render/study/northvale-painted.png");
  for (const grid of ["square", "hex"] as const) {
    const canvas = createCanvas(width, height);
    const brush = canvas.getContext("2d");
    landscape(brush, atlas, grid);
    const town = createCanvas(1152, 864);
    const local = town.getContext("2d");
    local.drawImage(canvas, -offset.x, -offset.y);
    paintCity(town, atlas, world.city.districts, grid, "joined");
    brush.drawImage(town, offset.x, offset.y);
    save(canvas, grid);
    const overview = createCanvas(width / 2, height / 2);
    overview.getContext("2d").drawImage(canvas, 0, 0, width / 2, height / 2);
    save(overview, grid + "-1x");
    brush.translate(offset.x, offset.y);
    drawGrid(brush, grid);
    save(canvas, grid + "-grid");
  }
}
