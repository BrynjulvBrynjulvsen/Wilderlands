import { size, tile } from "../core/valley";

import { hexCenter, hexWidth, hexRadius, rowPitch } from "../core/hex";
export const tilePixels = 48;
type Point = { x: number; y: number };
interface Camera {
  left: number;
  top: number;
  tileSize: number;
}

export function pickTile(pointer: Point, camera: Camera) {
  const nativePerCss = 96 / camera.tileSize;
  const px = (pointer.x - camera.left) * nativePerCss;
  const py = (pointer.y - camera.top) * nativePerCss;
  const nearestRow = Math.round((py - hexRadius) / rowPitch);
  // A point near a sloping cap can belong to either adjoining row.
  for (let row = nearestRow - 1; row <= nearestRow + 1; row++) {
    if (row < 0 || row >= size) continue;
    const col = Math.floor(px / hexWidth - (row % 2) / 2);
    if (col < 0 || col >= size) continue;
    const at = tile(col, row);
    const p = hexCenter(at);
    if (Math.abs(px - p.x) + Math.sqrt(3) * Math.abs(py - p.y) <= hexWidth)
      return at;
  }
  return null;
}

// Keep the same world point under the pointer while changing scale.
export function zoomAround(
  camera: Camera,
  anchor: Point,
  newTileSize: number,
): Camera {
  function scaledDistance(distance: number) {
    return (distance * newTileSize) / camera.tileSize;
  }
  return {
    left: Math.round(anchor.x - scaledDistance(anchor.x - camera.left)),
    top: Math.round(anchor.y - scaledDistance(anchor.y - camera.top)),
    tileSize: newTileSize,
  };
}
