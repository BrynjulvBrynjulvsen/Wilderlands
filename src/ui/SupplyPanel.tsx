import { useLayoutEffect, useRef } from "react";
import type { View } from "../core/valley";
import {
  reinforcementCost,
  haulBudget,
  samePath,
  selectedTrail,
  type IndustryCommand,
  type SupplyPreview,
  type Selection,
  type Mine,
} from "../core/supply";
import { formatCoordinates } from "./TileInfo";
import { inspectDomain, fortressStrength } from "../core/domain";

interface Props {
  view: View;
  plan: SupplyPreview;
  mines: readonly Mine[];
  undo?: () => void;
  routeError?: string;
  choose: (trail: Selection) => void;
  issue: (command: IndustryCommand) => void;
  close: () => void;
}

function Safety({ plan }: Pick<Props, "plan">) {
  if (!plan.path.length)
    return (
      <div className="unsafe">
        No charted path. Scout more land or undo a waypoint.
      </div>
    );
  return (
    <div className="supply-safety">
      {plan.cost > haulBudget && (
        <div className="unsafe">
          Too far for one shipment. Shorten the route or follow roads.
        </div>
      )}
      {plan.blocked.length > 0 && (
        <div>Impassable ground at {formatCoordinates(plan.blocked[0])}.</div>
      )}
      {plan.threats.map((threat) => (
        <p key={threat.at} className="unsafe">
          {threat.name} · {formatCoordinates(threat.at)}
          <br />
          Threat reaches {threat.stretch
            .map(formatCoordinates)
            .join(" · ")}{" "}
          within {threat.range} land steps.
        </p>
      ))}
      {plan.worksiteExposed ? (
        <div className="unsafe">
          Mine exposed. Clear the threat to resume deliveries.
        </div>
      ) : plan.exposed.size ? (
        <div>Clear the lair or choose another trail.</div>
      ) : (
        <div>No reported threat on this route.</div>
      )}
      {plan.remembered.map((site) => (
        <div key={site.id}>
          {site.name} · Last seen turn {site.lastSeenTurn}
        </div>
      ))}
      {plan.uncertain.size > 0 && (
        <div>{plan.uncertain.size} route tiles outside sight.</div>
      )}
    </div>
  );
}

export function SupplyPanel({
  view,
  plan,
  mines,
  choose,
  undo,
  routeError,
  issue,
  close,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  const { industry } = view;
  const mineId = plan.mine.id;
  const order = industry.orders.find((entry) => entry.mineId === mineId);
  const active = order && samePath(order.path, plan.path);
  const { waypoints } = plan;
  const update = (points: readonly number[]) =>
    choose({ mineId, waypoints: points });
  const field = inspectDomain(view, plan.mine.at);
  const estimated = plan.uncertain.size > 0 || plan.remembered.length > 0;
  return (
    <aside className="mine-panel" aria-label="Mine supply">
      <small>
        Highkeep <b>{industry.ore} ore</b>
      </small>
      <h2 ref={heading} tabIndex={-1}>
        {plan.mine.name}
      </h2>
      <div className="mine-details">
        {mines.length > 1 && (
          <select
            aria-label="Worksite"
            value={mineId}
            onChange={(event) => {
              const site = mines.find(
                (mine) => mine.id === event.currentTarget.value,
              );
              if (site) choose(selectedTrail(view, site));
            }}
          >
            {mines.map((mine) => (
              <option key={mine.id} value={mine.id}>
                {mine.name} · {formatCoordinates(mine.at)}
              </option>
            ))}
          </select>
        )}
        <div>
          {plan.controlled ? "Controlled" : "Wild"} · Influence{" "}
          {field?.projection} vs. land {field?.power.total}
        </div>
        {!plan.surveyed && <p>Visit the mine to survey its veins.</p>}
        {!plan.controlled && (
          <p>Establish control with a wardstone to start production.</p>
        )}
        <small>Plan from Highkeep</small>
        <div>
          Click near the route to bend it. Click a diamond to remove it.
        </div>
        {routeError && (
          <div className="unsafe" role="status">
            {routeError}
          </div>
        )}
        <div className="waypoint-actions">
          <button disabled={!undo} onClick={undo}>
            Undo last
          </button>
          <button
            disabled={!waypoints.length && !order}
            onClick={() => update([])}
          >
            Lowest cost
          </button>
        </div>
        <div>
          {waypoints.length
            ? "Via " + waypoints.map(formatCoordinates).join(" → ")
            : "No waypoints"}
        </div>
        {plan.path.length > 0 && (
          <>
            <div>
              {plan.path.length - 1} steps · {plan.roadSteps} on roads
            </div>
            <div>
              Haul cost {plan.cost} · Capacity {plan.capacity} ore
            </div>
            <div className="supply-safety">
              {haulBudget} haul points per turn. Each step costs 2, or 1 on
              roads. Mine limit {plan.mine.oreLimit} ore.
            </div>
          </>
        )}
        <div className="info">
          <strong>
            {estimated ? "Estimated" : "Expected"} · {plan.output} ore / turn
          </strong>
          <Safety plan={plan} />
        </div>
        <div>
          Orders ·{" "}
          {active
            ? "Using this route"
            : order
              ? "Different route active"
              : "Paused"}
        </div>
        {order && order.lastDelivery !== null && (
          <div>Last shipment · {order.lastDelivery} ore</div>
        )}
      </div>
      <footer>
        <button
          className="primary"
          disabled={!active && !plan.usable}
          onClick={() =>
            issue({
              type: "supply",
              mineId,
              waypoints: active ? null : waypoints,
            })
          }
        >
          {active ? "Pause shipments" : "Use route"}
        </button>
        {industry.reinforced ? (
          <div>
            Highkeep reinforced · Influence {fortressStrength.reinforced}
          </div>
        ) : (
          <>
            <div>
              Highkeep wards · Influence {fortressStrength.base} →{" "}
              {fortressStrength.reinforced}
            </div>
            <button
              disabled={industry.ore < reinforcementCost}
              onClick={() => issue({ type: "reinforce" })}
            >
              Reinforce · {reinforcementCost} ore
            </button>
          </>
        )}
        <button onClick={close}>
          Close <kbd>Esc</kbd>
        </button>
      </footer>
    </aside>
  );
}
