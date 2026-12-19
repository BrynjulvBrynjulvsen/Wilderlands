import {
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
  const [scale, setScale] = useState(100);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const endTurn = useRef<HTMLButtonElement>(null);
  useEffect(() => bindEndTurn(endTurn.current!), []);
  const map = useRef<Awaited<ReturnType<typeof mount>> | null>(null);
  const target =
    view.encounter?.at ??
    hover ??
    inspected ??
    view.stack.destination ??
    view.stack.at;

  const route = selected ? previewRoute(view, target) : null;
  const scene = { view, selected, hover, route, inspected, showDomain };

  function inspectSite(at: number) {
    setError("");
    setHover(null);
    select(true);
    setInspected(at);
    map.current?.center(at);
  }

  function centerExpedition() {
    setInspected(null);
    map.current?.center();
  }

  function dispatch(command: Command) {
    const renderer = map.current;
    if (busy || (victory && command.type !== "specialize") || !renderer) return;
    session.dispatch(command, (facts, message) => {
      setError(message ?? "");
      if (message) return;
      if (command.type !== "end" && command.type !== "specialize")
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
        <span className="turn">Turn {view.turn}</span>
      </header>
      <section>
        <div ref={host} id="map" />
        {showDomain && !busy && !view.encounter && !victory && (
          <DomainPanel view={view} target={target} />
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
            disabled={busy || !ready}
            aria-pressed={showDomain}
            onClick={() => setShowDomain((enabled) => !enabled)}
          >
            Domain
          </button>
        </div>
      </section>
      <aside>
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
            disabled={busy || !ready || !!view.encounter || !!victory}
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
      </nav>
    </main>
  );
}
