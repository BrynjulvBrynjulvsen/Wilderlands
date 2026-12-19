import { useLayoutEffect, useRef } from "react";
import { earthNode, type SiteReport } from "../core/discovery";
import { inspectDomain } from "../core/domain";
import {
  availablePower,
  fundedPower,
  type WardOrder,
  type WardPreview,
} from "../core/wardstone";
import type { View } from "../core/valley";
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
  if (!view.wardstone) return "Build stone";
  if (view.wardstone.at !== order.at) return "Move stone";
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
  const current = view.wardstone;
  // The current site may have an unfunded request or a dormant stone.
  // A new site must start with a funded commitment of at least one.
  const requestedAtStone = useRef(current?.power ?? 0);
  const directedPower = view.power.allocation.influence;
  const removing = order.power === null;
  const unchanged = current?.power === order.power && current.at === order.at;
  const canPay = view.stack.points >= preview.cost;

  const place = view.reports.find((site) => site.at === order.at)?.name;
  function choosePower(power: number) {
    if (order.at === current?.at) requestedAtStone.current = power;
    revise({ ...order, power });
  }
  function chooseSite(at: number) {
    if (!current) return;
    if (at === current.at) {
      revise({ ...order, at, power: requestedAtStone.current });
      return;
    }
    const startingPower = Math.max(
      1,
      Math.min(requestedAtStone.current, directedPower),
    );
    if (order.at !== at) revise({ ...order, at, power: startingPower });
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
      {current &&
        current.at !== view.stack.at &&
        current.status === "active" && (
          <div className="ward-sites">
            <button
              aria-pressed={order.at === current.at}
              onClick={() => chooseSite(current.at)}
            >
              At stone
            </button>
            <button
              disabled={directedPower === 0}
              aria-pressed={order.at === view.stack.at}
              onClick={() => chooseSite(view.stack.at)}
            >
              Move here
            </button>
          </div>
        )}
      <div className="ward-power">
        <small>
          Set power{" "}
          <b>
            {availablePower(preview.after)} / {directedPower} free
          </b>
        </small>
        {current && (
          <div className="ward-note">
            {unchanged
              ? "Funding " +
                fundedPower(view) +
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
        {current?.status !== "disabled" && (
          <div className="strengths" role="group" aria-label="Invest power">
            {Array.from({ length: directedPower + 1 }, (_, index) => index).map(
              (power) => (
                <button
                  key={power}
                  disabled={power === 0 && current?.at !== order.at}
                  aria-pressed={order.power === power}
                  onClick={() => choosePower(power)}
                >
                  {power}
                </button>
              ),
            )}
          </div>
        )}
        {current && (
          <button
            className="remove-ward"
            aria-pressed={removing}
            onClick={() => revise({ ...order, at: current.at, power: null })}
          >
            Preview removal
          </button>
        )}
      </div>
      {!removing && <InfluenceForecast {...props} />}
      <div className="info ward-summary">
        <small>
          Known ground <b>Turn {view.turn + preview.turnOffset}</b>
        </small>
        <div className="ward-counts">
          <strong>+{preview.gained.size} gained</strong>
          <strong>−{preview.lost.size} lost</strong>
          <span>{preview.retained} held</span>
        </div>
        {view.reports.map((site) => {
          const outcome = siteOutcome(preview, site.at);
          const remembered = !view.visible.has(site.at);
          const note = siteNote(site, outcome, remembered);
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
