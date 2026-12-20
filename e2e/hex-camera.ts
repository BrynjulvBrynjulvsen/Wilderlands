// The smoke viewport centers the map at (500,422) CSS pixels. Compute
// relative cell positions independently of the renderer's picking code.
export const mapCenter = { x: 500, y: 422 };
const hexWidth = 48 * Math.sqrt(2 / Math.sqrt(3));
const rowHeight = (hexWidth * Math.sqrt(3)) / 2;
type Offset = {
  east?: number;
  south?: number;
  zoom?: number;
  origin?: typeof mapCenter;
  originRow?: number;
};
export function hexOffset({
  east = 0,
  south = 0,
  zoom = 1,
  origin = mapCenter,
  originRow = 16,
}: Offset): [number, number] {
  // Odd rows in the zero-based world sit half a hex farther east.
  const stagger = (((originRow + south) % 2) - (originRow % 2)) / 2;
  return [
    origin.x + (east + stagger) * hexWidth * zoom,
    origin.y + south * rowHeight * zoom,
  ];
}
