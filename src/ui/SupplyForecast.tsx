import type { DeliveryChange } from "../core/supply";
import { investments } from "../core/power";
import type { SupplyChange } from "../core/wardstone";
export const investmentLabels = {
  influence: "Influence",
  mana: "Mana",
  research: "Research",
  skill: "Skill",
};

export function DeliveryForecast({
  changes,
}: {
  changes: readonly DeliveryChange[];
}) {
  return changes.map(
    ({ mineId, mine, arrivalTurn, before, after, estimated }) => (
      <div
        key={mineId + "-" + arrivalTurn}
        className={after > before ? "supply gain" : "supply loss"}
      >
        {mine} · Turn {arrivalTurn} delivery{" "}
        <b>
          {before} → {after} ore
        </b>
        {estimated ? " (estimate)" : ""}
      </div>
    ),
  );
}

export function SupplyForecast({
  changes,
}: {
  changes: readonly SupplyChange[];
}) {
  return changes.map(({ turn, before, after, estimated }) => {
    const rates = investments
      .filter((key) => before.allocation[key] !== after.allocation[key])
      .map(
        (key) =>
          investmentLabels[key] +
          " " +
          before.allocation[key] +
          " → " +
          after.allocation[key],
      );
    return (
      <div
        className={
          after.generation > before.generation ? "supply gain" : "supply loss"
        }
        key={turn}
      >
        <b>
          Turn {turn} · Power {before.generation} → {after.generation}
        </b>
        {estimated ? " (estimate)" : ""}
        <div>{rates.join(" · ")}</div>
      </div>
    );
  });
}
