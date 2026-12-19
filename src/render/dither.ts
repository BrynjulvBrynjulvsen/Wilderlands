// Order the threshold pixels in a 4×4 Bayer matrix at logical pixel scale.
// The 48-pixel grid keeps its phase continuous between tiles and quarters.
export const thresholds = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
