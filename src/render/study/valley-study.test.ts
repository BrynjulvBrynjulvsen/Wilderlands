import { expect, test } from "vitest";
import { mkdir } from "node:fs/promises";
import { tile } from "../../core/grid";
import { center } from "../../../scripts/city-study";
import { drawValleyStudy } from "../../../scripts/valley-study";

test("the valley comparison keeps Highkeep fixed and gives six equal steps around each hex", () => {
  const keep = tile(10, 16);
  expect(center("hex", keep)).toEqual(center("square", keep));
  for (const row of [15, 16]) {
    const origin = center("hex", tile(10, row));
    const east = center("hex", tile(11, row));
    const south = center("hex", tile(10, row + 1));
    const step = east.x - origin.x;
    expect(step * (south.y - origin.y)).toBeCloseTo(96 * 96);
    const diagonal = row % 2 === 0 ? 9 : 11;
    for (const at of [
      tile(9, row),
      tile(11, row),
      tile(10, row - 1),
      tile(10, row + 1),
      tile(diagonal, row - 1),
      tile(diagonal, row + 1),
    ]) {
      const next = center("hex", at);
      expect(Math.hypot(next.x - origin.x, next.y - origin.y)).toBeCloseTo(
        step,
      );
    }
  }
});
test.runIf(process.env.VALLEY_STUDY === "1")(
  "compare the developed valley on equal-area grids",
  async () => {
    await mkdir("art/proofs", { recursive: true });
    await drawValleyStudy();
  },
  30000,
);
