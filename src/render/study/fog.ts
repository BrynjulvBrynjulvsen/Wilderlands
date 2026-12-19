import { size, tile, x, y, type View } from "../../core/valley";
import type { VeilShape } from "./frames";

export const visibility = { visible: 0, remembered: 1, unknown: 2 } as const;

export function visibilityAt(view: View, at: number) {
  if (view.terrain[at] === null) return visibility.unknown;
  return view.visible.has(at) ? visibility.visible : visibility.remembered;
}

// Fade only into the better-known side. A map boundary supplies no fog.
export function veilShape(
  view: View,
  at: number,
  { dx, dy }: { dx: number; dy: number },
  level: typeof visibility.remembered | typeof visibility.unknown,
): VeilShape | null {
  function covered(column: number, row: number) {
    if (column < 0 || row < 0 || column >= size || row >= size) return false;
    return visibilityAt(view, tile(column, row)) >= level;
  }
  const column = x(at);
  const row = y(at);
  const vertical = covered(column + dx, row);
  const horizontal = covered(column, row + dy);
  if (vertical && horizontal) return "corner";
  if (vertical) return "vertical";
  if (horizontal) return "horizontal";
  if (covered(column + dx, row + dy)) return "diagonal";
  return null;
}
