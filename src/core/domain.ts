import { roundInfluence } from "./influence";
import { x, y } from "./grid";
import type { Game, Terrain, View } from "./valley";
import { earthNode, type Site, type SiteReport } from "./discovery";

export const fortressStrength = { base: 8, reinforced: 9 } as const;

type School = "Nature" | "Fire" | "Earth" | "Death" | "Life" | "Sorcery";
interface Affinity {
  school: School;
  strength: number;
}
export const groundMagic: Record<Terrain, Affinity> = {
  Meadow: { school: "Life", strength: 1 },
  Forest: { school: "Nature", strength: 2 },
  Ridge: { school: "Earth", strength: 2 },
  Peak: { school: "Earth", strength: 3 },
  River: { school: "Sorcery", strength: 2 },
};
const siteMagic: Record<SiteReport["kind"], Affinity> = {
  node: { school: "Earth", strength: earthNode.strength },
  mine: { school: "Earth", strength: 2 },
  lair: { school: "Earth", strength: 1 },
  observatory: { school: "Sorcery", strength: 2 },
};

export function landPower(contributions: readonly Affinity[]) {
  const schools = {
    Nature: 0,
    Fire: 0,
    Earth: 0,
    Death: 0,
    Life: 0,
    Sorcery: 0,
  };
  let total = 0;
  for (const { school, strength } of contributions) {
    schools[school] += strength;
    total += strength;
  }
  return { schools, total };
}

export function projectedStrength({
  origin,
  strength,
  target,
}: {
  origin: number;
  strength: number;
  target: number;
}) {
  const distance = Math.hypot(x(target) - x(origin), y(target) - y(origin));
  return roundInfluence(Math.max(0, strength - Math.ceil(distance)));
}

export function hasControl({
  projection,
  power,
}: {
  projection: number;
  power: number;
}) {
  return projection > power;
}

export function readField(
  view: Pick<View, "terrain" | "fortress" | "wardstones" | "industry">,
  target: number,
  sites: readonly (SiteReport | Site)[],
  project = projectedStrength,
) {
  const terrain = view.terrain[target];
  if (!terrain) return null;
  const contributions: (Affinity & { source: string })[] = [
    { source: terrain, ...groundMagic[terrain] },
  ];
  for (const site of sites) {
    const affinity = siteMagic[site.kind];
    if (site.at === target)
      contributions.push({ source: site.name, ...affinity });
    else if (site.kind === "node") {
      const strength = project({
        origin: site.at,
        strength: affinity.strength,
        target,
      });
      if (strength > 0)
        contributions.push({
          source: site.name,
          school: affinity.school,
          strength,
        });
    }
  }
  const power = landPower(contributions);
  const highkeep = project({
    origin: view.fortress,
    strength: view.industry.reinforced
      ? fortressStrength.reinforced
      : fortressStrength.base,
    target,
  });
  let ward = 0;
  let strongestWard: number | null = null;
  for (const stone of view.wardstones) {
    if (stone.status !== "active") continue;
    const strength = project({
      origin: stone.at,
      strength: stone.influence,
      target,
    });
    if (strength > ward) {
      ward = strength;
      strongestWard = stone.at;
    }
  }
  const projection = Math.max(highkeep, ward);
  return {
    highkeep,
    ward,
    strongestWard,
    contributions,
    power,
    projection,
    controlled: hasControl({ projection, power: power.total }),
  };
}

export function inspectDomain(view: View, target: number) {
  const reading = readField(view, target, view.reports);
  return reading && { ...reading, remembered: !view.visible.has(target) };
}

export function nodeSupply(
  game: Pick<View, "terrain" | "fortress" | "wardstones" | "industry"> & {
    sites: readonly (Site | SiteReport)[];
  },
) {
  let supply = 0;
  for (const site of game.sites) {
    if (site.kind !== "node" || site.condition !== "cleared") continue;
    if (readField(game, site.at, game.sites)?.controlled)
      supply += earthNode.output;
  }
  return supply;
}

// Recurrence uses the real site, including changes outside the player’s sight.
export function canReoccupy(game: Game, at: number) {
  const site = game.sites.find((candidate) => candidate.at === at);
  if (site?.kind !== "lair" || site.occupation === "occupied") return false;
  return readField(game, at, game.sites)?.controlled === false;
}
