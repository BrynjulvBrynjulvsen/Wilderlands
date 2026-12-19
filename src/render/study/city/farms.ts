import { size, x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation, type Detail } from "../landscape";

type FarmPiece = Omit<Detail, "frame"> & {
  frame: "barley" | "vegetables" | "oats" | "farmhouse" | "granary";
};

// Each holding has its own stable field boundaries. Sow a connecting strip
// on east and south edges so each shared boundary is covered once.
export function planFarms(view: View) {
  const fields: FarmPiece[] = [];
  const buildings: FarmPiece[] = [];
  const farms = new Set(
    view.city.districts
      .filter(({ at, kind }) => kind === "farm" && view.terrain[at])
      .map(({ at }) => at),
  );
  for (const at of farms) {
    const sample = variation(x(at), y(at));
    const centerX = x(at) * tilePixels + tilePixels / 2;
    const centerY = y(at) * tilePixels + tilePixels / 2;
    const remembered = !view.visible.has(at);
    const greenPlot = sample(4);
    const mirrored = sample(2) === 1;
    for (let plot = 0; plot < 4; plot++) {
      const right = plot % 2 === 1;
      const lower = plot >= 2;
      fields.push({
        frame:
          plot === greenPlot
            ? "vegetables"
            : sample(3) === 0
              ? "oats"
              : "barley",
        centerX: centerX + (right ? 10 : -10) + sample(5) - 2,
        centerY: centerY + (lower ? 10 : -10) + sample(5) - 2,
        diameter: 26 + sample(4),
        remembered,
        mirrored: lower ? !mirrored : mirrored,
      });
    }
    // Adding a neighbor must never relocate existing buildings.
    const eastOffset = variation(centerX, centerY)(13) - 6;
    const southOffset = variation(centerY, centerX)(15) - 7;
    if (x(at) < size - 1 && farms.has(at + 1))
      fields.push({
        frame: "oats",
        centerX: centerX + tilePixels / 2,
        centerY: centerY + eastOffset,
        diameter: 22,
        remembered,
      });
    if (farms.has(at + size))
      fields.push({
        frame: "barley",
        centerX: centerX + southOffset,
        centerY: centerY + tilePixels / 2,
        diameter: 23,
        remembered,
        mirrored,
      });
    const side = sample(2) ? 1 : -1;
    buildings.push({
      frame: "farmhouse",
      centerX: centerX + side * (4 + sample(6)),
      centerY: centerY - 7 + sample(9),
      diameter: 21,
      remembered,
    });
    buildings.push({
      frame: "granary",
      centerX: centerX - side * (7 + sample(5)),
      centerY: centerY + 3 + sample(8),
      diameter: 15,
      remembered,
    });
  }
  return { fields, buildings };
}
export type FarmPlan = ReturnType<typeof planFarms>;
