import { x, y } from "./grid";
import type { Terrain, View } from "./valley";
import type { SiteReport } from "./discovery";

type School = "Nature" | "Fire" | "Earth" | "Death" | "Life" | "Sorcery";
interface Affinity {
  school: School;
  strength: number;
}
const groundMagic: Record<Terrain, Affinity> = {
  Meadow: { school: "Life", strength: 1 },
  Forest: { school: "Nature", strength: 2 },
  Ridge: { school: "Earth", strength: 2 },
  Peak: { school: "Earth", strength: 3 },
  River: { school: "Sorcery", strength: 2 },
};
const siteMagic: Record<SiteReport["kind"], Affinity> = {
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
  return Math.max(0, strength - Math.ceil(distance));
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

export function inspectDomain(view: View, target: number) {
  const terrain = view.terrain[target];
  if (!terrain) return null;
  const contributions: (Affinity & { source: string })[] = [
    { source: terrain, ...groundMagic[terrain] },
  ];
  const site = view.reports.find((report) => report.at === target);
  if (site) contributions.push({ source: site.name, ...siteMagic[site.kind] });
  const power = landPower(contributions);
  const projection = projectedStrength({
    origin: view.fortress,
    strength: 8,
    target,
  });
  return {
    contributions,
    power,
    projection,
    controlled: hasControl({ projection, power: power.total }),
    remembered: !view.visible.has(target),
  };
}
