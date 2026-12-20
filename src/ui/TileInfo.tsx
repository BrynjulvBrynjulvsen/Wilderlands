import { buildingSlots, densityOf } from "../core/city/density";
import { districtName, densityName } from "./city/names";
import { buildings } from "../core/city/buildings";
import { x, y, type View } from "../core/valley";
import { earthNode, type SiteReport } from "../core/discovery";
import { terrainCost, type Route, type RouteWarning } from "../core/movement";
import type { Scene } from "../render/scene";

export function formatCoordinates(tileId: number) {
  return [x(tileId) + 1, y(tileId) + 1]
    .map((coordinate) => String(coordinate).padStart(2, "0"))
    .join(", ");
}

function inspectionLabel({ hover, view, inspected }: Scene) {
  if (view.encounter) return "Entrance";
  if (hover !== null || inspected != null) return "Inspect";
  if (view.stack.destination !== null) return "Destination";
  return "Position";
}

function describeEntry(view: View, target: number) {
  if (!view.terrain[target]) return "Estimated as meadow";
  const price = terrainCost(view, target);
  if (!Number.isFinite(price)) return "Impassable";
  return price + " MP to enter";
}

interface TileInfoProps {
  scene: Scene;
  target: number;
  busy: boolean;
  error: string;
}

function entryForecast({ estimated, entryTurn }: RouteWarning) {
  return (estimated ? "Est. entry" : "Entry") + " · Turn " + entryTurn;
}

function travelForecast(route: Route, target: number) {
  if (route.warning?.report.at === target) return entryForecast(route.warning);
  const arrival = route.estimated ? "Est. arrival" : "Arrival";
  const condition = route.warning ? " if clear" : "";
  return arrival + condition + " · Turn " + route.arrival;
}

function movementStatus({ scene, target, busy, error }: TileInfoProps) {
  if (error) return error;
  if (busy) return "Walking…";
  if (!scene.selected) return "Click the expedition to select";
  if (scene.route) return travelForecast(scene.route, target);
  if (
    target === scene.view.stack.at &&
    scene.view.reports.some((report) => report.at === target)
  )
    return "Expedition is here";
  if (target === scene.view.stack.at) return "Hover to plan a route";
  return "No available route";
}

const siteLabels = {
  guarded: "Guarded",
  occupied: "Occupied",
  cleared: "Cleared",
  empty: "Empty",
  abandoned: "Abandoned",
  sealed: "Sealed",
};

function SiteInspection({
  report,
  scene,
}: {
  report: SiteReport;
  scene: Scene;
}) {
  const state = report.kind === "lair" ? report.occupation : report.condition;
  const inSight = scene.view.visible.has(report.at);
  const showHint =
    !report.visit && scene.route?.warning?.report.at !== report.at;
  return (
    <div className="report">
      <strong>
        {report.kind === "mine" && report.visit
          ? "Surveyed"
          : siteLabels[state]}
      </strong>
      <span>
        {inSight ? "In sight" : "Last seen · Turn " + report.lastSeenTurn}
      </span>
      {report.kind === "node" && (
        <div>
          Earth node · +{earthNode.output} power next turn if cleared and
          controlled.
        </div>
      )}
      {showHint && report.kind !== "node" && (
        <div>Right-click the site to investigate.</div>
      )}
      {report.visit && (
        <>
          <div>{report.visit.finding}</div>
          {report.kind === "mine" && <div>Open Supply to plan shipments.</div>}
          <span>Investigated · Turn {report.visit.turn}</span>
        </>
      )}
    </div>
  );
}

function DangerNotice({
  warning,
  scene,
  target,
}: {
  warning: RouteWarning;
  scene: Scene;
  target: number;
}) {
  const { report, approach } = warning;
  const visible = scene.view.visible.has(report.at);
  const condition = report.kind === "node" ? "guarded" : "occupied";
  const danger = visible ? "Guarded approach" : "Reported danger";
  return (
    <div className="danger">
      <strong>⚠ {target === report.at ? danger : report.name}</strong>
      {target !== report.at && (
        <div>
          {visible
            ? siteLabels[condition]
            : "Last seen " + condition + " · Turn " + report.lastSeenTurn}
          <br />
          {entryForecast(warning)}
        </div>
      )}
      <div>Approach from {formatCoordinates(approach)}</div>
    </div>
  );
}

export function TileInfo(props: TileInfoProps) {
  const { scene, target } = props;
  const { view } = scene;
  const terrain = view.terrain[target];
  const report = view.reports.find((site) => site.at === target);
  const district = view.city.districts.find(
    (district) => district.at === target,
  );
  const name = district
    ? districtName(district.kind)
    : target === view.fortress
      ? "Highkeep Fortress"
      : (terrain ?? "Uncharted");
  const scouted = terrain !== null && !view.visible.has(target);
  return (
    <div className="info">
      <small>
        {inspectionLabel(scene)} <b>{formatCoordinates(target)}</b>
      </small>
      <h3>{report?.name ?? name}</h3>
      <div>
        {(report || district) && terrain + " · "}
        {describeEntry(view, target)}
        {view.roads.has(target) && " · Supply road (cheaper ore transport)"}
        {scouted && !report ? " · Scouted" : ""}
      </div>
      {view.city.project?.at === target && (
        <div>
          {districtName(view.city.project.kind)} · Under construction until turn{" "}
          {view.turn + 1}
        </div>
      )}
      {!report && terrain === "Forest" && (
        <div>Ground · {view.ground[target]}</div>
      )}
      {district && (
        <div>
          {densityName[densityOf(district)]} · {district.buildings.length}/
          {buildingSlots(district)}{" "}
          {buildingSlots(district) === 1 ? "slot" : "slots"} used
          {district.buildings.length > 0 && (
            <div>
              {district.buildings
                .map((frame) => buildings[frame].name)
                .join(" · ")}
            </div>
          )}
        </div>
      )}
      {report && <SiteInspection report={report} scene={scene} />}
      {scene.route?.warning && !props.busy && !props.error && (
        <DangerNotice
          warning={scene.route.warning}
          scene={scene}
          target={target}
        />
      )}
      <p role="status">{movementStatus(props)}</p>
    </div>
  );
}
