import { tilePixels } from "./camera";
import { thresholds } from "./dither";

export type Ground = "unknown" | "wild" | "held";
export interface Junction {
  nw: Ground;
  ne: Ground;
  sw: Ground;
  se: Ground;
}

const radius = 18;

// Each frame straddles a grid intersection. Positive distances face the
// controlled side. Leave six pixels of straight edge to join the next frame.
function roundedQuarter(inwardX: number, inwardY: number) {
  return (
    radius -
    Math.hypot(Math.max(0, radius - inwardX), Math.max(0, radius - inwardY))
  );
}

function frontier(
  junction: Junction,
): ((x: number, y: number) => number) | null {
  const { nw, ne, sw, se } = junction;
  const corners = [nw, ne, sw, se];
  const count = corners.filter((ground) => ground === "held").length;
  if (!count) return null;
  if (count === 4) return () => Infinity;
  // A bend remains visible with a fogged diagonal if both sides are known.
  const unknownCount = corners.filter((ground) => ground === "unknown").length;
  const knownBend = unknownCount === 1 && count < 3 && (nw === se || ne === sw);
  if (unknownCount && !knownBend) {
    // Stop at the last observed edge. Never trace the outline of the fog.
    return (x: number, y: number) => {
      const north = y < 0;
      const west = x < 0;
      const rowLeft = north ? nw : sw;
      const rowRight = north ? ne : se;
      const columnTop = west ? nw : ne;
      const columnBottom = west ? sw : se;
      const here = west ? rowLeft : rowRight;
      if (here === "unknown") return -Infinity;
      const opposite = here === "held" ? "wild" : "held";
      const dx =
        (west ? rowRight : rowLeft) === opposite ? Math.abs(x) : Infinity;
      const dy =
        (north ? columnBottom : columnTop) === opposite
          ? Math.abs(y)
          : Infinity;
      return (here === "held" ? 1 : -1) * Math.min(dx, dy);
    };
  }
  if (count === 2 && !knownBend) {
    if (nw === ne) return (_x: number, y: number) => (nw === "held" ? -y : y);
    if (nw === sw) return (x: number) => (nw === "held" ? -x : x);
    // Diagonally touching holdings keep two distinct rounded tips.
    return (x: number, y: number) => {
      const towardEast = ne === "held" ? x : -x;
      return Math.max(
        roundedQuarter(towardEast, -y),
        roundedQuarter(-towardEast, y),
      );
    };
  }
  // One wild corner cuts a concave bay into three controlled neighbors.
  const single = count === 1 ? "held" : "wild";
  const horizontal = ne === single || se === single ? 1 : -1;
  const vertical = sw === single || se === single ? 1 : -1;
  const sign = single === "held" ? 1 : -1;
  return (x: number, y: number) =>
    sign * roundedQuarter(horizontal * x, vertical * y);
}

const clear = [0, 0, 0, 0];
const glint = [175, 255, 220, 245];
const jade = [83, 208, 170, 250];
const shadow = [14, 52, 48, 220];
const fringe = [71, 211, 178, 94];
const light = [64, 217, 179, 67];
const shade = [64, 217, 179, 29];

function color(distance: number, threshold: number) {
  const depth = Math.abs(distance);
  if (depth <= 1) return distance > 0 ? glint : jade;
  if (depth <= 2) return shadow;
  if (depth < 6 && (6 - depth) * 4 > threshold) return fringe;
  if (distance < 0) return clear;
  return threshold < 8 ? light : shade;
}

function fogDistance({ nw, ne, sw, se }: Junction, x: number, y: number) {
  const west = Math.max(x, 0),
    east = Math.max(-x, 0);
  const north = Math.max(y, 0),
    south = Math.max(-y, 0);
  return Math.min(
    nw === "unknown" ? Math.hypot(west, north) : Infinity,
    ne === "unknown" ? Math.hypot(east, north) : Infinity,
    sw === "unknown" ? Math.hypot(west, south) : Infinity,
    se === "unknown" ? Math.hypot(east, south) : Infinity,
  );
}

export function paintJunction(junction: Junction) {
  const distance = frontier(junction);
  if (!distance) return null;
  const pixels = new Uint8ClampedArray(tilePixels * tilePixels * 4);
  const center = tilePixels / 2;
  for (let row = 0; row < tilePixels; row++) {
    for (let column = 0; column < tilePixels; column++) {
      const x = column + 0.5 - center;
      const y = row + 0.5 - center;
      const threshold = thresholds[row % 4][column % 4];
      if (fogDistance(junction, x, y) <= threshold + 3) continue;
      const depth = distance(x, y);
      pixels.set(color(depth, threshold), (row * tilePixels + column) * 4);
    }
  }
  return pixels;
}
