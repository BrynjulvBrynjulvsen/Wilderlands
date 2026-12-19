import {
  availablePower,
  wardFunding,
  type WardPreview,
} from "../core/wardstone";
import { influenceCap } from "../core/influence";
import { inspectDomain } from "../core/domain";
import type { View } from "../core/valley";
import { formatCoordinates } from "./TileInfo";

export function DomainPanel({
  view,
  target,
  preview,
}: {
  view: View;
  target: number;
  preview: WardPreview | null;
}) {
  const reading = inspectDomain(view, target);
  const funding = wardFunding(view);
  const source =
    funding.find(
      ({ stone }) => stone.at === (reading?.strongestWard ?? target),
    ) ?? (view.wardstones.length === 1 ? funding[0] : undefined);
  const change = preview?.gained.has(target)
    ? "Gained"
    : preview?.lost.has(target)
      ? "Lost"
      : null;
  return (
    <div className="domain-panel">
      <small>
        Highkeep’s domain{view.industry.reinforced && " · Reinforced"}{" "}
        <b>{formatCoordinates(target)}</b>
      </small>
      {reading ? (
        <>
          <h3>
            {change ?? (reading.controlled ? "Controlled" : "Wild")}
            {reading.remembered && " · Estimate"}
          </h3>
          <div className="comparison">
            {view.wardstones.length ? "Influence" : "Highkeep"}{" "}
            <b>{reading.projection}</b> vs. land <b>{reading.power.total}</b>
          </div>
          {view.wardstones.length > 0 && (
            <div className="ward-sources">
              Highkeep {reading.highkeep} · Stone {reading.ward} · Strongest
              wins
            </div>
          )}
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
              ? "Influence exceeds local power."
              : "Needs more than " + reading.power.total + " influence."}
          </div>
        </>
      ) : (
        <>
          <h3>Uncharted</h3>Scout this tile to assess its magic.
        </>
      )}
      {preview && (
        <div className="ward-free">Forecast · Turn {preview.after.turn}</div>
      )}
      {!preview && source && (
        <div className="ward-free">
          {view.wardstones.length === 1
            ? "Stone influence"
            : "Stone " + formatCoordinates(source.stone.at)}{" "}
          · {source.stone.influence} / {influenceCap(source.funded)} cap
        </div>
      )}
      {!preview && (
        <div className="ward-free">
          Directed power · {availablePower(view)} /{" "}
          {view.power.allocation.influence} free
        </div>
      )}
      <div className="domain-key">━ Control boundary</div>
    </div>
  );
}
