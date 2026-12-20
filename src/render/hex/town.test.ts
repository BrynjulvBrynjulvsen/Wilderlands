import { createCanvas, loadImage } from "@napi-rs/canvas";
import { expect, test } from "vitest";
import { hexCenter, hexNeighbors } from "../../core/hex";
import { snapshot, tile, type View } from "../../core/valley";
import { cityShowcase } from "../../core/city/showcase";
import { drawTown } from "./town";
import { onStreet, planStreets } from "./townStreets";

test("the wagon network connects all six spokes without joining an unexplored road", () => {
  const view = snapshot(cityShowcase());
  const at = tile(13, 16);
  const adjacent = hexNeighbors(at);
  const roads = new Set([at, ...adjacent]);
  const spokes = (scene: View) =>
    planStreets(scene).filter(
      (street) =>
        street.kind === "road" && (street.start === at || street.end === at),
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

test.each(["road", "path"] as const)(
  "%s bends share a tangent and clear the painted line",
  (kind) => {
    const view = snapshot(cityShowcase());
    const bend = tile(12, 16);
    const neighbors = hexNeighbors(bend);
    const route = [neighbors[0], bend, neighbors[2]];
    const districts = route.map((at) => ({
      at,
      kind: "cottages" as const,
      buildings: [],
    }));
    const streets = planStreets({
      ...view,
      city: { ...view.city, districts },
      roads: new Set(kind === "road" ? route : []),
    });
    expect(streets).toHaveLength(2);
    const arms = streets.map((street) => {
      expect(street.kind).toBe(kind);
      for (const point of street.points)
        expect(onStreet(point, [street], 1)).toBe(true);
      return street.start === bend
        ? street.points
        : [...street.points].reverse();
    });
    const joint = arms[0][0];
    expect(arms[1][0]).toEqual(joint);
    // The first sample on each side should be nearly opposite. A corner
    // following the two raw hex directions would give a cosine of -0.5.
    const [a, b] = arms.map((points) => ({
      x: points[1].x - joint.x,
      y: points[1].y - joint.y,
    }));
    const cosine =
      (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y));
    expect(cosine).toBeLessThan(-0.97);
  },
);

test("decorative paths cannot pull a wagon road off its course", () => {
  const view = snapshot(cityShowcase());
  const roads = (scene: View) =>
    planStreets(scene).filter((street) => street.kind === "road");
  expect(roads(view)).toEqual(
    roads({ ...view, city: { ...view.city, districts: [] } }),
  );
});

test("visible neighbors extend different surfaces into the keep and cancel cleanly", async () => {
  const atlas = await loadImage("src/render/study/northvale-painted.png");
  const view = snapshot(cityShowcase());
  const center = hexCenter(view.fortress);
  const east = hexNeighbors(view.fortress)[1];
  function court(density?: "low" | "medium" | "dense", terrain = view.terrain) {
    const canvas = createCanvas(96, 96);
    const brush = canvas.getContext("2d");
    brush.translate(48 - center.x, 48 - center.y);
    const districts = density
      ? [{ kind: "industry" as const, at: east, density, buildings: [] }]
      : [];
    drawTown(
      brush as unknown as CanvasRenderingContext2D,
      atlas as unknown as CanvasImageSource,
      { ...view, terrain, roads: new Set(), city: { ...view.city, districts } },
    );
    // Inside the fortress tile, beyond the reach of a district's own yard.
    return Buffer.from(brush.getImageData(58, 24, 18, 42).data);
  }
  const meadow = court();
  const sparse = court("low");
  const mixed = court("medium");
  const paved = court("dense");
  expect(sparse.equals(meadow)).toBe(false);
  expect(mixed.equals(sparse)).toBe(false);
  expect(paved.equals(mixed)).toBe(false);
  const hidden = view.terrain.slice();
  hidden[east] = null;
  expect(court("dense", hidden).equals(meadow)).toBe(true);
  expect(court().equals(meadow)).toBe(true);
});
