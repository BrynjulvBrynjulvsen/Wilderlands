import { useMemo, useLayoutEffect, useRef, useState } from "react";
import { earthNode, type SiteReport } from "../core/discovery";
import { previewSupply, selectedTrail, type Mine } from "../core/supply";
import { inspectDomain } from "../core/domain";
import {
  availablePower,
  wardFunding,
  nearbyWard,
  minimumWardDistance,
  commitmentLimit,
  type WardOrder,
  type WardPreview,
} from "../core/wardstone";
import type { View } from "../core/valley";
import { DeliveryForecast, SupplyForecast } from "./SupplyForecast";
import { formatCoordinates } from "./TileInfo";

interface Props {
  view: View;
  order: WardOrder;
  preview: WardPreview;
  revise: (order: WardOrder) => void;
  setForecastOffset: (offset: number) => void;
  confirm: () => void;
  cancel: () => void;
}

function siteOutcome(preview: WardPreview, at: number) {
  if (preview.gained.has(at)) return "Gained";
  if (preview.lost.has(at)) return "Lost";
  return inspectDomain(preview.after, at)?.controlled ? "Held" : "Wild";
}

function mineNote(view: View, mine: Mine) {
  const plan = previewSupply(view, selectedTrail(view, mine));
  if (!plan?.surveyed) return "Visit to survey";
  if (!plan.usable) return "Scout the route";
  if (plan.worksiteExposed) return "Mine exposed · Clear the lair";
  if (plan.exposed.size) return "Route exposed · Check Supply";
  if (!plan.controlled) return "Wild · No ore";
  return view.industry.orders.some((order) => order.mineId === mine.id)
    ? plan.output + " ore / turn"
    : "Choose a route in Supply";
}
function siteNote(
  site: SiteReport,
  outcome: ReturnType<typeof siteOutcome>,
  remembered: boolean,
) {
  if (site.kind === "node") {
    if (site.condition === "guarded") return "Guardians remain";
    return outcome === "Held" || outcome === "Gained"
      ? "+" + earthNode.output + " power per turn"
      : "No power";
  }
  if (site.kind !== "lair") return null;
  if (site.occupation === "occupied")
    return remembered ? "Pack last reported" : "Pack still present";
  if (outcome === "Lost") return "Open to reoccupation";
  if (outcome === "Held" || outcome === "Gained")
    return "Reoccupation suppressed";
  return null;
}

function costLabel({ view, preview, order }: Props) {
  if (order.power === null) return "Removes the field immediately.";
  if (order.power === 0) return "Power released · influence fades over time.";
  if (!preview.cost) return "Adjust from anywhere · 0 MP";
  return (
    "Construction · " +
    preview.cost +
    " MP · " +
    view.stack.points +
    " available"
  );
}

function confirmationLabel({ view, order }: Props) {
  if (order.power === null) return "Remove stone";
  if (order.moveFrom !== undefined) return "Move stone";
  if (!view.wardstones.some((stone) => stone.at === order.at))
    return "Build stone";
  return "Apply power";
}

function InfluenceForecast({ view, preview, setForecastOffset }: Props) {
  const { timeline, turnOffset } = preview;
  const last = timeline.length - 1;
  const now = timeline[0]?.influence ?? 0;
  const next = timeline[1]?.influence ?? now;
  const cap = timeline[last]?.influence ?? now;
  return (
    <div className="ward-forecast">
      <small>
        Influence preview{" "}
        <b>
          {timeline[turnOffset]?.influence} · Turn {view.turn + turnOffset}
        </b>
      </small>
      {last > 0 && (
        <>
          <input
            type="range"
            aria-label="Preview turn"
            aria-describedby="forecast-help"
            aria-valuetext={
              "Turn " +
              (view.turn + turnOffset) +
              ", influence " +
              timeline[turnOffset]?.influence
            }
            min={0}
            max={last}
            value={turnOffset}
            onChange={(event) =>
              setForecastOffset(event.currentTarget.valueAsNumber)
            }
          />
          <span className="ward-note" id="forecast-help">
            Preview turns without changing power.
          </span>
        </>
      )}
      <div className="ward-values">
        <span>Now {now}</span>
        <span>Next {next}</span>
        <span>Cap {cap}</span>
      </div>
    </div>
  );
}

export function WardPanel(props: Props) {
  const { view, order, preview, revise, confirm, cancel } = props;
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  const here = view.stack.at;
  const occupiedByDistrict = view.city.districts.some(
    (district) => district.at === here,
  );
  const existing = view.wardstones.find((stone) => stone.at === order.at);
  const sourceAt = order.moveFrom ?? existing?.at;
  const [selected, setSelected] = useState(sourceAt);
  const current = view.wardstones.find((stone) => stone.at === selected);
  const local = view.wardstones.some((stone) => stone.at === here);
  const requestedAtStone = useRef(current?.power ?? 0);
  const directedPower = view.power.allocation.influence;
  const removing = order.power === null;
  const unchanged = existing?.power === order.power;
  const canPay = view.stack.points >= preview.cost;
  const mineNotes = useMemo(() => {
    const notes = new Map<string, string>();
    for (const site of preview.after.reports) {
      if (site.kind === "mine")
        notes.set(site.id, mineNote(preview.after, site));
    }
    return notes;
  }, [preview.after]);
  const place = view.reports.find((site) => site.at === order.at)?.name;
  const free = availablePower(view);
  const limit = commitmentLimit(view, sourceAt);
  const tooClose = nearbyWard(view, { at: here });
  const moveLimit = commitmentLimit(view, current?.at);
  const moveBlocked = nearbyWard(view, { at: here, moveFrom: current?.at });
  const funding = wardFunding(view);
  const remote = current && !local;
  function choosePower(power: number) {
    if (existing) requestedAtStone.current = power;
    revise({ ...order, power });
  }
  function focusStone(at: number) {
    const stone = view.wardstones.find((candidate) => candidate.at === at);
    if (!stone) return;
    setSelected(at);
    requestedAtStone.current = stone.power;
    revise({
      ...order,
      at,
      power: stone.status === "disabled" ? null : stone.power,
      moveFrom: undefined,
    });
  }
  function draftPlacement(action: "build" | "move") {
    const moving = action === "move";
    const amount = moving
      ? Math.max(1, Math.min(requestedAtStone.current, moveLimit))
      : Math.min(4, free);
    revise({
      ...order,
      at: here,
      power: amount,
      moveFrom: moving ? current?.at : undefined,
    });
  }
  return (
    <aside className="ward-panel" aria-label="Wardstone preview">
      <small>
        Domain · Preview <b>{formatCoordinates(order.at)}</b>
      </small>
      <h2 ref={heading} tabIndex={-1}>
        Wardstone
      </h2>
      <div>
        {place ?? view.terrain[order.at]} ·{" "}
        {order.at === view.stack.at ? "Expedition here" : "Remote"}
      </div>
      {view.wardstones.length > 1 && (
        <select
          aria-label="Manage wardstone"
          value={selected}
          onChange={(event) => focusStone(Number(event.target.value))}
        >
          {funding.map(({ stone, funded }) => (
            <option key={stone.at} value={stone.at}>
              {formatCoordinates(stone.at)} ·{" "}
              {view.reports.find((report) => report.at === stone.at)?.name ??
                view.terrain[stone.at]}{" "}
              · {funded}/{stone.power}
            </option>
          ))}
        </select>
      )}
      {remote && (
        <>
          <div className="ward-sites">
            <button
              aria-pressed={existing === current}
              onClick={() =>
                revise({
                  ...order,
                  moveFrom: undefined,
                  at: current.at,
                  power:
                    current.status === "disabled"
                      ? null
                      : requestedAtStone.current,
                })
              }
            >
              At stone
            </button>
            <button
              disabled={occupiedByDistrict || !free || !!tooClose}
              aria-pressed={!existing && order.moveFrom === undefined}
              onClick={() => draftPlacement("build")}
            >
              Build here
            </button>
            <button
              disabled={
                occupiedByDistrict ||
                !moveLimit ||
                !!moveBlocked ||
                current.status === "disabled"
              }
              aria-pressed={order.moveFrom !== undefined}
              onClick={() => draftPlacement("move")}
            >
              Move here
            </button>
          </div>
          {occupiedByDistrict ? (
            <p>A district occupies this tile.</p>
          ) : tooClose ? (
            <div className="ward-note">
              Build at least {minimumWardDistance} tiles from{" "}
              {formatCoordinates(tooClose.at)}.
            </div>
          ) : !free ? (
            <div className="ward-note">
              Free at least 1 influence to build another stone.
            </div>
          ) : null}
        </>
      )}
      <div className="ward-power">
        <small>
          Set power{" "}
          <b>
            {availablePower(preview.initial)} / {directedPower} free
          </b>
        </small>
        {current && (existing || order.moveFrom !== undefined) && (
          <div className="ward-note">
            {unchanged
              ? "Funding " +
                funding.find((entry) => entry.stone === current)?.funded +
                " of " +
                current.power +
                " requested per turn"
              : "Committed " +
                current.power +
                " → " +
                (order.power ?? 0) +
                " proposed"}
          </div>
        )}
        {directedPower === 0 && (
          <div className="ward-note">
            Allocate power to influence to fund this stone.
          </div>
        )}
        {existing?.status !== "disabled" && (
          <div className="strengths" role="group" aria-label="Invest power">
            {Array.from({ length: directedPower + 1 }, (_, index) => index).map(
              (power) => (
                <button
                  key={power}
                  disabled={
                    (!existing && power === 0) ||
                    power > Math.max(limit, existing?.power ?? 0)
                  }
                  aria-pressed={order.power === power}
                  onClick={() => choosePower(power)}
                >
                  {power}
                </button>
              ),
            )}
          </div>
        )}
        {current && (existing || order.moveFrom !== undefined) && (
          <button
            className="remove-ward"
            aria-pressed={removing}
            onClick={() =>
              revise({
                ...order,
                at: current.at,
                moveFrom: undefined,
                power: null,
              })
            }
          >
            Preview removal
          </button>
        )}
      </div>
      {!removing && <InfluenceForecast {...props} />}
      <div className="info ward-summary">
        <small>
          Known ground <b>Turn {preview.after.turn}</b>
        </small>
        <div className="ward-counts">
          <strong>+{preview.gained.size} gained</strong>
          <strong>−{preview.lost.size} lost</strong>
          <span>{preview.retained} held</span>
        </div>
        {view.reports.map((site) => {
          const outcome = siteOutcome(preview, site.at);
          const remembered = !view.visible.has(site.at);
          const note =
            site.kind === "mine"
              ? mineNotes.get(site.id)
              : siteNote(site, outcome, remembered);
          return (
            <div className="ward-report" key={site.id}>
              <div className="affinity">
                <span>{site.name}</span>
                <b>
                  {outcome}
                  {remembered ? " *" : ""}
                </b>
              </div>
              {note && <div>{note}</div>}
            </div>
          );
        })}
        <div className="ward-note">* Estimates outside sight</div>
      </div>
      <footer>
        <div aria-live="polite">
          <SupplyForecast changes={preview.supplyChanges} />
          <DeliveryForecast changes={preview.deliveryChanges} />
        </div>
        <div className="ward-cost" id="ward-action-help" aria-live="polite">
          {unchanged
            ? "Power unchanged. Choose a different number above to apply."
            : costLabel(props)}
        </div>
        <button
          className="primary"
          aria-describedby="ward-action-help"
          disabled={unchanged || !canPay}
          onClick={confirm}
        >
          {confirmationLabel(props)}
        </button>
        <button onClick={cancel}>
          Cancel <kbd>Esc</kbd>
        </button>
      </footer>
    </aside>
  );
}
