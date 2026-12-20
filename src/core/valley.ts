import { starterCity, type City } from "./city/placement";
import { highkeepPower, type Power } from "./power";
import type { Industry } from "./supply";
import type { Wardstone } from "./wardstone";
import type { Encounter, Trophy } from "./encounter";
import {
  createStack,
  hasSpecialist,
  movementBudget,
  type Stack,
  type Unit,
} from "./units";
import { observeSites, type Site, type SiteReport } from "./discovery";

import { hexDistance } from "./hex";
import { size, tile } from "./grid";
export { size, x, y, tile, valid } from "./grid";
import { landscape, type Terrain, type Ground, type Land } from "./land";
export { landscape, type Terrain, type Ground } from "./land";
export interface Game extends Land {
  sites: readonly Site[];
  reports: readonly SiteReport[];
  roads: ReadonlySet<number>;
  explored: ReadonlySet<number>;
  fortress: number;
  stack: Stack;
  turn: number;
  encounter: Encounter | null;
  power: Power;
  wardstones: readonly Wardstone[];
  city: City;
  wardRevision: number;
  industry: Industry;
  lastEncounterId: number;
  trophies: readonly Trophy[];
}
export type View = Omit<Game, "terrain" | "ground" | "explored" | "sites"> & {
  ground: readonly (Ground | null)[];
  terrain: readonly (Terrain | null)[];
  visible: ReadonlySet<number>;
};

function sight(stack: Stack, fortress: number) {
  const seen = new Set<number>();
  const sources = [
    { center: stack.at, radius: hasSpecialist(stack, "Lookout") ? 9 : 7 },
    { center: fortress, radius: 4 },
  ];
  for (const { center, radius } of sources) {
    for (let tileId = 0; tileId < size * size; tileId++) {
      if (hexDistance(center, tileId) <= radius) seen.add(tileId);
    }
  }
  return seen;
}

export function reveal(game: Game) {
  const visible = sight(game.stack, game.fortress);
  const { stack, reports, facts } = observeSites({ ...game, visible });
  return {
    state: {
      ...game,
      stack,
      reports,
      explored: new Set([...game.explored, ...visible]),
    },
    facts,
  };
}
export function snapshot({
  terrain,
  ground,
  woods,
  explored,
  sites: _sites,
  roads,
  ...rest
}: Game): View {
  return {
    ...rest,
    ground: ground.map((base, at) => (explored.has(at) ? base : null)),
    woods: new Set([...woods].filter((at) => explored.has(at))),
    roads: new Set([...roads].filter((at) => explored.has(at))),
    terrain: terrain.map((ground, tileId) =>
      explored.has(tileId) ? ground : null,
    ),
    visible: sight(rest.stack, rest.fortress),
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

function plantForests(ground: readonly Ground[]) {
  const woods = new Set<number>();
  for (const { center, radius } of forestPatches) {
    for (let tileId = 0; tileId < ground.length; tileId++) {
      if (ground[tileId] === "Meadow" && hexDistance(center, tileId) <= radius)
        woods.add(tileId);
    }
  }
  // Leave a meadow approach between the western mill stand and the farms.
  woods.delete(tile(11, 14));
  return woods;
}

function carveRiver(terrain: Ground[]) {
  for (let row = 0; row < size; row++) {
    if (row === 13 || row === 23) continue; // Leave two crossings.
    const column = riverColumn(row);
    terrain[tile(column, row)] = "River";
    if (row % 4 === 0 || row === 18) terrain[tile(column - 1, row)] = "River";
  }
}

function riverColumn(row: number) {
  // Shift west on odd rows so the two bends touch their upstream cells.
  if (row < 10) return 10 - Math.floor((row + 1) / 4);
  if (row < 18) return 8;
  if (row < 23) return 9;
  return 10;
}

function ridgeColumn(row: number) {
  if (row < 14) return 17;
  if (row < 18) return 18;
  return 19;
}

function raiseRidge(terrain: Ground[]) {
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
    id: "amberheart",
    at: tile(18, 9),
    kind: "node",
    name: "Amberheart",
    condition: "guarded",
    defenders: "Stone sentinels",
    finding:
      "The crystals still radiate Earth magic. Raise a wardstone here to draw power.",
  },
  {
    id: "ironfall",
    at: tile(21, 16),
    kind: "mine",
    name: "Ironfall Mine",
    condition: "abandoned",
    oreLimit: 3,
    finding: "Rich iron veins run under the ridge.",
  },
  {
    id: "thornmaw",
    at: tile(19, 20),
    kind: "lair",
    name: "Thornmaw Lair",
    occupation: "occupied",
    // Four land steps reach the ridge crossing while leaving Ironfall safe.
    threatRange: 4,
    defenders: "Wolf pack",
    treasure: "Silver Torc",
    finding: "A cache of stolen goods lies in the den above the southern pass.",
  },
  {
    id: "vesper",
    at: tile(24, 10),
    kind: "observatory",
    name: "Vesper Observatory",
    condition: "sealed",
    finding:
      "The bronze doors bear an inscription. They will open only to someone who can read the star seals.",
  },
];

// Identity stays stable across display name changes.
export const startingHeroId = "elin";

export function valley(): Game {
  const vaelith: Unit = {
    id: startingHeroId,
    name: "Vaelith",
    kind: "hero",
    figures: 1,
    hpPerFigure: 16,
    attackPerFigure: 6,
    hp: 16,
    capabilities: [],
  };
  const ground = Array<Ground>(size * size).fill("Meadow");
  carveRiver(ground);
  raiseRidge(ground);
  return reveal({
    sites: landmarks,
    reports: [],
    ...landscape(ground, plantForests(ground)),
    explored: new Set(),
    fortress: tile(10, 16),
    roads: new Set([tile(11, 16), tile(12, 16)]),
    stack: createStack({
      id: "northvale-expedition",
      at: tile(13, 16),
      units: [vaelith],
      points: movementBudget,
      destination: null,
    }),
    turn: 1,
    encounter: null,
    power: highkeepPower(),
    wardstones: [],
    city: starterCity(),
    wardRevision: 0,
    industry: { ore: 0, reinforced: false, orders: [] },
    lastEncounterId: 0,
    trophies: [],
  }).state;
}
