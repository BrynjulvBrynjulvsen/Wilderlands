import { expect, test } from "vitest";
import { snapshot, tile, valley } from "../../../core/valley";
import type { District } from "../../../core/city/placement";
import { tilePixels } from "../../camera";
import { planNeighborhoods } from "./neighborhoods";

const road = tile(11, 16);
const view = snapshot(valley());

function plan(district: District) {
  return planNeighborhoods({
    ...view,
    city: { ...view.city, districts: [district] },
  });
}

test("a smithy fills unconnected frontages and yields only the new street opening", () => {
  const district: District = {
    at: road,
    kind: "smithies",
    buildings: ["well", "warehouse"],
  };
  const initial = plan(district);
  const branch = planNeighborhoods({
    ...view,
    roads: new Set([...view.roads, tile(11, 15)]),
    city: { ...view.city, districts: [district] },
  });
  expect(branch.yards).toEqual(initial.yards);
  expect(initial.buildings).toHaveLength(6);
  expect(branch.buildings).toHaveLength(5);
  for (const piece of branch.buildings) {
    expect(initial.buildings).toContainEqual(piece);
    const across = (piece.centerX % tilePixels) - tilePixels / 2;
    const down = (piece.centerY % tilePixels) - tilePixels / 2;
    expect(Math.abs(down)).toBeGreaterThan(10);
    if (down < 0) expect(Math.abs(across)).toBeGreaterThan(10);
  }
  expect(branch.buildings.map((piece) => piece.frame)).toEqual(
    expect.arrayContaining(["smithy", "lumber", "well", "warehouse"]),
  );
});

test("dense housing fills both sides of a shared boundary without revealing unknown lots", () => {
  const block: District = {
    kind: "tenements",
    at: tile(11, 17),
    buildings: [],
  };
  const neighbor: District = { ...block, at: block.at + 1 };
  const pair = (districts: District[]) =>
    planNeighborhoods({ ...view, city: { ...view.city, districts } });
  const connected = pair([block, neighbor]);
  expect(connected.buildings).toHaveLength(24);
  expect(pair([neighbor, block]).buildings).toEqual(connected.buildings);
  const seam = 12 * tilePixels;
  expect(
    connected.buildings.some((piece) => Math.abs(piece.centerX - seam) < 8),
  ).toBe(true);
  const terrain = [...view.terrain];
  terrain[neighbor.at] = null;
  expect(
    planNeighborhoods({
      ...view,
      terrain,
      city: { ...view.city, districts: [block, neighbor] },
    }),
  ).toEqual(plan(block));
});

test("investments clear only nearby houses, in either construction order", () => {
  const block: District = {
    kind: "tenements",
    at: tile(11, 17),
    buildings: [],
  };
  const full = plan(block);
  for (const first of ["well", "warehouse"] as const) {
    const second = first === "well" ? "warehouse" : "well";
    const started = plan({ ...block, buildings: [first] });
    const finished = plan({ ...block, buildings: [first, second] });
    expect(finished.buildings.length).toBeLessThan(full.buildings.length);
    expect(finished.buildings.find((piece) => piece.frame === first)).toEqual(
      started.buildings.find((piece) => piece.frame === first),
    );
    expect(finished.buildings.some((piece) => piece.frame === second)).toBe(
      true,
    );
    for (const piece of finished.buildings) {
      if (piece.frame !== first && piece.frame !== second)
        expect(full.buildings).toContainEqual(piece);
    }
  }
});

test("unexplored neighborhoods leave no paving or buildings", () => {
  expect(plan({ at: tile(0, 0), kind: "shops", buildings: [] })).toEqual({
    yards: [],
    buildings: [],
  });
});
