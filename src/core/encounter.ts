import { isGuardedSite, type Site } from "./discovery";
import { movementBudget, type Stack } from "./units";
import type { Game } from "./valley";

export interface Trophy {
  siteId: string;
  name: string;
  stackId: string;
  bearerId: string | null;
  turn: number;
}

export interface Encounter {
  id: number;
  turn: number;
  siteId: string;
  siteName: string;
  siteKind: "node" | "lair";
  defenders: string;
  stackId: string;
  approach: number;
  at: number;
  entryCost: number;
  nextTurnPoints: number;
  firstClear: boolean;
  soleHeroId: string | null;
}

export interface Victory extends Encounter {
  trophy: Trophy | null;
  advancingHeroId: string | null;
}

export type Decision = {
  type: "engage" | "withdraw";
  encounterId: number;
  stackId: string;
};

const woundedMovement = movementBudget - 10;

export function movementAtTurnStart(stack: Stack, turn: number) {
  return stack.woundedTurn === turn ? woundedMovement : movementBudget;
}

// Keep reward selection out of scouting, forecasting and repeated approaches.
function claimTreasure(game: Game, encounter: Encounter): Trophy | null {
  if (encounter.siteKind !== "lair" || !encounter.firstClear) return null;
  const site = game.sites.find(
    (candidate) => candidate.id === encounter.siteId,
  );
  if (site?.kind !== "lair") throw new Error("Missing lair at victory");
  return {
    siteId: site.id,
    name: site.treasure,
    stackId: game.stack.id,
    bearerId: encounter.soleHeroId,
    turn: game.turn,
  };
}

export function forecastEncounter(
  game: Game,
  step: { at: number; entryCost: number },
): Encounter | null {
  const site = game.sites.find((candidate) => candidate.at === step.at);
  if ((site?.kind !== "lair" && site?.kind !== "node") || !isGuardedSite(site))
    return null;
  const heroes = game.stack.units.filter((unit) => unit.kind === "hero");
  return {
    id: game.encounter?.id ?? game.lastEncounterId + 1,
    turn: game.turn,
    siteId: site.id,
    siteName: site.name,
    siteKind: site.kind,
    defenders: site.defenders,
    stackId: game.stack.id,
    approach: game.stack.at,
    at: site.at,
    entryCost: step.entryCost,
    nextTurnPoints: woundedMovement,
    firstClear: site.kind === "node" || site.firstClearedTurn === undefined,
    soleHeroId: heroes.length === 1 ? heroes[0].id : null,
  };
}

export function matchesForecast(pending: Encounter, current: Encounter) {
  return (
    pending.turn === current.turn &&
    pending.siteId === current.siteId &&
    pending.siteKind === current.siteKind &&
    pending.stackId === current.stackId &&
    pending.approach === current.approach &&
    pending.entryCost === current.entryCost &&
    pending.defenders === current.defenders &&
    pending.nextTurnPoints === current.nextTurnPoints &&
    pending.firstClear === current.firstClear &&
    pending.soleHeroId === current.soleHeroId
  );
}

export function recordVictory(
  game: Game,
  encounter: Encounter,
): { state: Game; victory: Victory } {
  const trophy = claimTreasure(game, encounter);
  const hero = game.stack.units.find(
    (unit) => unit.id === encounter.soleHeroId,
  );
  const advancingHeroId =
    encounter.siteKind === "lair" &&
    encounter.firstClear &&
    hero &&
    !hero.specialization
      ? hero.id
      : null;
  const sites = game.sites.map((site): Site => {
    if (site.id !== encounter.siteId) return site;
    if (site.kind === "node") return { ...site, condition: "cleared" };
    if (site.kind !== "lair") return site;
    return {
      ...site,
      occupation: "cleared",
      firstClearedTurn: site.firstClearedTurn ?? game.turn,
    };
  });
  const state: Game = {
    ...game,
    encounter: null,
    sites,
    trophies: trophy ? [...game.trophies, trophy] : game.trophies,
    stack: {
      ...game.stack,
      units: game.stack.units.map((unit) =>
        unit.id === advancingHeroId
          ? { ...unit, specialization: "pending" }
          : unit,
      ),
      woundedTurn: game.turn + 1,
    },
  };
  return { state, victory: { ...encounter, trophy, advancingHeroId } };
}
