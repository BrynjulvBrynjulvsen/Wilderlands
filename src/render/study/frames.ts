export const veilShapes = [
  "vertical",
  "horizontal",
  "corner",
  "diagonal",
  "solid",
] as const;
export type VeilShape = (typeof veilShapes)[number];
export const shore = { open: 0, vertical: 1, horizontal: 2, bend: 3, cove: 4 };
export const shoreCount = Object.keys(shore).length;
export const cropFrames = ["barley", "oats", "vegetables"] as const;
export type Crop = (typeof cropFrames)[number];
export type FieldEdge = -1 | 0 | 1;
export const fieldEdges = [-1, 0, 1] as const;
export function fieldFrame(
  crop: Crop,
  edges: { horizontal: FieldEdge; vertical: FieldEdge },
) {
  return crop + "-" + edges.horizontal + "-" + edges.vertical;
}
// Packing order shared by the offline importer and the renderer.
export const frames = [
  "grass0",
  "grass1",
  "grass2",
  "grass3",
  "pine",
  "oak",
  "ridge",
  "peak",
  "fortress",
  "mine",
  "lair",
  "observatory",
  "hero",
  "fog",
  ...Array.from({ length: 16 }, (_, mask) => "river" + mask),
  "pineCrown",
  "oakCrown",
  "glade",
  "summit",
  "outcrop",
  "duff",
  "scree",
  "woodedSlope",
  ...Array.from({ length: 4 * shoreCount }, (_, index) => "channel" + index),
  ...veilShapes.map((shape) => "veil-" + shape),
  "node",
  "wardstone",
  "wardstoneDisabled",
  "farmhouse",
  "market",
  "granary",
  ...cropFrames,
] as const;
export const columns = 6;
export const bank = { north: 1, east: 2, south: 4, west: 8 };
