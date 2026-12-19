import { useLayoutEffect, useRef, useState } from "react";
import {
  highkeepGeneration,
  investments,
  redistribute,
  sameAllocation,
  type Allocation,
  type Investment,
} from "../core/power";
import {
  availablePower,
  forecastFunding,
  wardFunding,
} from "../core/wardstone";
import { influenceCap } from "../core/influence";
import type { View } from "../core/valley";
import {
  DeliveryForecast,
  SupplyForecast,
  investmentLabels,
} from "./SupplyForecast";

import { formatCoordinates } from "./TileInfo";
function Funding({
  view,
  forecast,
}: {
  view: View;
  forecast: ReturnType<typeof forecastFunding>;
}) {
  const funding = wardFunding(view);
  const unused = availablePower(view);
  if (!funding.length)
    return (
      <div className="funding">
        No wardstone.{" "}
        {unused > 0
          ? unused + " influence power will go unused this turn."
          : "Assign power to influence before building a stone."}
      </div>
    );
  const { nextWards, changes } = forecast;
  return (
    <div className="funding">
      {funding.length > 1 && <div>Funding priority · oldest first</div>}
      {funding.map(({ stone, funded }, index) => (
        <div key={stone.at}>
          <strong>
            {funding.length === 1 ? "Wardstone" : formatCoordinates(stone.at)} ·{" "}
            {funded} of {stone.power} funded
          </strong>
          {stone.status === "disabled" ? (
            " · Disabled"
          ) : (
            <div>
              Influence {stone.influence} → {nextWards[index].influence} next
              turn · Cap {influenceCap(funded)}
            </div>
          )}
        </div>
      ))}
      {unused > 0 && (
        <div>{unused} unassigned influence power will expire.</div>
      )}
      {changes.map((change) => (
        <div
          key={change.site + change.turn}
          className={change.held ? "gain" : "loss"}
        >
          {change.site} · {change.held ? "Controlled" : "Wild"} on turn{" "}
          {change.turn}
          {change.estimated ? " (estimate)" : ""}
        </div>
      ))}
    </div>
  );
}

interface Props {
  view: View;
  locked: ReadonlySet<Investment>;
  toggleLock: (key: Investment) => void;
  apply: (allocation: Allocation) => void;
  cancel: () => void;
}

export function PowerDialog({
  view,
  locked,
  toggleLock,
  apply,
  cancel,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  const { power } = view;
  const [draft, setDraft] = useState(power.allocation);
  // Recompute from the start of a drag so rounding cannot shift points
  // between unrelated gauges when the player returns to the same value.
  const baseline = useRef<{ key: Investment; allocation: Allocation } | null>(
    null,
  );
  function change(key: Investment, amount: number) {
    if (baseline.current?.key !== key)
      baseline.current = { key, allocation: draft };
    setDraft(
      redistribute({
        allocation: baseline.current.allocation,
        investment: key,
        amount,
        locked,
      }),
    );
  }
  const proposed = { ...view, power: { ...power, allocation: draft } };
  const forecast = forecastFunding(proposed);
  const { coverage, supplyChanges } = forecast;
  const hasNode = view.reports.some(
    (report) => report.kind === "node" && report.condition === "cleared",
  );
  const unlocked = investments.filter((key) => !locked.has(key));
  const adjustable = unlocked.reduce((total, key) => total + draft[key], 0);
  function instructions() {
    if (unlocked.length < 2)
      return "Unlock at least two gauges to redistribute power.";
    if (!adjustable)
      return "All power is locked. Unlock a funded gauge to redistribute it.";
    return "Drag a gem or use the arrow keys. Locks apply to manual edits.";
  }
  return (
    <dialog
      ref={dialog}
      className="power-dialog"
      aria-labelledby="power-title"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
    >
      <small>
        Highkeep
        {power.generation > highkeepGeneration &&
          " " +
            highkeepGeneration +
            " + nodes " +
            (power.generation - highkeepGeneration)}{" "}
        · Turn {view.turn} <b>{power.generation} power per turn</b>
      </small>
      <h2 id="power-title">Power allocation</h2>
      <div className="power-instructions">{instructions()}</div>
      <div className="gauges">
        {investments.map((key) => {
          const amount = draft[key];
          const label = investmentLabels[key];
          const fixed = locked.has(key);
          const blocked = fixed || unlocked.length < 2 || adjustable === 0;
          return (
            <div key={key} className={"gauge " + key}>
              <h3>{label}</h3>
              <div className="rate">
                {amount}{" "}
                <span>· {Math.round((100 * amount) / power.generation)}%</span>
              </div>
              <div
                className="staff"
                style={{
                  backgroundSize:
                    "100% " + (amount * 100) / power.generation + "%",
                }}
              >
                <input
                  type="range"
                  aria-label={label}
                  aria-orientation="vertical"
                  aria-valuetext={amount + " power per turn"}
                  disabled={blocked}
                  min={0}
                  max={power.generation}
                  value={amount}
                  onChange={(event) =>
                    change(key, event.currentTarget.valueAsNumber)
                  }
                />
              </div>
              <div className="balance">
                {key === "influence"
                  ? "No storage"
                  : power[key] + " → " + (power[key] + amount)}
              </div>
              <button
                aria-label={"Lock " + label}
                aria-pressed={fixed}
                onClick={() => {
                  baseline.current = null;
                  toggleLock(key);
                }}
              >
                {fixed ? "Locked" : "Lock"}
              </button>
            </div>
          );
        })}
      </div>
      <div className="power-instructions">
        Balances show current → next turn. Supply changes adjust allocations.
      </div>
      <div
        className={
          hasNode ||
          view.wardstones.length > 1 ||
          view.industry.orders.length > 0
            ? "power-outlook expanded"
            : "power-outlook"
        }
        aria-live="polite"
      >
        <SupplyForecast changes={supplyChanges} />
        <DeliveryForecast changes={forecast.deliveryChanges} />
        {coverage && (
          <div className="coverage">
            Known ground at equilibrium · {coverage.gained.size} gained ·{" "}
            {coverage.lost.size} lost
          </div>
        )}
        <Funding view={proposed} forecast={forecast} />
      </div>
      <div className="encounter-actions">
        <button onClick={cancel}>
          Cancel <kbd>Esc</kbd>
        </button>
        <button
          className="primary"
          disabled={sameAllocation(draft, power.allocation)}
          onClick={() => apply(draft)}
        >
          Apply allocation
        </button>
      </div>
    </dialog>
  );
}
