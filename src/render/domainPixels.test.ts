import { expect, test } from "vitest";
import { paintJunction, type Junction } from "./domainPixels";
import { tilePixels } from "./camera";

function opacity(junction: Junction) {
  const pixels = paintJunction(junction);
  return (column: number, row: number) =>
    pixels?.[4 * (row * tilePixels + column) + 3] ?? 0;
}

test("round both a protruding holding and the matching inlet", () => {
  const tip = opacity({ nw: "held", ne: "wild", sw: "wild", se: "wild" });
  const inlet = opacity({ nw: "wild", ne: "held", sw: "held", se: "held" });
  expect(tip(23, 23)).toBe(0);
  expect(inlet(23, 23)).toBeGreaterThan(0);
  for (const sample of [tip, inlet]) {
    expect(sample(18, 18)).toBeGreaterThan(200);
    expect(sample(23, 0)).toBeGreaterThan(200);
    expect(sample(0, 23)).toBeGreaterThan(200);
  }
});

test("diagonal tips leave open ground between the two holdings", () => {
  const diagonal = opacity({ nw: "held", ne: "wild", sw: "wild", se: "held" });
  expect(diagonal(23, 23)).toBe(0);
  expect(diagonal(24, 24)).toBe(0);
  expect(diagonal(18, 18)).toBeGreaterThan(200);
  expect(diagonal(29, 29)).toBeGreaterThan(200);
});

test("unknown ground stays transparent and creates no frontier", () => {
  const fog = opacity({ nw: "held", ne: "unknown", sw: "held", se: "unknown" });
  const inside = opacity({ nw: "held", ne: "held", sw: "held", se: "held" });
  for (let row = 0; row < tilePixels; row++) {
    expect(fog(24, row)).toBe(0);
    expect(fog(23, row)).toBe(0);
    expect(fog(0, row)).toBe(inside(0, row));
  }
  expect(inside(0, 0)).not.toBe(inside(1, 0));
  expect(inside(0, 0)).toBe(inside(44, 44));
});

test("fog across a diagonal leaves the visible bend round", () => {
  const bend = opacity({ nw: "held", ne: "wild", sw: "wild", se: "unknown" });
  expect(bend(18, 18)).toBeGreaterThan(200);
  expect(bend(20, 20)).toBeLessThan(200);
  expect(bend(24, 24)).toBe(0);
});
