import { landscape } from "../land";
import type { Game, View } from "../valley";
import type { City, District, DistrictKind } from "./placement";

export const clearingTimber = 6;
const harvestInterval = 3;

export function keepsForest(kind: DistrictKind) {
  return kind === "forestry" || kind === "canopy";
}

export function harvestSize(district: Pick<District, "buildings">) {
  return district.buildings.includes("lumberMill") ? 4 : 2;
}

// A mature stand is cut at turn end. Two quiet turns follow before the
// next harvest. The partially harvested stand retains its forest rules.
export function recoveryTurns(district: District, turn: number) {
  return Math.max(0, (district.harvestTurn ?? turn) - turn);
}

export function finishCityTurn(view: View, foodIncome: number) {
  const city = view.city;
  let timber = city.timber;
  const districts = city.districts.map((district) => {
    if (district.kind !== "forestry" || recoveryTurns(district, view.turn) > 0)
      return district;
    timber += harvestSize(district);
    return { ...district, harvestTurn: view.turn + harvestInterval };
  });
  // Prepared land becomes productive on the new turn. It cannot contribute
  // food or market service to the turn that just ended.
  if (city.project) districts.push(city.project);
  return {
    ...city,
    districts,
    food: city.food + foodIncome,
    timber,
    project: null,
  };
}

export function clearWoodland(
  game: Game,
  at: number,
  project: District | null,
): Game {
  const woods = new Set(game.woods);
  woods.delete(at);
  return {
    ...game,
    ...landscape(game.ground, woods),
    city: clearedCity(game, project),
  };
}

function clearedCity(game: Game, project: District | null): City {
  return {
    ...game.city,
    project,
    timber: game.city.timber + clearingTimber,
    builtTurn: game.turn,
  };
}
