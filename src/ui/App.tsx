import {
  useMemo,
  useCallback,
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
} from "react";
import { movementBudget, type Specialize } from "../core/units";
import { entryCost, previewRoute, type Command } from "../core/movement";
import { createSession } from "../session/session";
import { moves } from "../presentation/playback";
import { mount } from "../render/map";
import { bindEndTurn } from "./keyboard";
import "./style.css";
import { TileInfo, formatCoordinates } from "./TileInfo";
import { Expedition } from "./Expedition";
import { EncounterDialog } from "./EncounterDialog";
import { movementAtTurnStart, type Victory } from "../core/encounter";
import { previewWard, type WardOrder } from "../core/wardstone";
import type { Investment } from "../core/power";
import { PowerDialog } from "./PowerDialog";
import { WardPanel } from "./WardPanel";
import { DomainPanel } from "./DomainPanel";
import { Discoveries } from "./Discoveries";

export function App() {
  const [session] = useState(() => createSession());
  const [view, setView] = useState(session.view);
  const [selected, select] = useState(true);
  const [hover, setHover] = useState<number | null>(null);
  const [inspected, setInspected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [victory, setVictory] = useState<Victory | null>(null);
  const [showDomain, setShowDomain] = useState(false);
  const [powerOpen, setPowerOpen] = useState(false);
  const [locked, setLocked] = useState<ReadonlySet<Investment>>(new Set());
  function toggleLock(key: Investment) {
    const next = new Set(locked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setLocked(next);
  }
  const [order, setOrder] = useState<WardOrder | null>(null);
  const [forecastOffset, setForecastOffset] = useState<number>();
  const preview = useMemo(
    () => (order ? previewWard(view, order, forecastOffset) : null),
    [view, order, forecastOffset],
  );
  const [scale, setScale] = useState(100);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const endTurn = useRef<HTMLButtonElement>(null);
  useEffect(() => bindEndTurn(endTurn.current!), []);
  const map = useRef<Awaited<ReturnType<typeof mount>> | null>(null);
  function reviseWard(next: WardOrder) {
    if (next.at !== order?.at) map.current?.center(next.at);
    setHover(null);
    setForecastOffset(undefined);
    setOrder(next);
  }
  function openWard() {
    setError("");
    const current =
      view.wardstones.find((stone) => stone.at === view.stack.at) ??
      view.wardstones[0];
    if (!current && view.power.allocation.influence === 0) {
      setPowerOpen(true);
      return;
    }
    reviseWard({
      type: "ward",
      revision: view.wardRevision,
      stackId: view.stack.id,
      at: current?.at ?? view.stack.at,
      power:
        current?.status === "disabled"
          ? null
          : (current?.power ?? Math.min(4, view.power.allocation.influence)),
    });
  }
  useEffect(() => {
    if (!order) return;
    function guardPreview(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.repeat) setOrder(null);
      if (event.key === "Enter" && event.repeat) event.preventDefault();
    }
    document.addEventListener("keydown", guardPreview);
    return () => document.removeEventListener("keydown", guardPreview);
  }, [order]);
  const target =
    view.encounter?.at ??
    hover ??
    order?.at ??
    inspected ??
    view.stack.destination ??
    view.stack.at;

  const route = selected && !preview ? previewRoute(view, target) : null;
  const scene = {
    view,
    selected,
    hover,
    route,
    inspected: order?.at ?? inspected,
    showDomain: showDomain || !!preview,
    preview,
  };

  function inspectSite(at: number) {
    setError("");
    setHover(null);
    select(true);
    setInspected(at);
    map.current?.center(at);
  }

  function centerExpedition() {
    if (!preview) setInspected(null);
    map.current?.center();
  }

  function dispatch(command: Command) {
    if (powerOpen && command.type !== "allocate") return;
    if (order && command.type !== "ward") return;
    const renderer = map.current;
    if (busy || (victory && command.type !== "specialize") || !renderer) return;
    session.dispatch(command, (facts, message) => {
      setError(message ?? "");
      if (command.type === "allocate") setPowerOpen(false);
      if (message) {
        if (command.type === "ward") setOrder(null);
        return;
      }
      if (command.type === "ward") {
        setOrder(null);
        setShowDomain(true);
      } else if (
        command.type !== "end" &&
        command.type !== "specialize" &&
        command.type !== "allocate"
      )
        setInspected(null);
      setHover(null);
      function showOutcome() {
        const result = facts.find((fact) => fact.type === "victory");
        setVictory(result?.victory ?? null);
        setView(session.view());
        setBusy(false);
      }
      const walk = moves(facts);
      if (!walk.length) return showOutcome();
      setBusy(true);
      renderer.play(walk, showOutcome);
    });
  }

  // The renderer lives across React renders. Its callbacks need the current selection and turn.
  const latest = useRef({ selected, dispatch, scene });
  const specialize = useCallback(
    (command: Specialize) => latest.current.dispatch(command),
    [],
  );
  useLayoutEffect(() => {
    latest.current = { selected, dispatch, scene };
    map.current?.update(scene);
  });
  useEffect(() => {
    let disposed = false;
    mount(host.current!, scene, {
      hover: (tileId) => {
        setHover(tileId);
        setError("");
      },
      select: (tileId) => {
        if (latest.current.scene.preview) return;
        const current = latest.current.scene.view;
        const site = current.reports.find((report) => report.at === tileId);
        setInspected(site?.at ?? null);
        select(tileId === current.stack.at || Boolean(site));
      },
      move: (to) => {
        if (latest.current.selected)
          latest.current.dispatch({
            type: "move",
            stackId: latest.current.scene.view.stack.id,
            to,
          });
      },
      scale: setScale,
    })
      .then((renderer) => {
        if (disposed) {
          renderer.destroy();
          return;
        }
        map.current = renderer;
        setReady(true);
      })
      .catch((error) => {
        console.error(error);
        setError("Map failed to load. Check WebGL support.");
      });
    return () => {
      disposed = true;
      map.current?.destroy();
      map.current = null;
    };
  }, []);
  const savedRoute =
    view.stack.destination === null
      ? null
      : previewRoute(view, view.stack.destination);
  const canContinue = savedRoute?.steps[0]?.turn === view.turn;

  function continueJourney() {
    select(true);
    dispatch({ type: "continue", stackId: view.stack.id });
  }

  return (
    <main>
      <header>
        <span className="crest">◆</span>
        <h1>Wilderlands</h1>
        <span className="place">Northvale</span>
        <button
          className="power-open"
          aria-haspopup="dialog"
          disabled={
            !ready || busy || !!preview || !!victory || !!view.encounter
          }
          onClick={() => setPowerOpen(true)}
        >
          Power · {view.power.generation} / turn
        </button>
        <span className="turn">Turn {view.turn}</span>
      </header>
      {powerOpen && (
        <PowerDialog
          view={view}
          locked={locked}
          toggleLock={toggleLock}
          cancel={() => setPowerOpen(false)}
          apply={(allocation) => dispatch({ type: "allocate", allocation })}
        />
      )}
      <section>
        <div ref={host} id="map" />
        {scene.showDomain && !busy && !view.encounter && !victory && (
          <DomainPanel
            view={preview?.after ?? view}
            target={target}
            preview={preview}
          />
        )}
        <div className="camera">
          <button
            disabled={busy}
            aria-label="Zoom out"
            onClick={() => map.current?.zoom(-1)}
          >
            −
          </button>
          {scale}%
          <button
            disabled={busy}
            aria-label="Zoom in"
            onClick={() => map.current?.zoom(1)}
          >
            +
          </button>
          <button disabled={busy} onClick={centerExpedition}>
            Center expedition
          </button>
          <button
            disabled={busy || !ready || !!preview}
            aria-pressed={scene.showDomain}
            onClick={() => setShowDomain((enabled) => !enabled)}
          >
            Domain
          </button>
          <button disabled={busy || !ready || !!preview} onClick={openWard}>
            Wardstone
          </button>
        </div>
      </section>
      {order && preview && (
        <WardPanel
          view={view}
          order={order}
          preview={preview}
          setForecastOffset={setForecastOffset}
          revise={reviseWard}
          cancel={() => setOrder(null)}
          confirm={() => dispatch(order)}
        />
      )}
      <aside hidden={!!preview}>
        <h2>
          {view.stack.units.length === 1 ? view.stack.units[0].name : "Company"}{" "}
          <span>{selected ? "Selected" : "Idle"}</span>
        </h2>
        <Expedition
          stack={view.stack}
          trophies={view.trophies}
          busy={busy}
          specialize={specialize}
        />
        <div className="line">
          {view.stack.woundedTurn === view.turn + 1
            ? "Next turn · " +
              movementAtTurnStart(view.stack, view.turn + 1) +
              " MP"
            : "Movement"}
          <div className="bar">
            <div
              style={{
                width: (view.stack.points / movementBudget) * 100 + "%",
              }}
            />
          </div>
          <strong className="points">
            {view.stack.points} / {movementBudget}
          </strong>
        </div>
        <div className="inspector">
          <TileInfo scene={scene} target={target} busy={busy} error={error} />
          {view.reports.length > 0 ? (
            <Discoveries
              reports={view.reports}
              inspected={inspected}
              busy={busy}
              onInspect={inspectSite}
            />
          ) : (
            <div className="legend">
              <div>
                Meadow <b>10</b>
              </div>
              <div>
                Forest <b>{entryCost(view.stack, "Forest")}</b>
              </div>
              <div>
                Ridge <b>20</b>
              </div>
              <div>
                Peak & river <b>Blocked</b>
              </div>
            </div>
          )}
        </div>
        <footer>
          {busy ? (
            <button onClick={() => map.current?.skip()}>Skip walk</button>
          ) : view.stack.destination !== null ? (
            <button disabled={!canContinue} onClick={continueJourney}>
              Continue to {formatCoordinates(view.stack.destination)}
            </button>
          ) : null}
          <button
            ref={endTurn}
            aria-keyshortcuts="Enter"
            className="primary"
            disabled={
              busy ||
              !ready ||
              !!view.encounter ||
              !!victory ||
              !!preview ||
              powerOpen
            }
            onClick={() => dispatch({ type: "end" })}
          >
            End Turn <kbd aria-hidden="true">Enter ↵</kbd>
          </button>
        </footer>
      </aside>
      {!busy && view.encounter && (
        <EncounterDialog
          encounter={view.encounter}
          actions={{ phase: "decision", decide: dispatch, error }}
        />
      )}
      {victory && (
        <EncounterDialog
          encounter={victory}
          actions={{
            phase: "victory",
            dismiss: () => setVictory(null),
            trophy: victory.trophy,
            hero: view.stack.units.find(
              (unit) => unit.id === victory.advancingHeroId,
            ),
            specialize,
          }}
        />
      )}
      <nav>
        {preview ? (
          <span>Hover to inspect · Drag to pan · Esc to cancel</span>
        ) : (
          <>
            <span>
              <b>Right-click</b> Move
            </span>
            <span>
              <b>Drag</b> Pan
            </span>
            <span>
              <b>Scroll</b> Zoom
            </span>
            <span className="key">
              ● This turn　<i>● Later</i>
            </span>
          </>
        )}
      </nav>
    </main>
  );
}
