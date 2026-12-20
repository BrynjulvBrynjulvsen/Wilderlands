import { useState, useEffect, useRef, useMemo, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { x, y } from "../../src/core/grid";
import { movementBudget } from "../../src/core/units";
import { costs } from "../../src/core/movement";
import { fortressStrength } from "../../src/core/domain";
import { height, width, hexDistance, mapPoint, pick } from "./geometry";
import { journeys, start, valley, fieldAt, type Arrival } from "./rules";
import { Grid, Hero, Domain, Route, outline } from "./overlay";
import "./style.css";

const background = new URL("../proofs/valley-hex.png", import.meta.url).href;
function name(at: number) {
  if (at === valley.fortress) return "Highkeep";
  return (
    valley.sites.find((site) => site.at === at)?.name ??
    valley.city.districts.find((block) => block.at === at)?.kind ??
    valley.terrain[at]
  );
}
function selectedCell(event: MouseEvent<SVGSVGElement>) {
  const bounds = event.currentTarget.getBoundingClientRect();
  return pick({
    x: ((event.clientX - bounds.left) * width) / bounds.width,
    y: ((event.clientY - bounds.top) * height) / bounds.height,
  });
}

function Expedition() {
  const [hero, setHero] = useState(start);
  const [hover, setHover] = useState<number | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const [destination, setDestination] = useState<number | null>(null);
  const [walking, setWalking] = useState<Arrival[]>([]);
  const [grid, setGrid] = useState(false);
  const [domain, setDomain] = useState(false);
  const [strength, setStrength] = useState<number>(fortressStrength.base);
  const [zoom, setZoom] = useState(false);
  const viewport = useRef<HTMLElement>(null);
  const map = useRef<SVGSVGElement>(null);
  const travel = useMemo(() => journeys(hero), [hero]);
  const moving = walking.length > 0;
  const target = pin ?? destination ?? hover ?? hero.at;
  const steps = travel(target);
  const arrival = steps.at(-1);
  const terrain = valley.terrain[target];
  const price = costs[terrain];
  const field = fieldAt(target, strength);
  const canWalk = !moving && steps[0]?.turn === hero.turn;
  function walk(to: number | null) {
    if (moving || to === null) return;
    const plan = travel(to);
    if (!plan.length) return;
    setPin(null);
    setHover(null);
    setDestination(to);
    setWalking(plan.filter((step) => step.turn === hero.turn));
  }
  useEffect(() => {
    const step = walking[0];
    if (!step) return;
    // Only one timer at a time. Returning to a hidden tab cannot consume a
    // backlog of commands or start the next turn.
    const timer = setTimeout(() => {
      setHero(step);
      if (step.at === destination) setDestination(null);
      setWalking(walking.slice(1));
    }, 220);
    return () => clearTimeout(timer);
  }, [walking, destination]);
  function endTurn() {
    if (moving) return;
    setHero({ ...hero, turn: hero.turn + 1, points: movementBudget });
    setHover(null);
  }
  function cancel() {
    if (moving) return;
    if (pin !== null) setPin(null);
    else setDestination(null);
    setHover(null);
  }
  function focusHero() {
    const view = viewport.current,
      screen = map.current;
    if (!view || !screen) return;
    const p = mapPoint(hero.at);
    view.scrollTo(
      (screen.clientWidth * p.x) / width - view.clientWidth / 2,
      (screen.clientHeight * p.y) / height - view.clientHeight / 2,
    );
  }
  useEffect(() => {
    if (zoom) focusHero();
  }, [zoom, hero.at]);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      if (event.repeat) {
        if (event.key === "Enter") event.preventDefault();
        return;
      }
      if (event.key === "Escape") {
        cancel();
        map.current?.focus();
        return;
      }
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLButtonElement ||
        event.target instanceof HTMLAnchorElement
      )
        return;
      switch (event.key.toLowerCase()) {
        case "enter":
          endTurn();
          break;
        case "g":
          setGrid(!grid);
          break;
        case "d":
          setDomain(!domain);
          break;
        case "z":
          setZoom(!zoom);
          break;
        case "c":
          walk(destination);
          break;
        case "m":
          walk(target);
          break;
        default:
          return;
      }
      event.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    active: boolean;
  } | null>(null);
  const action = destination === target ? "Continue" : "Move";
  const trip =
    arrival && !canWalk && !moving
      ? "Next move · Turn " + steps[0].turn
      : arrival
        ? "Turn " + arrival.turn + " · " + arrival.points + " MP left"
        : target === hero.at
          ? "Vaelith · selected"
          : Number.isFinite(price)
            ? "Unreachable"
            : "Impassable";
  return (
    <>
      <header
        onClick={(event) => {
          if (event.target instanceof HTMLButtonElement)
            map.current?.focus({ preventScroll: true });
        }}
      >
        <strong>Northvale</strong>
        <span>Hex expedition</span>
        <button aria-pressed={grid} onClick={() => setGrid(!grid)}>
          Grid <kbd>G</kbd>
        </button>
        <button aria-pressed={domain} onClick={() => setDomain(!domain)}>
          Domain <kbd>D</kbd>
        </button>
        {domain && (
          <label>
            Highkeep preview{" "}
            <input
              type="range"
              min="4"
              max="12"
              value={strength}
              onChange={(event) => setStrength(Number(event.target.value))}
            />{" "}
            {strength}
          </label>
        )}
        <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
          Zoom <kbd>Z</kbd>
        </button>
        <a href="../valley-study/">Compare grids</a>
      </header>
      <main ref={viewport} className={zoom ? "zoom" : ""}>
        <svg
          ref={map}
          tabIndex={0}
          aria-label="Northvale expedition map"
          viewBox={"0 0 " + width + " " + height}
          onPointerDown={(event) => {
            const view = viewport.current!;
            if (event.button !== 0) return;
            event.currentTarget.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              left: view.scrollLeft,
              top: view.scrollTop,
              active: false,
            };
          }}
          onPointerMove={(event) => {
            const press = drag.current;
            if (press) {
              const dx = press.x - event.clientX,
                dy = press.y - event.clientY;
              if (Math.hypot(dx, dy) > 5) press.active = true;
              if (press.active)
                viewport.current?.scrollTo(press.left + dx, press.top + dy);
              return;
            }
            if (!moving) setHover(selectedCell(event));
          }}
          onPointerUp={(event) => {
            const press = drag.current;
            drag.current = null;
            if (moving || !press || press.active) return;
            const at = selectedCell(event);
            setHover(null);
            setPin(at === pin || at === hero.at ? null : at);
          }}
          onPointerCancel={() => (drag.current = null)}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerLeave={() => setHover(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            walk(selectedCell(event));
          }}
        >
          <image href={background} width={width} height={height} />
          {domain && <Domain strength={strength} />}
          {grid && <Grid />}
          <path
            d={outline(hero.at, 54)}
            stroke="#95ffda"
            strokeWidth="4"
            fill="#70ffdf22"
          />
          {target !== hero.at && (
            <path
              d={outline(target, 54)}
              fill={arrival ? "#ffdc7b40" : "#ff675540"}
              stroke={arrival ? "#ffe79e" : "#ff9282"}
              strokeWidth="5"
            />
          )}
          <Route origin={hero} steps={steps} />
          <Hero at={hero.at} />
        </svg>
      </main>
      <footer onClick={() => map.current?.focus({ preventScroll: true })}>
        <button
          className="portrait"
          onClick={() => {
            setPin(null);
            setHover(null);
            focusHero();
          }}
        >
          Vaelith · {hero.points}/{movementBudget} MP
        </button>
        <div>
          <b>
            {name(target)} · {x(target) + 1}, {y(target) + 1}
          </b>
          <small>
            {terrain} {Number.isFinite(price) ? price + " MP" : ""} ·{" "}
            {hexDistance(hero.at, target)}{" "}
            {hexDistance(hero.at, target) === 1 ? "hex" : "hexes"} away
          </small>
        </div>
        <div>
          <b>{trip}</b>
          <small>
            {domain
              ? "Influence " +
                field.projection +
                " vs land " +
                field.power.total +
                " · " +
                (field.controlled ? "Held" : "Wild")
              : arrival
                ? steps.length +
                  " steps · " +
                  steps.filter((step) => step.turn === hero.turn).length +
                  " now"
                : "Hover to preview · Click to pin"}
          </small>
        </div>
        <button disabled={!canWalk} onClick={() => walk(target)}>
          {moving ? "Walking…" : action}{" "}
          <kbd>{action === "Continue" ? "C" : "M"}</kbd>
        </button>
        <button
          disabled={moving || (pin === null && destination === null)}
          onClick={cancel}
        >
          Cancel <kbd>Esc</kbd>
        </button>
        <button className="end" disabled={moving} onClick={endTurn}>
          End Turn <kbd>Enter</kbd>
        </button>
        <div className="legend">
          <b>Turn {hero.turn}</b>
          <span>
            Left-click to inspect · Right-click to move · Drag when zoomed
          </span>
          <span>
            ● This turn　<em>● Later turns</em>　Numbers mark arrival turns
          </span>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Expedition />);
