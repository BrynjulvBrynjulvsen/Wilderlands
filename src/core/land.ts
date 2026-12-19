export type Terrain = "Meadow" | "Forest" | "Ridge" | "River" | "Peak";
export type Ground = Exclude<Terrain, "Forest">;
export interface Land {
  ground: readonly Ground[];
  woods: ReadonlySet<number>;
  // Materialized for the movement, supply and domain hot paths. Rebuild on
  // cover changes and load. Only ground and woods are authoritative.
  terrain: readonly Terrain[];
}
export function landscape(
  ground: readonly Ground[],
  woods: ReadonlySet<number>,
): Land {
  return {
    ground,
    woods,
    terrain: ground.map((base, at) => (woods.has(at) ? "Forest" : base)),
  };
}
