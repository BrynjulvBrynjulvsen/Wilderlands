import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";

// Coordinates are native pixels within one 96px frame. Paint once at pack time.
function materials(brush: SKRSContext2D) {
  function fill(path: string, color: SKRSContext2D["fillStyle"]) {
    brush.fillStyle = color;
    brush.fill(new Path2D(path));
  }
  function ramp(top: number, bottom: number, ...colors: string[]) {
    const gradient = brush.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, index) =>
      gradient.addColorStop(index / (colors.length - 1), color),
    );
    return gradient;
  }
  return { fill, ramp };
}

// Keep the crag's painted planes. Turn its lit faces into seams of amber.
function shadeMineralFaces(brush: SKRSContext2D) {
  const stone = brush.getImageData(0, 0, 96, 96);
  const pixels = stone.data;
  const minerals = [
    [27, 22, 42],
    [52, 34, 53],
    [83, 43, 51],
    [124, 64, 45],
    [165, 90, 45],
    [210, 120, 41],
    [223, 132, 29],
    [238, 150, 30],
    [255, 175, 44],
    [255, 211, 94],
  ];
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const light =
      (pixels[offset] + 2 * pixels[offset + 1] + pixels[offset + 2]) / 4;
    const tone = minerals[Math.floor((light * minerals.length) / 256)];
    pixels[offset] = tone[0];
    pixels[offset + 1] = tone[1];
    pixels[offset + 2] = tone[2];
  }
  brush.putImageData(stone, 0, 0);
}

export function paintNode(brush: SKRSContext2D) {
  shadeMineralFaces(brush);
  const { fill } = materials(brush);
  const light = brush.createRadialGradient(45, 39, 2, 45, 39, 29);
  light.addColorStop(0, "#ffda31f5");
  light.addColorStop(0.46, "#ff9d2070");
  light.addColorStop(1, "#ff970000");
  brush.fillStyle = light;
  brush.fillRect(12, 8, 64, 64);
  fill(
    "M23 80 L30 63 L42 55 L39 48 L47 39 L44 25 L52 38 L46 48 L62 42 L72 54 L62 48 L47 54 L52 62 L40 59 L33 65Z",
    "#ffab05",
  );
  fill(
    "M31 68 L41 56 L44 56 L41 46 L49 38 L44 25 L52 38 L45 47 L60 43 L46 52 L48 58 L41 58Z M59 43 L64 42 L70 51Z",
    "#fff794",
  );
  fill(
    "M14 68 L30 46 L34 49 L45 32 L49 35 L55 25 L49 41 L45 38 L36 55 L31 51Z M51 49 L59 40 L68 56 L63 54 L59 46Z",
    "#ffcc36",
  );
  fill(
    "M25 52 L34 41 L33 46 L45 32 L36 48 L32 46Z M46 31 L52 22 L49 31Z",
    "#fffbd1",
  );
  fill(
    "M34 13 L36 20 L42 22 L36 23 L34 30 L32 23 L27 22 L32 20Z M65 23 L67 27 L71 29 L67 30 L65 35 L64 30 L60 29 L64 27Z M48 36 L50 41 L56 42 L50 44 L48 49 L46 44 L41 42 L46 41Z",
    "#fffde0",
  );
}

// The west shoulder leaves the site's entrance and the approach from the south open.
function paintFooting(brush: SKRSContext2D) {
  const { fill } = materials(brush);
  fill(
    "M1 71 L11 61 L32 62 L49 72 L45 77 L52 80 L37 85 L23 82 L8 84 L2 79Z",
    "#221d317d",
  );
  fill(
    "M1 74 L6 66 L23 62 L37 68 L41 75 L32 78 L29 84 L10 81 L8 77Z",
    "#493334",
  );
  fill("M2 73 L6 67 L16 64 L29 66 L36 70 L32 74 L18 78 L7 75Z", "#ae895b");
  fill(
    "M3 74 L11 76 L8 79 L2 77Z M29 76 L35 72 L40 74 L36 78 L30 79Z M8 80 L15 78 L19 83 L10 82Z",
    "#806347",
  );
  // The stairs widen towards the viewer.
  for (let step = 0; step < 4; step++) {
    const left = 15 - step;
    const top = 71 + step * 3;
    const width = 10 + step * 2;
    brush.fillStyle = "#493942";
    brush.fillRect(left, top, width, 4);
    brush.fillStyle = step % 2 ? "#ae937b" : "#d3b888";
    brush.fillRect(left, top, width - 2, 2);
  }
  fill(
    "M2 71 L8 68 L6 72Z M5 76 L10 76 L8 78Z M30 79 L37 77 L34 80Z M27 84 L31 82 L34 85Z",
    "#e2bc76",
  );
  fill(
    "M1 77 L7 78 L10 75 L9 82 L5 81Z M32 77 L31 72 L35 75 L39 72 L37 77Z M31 84 L36 80 L39 82Z",
    "#505736",
  );
  fill("M3 77 L6 75 L8 79Z M34 77 L36 73 L40 72Z", "#a4a446");
}

function paintMasonry(brush: SKRSContext2D) {
  const { fill, ramp } = materials(brush);
  fill("M4 73 L9 48 L9 32 H31 L32 49 L37 71 L27 76 L12 76Z", "#242237");
  fill(
    "M6 71 L11 43 L14 40 L14 74Z",
    ramp(40, 74, "#736380", "#fff0c6", "#947962"),
  );
  fill(
    "M14 36 H26 L28 74 H12Z",
    ramp(38, 74, "#42394e", "#c7a991", "#a99388", "#725966"),
  );
  fill("M26 38 L30 41 L35 70 L28 74Z", "#4d4059");
  for (let row = 0; row < 6; row++) {
    const y = 43 + row * 5;
    const joint = row % 2 ? 17 : 22;
    fill("M10 " + y + "h17l5 -2v1l-5 2H10Z", "#45354d95");
    brush.fillStyle = "#5f4c5990";
    brush.fillRect(joint, y + 1, 1, 4);
    brush.fillStyle = "#ffdfad80";
    brush.fillRect(13, y + 1, 4, 1);
  }
  // Deep-set arch, slit window and two stone buttresses.
  fill("M14 72 V61 L20 55 L26 61 V72Z", "#e5c59c");
  fill(
    "M16 72 V62 L20 58 L24 62 V72Z M18 52 V45 L20 43 L22 45 V52Z",
    "#211a30",
  );
  fill("M18 71 V64 L20 61 L22 64 V71Z", "#6a392a");
  fill("M3 72 L7 59 L13 57 L11 75Z M26 57 L32 59 L37 69 L28 75Z", "#3b3043");
  fill("M4 71 L8 60 L11 59 L8 73Z M26 59 L29 60 L31 72 L28 73Z", "#af9483");
  fill("M6 60 L9 56 L14 57 L11 61Z M25 57 L30 55 L33 59 L28 61Z", "#f3d39d");
}

function paintBeacon(brush: SKRSContext2D, status: "active" | "disabled") {
  const { fill, ramp } = materials(brush);
  fill("M5 29 L20 24 L35 29 L33 39 L26 44 H13 L6 39Z", "#251d36");
  fill("M5 30 L19 25 L34 30 L26 36 H13Z", "#987144");
  fill(
    "M7 32 L14 35 L13 41 L8 38Z M14 36 H26 V42 H14Z",
    ramp(35, 42, "#f4cc80", "#95603d", "#52334b"),
  );
  fill("M7 34 L14 37 H26 L33 33 L31 36 L26 39 H14 L7 36Z", "#ffe6a1");
  fill(
    "M9 30 L8 16 L12 21 L14 30 L20 23 L27 30 L30 16 L33 18 L31 32 L23 35 L14 34Z",
    "#273247",
  );
  fill("M11 30 L20 18 L29 30 L21 34Z", "#165158");
  if (status === "active") {
    const glow = brush.createRadialGradient(20, 23, 2, 20, 23, 21);
    glow.addColorStop(0, "#c6fff1");
    glow.addColorStop(0.42, "#1fffd6c9");
    glow.addColorStop(1, "#3ce8cb00");
    brush.fillStyle = glow;
    brush.fillRect(0, 2, 42, 42);
  }
  fill(
    "M20 5 L22 15 L28 23 L20 33 L12 23 L17 16Z",
    status === "active" ? "#55ffcf" : "#655f77",
  );
  fill(
    "M20 10 L24 23 L20 29 L16 23Z",
    status === "active" ? "#fbffe4" : "#312f47",
  );
  fill(
    "M6 33 L8 14 L13 30 L16 35 L12 36Z M24 35 L29 28 L32 13 L34 32 L29 36Z",
    "#5d3640",
  );
  fill("M7 31 L8 15 L11 29 L14 34Z M26 34 L30 26 L32 15 L31 32Z", "#e9a349");
  fill(
    "M7 28 L8 12 L10 21Z M29 28 L32 12 L33 20Z M11 32 L17 34 H25 L21 36 H15Z",
    "#fff2be",
  );
  if (status === "active")
    fill("M19 46 H21 V51 H19Z M20 65 L22 67 L20 69 L18 67Z", "#95ffde");
}

export function paintWardstone(
  brush: SKRSContext2D,
  status: "active" | "disabled",
) {
  paintFooting(brush);
  paintMasonry(brush);
  paintBeacon(brush, status);
}
