import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";

// The atlas packer supplies a transparent 96px frame with ground at y72.
export function paintWorkshop(brush: SKRSContext2D, name: string): boolean {
  if (
    !["smithy", "furnace", "workshop", "merchant", "shop", "lumber"].includes(
      name,
    )
  )
    return false;
  const timber = "#542e29";
  const recess = "#2e1d29";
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
  function shade(top: number, bottom: number, light: string, dark: string) {
    const gradient = brush.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    return gradient;
  }
  function chimney(left: number, top: number) {
    const height = 49 - top;
    block(left, top, 14, height, recess);
    block(left + 1, top + 3, 8, height - 5, "#a85939");
    for (let row = top + 7; row < 42; row += 6) {
      block(left + 1, row, 8, 2, "#6c3931");
      block(left + 1, row + 2, 4, 2, "#dd9052");
    }
    block(left - 2, top, 18, 6, timber);
    block(left - 2, top, 17, 2, "#e7a660");
    block(left + 2, top, 10, 3, recess);
  }
  function hall(roof: "tile" | "slate" | "copper") {
    const [sun, light, dark] = {
      tile: ["#ffd57a", "#d16635", "#752827"],
      slate: ["#d3ccad", "#707882", "#333046"],
      copper: ["#ffe095", "#579488", "#254151"],
    }[roof];
    fill("M16 45L34 22 78 39V65L52 73 16 70Z", timber);
    fill("M20 45L34 25 49 45V68H20Z", shade(33, 68, "#ac5832", "#f6ce83"));
    fill("M54 47L75 41V62L54 68Z", "#935233");
    block(19, 45, 32, 4, timber);
    block(32, 30, 4, 17, timber);
    fill("M9 49L30 18 62 13 86 43 51 53 34 30 16 52Z", recess);
    fill(
      "M10 46L30 17 62 12 85 39 52 48 34 24 15 47Z",
      shade(13, 47, light, dark),
    );
    for (let row = 0; row < 4; row++) {
      const x = 38 + row * 5;
      const y = 22 + row * 6;
      fill(`M${x} ${y}l27 -6 3 3 -28 6Z`, "#291c273d");
      block(x + 5 + (row % 2) * 9, y - 3 - (row % 2) * 2, 7, 2, sun + "77");
    }
    fill("M10 46L30 17 62 12 65 15 34 21 15 46Z", sun);
    fill("M54 54L62 52V60L54 62Z M66 51L73 49V57L66 59Z", recess);
    block(55, 55, 5, 4, "#ffad37");
    block(67, 52, 4, 4, "#ffda66");
    block(25, 50, 18, 21, recess);
    fill("M25 70H43L49 74H22Z", "#cd985c");
  }
  function fire() {
    fill("M17 70V58Q17 45 33 44Q51 45 51 58V71Z", recess);
    fill(
      "M21 69V59Q21 49 33 49Q47 49 47 59V69Z",
      shade(50, 69, "#842728", "#ff7914"),
    );
    fill("M22 68L25 56 30 62 35 51 38 62 44 57 45 68Z", "#ffcf31");
    fill("M26 68L34 58 37 65 42 62 40 69Z", "#fff9a0");
    block(15, 69, 38, 4, timber);
    block(19, 69, 30, 2, "#ff9833");
  }
  function awning(fabric: string) {
    block(13, 52, 5, 22, timber);
    block(68, 51, 5, 22, timber);
    fill("M9 61L19 40 67 38 78 60 75 65 12 66Z", recess);
    for (let stripe = 0; stripe < 5; stripe++) {
      const top = 19 + stripe * 10;
      const foot = 10 + stripe * 13;
      const color = stripe % 2 === 0 ? fabric : "#ffedab";
      fill(
        `M${top} 41h10L${foot + 13} 59v3q-6 6 -13 0V59Z`,
        shade(41, 64, color, stripe % 2 === 0 ? "#74282c" : "#c08a50"),
      );
      block(foot, 57, 13, 3, color);
    }
    block(46, 66, 22, 9, timber);
    block(46, 66, 22, 3, "#e7a554");
    block(49, 63, 7, 5, "#f3b02f");
    block(57, 63, 6, 5, "#acba49");
  }
  function logs() {
    for (let row = 0; row < 3; row++) {
      for (let index = 0; index <= row; index++) {
        const x = 33 + index * 15 - row * 7;
        const y = 42 + row * 13;
        fill(`M${x - 6} ${y - 5}l31 -9 7 2 4 10 -35 10 -8 -3Z`, timber);
        fill(`M${x} ${y - 6}l31 -8 5 3 -31 9Z`, "#bf7234");
        block(x - 6, y - 6, 12, 12, "#eda854");
        block(x - 5, y - 6, 9, 3, "#ffe28a");
        block(x - 2, y - 2, 5, 5, "#a96232");
      }
    }
  }
  brush.save();
  fill("M12 68L48 53 85 57 93 66 61 76 36 79 15 74Z", "#321f2e75");
  fill("M16 65L74 58 83 67 54 75 17 72Z", "#361d27ae");
  switch (name) {
    case "smithy":
      chimney(56, 5);
      hall("slate");
      fire();
      fill("M57 62H88L80 68H76L82 74H61L68 68Z", recess);
      block(57, 61, 28, 3, "#adb6b8");
      break;
    case "furnace":
      chimney(62, 4);
      chimney(39, 13);
      fill("M12 68L23 34 64 26 83 62 52 74Z", recess);
      fill("M15 66L25 35H45L53 70Z", shade(35, 70, "#db8651", "#743434"));
      fill("M46 35L64 30 79 61 54 68Z", "#753736");
      for (const [x, y] of [
        [51, 37],
        [59, 40],
        [55, 45],
        [65, 54],
        [58, 59],
      ]) {
        block(x, y, 7, 3, "#a35036");
        block(x, y + 3, 8, 1, timber);
      }
      fill("M18 34L65 25 69 31 21 41Z M54 51L74 45 76 50 56 56Z", timber);
      fill("M18 34L65 25 67 28 20 37Z", "#ffbd67");
      fire();
      break;
    case "workshop":
      hall("tile");
      block(21, 50, 27, 21, recess);
      for (const x of [21, 41]) {
        block(x, 50, 7, 21, "#ad6736");
        block(x, 51, 2, 19, "#e39749");
      }
      fill("M52 60L73 57 85 61V73L63 77 52 73Z", timber);
      fill("M52 60L73 57 85 61 63 65Z", "#efaf57");
      fill("M54 63L61 66V74L54 72Z M66 66L82 63V71L66 74Z", "#bb7139");
      break;
    case "merchant":
      block(22, 4, 3, 40, timber);
      fill("M23 5L7 9 11 13 6 18 23 16Z", "#ad2f29");
      fill("M23 4L7 8 10 11 23 8Z", "#ffca52");
      hall("copper");
      awning("#eb4537");
      break;
    case "shop":
      brush.translate(0, 10);
      brush.scale(1, 0.86);
      hall("tile");
      awning("#299e9e");
      break;
    case "lumber":
      logs();
      break;
  }
  brush.restore();
  return true;
}
