export const size = 32;
export const x = (tileId: number) => tileId % size,
  y = (tileId: number) => Math.floor(tileId / size);
export const tile = (column: number, row: number) => row * size + column;
export const valid = (tileId: number) =>
  Number.isInteger(tileId) && tileId >= 0 && tileId < size * size;
