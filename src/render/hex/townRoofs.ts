import type { Point } from "../../core/hex";
import { variation } from "../study/landscape";

export type Prop = Point & { frame: string; size: number; flip?: boolean };
type RoofBrush = Pick<
  CanvasRenderingContext2D,
  | "save"
  | "restore"
  | "translate"
  | "beginPath"
  | "lineTo"
  | "closePath"
  | "fillStyle"
  | "fill"
  | "fillRect"
  | "createLinearGradient"
>;

// Broad planes carry the roof at 1x. Keep the light on the upper left
// even when the gable changes sides. All dimensions are native pixels.
const roofs = [
  ["#efac63", "#bd582e", "#733227"],
  ["#a1b9c6", "#526d8a", "#293953"],
  ["#df9051", "#a14329", "#632935"],
  ["#edbc75", "#b47642", "#6d412f"],
  ["#94b7ac", "#426b69", "#253d49"],
];
export function rooftop(brush: RoofBrush, prop: Prop) {
  const sample = variation(Math.round(prop.x), Math.round(prop.y));
  const tall = prop.frame === "tenement";
  const modest = prop.frame === "cottage" || prop.frame === "farmhouse";
  const wall = modest ? 4 : tall ? 8 : 6;
  const width = 2 * Math.round(prop.size * 0.36);
  const rise = modest ? 5 : 6 + sample(3);
  const slate = prop.frame === "townhouse" || prop.frame === "villa";
  const [sun, tileColor, shadow] =
    roofs[slate ? 1 : sample(5) === 0 ? sample(5) : tall ? 2 : 0];
  brush.save();
  brush.translate(
    2 * Math.round(prop.x / 2) - width / 2,
    2 * Math.round(prop.y / 2) + 6,
  );
  const gable = prop.flip ? width - 4 : 4;
  function face(points: Point[], color: string | CanvasGradient) {
    brush.beginPath();
    for (const point of points) brush.lineTo(point.x, point.y);
    brush.closePath();
    brush.fillStyle = color;
    brush.fill();
  }
  function band(
    left: number,
    top: number,
    w: number,
    h: number,
    color: string,
  ) {
    brush.fillStyle = color;
    brush.fillRect(left, top, w, h);
  }
  band(0, -3, width + 3, 5, "#26192da0");
  band(0, -wall - 2, width, wall + 2, "#593131");
  band(0, -wall, width - 2, wall - 1, "#a06a46");
  band(gable - 4, -wall, 7, wall - 1, prop.flip ? "#ba8458" : "#d5a669");
  band(gable - 2, -4, 2, 4, "#563332");
  if (tall) band(prop.flip ? 2 : width - 5, -6, 2, 2, "#533335");
  const peak = -wall - rise;
  const slope = brush.createLinearGradient(0, peak, 0, -wall + 1);
  slope.addColorStop(0, sun);
  slope.addColorStop(0.48, tileColor);
  slope.addColorStop(1, shadow);
  face(
    [
      { x: -2, y: 1 - wall },
      { x: 4, y: peak },
      { x: width - 4, y: peak },
      { x: width + 2, y: 1 - wall },
    ],
    slope,
  );
  face(
    [
      { x: gable - 5, y: -wall },
      { x: gable, y: peak + 1 },
      { x: gable + 5, y: -wall },
    ],
    prop.flip ? "#8d5442" : "#c78958",
  );
  face(
    [
      { x: gable - 6, y: 1 - wall },
      { x: gable, y: peak },
      { x: gable + 1, y: peak + 1 },
      { x: gable - 4, y: 1 - wall },
    ],
    sun,
  );
  face(
    [
      { x: gable, y: peak },
      { x: gable + 6, y: 1 - wall },
      { x: gable + 4, y: 1 - wall },
    ],
    shadow,
  );
  band(4, peak, width - 8, 1, sun);
  const eave = prop.flip ? 1 : width - 7;
  band(eave, -wall, 6, 2, "#43273691");
  band(eave + 2, -wall - 3, 3, 1, "#f7ca8640");
  band(gable - 1, -wall - 2, 2, 2, "#623a36aa");
  if (tall) band(gable + 1, -6, 2, 2, "#fbd68b99");
  if (tall || sample(5) === 0) {
    const chimney = prop.flip ? 4 : width - 5;
    band(chimney, peak - 2, 2, 4, "#704438");
    band(chimney, peak - 2, 1, 3, "#dcab7e");
  }
  brush.restore();
}
export const homes = new Set([
  "tenement",
  "rowhouse",
  "townhouse",
  "cottage",
  "villa",
  "farmhouse",
]);

// Punctuate large roof masses with a few shared civic landmarks.
export function belfry(brush: RoofBrush, prop: Prop) {
  const sample = variation(Math.round(prop.x), Math.round(prop.y));
  const height = 24 + sample(7);
  brush.save();
  brush.translate(Math.round(prop.x), Math.round(prop.y) + 6);
  function bar(
    left: number,
    top: number,
    width: number,
    depth: number,
    color: string,
  ) {
    brush.fillStyle = color;
    brush.fillRect(left, top, width, depth);
  }
  const outline = "#443141";
  bar(-7, -height, 15, height + 1, outline);
  bar(-6, -height, 8, height, "#c89664");
  bar(-6, -height, 2, height, "#e6bd80");
  bar(2, -height, 5, height, "#936052");
  for (const offset of [-height + 3, -height + 14]) {
    bar(-7, offset - 2, 15, 2, "#734733");
    bar(-7, offset - 2, 11, 1, "#e5b778");
    for (const left of [-5, -1, 4]) {
      bar(left, offset, 2, 6, outline);
      bar(left, offset + 4, 1, 2, "#ffb451");
    }
  }
  bar(0, -height - 21, 1, 9, outline);
  bar(1, -height - 20, 6, 2, "#ec7732");
  bar(1, -height - 18, 4, 1, "#b13128");
  for (let row = 0; row < 17; row++) {
    const span = Math.floor(1 + row * 0.37 + Math.max(0, row - 12) * 0.8);
    const level = -height - 16 + row;
    bar(-span, level, span * 2 + 1, 1, outline);
    bar(1 - span, level, span, 1, "#557491");
    bar(1, level, span - 1, 1, "#354769");
    if (row > 4) bar(1 - span, level, 2, 1, "#8aa9b6");
  }
  bar(-1, -height - 18, 3, 3, "#ffc769");
  brush.restore();
}
