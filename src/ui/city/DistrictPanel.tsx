import type { View } from "../../core/valley";
import { useLayoutEffect, useRef } from "react";
import {
  farmMarket,
  foodPerTurn,
  type DistrictKind,
  riverMarket,
  type DistrictPreview,
} from "../../core/city/placement";
import { formatCoordinates } from "../TileInfo";
import "./district.css";

interface Props {
  view: View;
  kind: (kind: DistrictKind) => void;
  build: () => void;
  plan: DistrictPreview;
  choose: (at: number) => void;
  close: () => void;
}

function Effects({ plan }: Pick<Props, "plan">) {
  if (plan.blocked)
    return <strong className="district-blocked">{plan.blocked}</strong>;
  return (
    <>
      <strong>+{plan.foodGain} food per turn</strong>
      {plan.kind === "market" ? (
        <>
          <div>
            {plan.farms.length} known{" "}
            {plan.farms.length === 1 ? "farm" : "farms"} benefit
            {plan.farms.length === 1 ? "s" : ""}
          </div>
          {plan.farms.map((at) => (
            <div className="district-farm" key={at}>
              Farm {formatCoordinates(at)} · Less spoilage
            </div>
          ))}
          {plan.servedFarms.map((at) => (
            <div key={at}>Farm {formatCoordinates(at)} · Already served</div>
          ))}
        </>
      ) : (
        <div>
          +1 from farming{plan.foodGain === 2 ? " · +1 from a market" : ""}
        </div>
      )}
      {plan.rivers.length > 0 ? (
        <p className="district-river">
          Building here gives up a possible dock beside the river at{" "}
          {plan.rivers.map(formatCoordinates).join(" · ")}.
        </p>
      ) : (
        <p>No known dock site lost.</p>
      )}
      {plan.unknownEdges > 0 && (
        <p>Uncharted neighbors may change these effects.</p>
      )}
    </>
  );
}

export function DistrictPanel({
  view,
  plan,
  choose,
  kind,
  build,
  close,
}: Props) {
  const name = plan.kind === "market" ? "Market" : "Farm";
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <aside className="district" aria-label="District preview">
      <small>
        Highkeep · {view.city.food} food · +{foodPerTurn(view.city)}/turn
      </small>
      <h2 ref={heading} tabIndex={-1}>
        {name}
      </h2>
      <p>
        Click a meadow you control. Each farm earns 1 food, plus 1 if it shares
        an edge with any market.
      </p>
      <div className="district-options">
        <button
          aria-pressed={plan.kind === "farm"}
          onClick={() => kind("farm")}
        >
          Farm
        </button>
        <button
          aria-pressed={plan.kind === "market"}
          onClick={() => kind("market")}
        >
          Market
        </button>
      </div>
      <div className="district-options">
        <button
          aria-pressed={plan.at === farmMarket}
          onClick={() => choose(farmMarket)}
        >
          Farmland
        </button>
        <button
          aria-pressed={plan.at === riverMarket}
          onClick={() => choose(riverMarket)}
        >
          Riverbank
        </button>
      </div>
      <div className="district-effects" aria-live="polite">
        <small>
          {name} · {formatCoordinates(plan.at)}
        </small>
        <Effects plan={plan} />
        {plan.remembered.length > 0 && (
          <p>
            Using memory at {plan.remembered.map(formatCoordinates).join(" · ")}
            .
          </p>
        )}
      </div>
      <p>{plan.unavailable ?? "One permanent district per turn. No cost."}</p>
      <button disabled={!!plan.blocked || !!plan.unavailable} onClick={build}>
        Build {plan.kind}
      </button>
      <button onClick={close}>Cancel · Esc</button>
    </aside>
  );
}
