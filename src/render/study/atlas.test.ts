import { mkdir, writeFile } from "node:fs/promises";
import { createCanvas, loadImage, Image, type Canvas } from "@napi-rs/canvas";
import { Application, BrowserAdapter, DOMAdapter, Ticker } from "pixi.js";
import { test, expect, vi, beforeAll, afterAll } from "vitest";
import { snapshot, reveal, tile, valley, x, y } from "../../core/valley";
import {
  farmMarket,
  riverMarket,
  previewDistrict,
  previewRoad,
  previewConstruction,
} from "../../core/city/placement";
import { cityShowcase } from "../../core/city/showcase";
import { planNeighborhoods } from "./city/neighborhoods";
import { planMarkets, districtSizes } from "./city/structures";
import type { Building } from "../../core/city/buildings";
import { planFarms } from "./city/farms";
import { planWoodlandBuildings } from "./city/woodland";
import { previewRoute, resolve, type Command } from "../../core/movement";
import { createSceneLayers } from "../scene";
import { previewWard } from "../../core/wardstone";
import {
  groundContact,
  planForeground,
  type Detail,
  planGroundPatches,
  planHighlands,
} from "./landscape";
import { shore } from "./frames";
import type { Terrain } from "../../core/valley";
import { createAtlas, bankShape, type ArtMode } from "./atlas";
import { planForest } from "./forest";
import { tilePixels } from "../camera";

// Use real Pixi draw calls with an offscreen surface and manually stepped frames.
const originalAdapter = DOMAdapter.get();
const autoStart = Ticker.system.autoStart;
beforeAll(() => {
  Ticker.system.autoStart = false;
  vi.stubGlobal("removeEventListener", () => {});
  vi.stubGlobal("OffscreenCanvas", createCanvas(1, 1).constructor);
  DOMAdapter.set({
    ...BrowserAdapter,
    createCanvas: (width = 1, height = 1) =>
      createCanvas(width, height) as unknown as HTMLCanvasElement,
  });
});
afterAll(() => {
  DOMAdapter.set(originalAdapter);
  Ticker.system.autoStart = autoStart;
  vi.unstubAllGlobals();
});

const game = valley();
const mine = tile(21, 16);
const region = { left: 7, top: 9, width: 19, height: 13 };

function reviewViews() {
  // Reveal the landmarks for comparison without adding a reveal option to the game.
  let visited = game;
  for (const site of game.sites) {
    visited = reveal({
      ...visited,
      stack: { ...visited.stack, at: site.at },
    }).state;
  }
  const home = snapshot({ ...visited, stack: game.stack });
  const allTiles = new Set(game.terrain.keys());
  const overview = { ...home, terrain: game.terrain, visible: allTiles };
  return { home, overview };
}

function colorCount(canvas: Canvas, at: number, pixelsPerTile: number) {
  const left = (x(at) - region.left) * pixelsPerTile;
  const top = (y(at) - region.top) * pixelsPerTile;
  const { data } = canvas
    .getContext("2d")
    .getImageData(left, top, pixelsPerTile, pixelsPerTile);
  return new Set(new Uint32Array(data.buffer, data.byteOffset, data.length / 4))
    .size;
}

async function saveProof(canvas: Canvas, name: string) {
  if (!process.env.ART_PROOF) return;
  await mkdir("art/proofs", { recursive: true });
  await writeFile("art/proofs/" + name + ".png", canvas.toBuffer("image/png"));
}

async function readAtlas(mode: ArtMode = "study") {
  const file = mode === "painted" ? "northvale-painted.png" : "northvale.png";
  const image: Image = await loadImage("src/render/study/" + file);
  return createAtlas(image as unknown as HTMLImageElement, mode);
}

test("unobserved river neighbors do not draw banks", async () => {
  const atlas = await readAtlas();
  try {
    const at = tile(8, 16);
    const terrain = Array<null | "River" | "Meadow">(game.terrain.length).fill(
      null,
    );
    terrain[at] = "River";
    const view = { ...snapshot(game), terrain };
    const unknown = atlas.terrain(view, at);
    terrain[at + 1] = "River";
    expect(atlas.terrain(view, at)).toBe(unknown);
    terrain[at + 1] = "Meadow";
    expect(atlas.terrain(view, at)).not.toBe(unknown);
  } finally {
    atlas.destroy();
  }
});

test.each([
  { zoom: 1, dpr: 1 },
  { zoom: 1.25, dpr: 1 },
  { zoom: 2, dpr: 1 },
  { zoom: 1, dpr: 2 },
])("Pixi draws the study at zoom $zoom and DPR $dpr", async ({ zoom, dpr }) => {
  const { home, overview } = reviewViews();
  const route = previewRoute(overview, mine);
  const scene = { view: overview, selected: true, hover: null, route };
  const app = new Application();
  const cell = tilePixels * zoom;
  await app.init({
    width: region.width * cell,
    height: region.height * cell,
    resolution: dpr,
    autoStart: false,
    preference: "canvas",
    manageImports: false,
    eventMode: "none",
  });
  const layers = createSceneLayers(app, scene, await readAtlas());
  try {
    layers.world.position.set(-region.left * cell, -region.top * cell);
    layers.world.scale.set(zoom);
    layers.update(scene, false);
    const canvas = app.canvas as unknown as Canvas;
    const pixelsPerTile = cell * dpr;
    expect(canvas.width).toBe(region.width * pixelsPerTile);
    // A missing sprite leaves only the handful of colors in the grass palette.
    for (const location of [
      game.stack.at,
      game.fortress,
      ...game.sites.map((site) => site.at),
    ]) {
      expect(colorCount(canvas, location, pixelsPerTile)).toBeGreaterThan(100);
    }
    await saveProof(canvas, "map-" + zoom + "x-" + dpr + "dpr");
    layers.update({ ...scene, view: home, route: null }, false);
    expect(home.visible.has(mine)).toBe(false);
    expect(colorCount(canvas, mine, pixelsPerTile)).toBeGreaterThan(100);
    if (dpr === 1 && zoom === 1) await saveProof(canvas, "memory");
    layers.update({ ...scene, view: snapshot(game), route: null }, false);
    expect(colorCount(canvas, mine, pixelsPerTile)).toBeLessThan(5);
    if (dpr === 1 && zoom === 1) await saveProof(canvas, "fog");
  } finally {
    app.destroy(false, { children: true });
    layers.destroyTextures();
  }
});

const forestFixture = [
  "..........",
  ".FFF..FFF.",
  ".F.F..F.F.",
  ".FFF..FF..",
  "......F.F.",
  "..FFFF..F.",
  ".FFFF..FF.",
  "..........",
];

const terrainFixture = [
  "..........",
  ".~~~..PPF.",
  ".~.~...PF.",
  ".~~~..RRF.",
  "....~.R...",
  ".~~.~..P..",
  "..~~~.PRR.",
  "..........",
];
const mixedFixture = [
  "..........",
  ".FFPP.F~R.",
  ".FFPR.F~P.",
  ".RRFF.F~R.",
  ".PPFF.R~F.",
  "......P~F.",
  ".FFRR.R~F.",
  "..........",
];

const terrainKey: Record<string, Terrain> = {
  ".": "Meadow",
  F: "Forest",
  R: "Ridge",
  P: "Peak",
  "~": "River",
};

function fixtureView(layout = forestFixture) {
  const terrain = game.terrain.map((): Terrain => "Meadow");
  layout.forEach((row, rowIndex) => {
    for (const [column, ground] of [...row].entries()) {
      terrain[tile(column, rowIndex)] = terrainKey[ground];
    }
  });
  return { ...snapshot(game), terrain, visible: new Set(terrain.keys()) };
}

test("only a fully known eight-neighbor ring forms a glade and its center stays open", () => {
  const view = fixtureView();
  const { crowns, glades } = planForest(view);
  expect([...glades]).toEqual([tile(2, 2)]);
  const center = tilePixels * 2.5;
  for (const { centerX, centerY, diameter } of crowns) {
    const distance = Math.max(
      Math.abs(centerX - center),
      Math.abs(centerY - center),
    );
    expect(distance - diameter / 2).toBeGreaterThanOrEqual(6);
  }
  const terrain: ((typeof view.terrain)[number] | null)[] = [...view.terrain];
  terrain[tile(1, 1)] = null;
  const partial = planForest({ ...view, terrain });
  expect(partial.glades.size).toBe(0);
  for (const crown of partial.crowns) {
    const fogCenter = tilePixels * 1.5;
    const distance = Math.max(
      Math.abs(crown.centerX - fogCenter),
      Math.abs(crown.centerY - fogCenter),
    );
    expect(distance - crown.diameter / 2).toBeGreaterThanOrEqual(
      tilePixels / 2,
    );
  }
  expect(planForest(view)).toEqual({ crowns, glades });
});

test("mixed corners and opposite riverbanks respect fog and meadows", () => {
  const view = fixtureView(mixedFixture);
  const patches = planGroundPatches(view);
  function materialAt(column: number, row: number) {
    return patches.find(
      (patch) =>
        patch.centerX === column * tilePixels &&
        patch.centerY === row * tilePixels,
    )?.frame;
  }
  expect(materialAt(3, 1.5)).toBe("woodedSlope");
  expect(materialAt(3, 3)).toBe("woodedSlope");
  expect(materialAt(7, 1.5)).toBe("duff");
  expect(materialAt(8, 1.5)).toBe("scree");
  expect(materialAt(7.5, 1.5)).toBeUndefined();
  expect(materialAt(3, 5)).toBeUndefined();
  const terrain: (Terrain | null)[] = [...view.terrain];
  terrain[tile(3, 1)] = null;
  const partial = planGroundPatches({ ...view, terrain });
  expect(
    partial.some(
      (patch) =>
        Math.abs(patch.centerX - 3.5 * tilePixels) < tilePixels &&
        Math.abs(patch.centerY - 1.5 * tilePixels) < tilePixels,
    ),
  ).toBe(false);
});

test("banks connect around an island and stop at unknown ground", () => {
  const view = fixtureView(terrainFixture);
  const at = tile(1, 1);
  expect(bankShape(view, at, { dx: -1, dy: -1 })).toBe(shore.bend);
  expect(bankShape(view, at, { dx: 1, dy: 1 })).toBe(shore.cove);
  expect(bankShape(view, at, { dx: -1, dy: 1 })).toBe(shore.vertical);
  const terrain: (Terrain | null)[] = [...view.terrain];
  terrain[tile(2, 2)] = null;
  expect(bankShape({ ...view, terrain }, at, { dx: 1, dy: 1 })).toBe(
    shore.open,
  );
});

test("peaks keep their snowcaps and diagonal foothills avoid fog", () => {
  const view = fixtureView(terrainFixture);
  const rocks = planHighlands(view);
  expect(rocks.filter((rock) => rock.frame === "summit")).toHaveLength(5);
  const sharedCorner = (rock: (typeof rocks)[number]) =>
    rock.centerX === tilePixels * 7 && rock.centerY === tilePixels * 5;
  expect(rocks.filter(sharedCorner)).toHaveLength(1);
  const terrain: (Terrain | null)[] = [...view.terrain];
  terrain[tile(7, 4)] = null;
  expect(planHighlands({ ...view, terrain }).some(sharedCorner)).toBe(false);
});

test.each([
  { name: "glades", layout: forestFixture, resolution: 1 },
  { name: "glades-2x", layout: forestFixture, resolution: 2 },
  { name: "mixed", layout: mixedFixture, resolution: 1 },
  { name: "mixed-2x", layout: mixedFixture, resolution: 2 },
  { name: "terrain", layout: terrainFixture, resolution: 1 },
  { name: "terrain-2x", layout: terrainFixture, resolution: 2 },
])(
  "compare isolated and connected terrain for $name",
  async ({ name, layout, resolution }) => {
    const view = fixtureView(layout);
    const scene = { view, route: null, hover: null, selected: false };
    const width = layout[0].length * tilePixels;
    const height = layout.length * tilePixels;
    const gap = 8;
    const comparison = createCanvas(
      (2 * width + gap) * resolution,
      height * resolution,
    );
    const context = comparison.getContext("2d");
    context.fillStyle = "#14252a";
    context.fillRect(0, 0, comparison.width, comparison.height);
    for (const mode of ["study", "forest"] as const) {
      const app = new Application();
      await app.init({
        width,
        height,
        resolution,
        autoStart: false,
        preference: "canvas",
        manageImports: false,
        eventMode: "none",
      });
      const layers = createSceneLayers(app, scene, await readAtlas(mode));
      try {
        layers.update(scene, false);
        const canvas = app.canvas as unknown as Canvas;
        context.drawImage(
          canvas,
          mode === "study" ? 0 : (width + gap) * resolution,
          0,
        );
        function pixel(column: number, row: number) {
          const scale = tilePixels * resolution;
          return canvas
            .getContext("2d")
            .getImageData(column * scale, row * scale, 1, 1).data;
        }
        if (layout === mixedFixture) {
          const water = pixel(7.5, 2.5);
          expect(water[2]).toBeGreaterThan(water[1]);
          const pass = pixel(3, 5.5);
          expect(pass[1]).toBeGreaterThan(pass[0]);
        } else {
          const meadow = pixel(2.5, 2.5);
          expect(meadow[1]).toBeGreaterThan(meadow[2]);
        }
      } finally {
        app.destroy(false, { children: true });
        layers.destroyTextures();
      }
    }
    await saveProof(comparison, name);
  },
);

test("a reported node replaces only the central ridge painting and leaves terrain placement intact", () => {
  const { overview } = reviewViews();
  const terrain = [...overview.terrain];
  terrain[mine] = "Forest";
  terrain[mine + 1] = "Ridge";
  const withoutReports = { ...overview, terrain, reports: [] };
  const withReports = { ...overview, terrain };
  expect(withReports.reports.some((site) => site.at === mine)).toBe(true);
  expect(planForest(withReports)).toEqual(planForest(withoutReports));
  const rocks = planHighlands(withReports);
  const node = overview.reports.find((report) => report.kind === "node")!;
  const mineralRidges = rocks.filter((rock) => rock.frame === "node");
  expect(mineralRidges).toHaveLength(1);
  expect(mineralRidges[0]).toMatchObject({
    centerX: (x(node.at) + 0.5) * tilePixels,
    centerY: (y(node.at) + 0.5) * tilePixels,
  });
  const ordinary = rocks.map((rock) =>
    rock.frame === "node" ? { ...rock, frame: "outcrop" } : rock,
  );
  expect(ordinary).toEqual(planHighlands(withoutReports));
  expect(planGroundPatches(withReports)).toEqual(
    planGroundPatches(withoutReports),
  );
});

test("connected woods keep the route, ranger and fog legible", async () => {
  const { home, overview } = reviewViews();
  const scene = {
    view: overview,
    route: previewRoute(overview, tile(21, 16)),
    hover: null,
    selected: true,
  };
  const app = new Application();
  await app.init({
    width: region.width * tilePixels,
    height: region.height * tilePixels,
    autoStart: false,
    preference: "canvas",
    manageImports: false,
    eventMode: "none",
  });
  const layers = createSceneLayers(app, scene, await readAtlas("painted"));
  try {
    layers.world.position.set(
      -region.left * tilePixels,
      -region.top * tilePixels,
    );
    const canvas = app.canvas as unknown as Canvas;
    layers.update(scene, false);
    expect(colorCount(canvas, game.stack.at, tilePixels)).toBeGreaterThan(100);
    await saveProof(canvas, "forest-map");
    layers.update({ ...scene, route: null }, false);
    await saveProof(canvas, "sites");
    layers.update(
      { ...scene, view: { ...overview, reports: [] }, route: null },
      false,
    );
    await saveProof(canvas, "sites-terrain");
    layers.update({ ...scene, view: home, route: null }, false);
    await saveProof(canvas, "forest-memory");
    layers.update({ ...scene, view: snapshot(game), route: null }, false);
    expect(colorCount(canvas, mine, tilePixels)).toBeLessThan(5);
    await saveProof(canvas, "forest-start");
  } finally {
    app.destroy(false, { children: true });
    layers.destroyTextures();
  }
});

test("Ironfall foreground and doorway at double density", async () => {
  const { overview } = reviewViews();
  const scene = { view: overview, route: null, selected: false, hover: null };
  const app = new Application();
  const width = tilePixels * 3;
  await app.init({
    width,
    height: width,
    resolution: 2,
    autoStart: false,
    preference: "canvas",
    manageImports: false,
    eventMode: "none",
  });
  const layers = createSceneLayers(app, scene, await readAtlas("painted"));
  try {
    const left = (x(mine) - 1) * tilePixels;
    const top = (y(mine) - 1) * tilePixels;
    layers.world.position.set(-left, -top);
    layers.update(scene, false);
    const canvas = app.canvas as unknown as Canvas;
    await saveProof(canvas, "ironfall");
    const context = canvas.getContext("2d");
    function entrancePixels() {
      return context.getImageData(132, 138, 24, 38).data;
    }
    function leavesAtFoundation() {
      const pixels = context.getImageData(106, 174, 18, 6).data;
      let leaves = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index + 1] > pixels[index] + 15) leaves++;
      }
      return leaves;
    }
    const entrance = entrancePixels();
    const leaves = leavesAtFoundation();
    // Compare with the same building on open ground.
    const terrain = overview.terrain.map(() => "Meadow" as const);
    layers.update({ ...scene, view: { ...overview, terrain } }, false);
    // A few antialiased pixels pick up the ground color through the sprite.
    const openEntrance = entrancePixels();
    expect(
      entrance.every(
        (value, index) => Math.abs(value - openEntrance[index]) <= 5,
      ),
    ).toBe(true);
    expect(leaves).toBeGreaterThan(leavesAtFoundation() + 10);
  } finally {
    app.destroy(false, { children: true });
    layers.destroyTextures();
  }
});

test.each([1, 2])(
  "fog fades only over scouted ground and clears on reveal at DPR %i",
  async (resolution) => {
    const { overview } = reviewViews();
    const terrain: (Terrain | null)[] = overview.terrain.map(() => "Meadow");
    const visible = new Set(terrain.keys());
    // Three columns of unknown, remembered and visible meadow.
    for (let row = 0; row < 3; row++) {
      terrain[tile(0, row)] = null;
      visible.delete(tile(0, row));
      visible.delete(tile(1, row));
    }
    const view = { ...overview, terrain, visible, reports: [] };
    const scene = { view, selected: false, hover: null, route: null };
    const app = new Application();
    await app.init({
      width: 3 * tilePixels,
      height: 3 * tilePixels,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const layers = createSceneLayers(app, scene, await readAtlas("painted"));
    try {
      const canvas = app.canvas as unknown as Canvas;
      function averageGreen(column: number, width: number) {
        const pixels = canvas
          .getContext("2d")
          .getImageData(
            column * resolution,
            tilePixels * resolution,
            width * resolution,
            tilePixels * resolution,
          ).data;
        let green = 0;
        for (let index = 1; index < pixels.length; index += 4)
          green += pixels[index];
        return green / (pixels.length / 4);
      }
      layers.update(scene, false);
      const unknown = averageGreen(0, 48);
      const fringe = averageGreen(54, 6);
      const memory = averageGreen(70, 6);
      const sightEdge = averageGreen(102, 6);
      const visibleCenter = averageGreen(118, 6);
      expect(unknown).toBeCloseTo(42, 1);
      expect(fringe).toBeGreaterThan(unknown);
      expect(memory).toBeGreaterThan(fringe);
      expect(sightEdge).toBeGreaterThan(memory);
      expect(visibleCenter).toBeGreaterThan(sightEdge);
      layers.update(
        {
          ...scene,
          view: {
            ...view,
            terrain: overview.terrain.map(() => "Meadow" as const),
            visible: overview.visible,
          },
        },
        false,
      );
      expect(averageGreen(0, 48)).toBeGreaterThan(130);
      expect(averageGreen(54, 6)).toBeGreaterThan(130);
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

test.each([
  { resolution: 1, mode: "forest" },
  { resolution: 2, mode: "forest" },
  { resolution: 1, mode: "painted" },
  { resolution: 2, mode: "painted" },
] as const)(
  "Northvale $mode reference at DPR $resolution",
  async ({ resolution, mode }) => {
    const layout = [
      ".~~..FFP.",
      ".~..FFPR.",
      ".~...FRF.",
      "...F..FF.",
      ".~.FF..F.",
      ".~..RRFF.",
      ".~~..R...",
    ];
    const ground = fixtureView(layout);
    const terrain: (Terrain | null)[] = [...ground.terrain];
    for (const at of [tile(0, 0), tile(0, 1), tile(0, 2), tile(1, 0)]) {
      terrain[at] = null;
      ground.visible.delete(at);
    }
    const locations = {
      mine: tile(6, 3),
      lair: tile(6, 5),
      observatory: tile(3, 1),
    };
    const reports = reviewViews()
      .overview.reports.filter((report) => report.kind !== "node")
      .map((report) => ({
        ...report,
        at: locations[report.kind],
      }));
    const view = {
      ...ground,
      terrain,
      stack: { ...ground.stack, at: tile(4, 3) },
      fortress: tile(2, 4),
      reports,
    };
    const scene = { view, selected: false, hover: null, route: null };
    const app = new Application();
    const width = 7 * tilePixels;
    const height = 6 * tilePixels;
    await app.init({
      width,
      height,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const layers = createSceneLayers(app, scene, await readAtlas(mode));
    try {
      layers.world.position.set(-tilePixels / 2, -tilePixels / 2);
      layers.update(scene, false);
      const canvas = app.canvas as unknown as Canvas;
      expect(canvas.width).toBe(width * resolution);
      expect(canvas.height).toBe(height * resolution);
      expect(reports).toHaveLength(3);
      if (process.env.ART_REFERENCE) {
        const { writeReference } =
          await import("../../../scripts/art-reference");
        await writeReference(
          canvas,
          resolution,
          mode === "painted" ? "painted" : "original",
        );
      }
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

test("reported sites stay under Vaelith from arrival through the next walk", async () => {
  const { overview } = reviewViews();
  const scene = { view: overview, route: null, selected: false, hover: null };
  const app = new Application();
  const frameWidth = tilePixels * 2;
  const frameHeight = tilePixels;
  await app.init({
    width: frameWidth,
    height: frameHeight,
    resolution: 2,
    autoStart: false,
    preference: "canvas",
    manageImports: false,
    eventMode: "none",
  });
  const layers = createSceneLayers(app, scene, await readAtlas("painted"));
  try {
    const canvas = app.canvas as unknown as Canvas;
    const strip = createCanvas(
      canvas.width * 4,
      canvas.height * overview.reports.length,
    );
    const context = strip.getContext("2d");
    function sitePixels() {
      const side = canvas.height;
      return canvas
        .getContext("2d")
        .getImageData(canvas.width - side, 0, side, side).data;
    }
    for (const [row, report] of overview.reports.entries()) {
      const site = report.at;
      const west = site - 1;
      layers.world.position.set(-x(west) * tilePixels, -y(site) * tilePixels);
      layers.update(
        {
          ...scene,
          view: { ...overview, stack: { ...overview.stack, at: west } },
        },
        false,
      );
      const unoccupied = sitePixels();
      function capture(column: number) {
        context.drawImage(canvas, column * canvas.width, row * canvas.height);
      }
      capture(0);
      layers.drawWalkFrame(west, site, 0.5);
      const halfway = sitePixels();
      layers.drawWalkFrame(west, site, 1);
      const arrival = sitePixels();
      layers.update(
        {
          ...scene,
          view: { ...overview, stack: { ...overview.stack, at: site } },
        },
        false,
      );
      capture(1);
      expect(
        sitePixels().every((value, index) => value === arrival[index]),
        report.name + " on arrival",
      ).toBe(true);
      layers.drawWalkFrame(site, west, 0.5);
      capture(2);
      expect(
        sitePixels().every((value, index) => value === halfway[index]),
        report.name + " halfway back",
      ).toBe(true);
      // Vaelith has cleared the site, but the multi-step walk is still playing.
      layers.drawWalkFrame(west, west - 1, 0.25);
      capture(3);
      expect(
        sitePixels().every((value, index) => value === unoccupied[index]),
        report.name + " during departure",
      ).toBe(true);
    }
    await saveProof(strip, "site-movement");
  } finally {
    app.destroy(false, { children: true });
    layers.destroyTextures();
  }
});

test.each([1, 2])(
  "Amberheart and wardstone share a tile at density %i",
  async (resolution) => {
    const { overview } = reviewViews();
    const node = overview.reports.find((report) => report.kind === "node")!;
    const app = new Application();
    await app.init({
      width: 3 * tilePixels,
      height: 3 * tilePixels,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const scene = { view: overview, route: null, selected: false, hover: null };
    const layers = createSceneLayers(app, scene, await readAtlas("painted"));
    try {
      layers.world.position.set(
        (1 - x(node.at)) * tilePixels,
        (1 - y(node.at)) * tilePixels,
      );
      const canvas = app.canvas as unknown as Canvas;
      const strip = createCanvas(canvas.width * 5, canvas.height);
      const side = tilePixels * resolution;
      function render(column: number, view: typeof overview) {
        layers.update({ ...scene, view }, false);
        strip.getContext("2d").drawImage(canvas, column * canvas.width, 0);
        return canvas.getContext("2d").getImageData(side, side, side, side)
          .data;
      }
      const ordinary = render(0, {
        ...overview,
        reports: overview.reports.filter((report) => report.id !== node.id),
      });
      const comparison = createCanvas(canvas.width * 2, canvas.height);
      const comparisonBrush = comparison.getContext("2d");
      comparisonBrush.drawImage(canvas, 0, 0);
      const bare = render(0, overview);
      expect(bare.some((value, index) => value !== ordinary[index])).toBe(true);
      comparisonBrush.drawImage(canvas, canvas.width, 0);
      await saveProof(comparison, "mineral-ridge-" + resolution + "x");
      const wardstone = {
        at: node.at,
        status: "active" as const,
        power: 6,
        influence: 6,
      };
      const held = { ...overview, wardstones: [wardstone] };
      const active = render(1, held);
      const occupied = render(2, {
        ...held,
        stack: { ...held.stack, at: node.at },
      });
      const disabled = render(3, {
        ...held,
        wardstones: [{ ...wardstone, status: "disabled" }],
      });
      expect(active.some((value, index) => value !== bare[index])).toBe(true);
      expect(active.some((value, index) => value !== disabled[index])).toBe(
        true,
      );
      expect(active.some((value, index) => value !== occupied[index])).toBe(
        true,
      );
      // Leave the eastern approach open, including the area next to the steps.
      const bytesPerRow = side * 4;
      for (let row = 0; row < side; row++) {
        const firstClearColumn = 27 * resolution;
        const start = row * bytesPerRow + firstClearColumn * 4;
        const end = (row + 1) * bytesPerRow;
        expect(
          active
            .subarray(start, end)
            .every((value, index) => value === bare[start + index]),
        ).toBe(true);
      }
      const remembered = render(4, { ...overview, visible: new Set<number>() });
      expect(remembered.some((value, index) => value !== bare[index])).toBe(
        true,
      );
      expect(render(0, overview)).toEqual(bare);
      await saveProof(strip, "amberheart-" + resolution + "x");
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

test.each([1, 2])(
  "a built ward remains in place as Vaelith leaves at density %i",
  async (resolution) => {
    const { overview } = reviewViews();
    const node = overview.reports.find((report) => report.kind === "node")!;
    const side = tilePixels * resolution;
    const app = new Application();
    await app.init({
      width: 3 * tilePixels,
      height: 3 * tilePixels,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const scene = { view: overview, route: null, selected: false, hover: null };
    const layers = createSceneLayers(app, scene, await readAtlas("painted"));
    try {
      const canvas = app.canvas as unknown as Canvas;
      const wardstone = { status: "active" as const, power: 6, influence: 6 };
      const settings = createCanvas(canvas.width * 4, canvas.height * 2);
      const context = settings.getContext("2d");
      const sites = [game.stack.at, node.at, mine, overview.fortress];
      for (const [index, at] of sites.entries()) {
        layers.world.position.set(
          (1 - x(at)) * tilePixels,
          (1 - y(at)) * tilePixels,
        );
        const built = { ...overview, wardstones: [{ ...wardstone, at }] };
        const away = { ...built, stack: { ...built.stack, at: tile(0, 0) } };
        layers.update({ ...scene, view: away }, false);
        context.drawImage(canvas, index * canvas.width, 0);
        layers.update(
          { ...scene, view: { ...built, stack: { ...built.stack, at } } },
          false,
        );
        context.drawImage(canvas, index * canvas.width, canvas.height);
        layers.drawWalkFrame(at, at + 1, 1);
        const uncovered = canvas
          .getContext("2d")
          .getImageData(side, side, side, side).data;
        const beforeArrival = context.getImageData(
          index * canvas.width + side,
          side,
          side,
          side,
        ).data;
        expect(
          uncovered.every((value, offset) => value === beforeArrival[offset]),
        ).toBe(true);
      }
      await saveProof(settings, "wardstone-" + resolution + "x");
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

test.each([1, 2])(
  "tower foundations in woodland and highlands at density %i",
  async (resolution) => {
    const ground = fixtureView([
      "...........",
      ".FFFF.FRRR.",
      ".FFFF.FRRR.",
      ".FFFF.FRRR.",
      ".FFFF.FRRR.",
      "...........",
    ]);
    const scene = { view: ground, selected: false, hover: null, route: null };
    const app = new Application();
    const width = 3 * tilePixels;
    await app.init({
      width,
      height: width,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const layers = createSceneLayers(app, scene, await readAtlas("painted"));
    try {
      const canvas = app.canvas as unknown as Canvas;
      const locations = [tile(2, 2), tile(4, 3), tile(7, 3), tile(8, 2)];
      const strip = createCanvas(
        canvas.width * locations.length,
        canvas.height,
      );
      function pixels() {
        return canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height).data;
      }
      function matchesFrame(expected: Uint8ClampedArray) {
        return pixels().every((value, index) => value === expected[index]);
      }
      for (const [column, at] of locations.entries()) {
        layers.world.position.set(
          (1 - x(at)) * tilePixels,
          (1 - y(at)) * tilePixels,
        );
        // Start construction on site and then walk away to inspect the footing.
        const view = { ...ground, stack: { ...ground.stack, at } };
        const order = {
          type: "ward" as const,
          stackId: view.stack.id,
          revision: view.wardRevision,
          at,
          power: 4,
        };
        const preview = previewWard(view, order, 0)!;
        const local = { ...scene, view };
        layers.update(local, false);
        const before = pixels();
        layers.update({ ...local, preview }, false);
        const proposed = pixels();
        expect(matchesFrame(before)).toBe(false);
        layers.update(local, false);
        expect(matchesFrame(before)).toBe(true);
        layers.update({ ...scene, view: preview.after }, false);
        expect(matchesFrame(proposed)).toBe(true);
        const built = { ...preview.after, stack: ground.stack };
        layers.update({ ...scene, view: built }, false);
        strip.getContext("2d").drawImage(canvas, column * canvas.width, 0);
        const removal = previewWard(built, { ...order, power: null })!;
        layers.update({ ...scene, view: built, preview: removal }, false);
        const withdrawn = pixels();
        layers.update(scene, false);
        expect(matchesFrame(withdrawn)).toBe(true);
      }
      await saveProof(strip, "foundations-" + resolution + "x");
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

// Dense, fully charted art fixture. Keep the real river, roads, forest,
// fortress and expedition. Neither the campaign nor its starting view changes.
function developedCity() {
  const { overview } = reviewViews();
  const farm = (column: number, row: number, ...buildings: Building[]) => ({
    at: tile(column, row),
    buildings,
    kind: "farm" as const,
  });
  const market = (column: number, row: number, ...buildings: Building[]) => ({
    at: tile(column, row),
    buildings,
    kind: "market" as const,
  });
  const districts = [
    farm(12, 14, "windmill", "granary"),
    farm(13, 14),
    farm(14, 14),
    market(9, 15, "well"),
    farm(10, 15),
    farm(11, 15),
    market(12, 15, "marketHall", "warehouse"),
    farm(13, 15),
    farm(9, 16, "granary"),
    market(11, 16, "marketHall", "warehouse"),
    farm(12, 16, "windmill", "well"),
    farm(14, 16),
    farm(9, 17),
    market(10, 17, "marketHall"),
    farm(11, 17),
    farm(12, 17),
    market(13, 17),
    farm(10, 18),
    farm(11, 18, "windmill", "well"),
    farm(12, 18),
    farm(13, 18),
  ];
  const wardstones = [
    { at: tile(14, 15), status: "active" as const, power: 4, influence: 4 },
  ];
  const reserved = new Set([
    overview.fortress,
    overview.stack.at,
    ...wardstones.map((stone) => stone.at),
  ]);
  for (const district of districts) {
    expect(overview.terrain[district.at]).toBe("Meadow");
    expect(reserved.has(district.at)).toBe(false);
    reserved.add(district.at);
  }
  const roads = new Set([
    ...overview.roads,
    tile(11, 15),
    tile(11, 17),
    tile(12, 17),
    tile(13, 17),
  ]);
  return {
    ...overview,
    roads,
    wardstones,
    city: { ...overview.city, districts },
  };
}

function woodlandCity() {
  let game: ReturnType<typeof valley> = cityShowcase();
  game.city = { ...game.city, traditions: ["canopy"] };
  function build(command: Command) {
    const result = resolve(game, command);
    expect(result.error).toBeUndefined();
    game = resolve(result.state, { type: "end" }).state;
  }
  const at = tile(10, 14);
  build({ type: "buildRoad", at: tile(10, 15) });
  build({ type: "buildDistrict", kind: "forestry", at });
  build({ type: "construct", building: "lumberMill", at });
  build({ type: "buildDistrict", kind: "canopy", at: tile(9, 14) });
  build({ type: "buildRoad", at });
  build({ type: "buildRoad", at: tile(10, 13) });
  build({ type: "buildRoad", at: tile(11, 13) });
  const preparing = resolve(game, {
    type: "buildDistrict",
    kind: "farm",
    at: tile(9, 13),
  });
  expect(preparing.error).toBeUndefined();
  return preparing.state;
}

test.each([1, 2])(
  "developed city beside Highkeep at density %i",
  async (resolution) => {
    const view = developedCity();
    const scene = { view, selected: false, hover: null, route: null };
    const app = new Application();
    await app.init({
      width: 11 * tilePixels,
      height: 9 * tilePixels,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const layers = createSceneLayers(app, scene, await readAtlas("painted"));
    try {
      layers.world.position.set(-6 * tilePixels, -12 * tilePixels);
      layers.update(scene, false);
      const canvas = app.canvas as unknown as Canvas;
      await saveProof(canvas, "developed-city-" + resolution + "x");
      const markets = planMarkets(view);
      expect(markets.yards).toHaveLength(5);
      expect(markets.buildings).toHaveLength(20);
      expect(planFarms(view).fields).toHaveLength(64);
      const occupied = { ...view, stack: { ...view.stack, at: farmMarket } };
      layers.update({ ...scene, view: occupied }, false);
      await saveProof(canvas, "occupied-city-" + resolution + "x");

      // Compare the occupied building slots before, during and after routing
      // a street through the central market without changing the fixture.
      const at = tile(11, 16);
      const roads = new Set(view.roads);
      roads.delete(at);
      const before = { ...view, roads };
      const district = previewRoad(before, at);
      expect(district.blocked).toBeNull();
      expect(district.unavailable).toBeNull();
      const unit = tilePixels * resolution;
      const comparison = createCanvas(15 * unit, 4 * unit);
      const panels = [
        { ...scene, view: before },
        { ...scene, view: before, district },
        scene,
      ];
      panels.forEach((panel, index) => {
        layers.update(panel, false);
        comparison
          .getContext("2d")
          .drawImage(
            canvas,
            3 * unit,
            2 * unit,
            5 * unit,
            4 * unit,
            index * 5 * unit,
            0,
            5 * unit,
            4 * unit,
          );
      });
      await saveProof(comparison, "road-market-" + resolution + "x");

      const neighborhood = snapshot(cityShowcase());
      layers.world.position.set(-7 * tilePixels, -12 * tilePixels);
      layers.update({ ...scene, view: neighborhood }, false);
      await saveProof(canvas, "neighborhoods-" + resolution + "x");
      if (process.env.CITY_STUDY && resolution === 2) {
        const { drawCityStudy } = await import("../../../scripts/city-study");
        const emptyValley = {
          ...neighborhood,
          city: { ...neighborhood.city, districts: [] },
          roads: new Set<number>(),
          stack: { ...neighborhood.stack, at: tile(19, 16) },
        };
        layers.update({ ...scene, view: emptyValley }, false);
        await drawCityStudy(canvas, neighborhood.city.districts);
      }
      const extension = previewRoad(neighborhood, tile(11, 17));
      expect(extension.blocked).toBeNull();
      expect(extension.unavailable).toBeNull();
      layers.update(
        { ...scene, view: neighborhood, district: extension },
        false,
      );
      await saveProof(canvas, "street-preview-" + resolution + "x");
      const extended = { ...neighborhood, roads: extension.afterRoads! };
      layers.update({ ...scene, view: extended }, false);
      await saveProof(canvas, "street-built-" + resolution + "x");
      const grid = new Set([...extended.roads, tile(12, 17), tile(11, 15)]);
      layers.update(
        { ...scene, view: { ...neighborhood, roads: grid } },
        false,
      );
      await saveProof(canvas, "street-grid-" + resolution + "x");
      const preparing = woodlandCity();
      layers.world.position.set(-6 * tilePixels, -10 * tilePixels);
      layers.update({ ...scene, view: snapshot(preparing) }, false);
      await saveProof(canvas, "woodland-" + resolution + "x");
      const completed = resolve(preparing, { type: "end" }).state;
      const managed = snapshot(completed);
      layers.update({ ...scene, view: managed }, false);
      await saveProof(canvas, "woodland-harvest-" + resolution + "x");

      // An approach on meadow also opens the neighboring forest. Compare
      // the crowns just beyond the selection border with the built road.
      const meadow = tile(11, 14);
      expect(managed.terrain[meadow]).toBe("Meadow");
      const connection = previewRoad(managed, meadow);
      expect(connection.blocked).toBeNull();
      const approach = () =>
        Buffer.from(
          canvas
            .getContext("2d")
            .getImageData(
              5 * unit + 10 * resolution,
              3 * unit,
              28 * resolution,
              unit,
            ).data,
        );
      const original = approach();
      layers.update({ ...scene, view: managed, district: connection }, false);
      const prospect = approach();
      expect(prospect.equals(original)).toBe(false);
      layers.update({ ...scene, view: managed }, false);
      expect(approach().equals(original)).toBe(true);
      const built = resolve(completed, { type: "buildRoad", at: meadow });
      expect(built.error).toBeUndefined();
      layers.update({ ...scene, view: snapshot(built.state) }, false);
      expect(approach().equals(prospect)).toBe(true);

      // Cancelling a plan reuses the same view. Ensure the renderer restores
      // both shared canopy edges and terrain under the preview, pixel for pixel.
      const forestScene = { ...scene, view: neighborhood };
      layers.update(forestScene, false);
      const patch = () =>
        Buffer.from(
          canvas
            .getContext("2d")
            .getImageData(3 * unit, 3 * unit, 3 * unit, 3 * unit).data,
        );
      const standing = patch();
      const clearing = previewDistrict(neighborhood, tile(10, 14), "farm");
      expect(clearing.clearsForest).toBe(true);
      layers.update({ ...forestScene, district: clearing }, false);
      expect(patch().equals(standing)).toBe(false);
      layers.update(forestScene, false);
      expect(patch().equals(standing)).toBe(true);
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

test("developed city in study mode dims remembered markets and restores them on sight", async () => {
  const view = developedCity();
  const scene = { view, selected: false, hover: null, route: null };
  const app = new Application();
  await app.init({
    width: tilePixels,
    height: tilePixels,
    resolution: 1,
    autoStart: false,
    preference: "canvas",
    manageImports: false,
    eventMode: "none",
  });
  const layers = createSceneLayers(app, scene, await readAtlas("study"));
  try {
    layers.world.position.set(
      -x(farmMarket) * tilePixels,
      -y(farmMarket) * tilePixels,
    );
    const context = (app.canvas as unknown as Canvas).getContext("2d");
    const hall = planMarkets(view).buildings.find(
      (piece) =>
        piece.frame === "marketHall" &&
        Math.floor(piece.centerX / tilePixels) === x(farmMarket) &&
        Math.floor(piece.centerY / tilePixels) === y(farmMarket),
    )!;
    const readFacade = () =>
      context.getImageData(
        (hall.centerX % tilePixels) - 3,
        (hall.centerY % tilePixels) - 2,
        6,
        4,
      ).data;
    layers.update(scene, false);
    const before = readFacade();
    const visible = new Set(view.visible);
    visible.delete(farmMarket);
    layers.update({ ...scene, view: { ...view, visible } }, false);
    expect(readFacade()).not.toEqual(before);
    layers.update(scene, false);
    expect(readFacade()).toEqual(before);
  } finally {
    app.destroy(false, { children: true });
    layers.destroyTextures();
  }
});

test("developed city buildings stay subordinate to Highkeep", async () => {
  const view = developedCity();
  const image = await loadImage("src/render/study/northvale-painted.png");
  const atlas = createAtlas(image as unknown as HTMLImageElement, "painted");
  try {
    // Measure actual ink at its world size. Transparent atlas padding and faint
    // shadows should not make an ordinary building seem as large as the keep.
    function silhouette(frame: string, diameter: number) {
      const source = atlas.texture(frame).frame;
      const side = diameter * 2;
      const context = createCanvas(side, side).getContext("2d");
      context.imageSmoothingEnabled = false;
      context.drawImage(
        image,
        source.x * 2,
        source.y * 2,
        source.width * 2,
        source.height * 2,
        0,
        0,
        side,
        side,
      );
      const pixels = context.getImageData(0, 0, side, side).data;
      let left = side,
        right = -1,
        top = side,
        bottom = -1;
      for (let row = 0; row < side; row++)
        for (let column = 0; column < side; column++) {
          if (pixels[(row * side + column) * 4 + 3] < 160) continue;
          left = Math.min(column, left);
          right = Math.max(column, right);
          top = Math.min(row, top);
          bottom = Math.max(row, bottom);
        }
      expect(right).toBeGreaterThan(left);
      return { width: right - left + 1, height: bottom - top + 1 };
    }
    const keep = silhouette("highkeep", tilePixels);
    const castle = silhouette("fortress", tilePixels);
    expect(keep.height).toBeLessThanOrEqual(88);
    expect(keep.width).toBeLessThanOrEqual(88);
    expect(keep.height).toBeGreaterThan(keep.width);
    expect(keep).not.toEqual(castle);
    const limits = {
      treehouse: 0.6,
      lumberMill: 0.6,
      clearing: 0.55,
      cottage: 0.45,
      villa: 0.5,
      garden: 0.45,
      townhouse: 0.5,
      rowhouse: 0.55,
      tenement: 0.6,
      merchant: 0.55,
      shop: 0.5,
      smithy: 0.6,
      workshop: 0.55,
      furnace: 0.6,
      lumber: 0.4,
      marketHall: 0.6,
      farmhouse: 0.45,
      granary: 0.35,
      windmill: 0.6,
      well: 0.35,
      warehouse: 0.5,
      marketStall: 0.35,
    };
    const buildings = [
      ...planFarms(view).buildings,
      ...planMarkets(view).buildings,
      ...planNeighborhoods(snapshot(cityShowcase())).buildings,
      ...planWoodlandBuildings(snapshot(woodlandCity())),
    ];
    const measured = new Set<string>();
    for (const { frame, diameter } of buildings) {
      expect(diameter).toBe(districtSizes[frame]);
      if (measured.has(frame)) continue;
      const bounds = silhouette(frame, diameter);
      expect(bounds.width, frame).toBeLessThanOrEqual(
        keep.width * limits[frame],
      );
      expect(bounds.height, frame).toBeLessThanOrEqual(
        keep.height * limits[frame],
      );
      measured.add(frame);
    }
    expect(measured.size).toBe(Object.keys(districtSizes).length);
  } finally {
    atlas.destroy();
  }
});

test("adjoining fields cover the full interior once with no grass seams", async () => {
  const view = snapshot(game);
  const districts = [
    tile(10, 15),
    tile(11, 15),
    tile(10, 16),
    tile(11, 16),
  ].map((at) => ({ kind: "farm" as const, at, buildings: [] }));
  const { fields } = planFarms({ ...view, city: { ...view.city, districts } });
  const image = await loadImage("src/render/study/northvale-painted.png");
  const atlas = createAtlas(image as unknown as HTMLImageElement, "painted");
  try {
    const span = tilePixels * 2;
    const context = createCanvas(span, span).getContext("2d");
    const coverage = new Uint8Array(span * span);
    const shapes = new Set<string>();
    for (const field of fields) {
      const {
        x: sourceX,
        y: sourceY,
        width,
        height,
      } = atlas.fieldTexture(field).frame;
      const left = field.left - 10 * tilePixels;
      const top = field.top - 15 * tilePixels;
      shapes.add([width, height].join("x"));
      for (let row = top; row < top + height; row++)
        for (let column = left; column < left + width; column++)
          coverage[row * span + column]++;
      context.drawImage(
        image,
        2 * sourceX,
        2 * sourceY,
        2 * width,
        2 * height,
        left,
        top,
        width,
        height,
      );
    }
    expect(fields).toHaveLength(16);
    expect(shapes.size).toBeGreaterThan(2);
    const edge = context.getImageData(0, 12, 6, span - 24);
    expect(
      edge.data.some(
        (alpha, index) => index % 4 === 3 && alpha > 0 && alpha < 255,
      ),
    ).toBe(true);
    expect(coverage.every((count) => count === 1)).toBe(true);
    // Only the outer headland is allowed to show meadow through the crops.
    const inset = 8;
    const interior = context.getImageData(
      inset,
      inset,
      span - 2 * inset,
      span - 2 * inset,
    );
    expect(
      interior.data.every((value, index) => index % 4 !== 3 || value === 255),
    ).toBe(true);
  } finally {
    atlas.destroy();
  }
});

test.each([1, 2])(
  "market preview clears without disturbing the journey at density %i",
  async (resolution) => {
    const view = snapshot(game);
    const scene = {
      view,
      selected: true,
      hover: null,
      route: previewRoute(view, mine),
    };
    const app = new Application();
    await app.init({
      width: 8 * tilePixels,
      height: 6 * tilePixels,
      resolution,
      autoStart: false,
      preference: "canvas",
      manageImports: false,
      eventMode: "none",
    });
    const layers = createSceneLayers(app, scene, await readAtlas("painted"));
    try {
      const canvas = app.canvas as unknown as Canvas;
      layers.world.position.set(-7 * tilePixels, -12 * tilePixels);
      const context = canvas.getContext("2d");
      const pixels = () =>
        context.getImageData(0, 0, canvas.width, canvas.height).data;
      layers.update(scene, false);
      const before = pixels();
      // A road preview changes the existing farm and the junction one tile south.
      const farmAt = tile(11, 15);
      const road = previewRoad(view, farmAt);
      expect(road.blocked).toBeNull();
      layers.update({ ...scene, district: road }, false);
      const previewJunction = pixels();
      layers.update(scene, false);
      expect(pixels().every((value, index) => value === before[index])).toBe(
        true,
      );
      const extended = resolve(game, { type: "buildRoad", at: farmAt });
      expect(extended.error).toBeUndefined();
      layers.update({ ...scene, view: snapshot(extended.state) }, false);
      const builtRoad = pixels();
      expect(builtRoad.some((value, index) => value !== before[index])).toBe(
        true,
      );
      // Exclude the planning outline around the new segment.
      const junctionStart = 4 * tilePixels * resolution * canvas.width * 4;
      expect(
        builtRoad
          .slice(junctionStart)
          .every(
            (value, index) => value === previewJunction[junctionStart + index],
          ),
      ).toBe(true);
      layers.update(scene, false);
      const strip = createCanvas(canvas.width * 2, canvas.height * 3);
      for (const [index, at] of [farmMarket, riverMarket].entries()) {
        const district = previewDistrict(view, at);
        expect(district.blocked).toBeNull();
        layers.update({ ...scene, district }, false);
        expect(pixels().some((value, index) => value !== before[index])).toBe(
          true,
        );
        strip.getContext("2d").drawImage(canvas, index * canvas.width, 0);
        layers.update(scene, false);
        expect(pixels().every((value, index) => value === before[index])).toBe(
          true,
        );
      }
      const built = resolve(game, {
        type: "buildDistrict",
        at: farmMarket,
        kind: "market",
      });
      const next = resolve(built.state, { type: "end" }).state;
      const emptyMarket = { ...scene, view: snapshot(next) };
      layers.update(emptyMarket, false);
      const stalls = pixels();
      const hallPlan = previewConstruction(emptyMarket.view, {
        at: farmMarket,
        kind: "market",
        improvement: "marketHall",
      });
      layers.update({ ...emptyMarket, district: hallPlan }, false);
      const hallPixels = () =>
        context.getImageData(
          (5 * tilePixels + 7) * resolution,
          (3 * tilePixels + 7) * resolution,
          34 * resolution,
          34 * resolution,
        ).data;
      const proposed = hallPixels();
      layers.update(emptyMarket, false);
      expect(pixels().every((value, index) => value === stalls[index])).toBe(
        true,
      );
      expect(
        hallPixels().some((value, index) => value !== proposed[index]),
      ).toBe(true);
      const improved = resolve(next, {
        type: "construct",
        at: farmMarket,
        building: "marketHall",
      });
      layers.update({ ...scene, view: snapshot(improved.state) }, false);
      expect(
        hallPixels().every((value, index) => value === proposed[index]),
      ).toBe(true);
      const farm = previewDistrict(snapshot(next), tile(13, 15), "farm");
      expect(farm.foodGain).toBe(2);
      layers.update({ ...scene, view: snapshot(next), district: farm }, false);
      strip.getContext("2d").drawImage(canvas, 0, canvas.height);
      const centerPixels = () => {
        const inset = 10;
        const side = (tilePixels - 2 * inset) * resolution;
        return context.getImageData(
          (6 * tilePixels + inset) * resolution,
          (3 * tilePixels + inset) * resolution,
          side,
          side,
        ).data;
      };
      const previewPixels = centerPixels();
      layers.update({ ...scene, view: snapshot(next) }, false);
      expect(
        centerPixels().some((pixel, index) => pixel !== previewPixels[index]),
      ).toBe(true);
      const completed = resolve(next, {
        type: "buildDistrict",
        kind: "farm",
        at: farm.at,
      });
      expect(completed.error).toBeUndefined();
      layers.update({ ...scene, view: snapshot(completed.state) }, false);
      expect(
        centerPixels().every((pixel, index) => pixel === previewPixels[index]),
      ).toBe(true);
      strip.getContext("2d").drawImage(canvas, canvas.width, canvas.height);
      // Compare an east-west boundary and a holding against the northern treeline.
      const adjacent = resolve(game, {
        type: "buildDistrict",
        kind: "farm",
        at: tile(10, 15),
      });
      expect(adjacent.error).toBeUndefined();
      const joined = snapshot(adjacent.state);
      const original = planFarms(view);
      const expanded = planFarms(joined);
      expect(expanded.buildings.slice(0, original.buildings.length)).toEqual(
        original.buildings,
      );
      expect(expanded.fields).toHaveLength(original.fields.length + 4);
      layers.update({ ...scene, view: joined }, false);
      strip.getContext("2d").drawImage(canvas, 0, canvas.height * 2);
      const connected = resolve(
        resolve(adjacent.state, { type: "end" }).state,
        { type: "buildDistrict", kind: "farm", at: farmMarket },
      );
      expect(connected.error).toBeUndefined();
      const valleyFarms = snapshot(connected.state);
      expect(planFarms(valleyFarms).fields).toHaveLength(
        expanded.fields.length + 4,
      );
      layers.update({ ...scene, view: valleyFarms }, false);
      strip.getContext("2d").drawImage(canvas, canvas.width, canvas.height * 2);
      await saveProof(strip, "market-" + resolution + "x");
    } finally {
      app.destroy(false, { children: true });
      layers.destroyTextures();
    }
  },
);

test("trunks and rock bases determine which side of the masonry is visible", () => {
  const ground = fixtureView(["...", "...", "..."]);
  const at = tile(1, 1);
  const view = {
    ...ground,
    wardstones: [{ at, power: 2, influence: 1, status: "active" as const }],
  };
  // A taller tree has a more northern centre but its trunk is closer to the viewer.
  const front: Detail = {
    centerX: 47,
    centerY: 80,
    diameter: 32,
    frame: "pineCrown",
    remembered: false,
  };
  const rear: Detail = { ...front, centerY: 81, diameter: 12 };
  const rock: Detail = {
    ...front,
    frame: "outcrop",
    centerX: 78,
    centerY: 84,
    diameter: 24,
  };
  const { foreground, background } = planForeground(view, [rear, front, rock]);
  expect(background).toEqual([rear]);
  expect(foreground.map((detail) => detail.frame)).toEqual([
    "outcrop",
    "pineCrown",
  ]);
  expect(foreground.map(groundContact)).toEqual([
    groundContact(rock),
    groundContact(front),
  ]);
  for (const detail of foreground) {
    const left = detail.centerX - Math.floor(detail.diameter / 2);
    expect(left + detail.diameter <= 59 || left >= 67).toBe(true);
  }
});
