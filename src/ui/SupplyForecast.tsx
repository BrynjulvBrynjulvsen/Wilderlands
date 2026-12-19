import { investments } from "../core/power";
import type { SupplyChange } from "../core/wardstone";
export const investmentLabels = {
  influence: "Influence",
  mana: "Mana",
  research: "Research",
  skill: "Skill",
};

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
