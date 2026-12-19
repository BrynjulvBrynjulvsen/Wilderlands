import { inspectDomain } from "../core/domain";
import type { View } from "../core/valley";
import { formatCoordinates } from "./TileInfo";

export function DomainPanel({ view, target }: { view: View; target: number }) {
  const reading = inspectDomain(view, target);
  return (
    <div className="domain-panel">
      <small>
        Highkeep’s domain <b>{formatCoordinates(target)}</b>
      </small>
      {reading ? (
        <>
          <h3>
            {reading.controlled ? "Controlled" : "Wild"}
            {reading.remembered && " · Estimate"}
          </h3>
          <div className="comparison">
            Highkeep <b>{reading.projection}</b> vs. land{" "}
            <b>{reading.power.total}</b>
          </div>
          {reading.contributions.map(({ source, school, strength }) => (
            <div className="affinity" key={source}>
              <span>{source}</span>
              <b>
                {school} +{strength}
              </b>
            </div>
          ))}
          <div className="threshold">
            {reading.controlled
              ? "Highkeep exceeds local power."
              : "Needs " + (reading.power.total + 1) + " influence to control."}
          </div>
        </>
      ) : (
        <>
          <h3>Uncharted</h3>Scout this tile to assess its magic.
        </>
      )}
      <div className="domain-key">━ Control boundary</div>
    </div>
  );
}
