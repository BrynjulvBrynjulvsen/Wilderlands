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

// Group each shard into a sunlit bevel, translucent heart and dark back face.
function crystal(
  brush: SKRSContext2D,
  { x, y, scale, tilt }: { x: number; y: number; scale: number; tilt: number },
) {
  brush.save();
  brush.translate(x, y);
  brush.rotate(tilt);
  brush.scale(scale, scale);
  const { fill, ramp } = materials(brush);
  fill("M-15 -9 L-15 -46 L-2 -68 L14 -48 L16 -11 L4 1 L-6 0Z", "#3c2033");
  fill("M-12 -45 L-2 -65 L12 -47 L4 -36Z", "#ffcf53");
  fill("M-12 -45 L-2 -65 L-5 -48 L4 -36Z", "#fff9bd");
  fill(
    "M-2 -65 L12 -47 L4 -36 L-5 -48Z",
    ramp(-62, -37, "#ffef91", "#ffad19", "#d8550b"),
  );
  fill(
    "M-12 -45 L-5 -48 L-5 -6 L-12 -12Z",
    ramp(-48, -6, "#fff9bb", "#ffbc15", "#fd8220", "#9a3424"),
  );
  fill(
    "M-5 -48 L4 -36 L5 -3 L-6 -6Z",
    ramp(-48, -3, "#ffdd4b", "#fff9a0", "#ffab08", "#ce4414"),
  );
  fill(
    "M4 -36 L12 -47 L13 -13 L5 -3Z",
    ramp(-47, -4, "#ff9712", "#ab281c", "#6f2432"),
  );
  fill("M-10 -16 L4 -35 L3 -24 L-6 -10Z", "#fff48d96");
  fill(
    "M-12 -45 L-9 -46 L-10 -21 L-12 -17Z M-5 -48 L5 -37 L12 -47 L5 -33Z",
    "#ffffe4",
  );
  fill("M7 -15 L12 -26 L12 -18Z M-3 -57 L5 -48 L-2 -51Z", "#ffeb73");
  brush.restore();
}

export function paintNode(brush: SKRSContext2D) {
  const { fill, ramp } = materials(brush);
  fill("M5 73 Q14 48 50 50 Q94 50 95 74 Q78 97 35 91 Q7 86 5 73", "#15122498");
  // Broken basalt ring. Vary the height and bevel of the individual stones.
  function ringBlock(index: number) {
    const angle = (index * Math.PI) / 8;
    const height = 9 + ((index * 7) % 5);
    brush.save();
    brush.translate(
      Math.round(48 + 33 * Math.cos(angle)),
      Math.round(67 + 15 * Math.sin(angle)),
    );
    brush.scale(1, height / 12);
    fill("M-10 -7 L-4 -12 L6 -11 L10 -7 L9 2 L3 6 L-8 4Z", "#231e30");
    fill("M-8 -6 L6 -6 L4 3 L-7 1Z", ramp(-6, 3, "#8b7475", "#41354a"));
    fill("M-8 -7 L-4 -11 L6 -10 L8 -7 L3 -4 L-6 -5Z", "#b6977c");
    fill("M-8 -7 L-4 -11 L5 -10 L-3 -9 L-6 -6Z M-7 -4 H-5 V0 H-7Z", "#ffe499");
    fill("M1 -9 L5 -9 L2 -6 L3 -2Z", "#624558");
    brush.restore();
  }
  for (let index = 8; index < 16; index++) ringBlock(index);
  crystal(brush, { x: 40, y: 65, scale: 0.61, tilt: -0.63 });
  crystal(brush, { x: 59, y: 63, scale: 0.68, tilt: 0.51 });
  crystal(brush, { x: 47, y: 72, scale: 0.98, tilt: 0.055 });
  crystal(brush, { x: 31, y: 74, scale: 0.43, tilt: -0.46 });
  crystal(brush, { x: 61, y: 76, scale: 0.52, tilt: 0.33 });
  crystal(brush, { x: 42, y: 78, scale: 0.35, tilt: -0.29 });
  for (let index = 0; index < 8; index++) ringBlock(index);
  fill("M46 75 L52 75 L55 79 L49 87 L43 79Z", "#512e28");
  fill("M49 75 L53 79 L49 84 L45 79Z", "#ffbf25");
  fill("M49 76 L51 79 L46 80Z", "#fffbc8");
  fill(
    "M39 16 L41 23 L47 25 L41 27 L39 34 L37 27 L30 25 L37 23Z M71 19 L73 23 L77 24 L73 25 L71 30 L70 25 L66 24 L70 23Z",
    "#fffbd7",
  );
}

export function paintWardstone(
  brush: SKRSContext2D,
  status: "active" | "disabled",
) {
  const { fill, ramp } = materials(brush);
  // Upper left of the tile, including the pedestal and its contact shadow.
  fill("M3 42 Q11 32 32 35 L41 43 Q27 51 4 46Z", "#171629a8");
  fill(
    "M2 44 L3 37 L8 33 L10 13 L19 3 L29 12 L31 33 L36 37 L37 44 L20 47Z",
    "#14192a",
  );
  fill("M5 37 L11 32 H28 L34 38 L20 42Z", "#ac9885");
  fill("M5 38 L20 41 V45 L5 42Z", "#63556a");
  fill("M20 41 L34 38 V42 L20 45Z", "#363246");
  fill("M8 36 L12 13 L19 6 L28 14 L30 36 L20 39Z", "#49435d");
  fill(
    "M8 36 L12 13 L19 6 L16 15 L14 37Z",
    ramp(8, 36, "#fff4c8", "#c3bbad", "#766e83", "#b69a76"),
  );
  fill(
    "M15 35 L16 15 L19 9 L25 15 L26 35 L20 37Z",
    ramp(9, 37, "#9693a7", "#353758", "#19253a", "#586079"),
  );
  fill(
    "M10 14 L19 5 L29 13 L26 16 L19 10 L12 17Z M8 31 L20 34 L30 31 V35 L20 38 L8 35Z",
    "#ab6337",
  );
  fill(
    "M10 14 L19 5 L25 10 L19 8 L11 16Z M8 31 L20 34 L29 31 L20 36 L8 33Z",
    "#ffe294",
  );
  fill("M11 18 H13 L12 25 H10Z M6 37 L16 39 L10 40 L5 39Z", "#fff1c3");
  if (status === "active") {
    const glow = brush.createRadialGradient(20, 23, 2, 20, 23, 16);
    glow.addColorStop(0, "#22ffcbce");
    glow.addColorStop(1, "#18dcc100");
    brush.fillStyle = glow;
    brush.fillRect(4, 7, 32, 32);
  }
  fill(
    "M19 12 H21 V16 L27 22 L21 29 V33 H19 V29 L13 22 L19 16Z",
    status === "active" ? "#a0ffdb" : "#74707c",
  );
  fill("M20 18 L24 22 L20 27 L16 22Z", "#15404a");
  fill(
    "M20 20 L22 22 L20 25 L18 22Z",
    status === "active" ? "#fffce0" : "#626372",
  );
}
