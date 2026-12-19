import { createCanvas, type Canvas } from "@napi-rs/canvas";

// Keep some of the original shading between the shared material colours.
export const paintedStrength = 0.65;
const ramps = [
  "14192a 252739 41374a 605467 897992 b5a6af dad2cc fff3d8",
  "152b30 203e35 305637 486d39 65863d 799649 9eaf4c c7ce57 eae983",
  "19354d 235b80 36779b 459e98 80bfac b7dbbb",
  "362538 503236 71432e 965837 ba7841 e1a755 f7d580",
  "461930 781f2d ab2a25 d74627 fb7850",
  "242451 353e81 5366a7 879ed5 c2d9ee f5fafc",
];
const palette = ramps.flatMap((ramp) =>
  ramp.split(" ").map((hex) => ({
    red: parseInt(hex.slice(0, 2), 16),
    green: parseInt(hex.slice(2, 4), 16),
    blue: parseInt(hex.slice(4), 16),
  })),
);

function nearestColor(red: number, green: number, blue: number) {
  let best = palette[0];
  let distance = Infinity;
  for (const color of palette) {
    const error =
      2 * (color.red - red) ** 2 +
      3 * (color.green - green) ** 2 +
      (color.blue - blue) ** 2;
    if (error < distance) {
      distance = error;
      best = color;
    }
  }
  return best;
}

export function harmonize(source: Canvas, strength: number) {
  const output = createCanvas(source.width, source.height);
  const image = source
    .getContext("2d")
    .getImageData(0, 0, source.width, source.height);
  const pixels = image.data;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const color = nearestColor(
      pixels[offset],
      pixels[offset + 1],
      pixels[offset + 2],
    );
    pixels[offset] += strength * (color.red - pixels[offset]);
    pixels[offset + 1] += strength * (color.green - pixels[offset + 1]);
    pixels[offset + 2] += strength * (color.blue - pixels[offset + 2]);
  }
  output.getContext("2d").putImageData(image, 0, 0);
  return output;
}
