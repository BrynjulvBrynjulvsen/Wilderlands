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

test("a roadside smithy keeps its forge and lumber clear of both lanes after investment", () => {
  const smithies: District = { at: road, kind: "smithies", buildings: [] };
  const initial = plan(smithies);
  const developed = plan({ ...smithies, buildings: ["well", "warehouse"] });
  expect(developed.yards).toEqual(initial.yards);
  expect(developed.buildings.map((piece) => piece.frame).sort()).toEqual([
    "lumber",
    "smithy",
    "warehouse",
    "well",
  ]);
  for (const piece of developed.buildings) {
    if (piece.frame === "smithy" || piece.frame === "lumber")
      expect(initial.buildings).toContainEqual(piece);
    expect([11, 37]).toContain(piece.centerX % tilePixels);
    expect([11, 37]).toContain(piece.centerY % tilePixels);
  }
});

test("unexplored neighborhoods leave no paving or buildings", () => {
  expect(plan({ at: tile(0, 0), kind: "shops", buildings: [] })).toEqual({
    yards: [],
    buildings: [],
  });
});
