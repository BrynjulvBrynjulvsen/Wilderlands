import { size, tile, type View } from "../../core/valley";
import { tilePixels } from "../camera";

import { knownGround, variation, type Detail } from "./landscape";
const centerJitterPixels = 2;
const half = tilePixels / 2;
const regionPixels = 3 * tilePixels;
const directions = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
];

export function planForest(view: View) {
  const crowns: Detail[] = [];
  const glades = new Set<number>();
  const terrain = knownGround(view);

  function plant(centerX: number, centerY: number, diameter: number) {
    const sample = variation(centerX, centerY);
    const region = variation(
      Math.floor(centerX / regionPixels),
      Math.floor(centerY / regionPixels),
    );
    const pineChance = region(2) === 0 ? 30 : 75;
    const at = tile(
      Math.floor(centerX / tilePixels),
      Math.floor(centerY / tilePixels),
    );
    crowns.push({
      centerX,
      centerY,
      diameter,
      frame: sample(100) < pineChance ? "pineCrown" : "oakCrown",
      remembered: !view.visible.has(at),
    });
  }

  function addForestCell(column: number, row: number) {
    const cx = column * tilePixels + half;
    const cy = row * tilePixels + half;
    const sample = variation(cx, cy);
    const jitterRange = 2 * centerJitterPixels + 1;
    const centerX = cx + sample(jitterRange) - centerJitterPixels;
    const centerY = cy + sample(jitterRange) - centerJitterPixels;
    plant(centerX, centerY, 40 + sample(5));
    for (const { dx, dy } of directions) {
      const neighbor = terrain(column + dx, row + dy);
      const middleX = cx + dx * half;
      const middleY = cy + dy * half;
      const edge = variation(middleX, middleY);
      if (neighbor === "Forest") {
        // Only the west or north owner plants a shared seam.
        if (dx === 1 || dy === 1)
          plant(middleX + edge(7) - 3, middleY + edge(7) - 3, 36 + edge(6));
      } else if (neighbor !== null) {
        // Jitter along and across the edge independently. Leave the meadow center clear.
        const radius = 9 + edge(7);
        const overhang =
          neighbor === "River"
            ? 4 + edge(4)
            : neighbor === "Meadow"
              ? 3 + edge(7)
              : 9 + edge(5);
        const offset = edge(15) - 7;
        plant(
          middleX + dx * (overhang - radius) - dy * offset,
          middleY + dy * (overhang - radius) + dx * offset,
          radius * 2,
        );
      }
    }
  }

  function addCorner(column: number, row: number) {
    const touching = [
      terrain(column - 1, row - 1),
      terrain(column, row - 1),
      terrain(column - 1, row),
      terrain(column, row),
    ];
    // A corner sprite spans all four tiles. Avoid painting into fog.
    if (touching.includes(null)) return;
    const count = touching.filter((ground) => ground === "Forest").length;
    const cx = column * tilePixels;
    const cy = row * tilePixels;
    const sample = variation(cx, cy);
    if (touching.some((ground) => ground !== "Meadow" && ground !== "Forest")) {
      if (!count || touching.includes("Meadow")) return;
      const forestIndex = touching.indexOf("Forest");
      const inset = touching.includes("River") ? 8 : 4;
      plant(
        cx + (forestIndex % 2 === 0 ? -inset : inset),
        cy + (forestIndex < 2 ? -inset : inset),
        22 + sample(7),
      );
      return;
    }
    if (count === 4) plant(cx, cy, 39 + sample(7));
    // Three wooded quadrants round an inward corner. Diagonal pairs stay separate.
    if (count === 3)
      plant(cx + sample(5) - 2, cy + sample(5) - 2, 26 + sample(6));
    if (count === 2) {
      const [northwest, northeast, southwest] = touching;
      const verticalEdge = northwest === southwest;
      const horizontalEdge = northwest === northeast;
      if (!verticalEdge && !horizontalEdge) return;
      const inset = 1 + sample(12);
      const sign = northwest === "Forest" ? -1 : 1;
      plant(
        cx + (verticalEdge ? sign * inset : 0),
        cy + (horizontalEdge ? sign * inset : 0),
        22 + sample(10),
      );
    }
  }

  function isEnclosedByForest(column: number, row: number) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && terrain(column + dx, row + dy) !== "Forest")
          return false;
      }
    }
    return true;
  }

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const ground = terrain(column, row);
      if (ground === "Forest") addForestCell(column, row);
      if (ground === "Meadow" && isEnclosedByForest(column, row))
        glades.add(tile(column, row));
      if (column && row) addCorner(column, row);
    }
  }

  return { crowns, glades };
}
