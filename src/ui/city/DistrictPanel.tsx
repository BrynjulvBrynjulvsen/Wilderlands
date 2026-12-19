import { useLayoutEffect, useRef } from "react";
import {
  farmMarket,
  riverMarket,
  type DistrictPreview,
} from "../../core/city/placement";
import { formatCoordinates } from "../TileInfo";
import "./district.css";

interface Props {
  plan: DistrictPreview;
  choose: (at: number) => void;
  close: () => void;
}

function Effects({ plan }: Pick<Props, "plan">) {
  if (plan.blocked)
    return <strong className="district-blocked">{plan.blocked}</strong>;
  return (
    <>
      <strong>
        {plan.farms.length} known {plan.farms.length === 1 ? "farm" : "farms"}{" "}
        benefit{plan.farms.length === 1 ? "s" : ""}
      </strong>
      {plan.farms.map((at) => (
        <div className="district-farm" key={at}>
          Farm {formatCoordinates(at)} · Less spoilage
        </div>
      ))}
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

export function DistrictPanel({ plan, choose, close }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <aside className="district" aria-label="District preview">
      <small>Highkeep · District trial</small>
      <h2 ref={heading} tabIndex={-1}>
        Market
      </h2>
      <p>
        Compare sites or click a tile. Farms sharing an edge lose less food to
        spoilage.
      </p>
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
        <small>Market · {formatCoordinates(plan.at)}</small>
        <Effects plan={plan} />
        {plan.remembered.length > 0 && (
          <p>
            Using memory at {plan.remembered.map(formatCoordinates).join(" · ")}
            .
          </p>
        )}
      </div>
      <p>Trial farms only. Nothing is built or spent.</p>
      <button onClick={close}>Cancel · Esc</button>
    </aside>
  );
}
