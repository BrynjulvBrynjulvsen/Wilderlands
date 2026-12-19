import { useLayoutEffect, useRef } from "react";
import { earthNode } from "../core/discovery";
import type { Decision, Encounter, Trophy } from "../core/encounter";
import { movementBudget, type Specialize, type Unit } from "../core/units";
import { SpecializationChoice } from "./SpecializationChoice";
import { formatCoordinates } from "./TileInfo";

type Actions =
  | { phase: "decision"; decide: (command: Decision) => void; error: string }
  | {
      phase: "victory";
      dismiss: () => void;
      trophy: Trophy | null;
      hero?: Unit;
      specialize: (command: Specialize) => void;
    };

export function EncounterDialog({
  encounter,
  actions,
}: {
  encounter: Encounter;
  actions: Actions;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const node = encounter.siteKind === "node";
  const won = actions.phase === "victory";
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);

  function decide(type: Decision["type"]) {
    if (actions.phase !== "decision") return;
    actions.decide({
      type,
      stackId: encounter.stackId,
      encounterId: encounter.id,
    });
  }

  return (
    <dialog
      ref={dialog}
      className="encounter"
      aria-labelledby="encounter-title"
      onCancel={(event) => {
        event.preventDefault();
        if (actions.phase === "victory") actions.dismiss();
        else decide("withdraw");
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
    >
      <small>
        {won ? "Victory" : node ? "Guarded Earth node" : "Guarded pass"} ·{" "}
        {formatCoordinates(encounter.at)}
      </small>
      <h2 id="encounter-title">{encounter.siteName}</h2>
      <div className="opponent">
        <strong>{encounter.defenders}</strong>
        <span>{won ? "Defeated" : "Certain victory"}</span>
      </div>
      <dl>
        <div>
          <dt>{won ? "Entry paid" : "Entry cost"}</dt>
          <dd>{encounter.entryCost} MP</dd>
        </div>
        <div>
          <dt>Wound · next turn</dt>
          <dd>
            {encounter.nextTurnPoints} / {movementBudget} MP
          </dd>
        </div>
        {actions.phase === "victory" && actions.trophy && (
          <div>
            <dt>Recovered</dt>
            <dd>{actions.trophy.name}</dd>
          </div>
        )}
      </dl>
      <div className="encounter-note">
        {node && (
          <div>
            Control the cleared node for +{earthNode.output} power next turn.
          </div>
        )}
        {won
          ? node
            ? "Earth magic still radiates from the crystals."
            : "The pass is clear. Full movement returns after the next turn."
          : "Withdraw to stay at " +
            formatCoordinates(encounter.approach) +
            " and cancel the journey at no further cost."}
      </div>
      {actions.phase === "decision" && actions.error && (
        <p role="alert">{actions.error}</p>
      )}
      {actions.phase === "victory" && actions.hero ? (
        <SpecializationChoice
          hero={actions.hero}
          onChoose={actions.specialize}
          onDefer={actions.dismiss}
        />
      ) : (
        <div className="encounter-actions">
          {actions.phase === "victory" ? (
            <button className="primary" onClick={actions.dismiss}>
              Close
            </button>
          ) : (
            <>
              <button onClick={() => decide("withdraw")}>
                Withdraw <kbd aria-hidden="true">Esc</kbd>
              </button>
              <button className="primary" onClick={() => decide("engage")}>
                Engage
              </button>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
