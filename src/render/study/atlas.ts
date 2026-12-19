import type { FieldPlot } from "./city/farms";
import { ImageSource, Rectangle, Sprite, Texture } from "pixi.js";
import { atlasUrl, type ArtMode } from "./art";
import { size, x, y, type View } from "../../core/valley";
import { tilePixels } from "../camera";
import { frames, columns, bank, shore, shoreCount } from "./frames";

// Only use known neighbors. A bank must never reveal terrain inside fog.
function shoreline(view: View, at: number) {
  function isLand(tile: number) {
    const neighbor = view.terrain[tile];
    return neighbor != null && neighbor !== "River";
  }
  let mask = 0;
  if (isLand(at - size)) mask |= bank.north;
  if (x(at) < size - 1 && isLand(at + 1)) mask |= bank.east;
  if (isLand(at + size)) mask |= bank.south;
  if (x(at) > 0 && isLand(at - 1)) mask |= bank.west;
  return mask;
}

export const quarters = [
  { dx: -1, dy: -1 },
  { dx: 1, dy: -1 },
  { dx: -1, dy: 1 },
  { dx: 1, dy: 1 },
];

// In the connected study each quarter can bend independently. A diagonal
// shore forms a cove only when neither adjacent side already supplies a bank.
export function bankShape(
  view: View,
  at: number,
  { dx, dy }: { dx: number; dy: number },
) {
  function land(column: number, row: number) {
    if (column < 0 || column >= size || row < 0 || row >= size) return false;
    const ground = view.terrain[row * size + column];
    return ground != null && ground !== "River";
  }
  const vertical = land(x(at) + dx, y(at));
  const horizontal = land(x(at), y(at) + dy);
  if (vertical && horizontal) return shore.bend;
  if (vertical) return shore.vertical;
  if (horizontal) return shore.horizontal;
  return land(x(at) + dx, y(at) + dy) ? shore.cove : shore.open;
}

function channelFrame(at: number, shape: number) {
  const variant = Math.imul(at, 0x9e3779b1) >>> 30;
  return "channel" + (shape + variant * shoreCount);
}

export type { ArtMode } from "./art";

function terrainFrame(view: View, at: number, mode: ArtMode) {
  // Use the high bits to avoid repeating the same grass in a checkerboard.
  const variant = Math.imul(at, 0x9e3779b1) >>> 30;
  switch (view.terrain[at]) {
    case null:
      return "fog";
    case "River":
      return mode !== "study"
        ? "grass" + variant
        : "river" + shoreline(view, at);
    case "Peak":
      return mode !== "study" ? "grass" + variant : "peak";
    case "Ridge":
      return mode !== "study" ? "grass" + variant : "ridge";
    case "Forest":
      if (mode === "study") return variant < 2 ? "pine" : "oak";
      return "grass" + variant;
    case "Meadow":
      return "grass" + variant;
  }
}

export function createAtlas(image: HTMLImageElement, mode: ArtMode = "study") {
  const source = new ImageSource({
    resource: image,
    resolution: 2,
    scaleMode: "nearest",
  });
  const textures = new Map<string, Texture>();
  frames.forEach((name, index) => {
    const left = (index % columns) * tilePixels;
    const top = Math.floor(index / columns) * tilePixels;
    if (
      name.startsWith("channel") ||
      (name.startsWith("veil-") && name !== "veil-solid")
    ) {
      const half = tilePixels / 2;
      quarters.forEach(({ dx, dy }, index) => {
        const frame = new Rectangle(
          left + (dx > 0 ? half : 0),
          top + (dy > 0 ? half : 0),
          half,
          half,
        );
        textures.set(name + "-" + index, new Texture({ source, frame }));
      });
    }
    textures.set(
      name,
      new Texture({
        source,
        frame: new Rectangle(left, top, tilePixels, tilePixels),
      }),
    );
  });
  function texture(name: string) {
    const frame = textures.get(name);
    if (!frame) throw Error("Missing atlas frame " + name);
    return frame;
  }
  return {
    connected: mode !== "study",
    fieldTexture({ crop, sourceX, sourceY, width, height }: FieldPlot) {
      // Reuse subtextures for matching plots across all districts and previews.
      const key = [crop, sourceX, sourceY, width, height].join(":");
      const previous = textures.get(key);
      if (previous) return previous;
      const origin = texture(crop).frame;
      const frame = new Rectangle(
        origin.x + sourceX,
        origin.y + sourceY,
        width,
        height,
      );
      const plot = new Texture({ source, frame });
      textures.set(key, plot);
      return plot;
    },
    bankTexture: (at: number, shape: number, index: number) =>
      texture(channelFrame(at, shape) + "-" + index),
    texture,
    terrain: (view: View, at: number) => texture(terrainFrame(view, at, mode)),
    sprite: (name: string) => new Sprite(texture(name)),
    destroy() {
      textures.forEach((frame) => frame.destroy(false));
      source.destroy();
    },
  };
}
export type StudyAtlas = ReturnType<typeof createAtlas>;

export async function loadStudyAtlas(mode: ArtMode) {
  const image = new Image();
  image.src = atlasUrl(mode);
  await image.decode();
  return createAtlas(image, mode);
}
