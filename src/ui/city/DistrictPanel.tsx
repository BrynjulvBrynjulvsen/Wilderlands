import {
  buildings,
  buildingSlots,
  options,
  foodPerTurn,
  foodByDistrict,
  type Building,
} from "../../core/city/buildings";
import type { View } from "../../core/valley";
import { useLayoutEffect, useRef } from "react";
import {
  farmMarket,
  type ProjectKind,
  riverMarket,
  type DistrictPreview,
} from "../../core/city/placement";
import { formatCoordinates } from "../TileInfo";
import { districtName } from "./names";
import "./district.css";

const projects: readonly ProjectKind[] = [
  "farm",
  "market",
  "road",
  "cottages",
  "terraces",
  "tenements",
  "shops",
  "smithies",
  "industry",
];
const character = {
  cottages: "Low-density homes with kitchen gardens.",
  terraces: "Medium-density rows of townhouses.",
  tenements: "High-density housing around shared courts.",
  shops: "A commercial street lined with merchants’ shops.",
  smithies: "Open forges with timber and work yards.",
  industry: "Furnaces and workshops around a service yard.",
};

interface Props {
  view: View;
  selectBuilding: (building: Building) => void;
  kind: (kind: ProjectKind) => void;
  placementKind: ProjectKind;
  build: () => void;
  plan: DistrictPreview;
  choose: (at: number) => void;
  close: () => void;
}

function Effects({ plan }: Pick<Props, "plan">) {
  if (plan.blocked)
    return <strong className="district-blocked">{plan.blocked}</strong>;
  if (plan.kind === "road")
    return (
      <>
        <strong>Wagon road · 1 haul point instead of 2</strong>
        <p>
          Districts keep both building slots. Expedition movement is unchanged.
        </p>
        {plan.gains.map((gain) => (
          <div className="district-farm" key={gain.at}>
            Warehouse {formatCoordinates(gain.at)} · +{gain.amount} food
          </div>
        ))}
      </>
    );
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
              Farm {formatCoordinates(at)} · +
              {plan.gains.find((gain) => gain.at === at)?.amount} food
            </div>
          ))}
          {plan.servedFarms.map((at) => (
            <div key={at}>Farm {formatCoordinates(at)} · Already served</div>
          ))}
        </>
      ) : plan.kind === "farm" ? (
        <div>
          1 base food, plus bonuses from nearby districts and buildings.
        </div>
      ) : (
        <p>
          {character[plan.kind]} Visual study · Only wells and warehouses affect
          food.
        </p>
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
  selectBuilding,
  placementKind,
  plan,
  choose,
  kind,
  build,
  close,
}: Props) {
  const name = districtName(plan.kind);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <aside className="district" aria-label="District preview">
      <small>
        Highkeep · {view.city.food} food · +{foodPerTurn(view)}/turn
      </small>
      <h2 ref={heading} tabIndex={-1}>
        {name}
      </h2>
      <p>
        {plan.kind === "road"
          ? "Extend from Highkeep or a road onto controlled meadow, including existing districts."
          : "Choose a meadow or click a district to add buildings."}
      </p>
      <small>
        {plan.existing && placementKind !== "road"
          ? `On open land · ${districtName(placementKind)}`
          : "Construction"}
      </small>
      <div className="district-options project-kinds">
        {projects.map((project) => (
          <button
            key={project}
            aria-pressed={placementKind === project}
            onClick={() => kind(project)}
          >
            {districtName(project)}
          </button>
        ))}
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
      {view.roads.has(plan.at) && plan.kind !== "road" && (
        <p className="district-road">
          Wagon road · Keeps both building slots and the ore transport discount.
        </p>
      )}
      {plan.existing ? (
        <BuildingPanel
          view={view}
          plan={plan}
          selectBuilding={selectBuilding}
          build={build}
        />
      ) : (
        <>
          <div className="district-effects" aria-live="polite">
            <small>
              {name} · {formatCoordinates(plan.at)}
            </small>
            <Effects plan={plan} />
            {plan.remembered.length > 0 && (
              <p>
                Using memory at{" "}
                {plan.remembered.map(formatCoordinates).join(" · ")}.
              </p>
            )}
          </div>
          <p>{plan.unavailable ?? "One construction per turn. No cost."}</p>
          <button
            disabled={!!plan.blocked || !!plan.unavailable}
            onClick={build}
          >
            Build {plan.kind}
          </button>
        </>
      )}
      <button onClick={close}>Cancel · Esc</button>
    </aside>
  );
}

function BuildingPanel({
  view,
  plan,
  selectBuilding,
  build,
}: Pick<Props, "view" | "plan" | "selectBuilding" | "build">) {
  const district = plan.existing!;
  const full = district.buildings.length >= buildingSlots;
  const selected = plan.building;
  return (
    <>
      <div className="district-effects">
        <small>
          {formatCoordinates(plan.at)} · {foodByDistrict(view).get(plan.at)}{" "}
          food here
        </small>
        {plan.remembered.length > 0 && <p>Using remembered terrain.</p>}
        <div className="building-slots" aria-label="Building slots">
          {Array.from({ length: buildingSlots }, (_, index) => {
            const built = district.buildings[index];
            return (
              <span key={index} className={built ? "occupied" : ""}>
                {built ? buildings[built].name : "Empty slot"}
              </span>
            );
          })}
        </div>
        {!full && (
          <div className="building-choices">
            {options[district.kind]
              .filter((option) => !district.buildings.includes(option))
              .map((option) => (
                <button
                  key={option}
                  aria-pressed={selected === option}
                  onClick={() => selectBuilding(option)}
                >
                  {buildings[option].name}
                </button>
              ))}
          </div>
        )}
        <div aria-live="polite">
          {selected ? (
            <>
              <p>{buildings[selected].effect}</p>
              <strong>+{plan.foodGain} food per turn</strong>
              {plan.gains.map(({ at, amount }) => (
                <div key={at} className="district-farm">
                  {formatCoordinates(at)} · +{amount} food
                </div>
              ))}
              {plan.foodGain === 0 && <p>No new benefit in this layout.</p>}
            </>
          ) : (
            !full && (
              <p>
                Choose a building to preview. Two permanent slots. Each service
                counts once per farm.
              </p>
            )
          )}
        </div>
      </div>
      <p>{plan.unavailable ?? "One construction per turn. No cost."}</p>
      {!full && (
        <button disabled={!selected || !!plan.unavailable} onClick={build}>
          {selected ? "Build " + buildings[selected].name : "Choose a building"}
        </button>
      )}
    </>
  );
}
