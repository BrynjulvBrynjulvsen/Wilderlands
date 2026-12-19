import { x, y } from "./grid";
import type { SupplyPreview } from "./supply";

// Measure against the drawn route, including bends between pins. At a corner
// shared by two legs, prefer the insertion that adds less backtracking.
function nearestLeg(plan: SupplyPreview, at: number) {
  const distance = (tile: number) =>
    Math.hypot(x(tile) - x(at), y(tile) - y(at));
  const { path, waypoints } = plan;
  let leg = 0;
  let bestLeg = 0;
  let nearest = Infinity;
  let shortestDetour = Infinity;
  let start = path[0];
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1];
    const to = path[index];
    if (from === waypoints[leg]) {
      start = from;
      leg++;
    }
    const edgeDistance = distance(from) + distance(to);
    if (edgeDistance > nearest) continue;
    const end = waypoints[leg] ?? plan.mine.at;
    const extra =
      distance(start) +
      distance(end) -
      Math.hypot(x(start) - x(end), y(start) - y(end));
    if (edgeDistance < nearest || extra < shortestDetour) {
      nearest = edgeDistance;
      shortestDetour = extra;
      bestLeg = leg;
    }
  }
  return bestLeg;
}

export function toggleWaypoint(plan: SupplyPreview, at: number) {
  const waypoints = [...plan.waypoints];
  const existing = waypoints.indexOf(at);
  if (existing >= 0) waypoints.splice(existing, 1);
  else waypoints.splice(nearestLeg(plan, at), 0, at);
  return { mineId: plan.mine.id, waypoints };
}
