import type { Graphics } from "pixi.js";
import type { DistrictPreview } from "../../../core/city/placement";
import { valid, x, y } from "../../../core/grid";
import { tilePixels } from "../../camera";

const ink = 0x152128;
function markNeighbor(layer: Graphics, at: number, kind: "farm" | "river") {
  const left = x(at) * tilePixels + 4;
  const top = y(at) * tilePixels + 4;
  layer.rect(left, top, 14, 14).fill(ink);
  if (kind === "farm") {
    layer
      .rect(left + 5, top + 2, 4, 10)
      .rect(left + 2, top + 5, 10, 4)
      .fill(0xa3f6bd);
  } else {
    layer.rect(left + 2, top + 5, 10, 4).fill(0xa6e5ff);
  }
}

export function drawDistrict(layer: Graphics, plan: DistrictPreview | null) {
  layer.clear();
  if (!plan || !valid(plan.at)) return;
  const left = x(plan.at) * tilePixels;
  const top = y(plan.at) * tilePixels;
  const span = tilePixels - 6;
  layer
    .roundRect(left + 3, top + 3, span, span, 7)
    .stroke({ width: 6, color: ink });
  layer
    .roundRect(left + 3, top + 3, span, span, 7)
    .stroke({ width: 2, color: plan.blocked ? 0xff947c : 0xffdb83 });
  if (plan.blocked) {
    layer.rect(left + 15, top, 18, 10).fill(ink);
    layer.rect(left + 18, top + 3, 12, 4).fill(0xff947c);
  }
  for (const at of plan.farms) markNeighbor(layer, at, "farm");
  for (const at of plan.rivers) markNeighbor(layer, at, "river");
}
