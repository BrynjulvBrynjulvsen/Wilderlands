import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  attackPower,
  capabilityScope,
  livingFigures,
  maximumHealth,
  stackLimit,
  type Specialize,
  type Stack,
  type Unit,
} from "../core/units";
import { atlasUrl, currentArtMode } from "../render/study/art";
import { columns, frames } from "../render/study/frames";
import { formatCoordinates } from "./TileInfo";
import type { Trophy } from "../core/encounter";
import { startingHeroId } from "../core/valley";
import { KnowledgeReturn } from "./KnowledgeReturn";
import { benefits, SpecializationChoice } from "./SpecializationChoice";

const heroFrame = frames.indexOf("hero");

function Portrait({ unit, size }: { unit: Unit; size: 48 | 96 }) {
  const mode = currentArtMode();
  if (unit.id !== startingHeroId || mode === "placeholder")
    return (
      <span className="monogram" aria-hidden="true">
        {unit.name.slice(0, 2)}
      </span>
    );
  return (
    <span
      aria-hidden="true"
      className="portrait"
      style={{
        backgroundImage: `url("${atlasUrl(mode)}")`,
        backgroundSize: columns * size + "px auto",
        backgroundPositionX: -(heroFrame % columns) * size,
        backgroundPositionY: -Math.floor(heroFrame / columns) * size,
        width: size,
        height: size,
      }}
    />
  );
}

function preventRepeatedActivation(event: KeyboardEvent) {
  if (event.key === "Enter" && event.repeat) event.preventDefault();
}

function UnitDetails({
  unit,
  stack,
  fortress,
  trophies,
  specialize,
  onClose,
}: {
  unit: Unit;
  stack: Stack;
  fortress?: number;
  trophies: readonly Trophy[];
  specialize: (command: Specialize) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  // Native close events are queued. Clear the selection immediately so the
  // same unit can be inspected again on the next key press.
  function closeDetails() {
    dialog.current?.close();
    onClose();
  }
  return (
    <dialog
      ref={dialog}
      className="roster"
      aria-labelledby="unit-name"
      onCancel={(event) => {
        event.preventDefault();
        closeDetails();
      }}
    >
      <small>
        Expedition · {formatCoordinates(stack.at)} · {stack.points} MP left
      </small>
      <div className="unit-card">
        <Portrait unit={unit} size={96} />
        <div>
          <small>{unit.kind === "hero" ? "Hero" : "Troops"}</small>
          <h3 id="unit-name">{unit.name}</h3>
          <dl>
            <div>
              <dt>Figures</dt>
              <dd>
                {livingFigures(unit)} / {unit.figures}
              </dd>
            </div>
            <div>
              <dt>Health</dt>
              <dd>
                {unit.hp} / {maximumHealth(unit)}
              </dd>
            </div>
            <div>
              <dt>Attack</dt>
              <dd>{attackPower(unit)}</dd>
            </div>
          </dl>
        </div>
        <div className="unit-details">
          <div>
            {unit.hpPerFigure} HP and {unit.attackPerFigure} attack per figure
          </div>
          {unit.capabilities.map((skill) => (
            <div key={skill}>
              {skill} · {capabilityScope[skill]}
            </div>
          ))}
          {unit.inventory?.length || trophies.length ? (
            <small>Inventory</small>
          ) : null}
          {unit.inventory?.map((item) => (
            <KnowledgeReturn
              key={item.siteId}
              item={item}
              stack={stack}
              fortress={fortress}
            />
          ))}
          {trophies.map((trophy) => (
            <div key={trophy.siteId}>
              Trophy · {trophy.name} · Turn {trophy.turn}
            </div>
          ))}
          {unit.specialization && unit.specialization !== "pending" && (
            <div className="learned">
              <strong>{unit.specialization}</strong> ·{" "}
              {benefits[unit.specialization]}
            </div>
          )}
        </div>
      </div>
      {unit.specialization === "pending" ? (
        <SpecializationChoice
          hero={unit}
          onChoose={(command) => {
            specialize(command);
            closeDetails();
          }}
          onDefer={closeDetails}
        />
      ) : (
        <button type="button" onClick={closeDetails}>
          Close <kbd>Esc</kbd>
        </button>
      )}
    </dialog>
  );
}

function healthCondition(remainingFraction: number) {
  if (remainingFraction <= 0.25) return "critical";
  if (remainingFraction <= 0.5) return "wounded";
  return "healthy";
}

function UnitSlot({
  unit,
  busy,
  inspect,
}: {
  unit: Unit;
  busy: boolean;
  inspect: () => void;
}) {
  const maxHP = maximumHealth(unit);
  const health = unit.hp / maxHP;
  const pending = unit.specialization === "pending";
  const summary =
    `${unit.name} · ${unit.hp} / ${maxHP} HP` +
    (pending ? " · Specialization available" : "");
  return (
    <button
      type="button"
      className="unit-slot"
      disabled={busy}
      title={summary}
      aria-label={`Inspect ${summary}`}
      aria-haspopup="dialog"
      onClick={inspect}
      onContextMenu={(event) => {
        event.preventDefault();
        if (busy) return;
        event.currentTarget.focus();
        inspect();
      }}
    >
      <Portrait unit={unit} size={48} />
      {pending && (
        <span className="advance-star" aria-hidden="true">
          ★
        </span>
      )}
      {unit.figures > 1 && (
        <span className="figure-count">{livingFigures(unit)}</span>
      )}
      <span className="health-track" aria-hidden="true">
        <span
          className={healthCondition(health)}
          style={{ width: health * 100 + "%" }}
        />
      </span>
    </button>
  );
}

// Route previews change with the pointer. The roster only changes with the stack or playback.
export const Expedition = memo(function Expedition({
  stack,
  fortress,
  specialize,
  trophies = [],
  busy,
}: {
  stack: Stack;
  fortress?: number;
  specialize: (command: Specialize) => void;
  trophies?: readonly Trophy[];
  busy: boolean;
}) {
  const [inspectedId, inspect] = useState<string | null>(null);
  const inspected = stack.units.find((unit) => unit.id === inspectedId);
  return (
    <div className="expedition" onKeyDown={preventRepeatedActivation}>
      <div className="expedition-heading">
        <small>
          Units · {stack.units.length}/{stackLimit}
        </small>
        {stack.units.some((unit) => unit.inventory?.length) ? (
          <span aria-live="polite">
            <strong>Copy acquired · Right-click hero</strong>
          </span>
        ) : (
          <span>Right-click for details</span>
        )}
      </div>
      <div className="unit-grid" role="group" aria-label="Expedition units">
        {stack.units.map((unit) => (
          <UnitSlot
            key={unit.id}
            unit={unit}
            busy={busy}
            inspect={() => inspect(unit.id)}
          />
        ))}
        {Array.from({ length: stackLimit - stack.units.length }, (_, slot) => (
          <span className="empty-slot" key={slot} aria-hidden="true" />
        ))}
      </div>
      {inspected && (
        <UnitDetails
          unit={inspected}
          specialize={specialize}
          stack={stack}
          fortress={fortress}
          trophies={trophies.filter((claim) => claim.bearerId === inspected.id)}
          onClose={() => inspect(null)}
        />
      )}
    </div>
  );
});
