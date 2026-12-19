import type { Graphics } from "pixi.js";
import { x, y } from "../core/grid";
import type { WardPreview, Wardstone } from "../core/wardstone";
import { tilePixels } from "./camera";

// Offset the rune to keep the centre clear for Vaelith and the site illustration.
export function drawStone(marker: Graphics, stone: Wardstone | null) {
  marker.clear();
  if (!stone) return;
  marker.position.set(
    x(stone.at) * tilePixels + 4,
    y(stone.at) * tilePixels + 3,
  );
  const glow = stone.status === "active" ? 0x95ffdb : 0x8b9493;
  marker
    .rect(0, 15, 15, 4)
    .rect(2, 4, 11, 12)
    .rect(4, 2, 7, 2)
    .rect(6, 0, 3, 2)
    .fill(0x142529);
  marker.rect(2, 16, 11, 2).rect(4, 5, 7, 10).rect(6, 3, 3, 2).fill(0x788a86);
  marker.rect(8, 5, 3, 10).rect(5, 7, 5, 5).fill(0x31494c);
  marker
    .rect(7, 4, 1, 2)
    .rect(6, 6, 3, 1)
    .rect(5, 7, 1, 4)
    .rect(9, 7, 1, 4)
    .rect(6, 11, 3, 1)
    .rect(7, 12, 1, 2)
    .fill(glow);
  marker.rect(7, 8, 1, 2).fill(0xfff7d7);
}

export function drawChanges(layer: Graphics, preview: WardPreview | null) {
  layer.clear();
  if (!preview) return;
  function mark(tiles: ReadonlySet<number>, kind: "gain" | "loss") {
    if (!tiles.size) return;
    for (const at of tiles) {
      const left = x(at) * tilePixels + tilePixels - 15;
      const top = y(at) * tilePixels + 4;
      layer.roundRect(left, top, 12, 12, 4);
    }
    layer.fill({ color: 0x0b1921, alpha: 0.86 });
    for (const at of tiles) {
      const left = x(at) * tilePixels + tilePixels - 15;
      const top = y(at) * tilePixels + 4;
      layer.rect(left + 2, top + 5, 8, 2);
      if (kind === "gain") layer.rect(left + 5, top + 2, 2, 8);
    }
    layer.fill(kind === "gain" ? 0x99ffcf : 0xff9e82);
  }
  mark(preview.gained, "gain");
  mark(preview.lost, "loss");
}
