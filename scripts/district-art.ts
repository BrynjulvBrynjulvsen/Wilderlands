import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";

// Native 96px tile. The south lane stays open between x34 and x62.
// Seed locally so changing one frame cannot alter the surrounding terrain.
function tools(brush: SKRSContext2D) {
  let seed = 1627;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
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
  function dab(x: number, y: number, color: string, width = 2, height = 2) {
    brush.fillStyle = color;
    brush.fillRect(Math.round(x), Math.round(y), width, height);
  }
  return { fill, ramp, random, dab };
}

function courtyard(brush: SKRSContext2D) {
  const { fill, random, dab } = tools(brush);
  fill(
    "M17 41L37 25 64 25 76 39 80 62 66 69 54 73 50 84 41 83 37 72 22 72 15 57Z",
    "#77522e83",
  );
  fill("M23 37L67 35 74 64 53 72 46 87 39 70 20 61Z", "#c3945290");
  for (let y = 32; y < 91; y += 4) {
    for (let x = 3 + (y % 8); x < 90; x += 7) {
      const distance = Math.hypot((x - 45) / 45, (y - 55) / 36);
      const edge =
        0.62 + 0.13 * Math.sin(x / 8 + y / 17) + 0.1 * Math.cos(y / 7);
      if (distance > edge + random() * 0.38) continue;
      const left = x + random() * 2;
      const top = y + random() * 2;

      dab(left, top, "#48343b80", 6, 4);
      dab(left, top, random() < 0.5 ? "#af967bbd" : "#947c63ce", 6, 3);
      dab(left, top, "#efce9e70", 4, 1);
    }
  }
}

function verge(brush: SKRSContext2D) {
  const { fill, dab, random } = tools(brush);
  for (const [x, y] of [
    [6, 61],
    [29, 81],
    [82, 80],
    [84, 46],
    [57, 84],
  ]) {
    brush.save();
    brush.translate(x, y);
    fill("M-4 1L-5 -3 0 -1 0 -6 3 -2 6 -4 5 1Z", "#3e5329cc");
    for (let blade = 0; blade < 10; blade++) {
      dab(
        random() * 10 - 5,
        random() * 6 - 4,
        blade % 2 ? "#91a43c" : "#657833",
        2,
        2,
      );
    }
    brush.restore();
  }
}

// Four evenly spaced furrows per half tile. Only the outer margins
// expose meadow. Interior samples join in phase across farm boundaries.
const crops = {
  barley: ["#886027", "#a2762f", "#c59436", "#d8b04b", "#f4d774"],
  oats: ["#685127", "#87622f", "#a7672d", "#c48d40", "#e8b666"],
  vegetables: ["#514626", "#56642b", "#668131", "#91aa43", "#bec959"],
};
export function paintField(brush: SKRSContext2D, crop: keyof typeof crops) {
  const { random, dab } = tools(brush);
  const [shadow, earth, leaf, sun, tip] = crops[crop];
  for (let left = 0; left < 96; left += 2) {
    for (let top = 0; top < 96; top += 2) {
      const horizontal = Math.min(left, 94 - left);
      const vertical = Math.min(top, 94 - top);
      const margin = Math.min(horizontal, vertical);
      if (margin < 12) {
        // Keep irregularity inside the verge so adjoining farms remain seamless.
        const along = horizontal < vertical ? top : left;
        const wave =
          2 * Math.sin(along * 0.14 + crop.length) + Math.cos(along * 0.32);
        const corner = Math.max(0, 19 - Math.max(horizontal, vertical)) * 0.6;
        const depth = margin - 5 - wave - corner + random() * 3;
        if (depth < 0) {
          if (depth > -4 && random() < 0.35)
            dab(left, top, random() < 0.5 ? leaf + "a0" : shadow + "85");
          continue;
        }
        if (depth < 5) {
          if (random() < 0.7)
            dab(left, top, random() < 0.6 ? "#84743999" : shadow + "99");
          if (random() < depth / 6)
            dab(left, top, random() < 0.5 ? sun + "c0" : leaf + "dd");
          continue;
        }
      }
      const phase = top % 12;
      let color = earth;
      if (phase === 0) color = random() < 0.3 ? earth : shadow;
      if (phase === 2) color = random() < 0.65 ? leaf : sun;
      if (phase === 4) color = random() < 0.27 ? tip : sun;
      if (phase === 6) color = random() < 0.48 ? sun : leaf;
      if (phase === 8) color = random() < 0.3 ? sun : leaf;
      if (phase === 10) color = random() < 0.55 ? leaf : earth;
      dab(left, top, color);
    }
  }
}

function cottage(brush: SKRSContext2D) {
  const { fill, dab, random, ramp } = tools(brush);
  fill("M25 42L70 31 82 47 74 54 42 59 23 51Z", "#291e29a8");
  fill("M24 29L66 19 67 48 39 54 23 49Z", "#4a2827");
  fill("M26 34L39 18 50 36 50 48 26 48Z", ramp(26, 48, "#955334", "#f4ca83"));
  fill("M52 34L65 30 65 46 52 49Z", "#945032");
  fill("M16 40L34 11 60 7 76 32 49 41 38 22 25 41Z", "#4e2d26");
  fill(
    "M17 36L34 10 60 6 74 30 49 37 37 17 23 37Z",
    ramp(8, 36, "#e79d5d", "#a64928", "#702e26"),
  );
  for (let straw = 0; straw < 50; straw++) {
    const x = 35 + random() * 24;
    const y = 11 - (x - 35) / 6 + random() * 19;
    const left = x + (y - 11 + (x - 35) / 6) * 0.58;
    fill(
      `M${left} ${y}l5 8 -3 -2Z`,
      random() < 0.5 ? "#ffcb5588" : "#75382388",
    );
  }
  fill("M17 36L34 10 60 6 64 10 37 15 23 35Z", "#ffe185");
  fill("M49 19V6L55 5V18Z", "#643436");
  dab(48, 4, "#e4a86d", 8, 3);
  dab(49, 7, "#a45a39", 3, 11);
  fill(
    "M23 38L38 16 52 38 48 38 38 24 28 38Z M26 35H50V38H26Z M28 36H31V50H28Z M46 36H49V50H46Z",
    "#633329",
  );
  dab(36, 29, "#44222a", 4, 5);
  dab(34, 39, "#311d29", 9, 13);
  dab(35, 40, "#9d5033", 3, 11);
  dab(55, 37, "#361d28", 7, 7);
  dab(56, 38, "#ffb03b", 4, 4);
  fill("M33 52H44L47 55H30Z", "#d6ac75");
}

export function paintFarmhouse(brush: SKRSContext2D) {
  brush.save();
  brush.translate(0, 16);
  cottage(brush);
  brush.restore();
}

export function paintGranary(brush: SKRSContext2D) {
  const { fill, dab, ramp } = tools(brush);
  fill("M7 57L64 43 89 66 30 78Z", "#382322aa");
  fill("M14 37H67V60L35 67 14 61Z", "#542e25");
  fill("M17 40H34V63L17 59Z", "#cf9254");
  fill("M38 44L66 38V57L38 62Z", "#975331");
  fill("M5 42L22 15 57 10 78 36 35 45 23 25 13 43Z", "#422b29");
  fill(
    "M7 38L22 14 57 9 75 32 36 41 22 21 12 38Z",
    ramp(10, 41, "#f5ac59", "#913a27"),
  );
  fill("M21 14L57 9 61 14 24 20Z", "#ffe099");
  dab(22, 47, "#371f25", 9, 15);
  // Stacked sheaves beside the gate.
  fill("M59 72L75 63 91 73 87 79 65 81Z", "#37242991");
  for (const [x, y] of [
    [75, 70],
    [65, 76],
  ]) {
    brush.save();
    brush.translate(x, y);
    fill(
      "M-10 0Q-7 -22 0 -23Q8 -20 10 0Q2 6 -10 0",
      ramp(-22, 3, "#ffe686", "#e99824", "#864021"),
    );
    fill("M-9 -2L-6 -16 -1 -22 3 -17 -2 -16Z", "#ffdb66");
    fill("M-7 -13Q0 -10 7 -14L8 -11Q0 -7 -8 -11Z", "#8b4623");
    fill("M-9 0L-4 -10 -6 1Z M-3 1L-1 -8 0 -2Z M3 0L2 -10 7 0Z", "#f9bf477a");
    brush.restore();
  }
  fill("M7 80L33 72V76L7 84Z", "#5b3828");
  fill("M7 79L33 71V73L7 81Z", "#e4bb76");
  for (const x of [9, 19, 30]) {
    const top = 76 - x / 3;
    dab(x, top, "#573227", 4, 13);
    dab(x, top, "#edc372", 4, 2);
    dab(x, top + 2, "#ae6133", 2, 9);
  }
  verge(brush);
}

function merchantHall(brush: SKRSContext2D) {
  const { fill, dab, ramp } = tools(brush);
  fill("M17 48L67 27 88 54 66 61 25 58Z", "#2d1b2aae");
  fill("M21 23H76V54L59 58 21 55Z", "#592b2a");
  fill("M24 33H59V54H24Z", ramp(33, 54, "#854232", "#ffd990"));
  fill("M61 32L69 21 74 34V51L61 54Z", "#b97145");
  for (const x of [26, 36, 54, 63, 71]) {
    dab(x, 36, "#69302b", 3, 18);
    dab(x, 36, "#ad6036", 1, 17);
  }
  fill("M40 55V44Q46 35 52 44V55Z", "#321e2b");
  dab(42, 44, "#c77839", 3, 10);
  dab(47, 44, "#ffca54", 3, 4);
  fill("M39 54H53L56 57H36Z", "#dac091");
  fill("M36 57H56L58 60H34Z", "#826054");
  fill("M14 36L32 10 68 10 83 35 60 40 17 40Z", "#282036");
  fill("M15 35L32 10H68L57 36Z", ramp(10, 36, "#93cbe1", "#5366a7", "#333461"));
  for (let row = 0; row < 5; row++) {
    const y = 13 + row * 5;
    for (let x = 32 - row * 3; x < 66 - row * 2; x += 6) {
      dab(x, y, "#29235a80", 5, 2);
      dab(x + 1, y + 2, "#cbe1ff66", 3, 1);
    }
  }
  fill("M15 35L31 9H69L68 12H33L19 35Z", "#a0dbea");
  fill("M59 36L68 16 80 34 75 36 68 34Z", "#b66e44");
  dab(65, 26, "#412035", 7, 8);
  dab(66, 27, "#ffb037", 4, 5);
  dab(68, 27, "#763a2a", 1, 5);
  fill("M56 37L68 10 82 34 78 35 68 21 61 37Z", "#24243c");
  fill("M56 36L68 9 82 33 68 15 59 37Z", "#d4a36c");
  fill("M20 36L57 36L76 35L75 41L57 45L25 42Z", "#321e32a6");
  fill("M20 31L32 11H54L36 16Z", "#efd09f82");
  fill("M28 30L41 13 53 30Z", "#272041");
  fill("M31 30L41 18 50 30Z", "#f4c587");
  dab(38, 24, "#582a2c", 6, 6);
  dab(39, 25, "#ffae36", 3, 4);
  dab(40, 8, "#efba56", 2, 9);
  fill("M42 3L56 6 42 10Z", "#cf332e");
  dab(39, 2, "#ffdf73", 3, 4);
}

function stall(brush: SKRSContext2D) {
  const { fill, dab, ramp } = tools(brush);
  fill("M0 31L23 19 37 32 27 37 2 36Z", "#25182bc9");
  dab(2, 7, "#53282a", 26, 26);
  dab(5, 14, "#29192a", 20, 12);
  dab(2, 17, "#d48844", 2, 13);
  dab(25, 17, "#bd6c39", 2, 13);
  dab(1, 26, "#ad5731", 27, 5);
  dab(1, 25, "#efb359", 27, 2);
  for (let x = 4; x < 26; x += 4) {
    dab(x, 27, "#643029", 1, 4);
    dab(x, 22, x < 13 ? "#ffb139" : "#9dae39", 4, 3);
    dab(x, 21, "#ffda65", 2, 2);
  }
  fill("M-1 15L5 -2H29L32 13 29 19 0 19Z", "#5e2130");
  for (let stripe = 0; stripe < 5; stripe++) {
    brush.save();
    brush.translate(stripe * 6, 0);
    const red = stripe % 2 === 0;
    fill(
      "M0 13Q4 7 4 0H10Q10 7 6 13Z",
      red
        ? ramp(0, 13, "#ec9558", "#a83629", "#da5934")
        : ramp(0, 13, "#f8dc9f", "#cfaa81", "#f0d795"),
    );
    fill("M0 13H6V16Q3 21 0 16Z", red ? "#941d29" : "#c29a79");
    dab(0, 12, red ? "#e37845" : "#efd394", 6, 2);
    brush.restore();
  }
}

export function paintMarketHall(brush: SKRSContext2D) {
  brush.translate(0, 14);
  merchantHall(brush);
}

export function paintMarketStall(brush: SKRSContext2D) {
  brush.translate(13, 11);
  brush.scale(2.1, 2.1);
  stall(brush);
}

export function paintMarketYard(brush: SKRSContext2D) {
  courtyard(brush);
  const { fill, dab } = tools(brush);
  for (const [x, y] of [
    [26, 75],
    [17, 78],
    [74, 73],
  ]) {
    brush.save();
    brush.translate(x, y);
    brush.scale(0.72, 0.72);
    dab(0, 0, "#48232a", 10, 10);
    dab(1, 1, "#a1592c", 8, 7);
    fill("M0 0L2 -3H12L10 0Z M1 1L9 6V8L1 3Z", "#e6ad62");
    fill("M10 0L12 -3V7L10 10Z", "#66372a");
    brush.restore();
  }
  verge(brush);
}

// The sails turn around a hub above the door. Keep their lower tips
// either side of the entrance when sampled at map scale.
function millSails(brush: SKRSContext2D) {
  const { fill, dab } = tools(brush);
  brush.save();
  brush.translate(46, 36);
  brush.rotate(Math.PI / 5);
  for (let sail = 0; sail < 4; sail++) {
    fill("M-2 0V-40H12L8 -12H2V0Z", "#45252a");
    fill("M1 -38H10L6 -14H1Z", "#fff0be");
    fill("M1 -38H10L8 -34H1Z M1 -27H8V-24H1Z M1 -19H6V-16H1Z", "#d49e62");
    dab(-1, -39, "#a66538", 2, 38);
    brush.rotate(Math.PI / 2);
  }
  dab(-5, -5, "#422332", 10, 10);
  dab(-3, -3, "#d48840", 6, 6);
  dab(-3, -3, "#ffe793", 4, 3);
  brush.restore();
}

export function paintWindmill(brush: SKRSContext2D) {
  const { fill, ramp, dab } = tools(brush);
  fill("M23 68L57 54 88 68 72 77 37 79Z", "#291e29a8");
  fill("M33 30H63L71 70Q51 81 25 71Z", "#49262b");
  fill(
    "M35 34H61L68 68Q49 77 28 69Z",
    ramp(34, 72, "#753931", "#dda461", "#ffdfa0"),
  );
  fill("M54 36H62L68 68 56 72Z", "#995433");
  fill("M28 55Q47 62 67 54V59Q49 67 28 60Z", "#663128");
  fill("M39 74V65Q46 57 52 65V74Z", "#331d28");
  dab(41, 65, "#af6131", 4, 8);
  fill("M38 73H53L57 77H34Z", "#d7af7e");
  fill("M25 37L48 10 71 36Q50 45 25 37Z", "#45242c");
  fill(
    "M26 34L48 9 69 34Q50 40 26 34Z",
    ramp(10, 36, "#ffb758", "#c14727", "#762627"),
  );
  fill("M26 34L48 9 40 28Z", "#ffcc75");
  millSails(brush);
}

function shippingCrate(brush: SKRSContext2D) {
  const { fill, dab } = tools(brush);
  dab(0, 0, "#452526", 15, 15);
  dab(2, 2, "#ba7034", 11, 11);
  fill("M0 0L5 -4H20L15 0Z M2 2H5L13 10V13H10L2 5Z", "#ffcb73");
  fill("M15 0L20 -4V11L15 15Z", "#77402c");
}

export function paintWarehouse(brush: SKRSContext2D) {
  const { fill, dab, ramp } = tools(brush);
  fill("M10 66L65 49 91 69 72 80 28 78Z", "#291e29a8");
  fill("M15 41L34 20 77 39V65L52 74 15 71Z", "#4a2726");
  fill(
    "M18 43L34 24 50 44V69L18 67Z",
    ramp(28, 69, "#ffcf77", "#ba6738", "#da9049"),
  );
  fill("M55 44L74 39V64L55 69Z", "#90502e");
  for (const x of [20, 44, 61, 69]) dab(x, 45, "#592b26", 4, 22);
  dab(17, 42, "#542825", 34, 5);
  dab(29, 33, "#41202a", 10, 8);
  dab(26, 49, "#2f1d28", 16, 22);
  dab(28, 50, "#89412a", 5, 19);
  fill("M25 70L42 71 45 75 21 74Z", "#c58c58");
  fill("M7 47L32 13 64 10 85 40 50 49 33 26 15 48Z", "#40242b");
  fill(
    "M9 43L32 13 64 10 83 36 51 44 33 20 13 43Z",
    ramp(10, 44, "#d48148", "#a73c28", "#642633"),
  );
  for (let row = 0; row < 4; row++) {
    const x = 35 + row * 4;
    const y = 19 + row * 6;
    fill(`M${x} ${y}l30 -5 2 3 -30 5Z`, "#ed995e80");
  }
  fill("M9 43L32 12 64 9 68 14 34 18 14 43Z", "#f8c479");
  for (const [x, y] of [
    [65, 53],
    [52, 61],
  ]) {
    brush.save();
    brush.translate(x, y);
    shippingCrate(brush);
    brush.restore();
  }
}

export function paintWell(brush: SKRSContext2D) {
  const { fill, dab, ramp } = tools(brush);
  fill("M14 66L58 52 88 69 72 80 28 78Z", "#291e29a8");
  fill("M19 54Q46 37 74 54V69Q48 86 19 69Z", "#422835");
  fill("M22 56H71V67Q46 81 22 67Z", ramp(56, 74, "#67444a", "#cda87a"));
  for (const x of [29, 45, 61]) dab(x, 60, "#684341", 3, 11);
  fill("M18 52Q46 37 75 52V58Q48 74 18 58Z", "#695051");
  fill("M18 52Q46 36 75 52Q48 70 18 52Z", "#f5d79f");
  fill("M26 52Q46 42 67 52Q47 62 26 52Z", "#292339");
  for (const x of [23, 62]) {
    dab(x, 28, "#4b2625", 8, 27);
    dab(x, 32, "#c37536", 3, 21);
  }
  dab(22, 37, "#53262a", 50, 6);
  dab(44, 37, "#ce8642", 5, 16);
  fill("M8 33L27 8 65 6 84 31 57 37 11 37Z", "#302236");
  fill("M9 32L27 8 65 6 54 32Z", ramp(6, 32, "#92c9da", "#4a5f93", "#303552"));
  fill("M9 32L27 7 65 5 63 11 29 13 16 32Z", "#aedce0");
  fill("M59 32L66 13 79 29Z", "#ad6738");
}
