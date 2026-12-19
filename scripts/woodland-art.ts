import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";

// Offline 96px frames. Keep the path south of the footing at (48,72) open.
function palette(brush: SKRSContext2D) {
  function fill(path: string, color: SKRSContext2D["fillStyle"]) {
    brush.fillStyle = color;
    brush.fill(new Path2D(path));
  }
  function shade(top: number, bottom: number, light: string, dark: string) {
    const gradient = brush.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    return gradient;
  }
  return { fill, shade };
}

function logPile(brush: SKRSContext2D) {
  const { fill } = palette(brush);
  fill("M-6 4L20 -8 31 0 13 8 -4 7Z", "#251e23aa");
  for (const [x, y] of [
    [0, 0],
    [10, 1],
    [5, -8],
  ]) {
    brush.save();
    brush.translate(x, y);
    fill("M-4 -4L13 -11Q20 -10 18 -2L2 6Q-8 7 -4 -4Z", "#381f24");
    fill("M-2 -4L13 -10 17 -7 3 0Z", "#98512b");
    fill("M-2 -4L13 -10 15 -9 0 -2Z", "#e09849");
    fill("M-4 -1Q-3 -6 2 -4Q6 0 2 4Q-4 5 -4 -1Z", "#ffd893");
    fill("M-2 0L0 -2 2 0 1 2 -2 1Z", "#b56536");
    brush.restore();
  }
}

function clearing(brush: SKRSContext2D) {
  const { fill, shade } = palette(brush);
  fill(
    "M8 41L24 35 22 26 53 30 72 24 79 41 85 55 78 54 81 70 55 68 46 79 25 71 9 74 15 60Z",
    "#88572da8",
  );
  fill("M14 49L30 33 57 35 76 30 68 48 78 57 63 65 38 62 26 69Z", "#d5994e91");
  for (let chip = 0; chip < 60; chip++) {
    brush.fillStyle = ["#ffdc87bd", "#4b322d8f", "#dba056b8"][chip % 3];
    brush.fillRect(
      10 + ((chip * 29) % 74),
      29 + ((chip * 17) % 43),
      (chip % 4) + 2,
      2,
    );
  }
  for (const [x, y, scale] of [
    [31, 33, 0.82],
    [67, 39, 1],
    [22, 62, 1.1],
  ]) {
    brush.save();
    brush.translate(x, y);
    brush.scale(scale, scale);
    fill("M-11 6L8 2 18 10 2 13 -9 11Z", "#35211fa1");
    fill(
      "M-9 0H9L8 4 13 10 6 9 4 12 -2 9 -12 11 -8 5Z",
      shade(0, 11, "#b46435", "#402221"),
    );
    fill("M-7 0H-3L-4 7 -10 9Z", "#d48945");
    fill("M-9 0C-10 -7 10 -7 9 0C8 6 -9 6 -9 0Z", "#ffe39b");
    fill("M-5 0Q0 -5 6 0Q1 3 -5 0Z", "#bf743b");
    brush.restore();
  }
  brush.translate(56, 67);
  logPile(brush);
}

function lumberMill(brush: SKRSContext2D) {
  const { fill, shade } = palette(brush);
  fill("M9 63L27 50 72 48 89 64 76 71 50 76 20 72Z", "#2e2025a9");
  fill("M16 39L40 15 77 40 77 64 49 72 16 66Z", "#321e22");
  fill("M20 40L37 22 55 42V66L20 62Z", shade(29, 63, "#f5b25c", "#8d452b"));
  fill("M25 62V43H50V67Z", "#301d24");
  fill("M60 44L73 41V62L60 66Z", "#79342b");
  fill("M9 42L34 12 65 9 86 41 54 48 35 24 14 46Z", "#38222c");
  fill("M35 14L64 10 82 37 55 42Z", shade(12, 42, "#fa9b48", "#982e20"));
  fill("M40 22L69 17 70 20 42 25Z M48 33L76 28 78 31 50 36Z", "#793128");
  fill(
    "M10 41L34 11 65 8 68 13 36 17 13 43Z M35 17L40 18 57 42 53 42Z",
    "#ffce74",
  );
  // Bright teeth stand against the open bay.
  brush.save();
  brush.translate(38, 55);
  for (let tooth = 0; tooth < 14; tooth++) {
    fill("M-4 -10L2 -15 3 -9Z", "#f2f2d7");
    brush.rotate(Math.PI / 7);
  }
  fill(
    "M-12 0A12 12 0 1 1 12 0A12 12 0 1 1 -12 0Z",
    shade(-10, 10, "#fffbdc", "#7195a0"),
  );
  fill("M-4 0A4 4 0 1 1 4 0A4 4 0 1 1 -4 0Z", "#492b27");
  brush.restore();
  fill("M15 59L53 63V71L15 67Z", "#5a2a20");
  fill("M15 59L53 63V66L15 62Z", "#f6b85f");
  brush.translate(57, 69);
  logPile(brush);
}

function treehouse(brush: SKRSContext2D) {
  const { fill, shade } = palette(brush);
  fill("M20 66L48 57 78 67 67 73 43 77Z", "#251e28a1");
  fill(
    "M28 73Q48 58 14 36L31 40 44 51 47 23 56 48 79 29 73 45Q46 56 69 72L52 69 45 75 42 69Z",
    "#462526",
  );
  fill("M31 70Q48 64 32 48L48 54 44 66Z M53 56L65 46 57 58Z", "#bd7537");
  for (const [x, y] of [
    [11, 34],
    [60, 26],
    [57, 42],
    [14, 47],
  ]) {
    brush.save();
    brush.translate(x, y);
    fill(
      "M-3 3L0 -5 6 -6 8 -12 16 -9 21 -12 27 1 25 7 15 11 5 7Z",
      shade(-10, 8, "#a6bf38", "#164736"),
    );
    fill(
      "M0 -2L2 -6 8 -7 10 -11 14 -9 9 -4 6 -4 4 0Z M16 -4L21 -8 22 -4 18 -2Z",
      "#d0db60",
    );
    brush.restore();
  }
  fill("M29 29H67V50Q49 61 29 50Z", "#5d3622");
  fill("M32 32H63V49Q48 57 32 49Z", shade(34, 52, "#b77330", "#ffda87"));
  fill("M41 54V44Q47 30 54 44V54Z", "#39212b");
  fill("M44 49V44L48 40 51 44V49Z", "#fff7ac");
  fill("M20 31Q40 26 49 4Q55 25 76 31Q50 45 20 31Z", "#18303a");
  fill(
    "M20 29Q40 25 49 4Q55 24 76 29Q50 40 20 29Z",
    shade(10, 35, "#6ae4be", "#14616b"),
  );
  fill("M22 29Q40 24 49 6L39 28 31 31Z", "#8ee0a7");
  fill("M19 28Q47 39 77 28Q50 44 19 28Z M44 10L49 2 52 10 48 15Z", "#ffdf79");
  fill("M22 45Q46 57 74 45L69 54Q48 65 27 54Z", "#542824");
  fill("M22 45Q46 57 74 45L72 49Q46 60 24 49Z", "#ffcf70");
  fill("M42 54H54L57 73H38Z", "#49252a");
  fill("M42 55H53V58H42Z M41 61H54V64H41Z M40 68H55V71H40Z", "#e1a458");
}

const woodlandPainters = new Map([
  ["lumberMill", lumberMill],
  ["treehouse", treehouse],
  ["clearing", clearing],
]);

export function paintWoodland(brush: SKRSContext2D, name: string): boolean {
  const paint = woodlandPainters.get(name);
  if (!paint) return false;
  brush.save();
  paint(brush);
  brush.restore();
  return true;
}
