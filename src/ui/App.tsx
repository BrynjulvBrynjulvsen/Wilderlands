import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { movementBudget } from "../core/units";
import { previewRoute, type Command } from "../core/movement";
import { createSession } from "../session/session";
import { moves } from "../presentation/playback";
import { mount } from "../render/map";
import { bindEndTurn } from "./keyboard";
import "./style.css";
import { TileInfo, formatCoordinates } from "./TileInfo";
import { Expedition } from "./Expedition";
import { Discoveries } from "./Discoveries";

export function App() {
  const [session] = useState(() => createSession());
  const [view, setView] = useState(session.view);
  const [selected, select] = useState(true);
  const [hover, setHover] = useState<number | null>(null);
  const [inspected, setInspected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(100);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const endTurn = useRef<HTMLButtonElement>(null);
  useEffect(() => bindEndTurn(endTurn.current!), []);
  const map = useRef<Awaited<ReturnType<typeof mount>> | null>(null);
  const target = hover ?? inspected ?? view.stack.destination ?? view.stack.at;

  const route = selected ? previewRoute(view, target) : null;
  const scene = { view, selected, hover, route, inspected };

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

  function showResolvedTurn() {
    setView(session.view());
    setBusy(false);
  }

  function dispatch(command: Command) {
    const renderer = map.current;
    if (busy || !renderer) return;
    session.dispatch(command, (facts, message) => {
      setError(message ?? "");
      if (message) return;
      if (command.type !== "end") setInspected(null);
      setHover(null);
      const walk = moves(facts);
      if (!walk.length) return showResolvedTurn();
      setBusy(true);
      renderer.play(walk, showResolvedTurn);
    });
  }

  // The renderer lives across React renders. Its callbacks need the current selection and turn.
  const latest = useRef({ selected, dispatch, scene });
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
        </div>
      </section>
      <aside>
        <h2>
          {view.stack.units.length === 1 ? view.stack.units[0].name : "Company"}{" "}
          <span>{selected ? "Selected" : "Idle"}</span>
        </h2>
        <Expedition stack={view.stack} busy={busy} />
        <div className="line">
          Movement{" "}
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
                Forest <b>15</b>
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
            disabled={busy || !ready}
            onClick={() => dispatch({ type: "end" })}
          >
            End Turn <kbd aria-hidden="true">Enter ↵</kbd>
          </button>
        </footer>
      </aside>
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
