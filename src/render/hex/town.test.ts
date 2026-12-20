import { createCanvas, loadImage } from "@napi-rs/canvas";
import { expect, test } from "vitest";
import { hexCenter, hexNeighbors } from "../../core/hex";
import { snapshot, tile, type View } from "../../core/valley";
import { cityShowcase } from "../../core/city/showcase";
import { drawTown } from "./town";
import { planStreets } from "./townStreets";

test("the wagon network connects all six spokes without joining an unexplored road", () => {
  const view = snapshot(cityShowcase());
  const at = tile(13, 16);
  const adjacent = hexNeighbors(at);
  const roads = new Set([at, ...adjacent]);
  const spokes = (scene: View) =>
    planStreets(scene).filter(
      (street) =>
        street.kind === "road" &&
        [street.from, street.to].some(
          (point) => point.x === hexCenter(at).x && point.y === hexCenter(at).y,
        ),
    );
  expect(spokes({ ...view, roads })).toHaveLength(6);
  const terrain = view.terrain.slice();
  terrain[adjacent[0]] = null;
  expect(spokes({ ...view, roads, terrain })).toHaveLength(5);
});

test("painting a new mill or street changes the scene and cancellation restores it", async () => {
  const atlas = await loadImage("src/render/study/northvale-painted.png");
  const view = snapshot(cityShowcase());
  const farm = tile(13, 14);
  const center = hexCenter(farm);
  function paint(scene: View) {
    const canvas = createCanvas(500, 500);
    const brush = canvas.getContext("2d");
    brush.translate(250 - center.x, 250 - center.y);
    drawTown(
      brush as unknown as CanvasRenderingContext2D,
      atlas as unknown as CanvasImageSource,
      scene,
    );
    return Buffer.from(canvas.data());
  }
  const before = paint(view);
  const districts = view.city.districts.map((block) =>
    block.at === farm ? { ...block, buildings: ["windmill"] as const } : block,
  );
  expect(
    before.equals(paint({ ...view, city: { ...view.city, districts } })),
  ).toBe(false);
  expect(
    before.equals(
      paint({ ...view, roads: new Set([...view.roads, tile(12, 15)]) }),
    ),
  ).toBe(false);
  expect(before.equals(paint(view))).toBe(true);
});
