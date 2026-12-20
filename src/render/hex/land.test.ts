import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdir, writeFile } from "node:fs/promises";
import { test, expect, vi } from "vitest";
import { cityShowcase } from "../../core/city/showcase";
import {
  valley,
  snapshot,
  tile,
  type View,
  type Game,
} from "../../core/valley";
import { resolve, type Command } from "../../core/movement";
import { hexCenter, hexWidth } from "../../core/hex";
import { paintLand, paintDomain } from "./land";

function forestry() {
  let game: Game = cityShowcase();
  game.city = { ...game.city, traditions: ["canopy"] };
  const at = tile(10, 14);
  function build(command: Command) {
    const result = resolve(game, command);
    expect(result.error).toBeUndefined();
    game = resolve(result.state, { type: "end" }).state;
  }
  build({ type: "buildRoad", at: tile(10, 15) });
  build({ type: "buildDistrict", kind: "forestry", at });
  build({ type: "construct", building: "lumberMill", at });
  build({ type: "buildDistrict", kind: "canopy", at: tile(9, 14) });
  build({ type: "buildRoad", at });
  build({ type: "buildRoad", at: tile(10, 13) });
  build({ type: "buildRoad", at: tile(11, 13) });
  return game;
}
test("developed city on live hex terrain at both densities", async () => {
  vi.stubGlobal("OffscreenCanvas", createCanvas(1, 1).constructor);
  try {
    const atlas = await loadImage("src/render/study/northvale-painted.png");
    const game = cityShowcase();
    const town = snapshot(game);
    const focus = hexCenter(tile(12, 16));
    function render(view: View, domain = false) {
      const image = createCanvas(1248, 864);
      const ctx = image.getContext("2d") as unknown as CanvasRenderingContext2D;
      ctx.translate(624 - Math.round(focus.x), 432 - Math.round(focus.y));
      paintLand(ctx, atlas as unknown as CanvasImageSource, view);
      if (domain) paintDomain(ctx, view);
      return image;
    }
    const baseline = render(town);
    const masked = snapshot({
      ...game,
      roads: new Set([...game.roads, tile(0, 0)]),
    });
    expect(Buffer.from(render(masked).data()).equals(baseline.data())).toBe(
      true,
    );
    if (!process.env.ART_PROOF) return;
    await mkdir("art/proofs", { recursive: true });
    async function save(name: string, view: View, domain = false) {
      const image = render(view, domain);
      for (const density of [1, 2]) {
        const canvas = createCanvas(624 * density, 432 * density);
        const brush = canvas.getContext("2d");
        brush.imageSmoothingEnabled = false;
        brush.drawImage(image, 0, 0, canvas.width, canvas.height);
        await writeFile(
          "art/proofs/live-" + name + "-" + density + "x.png",
          canvas.toBuffer("image/png"),
        );
      }
    }
    await save("city", town);
    await save("start", snapshot(valley()));
    await save("domain", town, true);
    const managed = forestry();
    await save("mill", snapshot(managed));
    await save("harvest", snapshot(resolve(managed, { type: "end" }).state));
  } finally {
    vi.unstubAllGlobals();
  }
}, 20000);

test("the frontier ends at unknown edges and marks known wild land", () => {
  vi.stubGlobal("OffscreenCanvas", createCanvas(1, 1).constructor);
  try {
    const view = snapshot(valley());
    const east = tile(17, 16);
    const p = hexCenter(east);
    function boundaryAlpha(scene: View) {
      const canvas = createCanvas(48, 48);
      const brush = canvas.getContext("2d");
      brush.translate(24 - p.x - hexWidth / 2, 24 - p.y);
      paintDomain(brush as unknown as CanvasRenderingContext2D, scene);
      const pixels = brush.getImageData(0, 0, 48, 48).data;
      return Math.max(...pixels.filter((_, i) => i % 4 === 3));
    }
    const terrain = view.terrain.map((kind, at) => (at === east ? kind : null));
    const city = {
      ...view,
      industry: { ...view.industry, reinforced: true },
      terrain,
    };
    expect(boundaryAlpha(city)).toBeLessThan(80);
    terrain[tile(18, 16)] = "Ridge";
    expect(boundaryAlpha(city)).toBeGreaterThan(230);
  } finally {
    vi.unstubAllGlobals();
  }
});
