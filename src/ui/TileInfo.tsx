import { x, y, type Terrain } from "../core/valley";
import { costs } from "../core/movement";
import type { Scene } from "../render/scene";

export function formatCoordinates(tileId: number) {
  return [x(tileId) + 1, y(tileId) + 1]
    .map((coordinate) => String(coordinate).padStart(2, "0"))
    .join(", ");
}

function inspectionLabel({ hover, view }: Scene) {
  if (hover !== null) return "Inspect";
  if (view.destination !== null) return "Destination";
  return "Position";
}

function describeEntry(terrain: Terrain | null) {
  if (!terrain) return "Estimated as meadow";
  if (!Number.isFinite(costs[terrain])) return "Impassable";
  return costs[terrain] + " MP to enter";
}

interface TileInfoProps {
  scene: Scene;
  target: number;
  busy: boolean;
  error: string;
}

function movementStatus({ scene, target, busy, error }: TileInfoProps) {
  if (error) return error;
  if (busy) return "Walking…";
  if (!scene.selected) return "Click Elin to select";
  if (scene.route) {
    const label = scene.route.estimated ? "Est. arrival" : "Arrival";
    return label + " · Turn " + scene.route.arrival;
  }
  if (target === scene.view.hero) return "Hover to plan a route";
  return "No available route";
}

export function TileInfo(props: TileInfoProps) {
  const { scene, target } = props;
  const { view } = scene;
  const terrain = view.terrain[target];
  const name =
    target === view.fortress ? "Highkeep Fortress" : (terrain ?? "Uncharted");
  const scouted = terrain !== null && !view.visible.has(target);
  return (
    <div className="info">
      <small>
        {inspectionLabel(scene)} <b>{formatCoordinates(target)}</b>
      </small>
      <h3>{name}</h3>
      <div>
        {describeEntry(terrain)}
        {scouted ? " · Scouted" : ""}
      </div>
      <p role="status">{movementStatus(props)}</p>
    </div>
  );
}
