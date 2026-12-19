import { observeSites, type Site, type SiteReport } from "./discovery";

export const size = 32,
  budget = 40;
export const x = (tileId: number) => tileId % size,
  y = (tileId: number) => Math.floor(tileId / size);
export const tile = (column: number, row: number) => row * size + column;
export const valid = (tileId: number) =>
  Number.isInteger(tileId) && tileId >= 0 && tileId < size * size;
export type Terrain = "Meadow" | "Forest" | "Ridge" | "River" | "Peak";
export interface Game {
  sites: readonly Site[];
  reports: readonly SiteReport[];
  terrain: readonly Terrain[];
  explored: ReadonlySet<number>;
  fortress: number;
  hero: number;
  heroId: string;
  turn: number;
  points: number;
  destination: number | null;
}
export type View = Omit<Game, "terrain" | "explored" | "sites"> & {
  terrain: readonly (Terrain | null)[];
  visible: ReadonlySet<number>;
};

function squaredDistance(from: number, to: number) {
  return (x(to) - x(from)) ** 2 + (y(to) - y(from)) ** 2;
}

function sight(hero: number, fortress: number) {
  const seen = new Set<number>();
  const sources = [
    { center: hero, radius: 7 },
    { center: fortress, radius: 4 },
  ];
  for (const { center, radius } of sources) {
    for (let tileId = 0; tileId < size * size; tileId++) {
      if (squaredDistance(center, tileId) <= radius ** 2) seen.add(tileId);
    }
  }
  return seen;
}

export function reveal(game: Game) {
  const visible = sight(game.hero, game.fortress);
  const { reports, facts } = observeSites({ ...game, visible });
  return {
    state: {
      ...game,
      reports,
      explored: new Set([...game.explored, ...visible]),
    },
    facts,
  };
}
export function snapshot({
  terrain,
  explored,
  sites: _sites,
  ...rest
}: Game): View {
  return {
    ...rest,
    terrain: terrain.map((ground, tileId) =>
      explored.has(tileId) ? ground : null,
    ),
    visible: sight(rest.hero, rest.fortress),
  };
}
const forestPatches = [
  { center: tile(10, 12), radius: 2 },
  { center: tile(15, 11), radius: 1 },
  { center: tile(17, 19), radius: 2 },
  { center: tile(11, 20), radius: 1 },
  { center: tile(21, 14), radius: 2 },
  { center: tile(23, 24), radius: 3 },
  { center: tile(7, 7), radius: 3 },
  { center: tile(24, 6), radius: 2 },
  { center: tile(8, 26), radius: 3 },
];

function plantForests(terrain: Terrain[]) {
  for (const { center, radius } of forestPatches) {
    for (let tileId = 0; tileId < terrain.length; tileId++) {
      const edgeVariation = (tileId * 7) % 3;
      if (squaredDistance(center, tileId) <= radius ** 2 + edgeVariation)
        terrain[tileId] = "Forest";
    }
  }
}

function carveRiver(terrain: Terrain[]) {
  for (let row = 0; row < size; row++) {
    if (row === 13 || row === 23) continue; // Leave two crossings.
    const column = riverColumn(row);
    terrain[tile(column, row)] = "River";
    if (row % 4 === 0 || row === 18) terrain[tile(column - 1, row)] = "River";
  }
}

function riverColumn(row: number) {
  if (row < 12) return 10 - Math.floor(row / 4);
  if (row < 18) return 8;
  if (row < 23) return 9;
  return 10;
}

function ridgeColumn(row: number) {
  if (row < 14) return 17;
  if (row < 18) return 18;
  return 19;
}

function raiseRidge(terrain: Terrain[]) {
  const peakRows = [12, 13, 14, 17, 18, 19];
  for (let row = 6; row <= 24; row++) {
    if (row === 20) continue; // Southern pass.
    const column = ridgeColumn(row);
    terrain[tile(column, row)] = peakRows.includes(row) ? "Peak" : "Ridge";
    if (row % 3 === 0) terrain[tile(column + 1, row)] = "Ridge";
  }
}

const landmarks: readonly Site[] = [
  {
    id: "ironfall",
    at: tile(21, 16),
    kind: "mine",
    name: "Ironfall Mine",
    condition: "Abandoned",
    finding:
      "Rich iron veins run under the ridge. Highkeep’s wards must reach the mine before miners can work here.",
  },
  {
    id: "thornmaw",
    at: tile(19, 20),
    kind: "lair",
    name: "Thornmaw Lair",
    condition: "Occupied",
    finding:
      "Wolf tracks lead to a cache of stolen goods. The pack guards the cache at the southern pass.",
  },
  {
    id: "vesper",
    at: tile(24, 10),
    kind: "observatory",
    name: "Vesper Observatory",
    condition: "Sealed",
    finding:
      "Elin copied the inscription from the bronze doors. The doors will open only to someone who can read the star seals.",
  },
];

export function valley(): Game {
  const terrain = Array<Terrain>(size * size).fill("Meadow");
  // River and ridge replace forest where the features overlap.
  plantForests(terrain);
  carveRiver(terrain);
  raiseRidge(terrain);
  return reveal({
    sites: landmarks,
    reports: [],
    terrain,
    explored: new Set(),
    fortress: tile(10, 16),
    hero: tile(13, 16),
    heroId: "elin",
    turn: 1,
    points: budget,
    destination: null,
  }).state;
}
