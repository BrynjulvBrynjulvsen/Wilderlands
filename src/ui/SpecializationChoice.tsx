import { useState } from "react";
import {
  specializations,
  type Specialization,
  type Specialize,
  type Unit,
} from "../core/units";

export const benefits = {
  Trailblazer:
    "Forest entry costs 10 MP instead of 15. Diagonal steps cost 14 instead of 21.",
  Lookout:
    "Extend sight from 7 to 9 tiles. Reveal newly visible ground immediately.",
};

export function SpecializationChoice({
  hero,
  onChoose,
  onDefer,
}: {
  hero: Unit;
  onChoose: (command: Specialize) => void;
  onDefer: () => void;
}) {
  const [choice, select] = useState<Specialization | null>(null);
  function confirm() {
    if (choice)
      onChoose({ type: "specialize", unitId: hero.id, specialization: choice });
  }
  return (
    <div className="advancement">
      <fieldset>
        <legend>Specialize {hero.name}</legend>
        {specializations.map((skill) => (
          <label key={skill}>
            <input
              type="radio"
              name="specialization"
              checked={choice === skill}
              onChange={() => select(skill)}
            />
            <span>
              <strong>{skill}</strong>
              {benefits[skill]}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="choice-hint">
        This choice is permanent. To decide later, open {hero.name}’s portrait.
      </div>
      <div className="encounter-actions">
        <button type="button" onClick={onDefer}>
          Later <kbd aria-hidden="true">Esc</kbd>
        </button>
        <button
          type="button"
          className="primary"
          disabled={!choice}
          onClick={confirm}
        >
          Confirm
        </button>
      </div>
    </div>
  );
}
