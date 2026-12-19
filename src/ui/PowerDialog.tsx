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
  fundedPower,
} from "../core/wardstone";
import { influenceCap } from "../core/influence";
import type { View } from "../core/valley";

const labels = {
  influence: "Influence",
  mana: "Mana",
  research: "Research",
  skill: "Skill",
};

function Funding({ view }: { view: View }) {
  const stone = view.wardstone;
  const unused = availablePower(view);
  if (!stone)
    return (
      <div className="funding">
        No wardstone.{" "}
        {unused > 0
          ? unused + " influence power will go unused this turn."
          : "Assign power to influence before building a stone."}
      </div>
    );
  if (stone.status === "disabled")
    return (
      <div className="funding">
        Wardstone disabled · {fundedPower(view)} power reserved
      </div>
    );
  const { next, changes } = forecastFunding(view);
  return (
    <div className="funding">
      <strong>
        Wardstone · {fundedPower(view)} of {stone.power} funded
      </strong>
      <div>
        Influence {stone.influence} → {next} next turn · Cap{" "}
        {influenceCap(fundedPower(view))}
      </div>
      {unused > 0 && (
        <div>{unused} unassigned influence power will expire.</div>
      )}
      {changes.map((change) => (
        <div key={change.site} className={change.held ? "gain" : "loss"}>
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
  const unlocked = investments.filter((key) => !locked.has(key));
  const adjustable = unlocked.reduce((total, key) => total + draft[key], 0);
  function instructions() {
    if (unlocked.length < 2)
      return "Unlock at least two gauges to redistribute power.";
    if (!adjustable)
      return "All power is locked. Unlock a funded gauge to redistribute it.";
    return "Drag a gem or use the arrow keys. Locked amounts stay fixed.";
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
          const label = labels[key];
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
        Balances show current → next turn. Allocations repeat until changed.
      </div>
      <div className="power-outlook" aria-live="polite">
        <Funding view={{ ...view, power: { ...power, allocation: draft } }} />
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
