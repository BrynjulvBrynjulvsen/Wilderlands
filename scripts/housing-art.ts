import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";

const roofs = {
  clay: ["#ffd087", "#db6938", "#973a2c", "#572431"],
  slate: ["#c6dcda", "#7094a2", "#405976", "#242a42"],
  straw: ["#ffe49a", "#d89c43", "#a65728", "#552d28"],
};

function painter(brush: SKRSContext2D) {
  function fill(path: string, color: SKRSContext2D["fillStyle"]) {
    brush.fillStyle = color;
    brush.fill(new Path2D(path));
  }
  function block(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
  ) {
    brush.fillStyle = color;
    brush.fillRect(x, y, width, height);
  }

  function shrub(x: number, y: number) {
    fill(`M${x} ${y}l-6 -1 -2 -6 6 2 6 -5 1 4 4 -1 -3 8Z`, "#283628");
    block(x - 6, y - 7, 9, 7, "#596e2c");
    block(x - 3, y - 9, 5, 5, "#98a634");
    block(x - 5, y - 7, 3, 2, "#e4ca53");
  }

  // Local origin is the threshold. Each storey raises the entire roof.
  function house({
    x,
    y,
    scale,
    floors,
    roof,
  }: {
    x: number;
    y: number;
    scale: number;
    floors: number;
    roof: keyof typeof roofs;
  }) {
    brush.save();
    brush.translate(x, y);
    brush.scale(scale, scale);
    const [ridge, sun, tile, dark] = roofs[roof];
    const timber = "#48282a";
    const eaves = -16 * floors - 5;
    fill("M-24 -7L39 -19 56 -8 31 3 7 5 -18 3Z", "#261d29a1");
    fill(`M-20 0V${eaves}h65V-8L19 1Z`, timber);
    fill(`M19 -4V${eaves}h23V-11Z`, "#a66643");
    block(-17, eaves, 33, -eaves - 4, "#f5cc85");
    for (let level = 0; level < floors; level++) {
      const top = -17 - level * 16;
      block(-19, top - 3, 38, 3, timber);
      block(-17, top, 33, 2, "#bd7743");
      for (const left of [-13, 6]) {
        block(left, top + 3, 7, 9, timber);
        block(left + 1, top + 4, 4, 5, "#323043");
        block(left + 1, top + 4, 3, 3, "#ef9d37");
        block(left - 1, top + 11, 9, 2, "#925133");
      }
      for (const left of [21, 32]) {
        const lintel = top - (left === 21 ? 1 : 5);
        block(left, lintel, 6, 8, "#392331");
        block(left + 1, lintel + 2, 2, 4, "#9b5841");
        block(left - 1, lintel + 8, 7, 1, "#d19761");
      }
    }
    fill("M-6 0V-11Q0 -19 6 -11V0Z", "#352034");
    block(-4, -10, 5, 10, "#79412b");
    block(-9, 0, 18, 3, "#c79a65");
    block(-11, 3, 22, 2, "#855841");

    brush.translate(0, eaves);
    fill("M-24 4L0 -21 24 4Z", timber);
    fill("M-15 -1L0 -17 15 -1Z", "#ffe6a3");
    block(-3, -11, 6, 10, timber);
    fill("M-26 4L-5 -22 23 -30 51 -4 18 6 -3 -16 -20 6Z", dark);
    fill("M-26 0L-5 -22 22 -30 47 -7 19 1 -4 -19 -19 1Z", sun);
    const slope = brush.createLinearGradient(0, -28, 6, 0);
    slope.addColorStop(0, sun);
    slope.addColorStop(1, tile);
    fill("M-4 -21L22 -29 47 -7 19 1Z", slope);
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 4; column++) {
        const left = 1 + row * 4 + column * 6;
        const top = -20 + row * 4 - column * 2;
        block(
          left,
          top,
          5,
          2,
          (row + column * 2) % 3 ? dark + "55" : ridge + "77",
        );
      }
    }
    fill("M-6 -22L22 -30 26 -28 -3 -19Z", ridge);
    block(22, -32, 9, 15, timber);
    block(22, -32, 5, 14, "#d5996c");
    block(20, -34, 13, 5, "#753a2e");
    block(20, -34, 11, 2, "#ffd590");
    brush.restore();
  }

  function garden() {
    fill("M9 33L81 32 90 67 72 74 19 75Z", "#4128229c");
    fill("M13 33L77 33 82 67 15 69Z", "#8f5731");
    function fence(left: number, top: number, spans: number) {
      block(left, top + 4, spans * 14, 5, "#502f26");
      block(left, top + 4, spans * 14, 2, "#e8b360");
      for (let post = 0; post <= spans; post++) {
        block(left + post * 14, top, 5, 14, "#6b3927");
        block(left + post * 14, top, 3, 11, "#d6944b");
        block(left + post * 14, top, 5, 2, "#ffe49a");
      }
    }
    fence(11, 21, 5);
    for (const y of [41, 54, 67]) {
      for (const x of [19, 33, 60, 74]) {
        shrub(x, y + ((x + y) % 3) - 1);
        block(x + 2, y - 6, 4, 4, y === 54 ? "#f49b29" : "#c6d35a");
      }
    }
    fence(8, 59, 2);
    fence(56, 59, 2);
  }
  return { house, shrub, garden };
}

export function paintHousing(brush: SKRSContext2D, name: string): boolean {
  const { house, shrub, garden } = painter(brush);
  switch (name) {
    case "garden":
      garden();
      return true;
    case "cottage":
      house({ x: 36, y: 72, scale: 1, floors: 1, roof: "straw" });
      break;
    case "villa":
      house({ x: 46, y: 63, scale: 0.8, floors: 1, roof: "slate" });
      house({ x: 30, y: 72, scale: 0.83, floors: 1, roof: "clay" });
      break;
    case "townhouse":
      house({ x: 36, y: 72, scale: 1, floors: 2, roof: "slate" });
      break;
    case "rowhouse":
      house({ x: 54, y: 66, scale: 0.7, floors: 2, roof: "clay" });
      house({ x: 26, y: 72, scale: 0.72, floors: 2, roof: "clay" });
      break;
    case "tenement":
      house({ x: 49, y: 65, scale: 0.72, floors: 3, roof: "slate" });
      house({ x: 31, y: 72, scale: 0.8, floors: 3, roof: "clay" });
      break;
    default:
      return false;
  }
  shrub(16, 73);
  shrub(66, 70);
  shrub(74, 67);
  return true;
}
