import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";

// Native atlas pixels. The road meets the court at (48, 60).
export function paintHighkeep(brush: SKRSContext2D) {
  type Paint = SKRSContext2D["fillStyle"];
  function fill(path: string, color: Paint) {
    brush.fillStyle = color;
    brush.fill(new Path2D(path));
  }
  function band(left: number, right: number, colors: string[]) {
    const gradient = brush.createLinearGradient(left, 0, right, 0);
    colors.forEach((color, index) =>
      gradient.addColorStop(index / (colors.length - 1), color),
    );
    return gradient;
  }
  function limestone(left: number, right: number) {
    return band(left, right, [
      "#978498",
      "#f9e8bd",
      "#dfc8a0",
      "#ab9391",
      "#756685",
      "#47415e",
    ]);
  }
  const dark = "#271e38";
  const gold = band(29, 67, [
    "#89422b",
    "#ffe692",
    "#f6b745",
    "#b6682d",
    "#763938",
  ]);
  function courtyard() {
    fill(
      "M11 74 Q15 56 49 56 Q75 55 94 75 Q95 88 57 90 Q12 91 11 74",
      "#22192957",
    );
    fill(
      "M16 71 Q15 57 47 55 Q79 56 82 71 Q81 86 48 87 Q14 86 16 71",
      "#312639bd",
    );
    fill(
      "M17 69 Q18 56 47 54 Q77 55 79 69 Q73 80 48 82 Q24 80 17 69",
      limestone(16, 79),
    );
    fill(
      "M20 69 Q22 59 48 58 Q73 59 76 69 Q71 77 48 79 Q25 78 20 69",
      "#736068",
    );
    fill("M26 66 Q32 60 49 61 L74 71 Q64 80 39 78 L25 72", "#514457");
  }
  function shaft() {
    fill("M32 41 H63 L65 63 L69 72 Q52 82 27 73 L31 64Z", dark);
    fill("M34 43 H61 L63 63 L67 71 Q47 79 29 71 L33 62Z", limestone(30, 64));
    // Stagger highlights over the battered masonry.
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 6; column++) {
        const x = 34 + column * 4 + (row % 2) * 2;
        const y = 49 + row * 3 + Math.round(2 * Math.cos((x - 47) / 10));
        brush.fillStyle =
          (column + row * 3) % 5 < 2 ? "#67465348" : "#fff4d34d";
        brush.fillRect(x, y, 3, 1);
      }
    }
    fill("M32 60 Q44 65 63 60 V63 Q45 68 32 63Z", "#57405a");
    fill("M32 60 Q44 65 63 60 V61 Q45 66 32 61Z", "#f4d69f");
    fill("M38 58 V53 L40 50 L42 53 V59Z M52 59 V53 L54 51 L56 53 V58Z", dark);
    fill("M39 57 V54 L40 53 V57Z M53 58 V54 L54 53 V58Z", "#ffb645");
    fill("M60 49 L67 46 V69 L63 65 L60 70Z", "#381749");
    fill("M61 49 L66 48 V65 L63 62 L61 66Z", "#784697");
    fill("M63 52 L65 56 L63 60 L62 56Z", "#ffcf59");
  }
  function lantern() {
    fill("M27 30 H69 L66 44 L60 50 Q48 55 35 50 L29 44Z", dark);
    fill("M29 36 H67 L65 44 Q48 52 31 44Z", limestone(27, 68));
    for (const [x, y, width] of [
      [30, 33, 4],
      [36, 35, 6],
      [45, 36, 6],
      [54, 35, 6],
      [62, 33, 4],
    ]) {
      brush.save();
      brush.translate(x, y);
      brush.scale(width / 6, 1);
      fill("M0 9 V3 L3 0 L6 3 V9Z", "#172542");
      fill("M1 9 V4 L3 2 L5 4 V9Z", "#39c6df");
      fill("M2 8 V5 L3 4 L4 5 V8Z", "#dcffff");
      brush.restore();
    }
    fill("M27 40 Q47 49 69 40 L67 45 Q49 54 29 45Z", "#42283a");
    fill("M27 40 Q47 49 69 40 L68 43 Q48 51 28 43Z", gold);
    fill("M30 41 Q41 45 54 44 Q42 47 30 42Z", "#fff29d");
  }
  function spire() {
    fill(
      "M48 9 C44 17 39 25 25 31 L26 34 Q48 43 70 34 L71 31 Q56 24 48 9",
      dark,
    );
    fill(
      "M48 10 Q42 24 26 31 Q47 40 70 31 Q56 24 48 10",
      band(27, 68, [
        "#353473",
        "#647dc2",
        "#4656aa",
        "#343079",
        "#211e51",
        "#161836",
      ]),
    );
    fill("M48 12 Q45 22 39 29 L33 31 Q43 21 48 12", "#97b8e4");
    fill("M49 14 Q54 28 60 33 L52 34Z", "#242159");
    fill("M36 25 Q46 30 60 25 L62 27 Q48 32 34 27Z", "#2521509c");
    fill("M40 22 Q49 25 56 22 L57 23 Q48 27 39 23Z", gold);
    fill("M25 30 Q48 39 71 30 L70 32 Q47 41 26 32Z", gold);
    fill("M47 24 L51 31 L47 36 L43 31Z", "#9a4e2f");
    fill("M47 25 L50 31 L47 34 L44 31Z", "#ffcf58");
    fill("M47 28 L48 31 L47 33 L46 31Z", "#fdfff4");
    // Gilded crescent above the roof cap.
    fill(
      "M46 3 Q39 11 47 13 L44 18 Q48 20 52 18 L49 13 Q55 12 54 6 Q47 13 46 3",
      dark,
    );
    fill(
      "M47 3 Q40 7 46 12 L45 17 L51 17 L49 12 Q54 11 54 6 Q48 13 47 3",
      "#ffbb38",
    );
    fill("M47 3 Q43 7 46 10 L48 11 Q45 7 47 3", "#fff2ad");
  }
  function gate() {
    fill(
      "M16 65 Q20 73 43 74 H55 Q72 73 80 65 L79 76 Q70 86 48 85 Q24 84 17 76Z",
      dark,
    );
    fill(
      "M17 66 Q23 74 47 75 Q72 74 79 66 L78 74 Q69 83 47 83 Q24 82 18 74Z",
      limestone(14, 77),
    );
    fill(
      "M17 65 Q27 74 47 73 Q68 74 79 65 V68 Q69 77 47 76 Q26 76 17 68Z",
      "#e2c597",
    );
    for (const [x, y] of [
      [18, 64],
      [24, 68],
      [31, 70],
      [60, 71],
      [67, 69],
      [74, 65],
    ]) {
      brush.fillStyle = "#5c4960";
      brush.fillRect(x, y, 5, 6);
      brush.fillStyle = "#e5cfac";
      brush.fillRect(x, y, 4, 5);
      brush.fillStyle = "#fff1ca";
      brush.fillRect(x, y, 5, 2);
    }
    brush.save();
    brush.translate(9.5, 17);
    brush.scale(0.8, 0.8);
    fill("M35 85 L37 68 L47 62 L58 68 L60 85Z", dark);
    fill("M37 84 L38 69 L47 64 L57 69 L58 84Z", limestone(36, 57));
    fill("M34 71 L47 61 L61 71 L55 70 L47 66 L39 71Z", "#343268");
    fill("M41 84 V74 Q47 65 53 74 V84Z", dark);
    fill("M43 83 V75 Q47 69 51 75 V83Z", "#a24225");
    fill("M44 82 V76 Q47 71 49 76 V82Z", "#ffbf42");
    fill("M45 82 V77 L47 75 L48 82Z", "#ffed99");
    fill("M36 70 L47 62 L59 70 L47 64Z", "#eab963");
    fill("M46 67 L48 67 L48 70 L46 70Z", "#ffeb96");
    brush.restore();
    fill("M41 82 H53 L58 89 H35Z", "#625063");
    fill(
      "M41 82 H53 L54 84 H40Z M39 85 H55 L56 87 H37Z M36 88 H57 L58 90 H35Z",
      limestone(35, 59),
    );
  }
  function approach() {
    // The east lane curls around the wall to the south-facing gate.
    fill("M81 56 Q97 83 59 90 L35 91 L39 86 Q86 82 76 57Z", "#85593572");
    fill("M82 58 Q92 83 57 89 L35 90 L38 87 Q85 83 78 58Z", "#c9955bc7");
    for (let i = 0; i < 82; i++) {
      const angle = i * 0.022;
      const radius = 37 + Math.sin(i * 23) * 4;
      const x = 46 + Math.cos(angle) * radius;
      const y = 61 + Math.sin(angle) * radius * 0.72;
      brush.fillStyle = i % 3 ? "#efd09188" : "#72504799";
      brush.fillRect(Math.round(x), Math.round(y), 2, 1);
    }
  }
  function garden() {
    for (const [x, y, height] of [
      [15, 74, 22],
      [23, 82, 17],
      [71, 80, 15],
      [32, 86, 8],
      [13, 78, 11],
      [65, 85, 9],
      [18, 83, 8],
    ]) {
      brush.save();
      brush.translate(x, y);
      brush.scale(1, height / 22);
      fill("M-6 1 L0 -4 L11 2 L0 5Z", "#231c3485");
      fill("M-1 1 V-4 Q-9 -5 0 -23 Q9 -5 1 -3 V1Z", "#213335");
      fill("M-3 -6 L-5 -8 L-3 -16 L0 -22 L3 -13 L2 -7Z", "#426036");
      fill("M-4 -9 L-3 -16 L0 -21 L-1 -15 L1 -14 L-2 -13 L-1 -10Z", "#838f32");
      fill("M-3 -16 L0 -21 L-1 -16Z M-4 -12 L-2 -14 L-3 -11Z", "#dcce54");
      brush.restore();
    }
  }
  function weathering() {
    // Break up the broad planes without disturbing the silhouette.
    brush.save();
    brush.globalCompositeOperation = "source-atop";
    for (let fleck = 0; fleck < 560; fleck++) {
      const x = 11 + ((fleck * 23) % 74);
      const y = 15 + ((fleck * 37) % 70);
      brush.fillStyle = fleck % 3 ? "#311a3742" : "#ffe7ac6b";
      brush.fillRect(x, y, 1 + (fleck % 2), 1);
    }
    brush.restore();
  }
  function wornStone() {
    for (let i = 0; i < 108; i++) {
      const x = 32 + ((i * 19) % 32);
      const y = 49 + ((i * 17) % 23);
      brush.fillStyle = i % 3 ? "#4d344722" : "#fff7cf52";
      brush.fillRect(x, y, 1 + (i % 3), 1);
    }
    fill(
      "M30 67 L32 50 L35 49 L34 66 L32 72 L28 72Z M57 68 V50 L60 49 L62 66Z",
      "#675874",
    );
    fill("M29 69 L31 52 L33 51 L32 65Z M57 66 V51 L59 50Z", "#f0d3a1");
  }
  courtyard();
  approach();
  shaft();
  wornStone();
  brush.save();
  brush.translate(6, 0);
  brush.scale(0.875, 1);
  lantern();
  spire();
  brush.restore();
  gate();
  garden();
  weathering();
}
