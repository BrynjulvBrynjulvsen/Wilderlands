import {
  nextDensity,
  housing,
  densityOf,
  slotCount,
  buildingSlots,
  isHousing,
} from "../../core/city/density";
import {
  buildings,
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
import {
  clearingTimber,
  harvestSize,
  recoveryTurns,
} from "../../core/city/woodland";
import { groundMagic } from "../../core/domain";
import { entryCost } from "../../core/movement";
import { formatCoordinates } from "../TileInfo";
import { districtName, densityName } from "./names";
import "./district.css";

const projects: readonly (ProjectKind | "housing")[] = [
  "farm",
  "market",
  "road",
  "housing",
  "shops",
  "smithies",
  "industry",
  "forestry",
  "clear",
  "canopy",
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
  selectImprovement: (choice: Building | "upgrade" | null) => void;
  kind: (kind: ProjectKind) => void;
  placementKind: ProjectKind;
  build: () => void;
  plan: DistrictPreview;
  choose: (at: number) => void;
  close: () => void;
}

function ForestEffects({ view, plan }: Pick<Props, "view" | "plan">) {
  const ground = view.ground[plan.at];
  if (plan.blocked || view.terrain[plan.at] !== "Forest" || !ground)
    return null;
  const before = groundMagic.Forest;
  const after = groundMagic[ground];
  if (!plan.clearsForest)
    return (
      <p>
        Forest terrain · Retain {before.school} {before.strength} and forest
        travel cost.
      </p>
    );
  return (
    <div className="district-road">
      Forest terrain · Clear for +{clearingTimber} timber now.
      <p>
        {ground} · {before.school} {before.strength} → {after.school}{" "}
        {after.strength} · Entry {entryCost(view.stack, "Forest")} →{" "}
        {entryCost(view.stack, ground)} MP
      </p>
      {plan.kind !== "clear" && (
        <p>
          Ready turn {view.turn + 1}.
          {plan.foodGain > 0 && " First income at that turn’s end."}
        </p>
      )}
    </div>
  );
}
function Effects({ plan }: Pick<Props, "plan">) {
  if (plan.blocked)
    return <strong className="district-blocked">{plan.blocked}</strong>;
  if (plan.kind === "clear") return <p>Leave open meadow for later use.</p>;
  if (plan.kind === "road")
    return (
      <>
        <strong>Wagon road · 1 haul point instead of 2</strong>
        <p>
          Districts keep all building slots. Expedition movement is unchanged.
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
      ) : plan.kind === "forestry" ? (
        <p>
          Harvest 2 timber this turn and every third turn. A lumber mill doubles
          the harvest.
        </p>
      ) : plan.kind === "canopy" ? (
        <p>Build treetop homes among living trees.</p>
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
  selectImprovement,
  placementKind,
  plan,
  choose,
  kind,
  build,
  close,
}: Props) {
  const name = districtName(plan.kind);
  const placingDistrict = placementKind !== "road" && placementKind !== "clear";
  const residential = placingDistrict && isHousing(placementKind);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <aside className="district" aria-label="District preview">
      <small>
        Highkeep · {view.city.food} food · +{foodPerTurn(view)}/turn
      </small>
      <small>
        {view.city.timber} timber
        {view.city.project &&
          ` · ${districtName(view.city.project.kind)} at ${formatCoordinates(view.city.project.at)} ready next turn`}
      </small>
      <h2 ref={heading} tabIndex={-1}>
        {name}
      </h2>
      <p>
        {plan.kind === "road"
          ? "Connect to Highkeep or a road. Forest roads leave the canopy standing."
          : "Choose land to build on or select a district to improve it."}
      </p>
      <small>
        {plan.existing && placementKind !== "road"
          ? `On open land · ${districtName(placementKind)}`
          : "Construction"}
      </small>
      <div className="district-options project-kinds">
        {projects
          .filter(
            (project) =>
              project !== "canopy" || view.city.traditions.includes("canopy"),
          )
          .map((project) => (
            <button
              key={project}
              aria-pressed={
                project === "housing" ? residential : placementKind === project
              }
              onClick={() => {
                if (
                  project === "housing"
                    ? residential
                    : placementKind === project
                )
                  return;
                kind(project === "housing" ? housing.low : project);
              }}
            >
              {project === "housing" ? "Housing" : districtName(project)}
            </button>
          ))}
      </div>
      {placingDistrict && !plan.existing && (
        <small>Low density · 1 building slot</small>
      )}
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
          Wagon road · Keeps all building slots and the ore transport discount.
        </p>
      )}
      {plan.existing ? (
        <BuildingPanel
          view={view}
          plan={plan}
          selectImprovement={selectImprovement}
          build={build}
        />
      ) : (
        <>
          <div className="district-effects" aria-live="polite">
            <small>
              {name} · {formatCoordinates(plan.at)}
            </small>
            <ForestEffects view={view} plan={plan} />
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
            {plan.kind === "clear"
              ? "Clear forest"
              : plan.clearsForest
                ? "Clear & build " + plan.kind
                : "Build " + plan.kind}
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
  selectImprovement,
  build,
}: Pick<Props, "view" | "plan" | "selectImprovement" | "build">) {
  const district = plan.existing!;
  const capacity = buildingSlots(district);
  const full = district.buildings.length >= capacity;
  const available = options[district.kind].filter(
    (option) => !district.buildings.includes(option),
  );
  const canImprove = !full && available.length > 0;
  const selected = plan.building;
  const next = nextDensity(district);
  const target =
    next &&
    (isHousing(district.kind)
      ? districtName(housing[next])
      : densityName[next]);
  return (
    <>
      <div className="district-effects">
        <small>
          {formatCoordinates(plan.at)} · {foodByDistrict(view).get(plan.at)}{" "}
          food here
        </small>
        {plan.remembered.length > 0 && <p>Using remembered terrain.</p>}
        {district.kind === "forestry" && (
          <p>
            Next harvest ·{" "}
            {harvestSize(
              selected === "lumberMill" ? { buildings: [selected] } : district,
            )}{" "}
            timber at end of turn{" "}
            {view.turn + recoveryTurns(district, view.turn)}.{" "}
            {recoveryTurns(district, view.turn) > 0
              ? "Regrowing"
              : "Mature forest"}
            .
          </p>
        )}
        <small>
          {densityName[densityOf(district)]} · {district.buildings.length}/
          {capacity} {capacity === 1 ? "slot" : "slots"} used
        </small>
        <div className="building-slots" aria-label="Building slots">
          {Array.from({ length: capacity }, (_, index) => {
            const built = district.buildings[index];
            return (
              <span key={index} className={built ? "occupied" : ""}>
                {built ? buildings[built].name : "Empty slot"}
              </span>
            );
          })}
        </div>
        {next && (
          <div className="building-choices">
            <button
              aria-pressed={!!plan.upgrade}
              onClick={() => selectImprovement(plan.upgrade ? null : "upgrade")}
            >
              Preview upgrade to {target}
            </button>
          </div>
        )}
        {canImprove && (
          <div className="building-choices">
            {available.map((option) => (
              <button
                key={option}
                aria-pressed={selected === option}
                onClick={() => selectImprovement(option)}
              >
                {buildings[option].name}
              </button>
            ))}
          </div>
        )}
        {!full && !available.length && (
          <p>No more compatible buildings available yet.</p>
        )}
        <div aria-live="polite">
          {plan.upgrade ? (
            <p>
              {densityName[plan.upgrade]} · {slotCount[plan.upgrade]} building
              slots. Keeps all buildings. Uses this turn’s construction.
              {slotCount[plan.upgrade] > options[district.kind].length &&
                " Only two compatible buildings are available so far."}
            </p>
          ) : selected ? (
            <>
              <p>{buildings[selected].effect}</p>
              <strong>+{plan.foodGain} food per turn</strong>
              {plan.gains.map(({ at, amount }) => (
                <div key={at} className="district-farm">
                  {formatCoordinates(at)} · +{amount} food
                </div>
              ))}
              {plan.foodGain === 0 && selected !== "lumberMill" && (
                <p>No new benefit in this layout.</p>
              )}
            </>
          ) : (
            canImprove && (
              <p>
                Choose a permanent building to preview. Each service counts once
                per farm.
              </p>
            )
          )}
        </div>
      </div>
      <p>{plan.unavailable ?? "One construction per turn. No cost."}</p>
      {plan.upgrade ? (
        <button disabled={!!plan.unavailable} onClick={build}>
          Upgrade to {target}
        </button>
      ) : (
        canImprove && (
          <button disabled={!selected || !!plan.unavailable} onClick={build}>
            {selected
              ? "Build " + buildings[selected].name
              : "Choose a building"}
          </button>
        )
      )}
    </>
  );
}
