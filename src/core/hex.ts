import { size, tile, x, y, valid } from "./grid";

export type Point = { x: number; y: number };
export const hexWidth = 96 * Math.sqrt(2 / Math.sqrt(3));
export const hexRadius = hexWidth / Math.sqrt(3);
export const rowPitch = hexRadius * 1.5;
// Native painted pixels. Camera zoom 100% maps two of these to one CSS pixel.
export function hexCenter(at: number): Point {
  const row = y(at);
  return {
    x: (x(at) + 0.5 + (row % 2) / 2) * hexWidth,
    y: hexRadius + row * rowPitch,
  };
}
export function hexDistance(from: number, to: number) {
  const dy = y(to) - y(from);
  const dq = x(to) - Math.floor(y(to) / 2) - x(from) + Math.floor(y(from) / 2);
  return Math.max(Math.abs(dy), Math.abs(dq), Math.abs(dq + dy));
}
// Clockwise from the northeast edge. Preserve edge indices at map boundaries.
export function hexEdges(at: number) {
  const row = y(at),
    col = x(at),
    right = col + (row % 2);
  return [
    tile(right, row - 1),
    tile(col + 1, row),
    tile(right, row + 1),
    tile(right - 1, row + 1),
    tile(col - 1, row),
    tile(right - 1, row - 1),
  ].map((next) => (valid(next) && Math.abs(x(next) - col) <= 1 ? next : null));
}
export function hexNeighbors(at: number): number[] {
  return hexEdges(at).filter((next) => next !== null);
}
export const worldWidth = Math.ceil((size + 0.5) * hexWidth);
export const worldHeight = Math.ceil((size - 1) * rowPitch + 2 * hexRadius);
