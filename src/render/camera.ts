import { size, tile } from "../core/valley";

export const tilePixels = 48;
type Point = { x: number; y: number };
interface Camera {
  left: number;
  top: number;
  tileSize: number;
}

export function pickTile(pointer: Point, camera: Camera) {
  const column = Math.floor((pointer.x - camera.left) / camera.tileSize);
  const row = Math.floor((pointer.y - camera.top) / camera.tileSize);
  if (column < 0 || row < 0 || column >= size || row >= size) return null;
  return tile(column, row);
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
