import { memo, useMemo } from "react";
import { adjacent, cells, hexRadius, mapPoint, type Point } from "./geometry";
import { control, valley, type Arrival } from "./rules";
import { frames, columns } from "../../src/render/study/frames";

function corner(at: number, index: number, radius = hexRadius) {
  const p = mapPoint(at),
    angle = (index * Math.PI) / 3;
  return {
    x: p.x + radius * Math.sin(angle),
    y: p.y - radius * Math.cos(angle),
  };
}
function point(p: Point) {
  return Math.round(p.x) + "," + Math.round(p.y);
}
export function outline(at: number, radius = hexRadius) {
  return (
    "M" +
    Array.from({ length: 6 }, (_, index) =>
      point(corner(at, index, radius)),
    ).join("L") +
    "Z"
  );
}
const grid = cells.map((at) => outline(at)).join("");
export const Grid = memo(function Grid() {
  return (
    <path
      d={grid}
      fill="none"
      stroke="#ffedb5"
      strokeOpacity=".55"
      strokeWidth="2"
    />
  );
});

// Follow exposed clockwise edges into closed loops. Midpoint curves round
// both bays and headlands without drawing internal district boundaries.
function border(territory: Set<number>) {
  const edges = new Map<string, Point>();
  for (const at of territory)
    adjacent(at).forEach((next, index) => {
      if (!territory.has(next))
        edges.set(point(corner(at, index)), corner(at, index + 1));
    });
  function midpoint(a: Point, b: Point) {
    return point({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
  let path = "";
  while (edges.size) {
    const start = edges.values().next().value!;
    const first = edges.get(point(start))!;
    path += "M" + midpoint(start, first);
    let here = first;
    edges.delete(point(start));
    while (point(here) !== point(start)) {
      const next = edges.get(point(here))!;
      path += "Q" + point(here) + " " + midpoint(here, next);
      edges.delete(point(here));
      here = next;
    }
    path += "Q" + point(start) + " " + midpoint(start, first) + "Z";
  }
  return path;
}
export const Domain = memo(function Domain({ strength }: { strength: number }) {
  const path = useMemo(() => border(control(strength)), [strength]);
  return (
    <g>
      <defs>
        <pattern
          id="stipple"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#73fff2" d="M0 0h2v2H0zM3 3h2v2H3z" />
        </pattern>
      </defs>
      <path
        d={path}
        fill="#21afb9"
        fillOpacity=".13"
        fillRule="evenodd"
        stroke="url(#stipple)"
        strokeWidth="17"
      />
      <path d={path} fill="none" stroke="#103f46" strokeWidth="7" />
      <path d={path} fill="none" stroke="#9ffff1" strokeWidth="3" />
    </g>
  );
});

export function Route({
  origin,
  steps,
}: {
  origin: Arrival;
  steps: Arrival[];
}) {
  const markers = steps.map((step, index) => ({
    at: step.at,
    turn: step.turn,
    color: step.turn === origin.turn ? "#93ffe0" : "#ffcf74",
    stop: steps[index + 1]?.turn !== step.turn,
    position: mapPoint(step.at),
  }));
  // Draw every segment first so the next leg cannot obscure a turn number.
  return (
    <g>
      {markers.map((marker, index) => {
        const from =
          index === 0 ? mapPoint(origin.at) : markers[index - 1].position;
        const line = "M" + point(from) + "L" + point(marker.position);
        return (
          <g key={marker.at}>
            <path d={line} stroke="#291c20" strokeWidth="10" />
            <path
              d={line}
              stroke={marker.color}
              strokeWidth="5"
              strokeDasharray={marker.turn === origin.turn ? undefined : "12 7"}
            />
          </g>
        );
      })}
      {markers.map(({ at, position, turn, color, stop }) => (
        <g key={at}>
          <circle
            cx={position.x}
            cy={position.y}
            r={stop ? 21 : 7}
            fill={color}
            stroke="#291c20"
            strokeWidth="4"
          />
          {stop && (
            <text
              x={position.x}
              y={position.y + 9}
              fontSize="26"
              textAnchor="middle"
              fontWeight="bold"
              fill="#261a19"
            >
              {turn}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}
const atlas = new URL(
  "../../src/render/study/northvale-painted.png",
  import.meta.url,
).href;
const frame = frames.indexOf("hero");
export function Hero({ at }: { at: number }) {
  const p = mapPoint(at);
  const site =
    at === valley.fortress || valley.sites.some((place) => place.at === at);
  if (site) {
    p.x += 28;
    p.y += 16;
  }
  return (
    <g
      className="hero"
      style={{
        transform:
          "translate(" +
          Math.round(p.x) +
          "px," +
          Math.round(p.y) +
          "px)" +
          (site ? " scale(.74)" : ""),
      }}
    >
      <ellipse
        cy="32"
        rx="37"
        ry="12"
        fill="#30221b88"
        stroke="#ffeb97"
        strokeWidth="4"
      />
      <svg
        x="-44"
        y="-52"
        width="88"
        height="88"
        viewBox={[
          (frame % columns) * 96,
          Math.floor(frame / columns) * 96,
          96,
          96,
        ].join(" ")}
      >
        <image
          href={atlas}
          width={columns * 96}
          height={Math.ceil(frames.length / columns) * 96}
        />
      </svg>
    </g>
  );
}
