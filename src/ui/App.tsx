import { Journal } from "./Journal";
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
import { valley } from "../core/valley";
import { cityShowcase } from "../core/city/showcase";
import { createSession } from "../session/session";
import { moves } from "../presentation/playback";
import { mount } from "../render/map";
import { bindEndTurn } from "./keyboard";
import "./style.css";
import { TileInfo, formatCoordinates } from "./TileInfo";
import { Expedition } from "./Expedition";
import { EncounterDialog } from "./EncounterDialog";
import { movementAtTurnStart, type Victory } from "../core/encounter";
import {
  districtReservesSite,
  previewWard,
  type WardOrder,
} from "../core/wardstone";
import type { Investment } from "../core/power";
import { PowerDialog } from "./PowerDialog";
import { WardPanel } from "./WardPanel";
import { DomainPanel } from "./DomainPanel";
import { toggleWaypoint } from "../core/waypoints";
import type { Building } from "../core/city/buildings";
import { DistrictPanel } from "./city/DistrictPanel";
import {
  farmMarket,
  previewConstruction,
  type ProjectKind,
} from "../core/city/placement";
import { SupplyPanel } from "./SupplyPanel";
import {
  previewSupply,
  selectedTrail,
  isMine,
  type Selection,
} from "../core/supply";
import { Discoveries } from "./Discoveries";

export function App() {
  const [session] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const showcase = params.get("city") === "developed";
    const start = showcase ? cityShowcase() : valley();
    if (params.get("tradition") === "canopy") {
      start.city = { ...start.city, traditions: ["canopy"] };
    }
    return createSession(start);
  });
  const [view, setView] = useState(session.view);
  const [selected, select] = useState(true);
  const [hover, setHover] = useState<number | null>(null);
  const [inspected, setInspected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [victory, setVictory] = useState<Victory | null>(null);
  const [grid, setGrid] = useState(false);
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
  const [edits, setEdits] = useState<Selection[]>([]);
  const trail = edits.at(-1);
  const [routeError, setRouteError] = useState("");
  function undoRoute() {
    setRouteError("");
    setEdits((current) =>
      current.length > 1 ? current.slice(0, -1) : current,
    );
  }
  const mines = useMemo(() => view.reports.filter(isMine), [view.reports]);
  const mine =
    mines.find((site) => site.at === (inspected ?? view.stack.at)) ?? mines[0];
  const supply = useMemo(
    () => (trail ? previewSupply(view, trail) : null),
    [view, trail],
  );
  function chooseTrail(selection: Selection) {
    const path = previewSupply(view, selection)?.path;
    setRouteError("");
    if (trail?.mineId !== selection.mineId) {
      setEdits([selection]);
      const center = path?.length
        ? path[Math.floor(path.length / 2)]
        : mines.find((site) => site.id === selection.mineId)?.at;
      map.current?.center(center);
    } else if (!path?.length) {
      setRouteError("No charted path through those points. Try another tile.");
      return;
    } else {
      setEdits((current) => [...current, selection]);
    }
    setError("");
    setHover(null);
  }
  function closeSupply() {
    setEdits([]);
    setRouteError("");
    setHover(null);
  }
  const [scale, setScale] = useState(100);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const endTurn = useRef<HTMLButtonElement>(null);
  useEffect(() => bindEndTurn(endTurn.current!), []);
  const map = useRef<Awaited<ReturnType<typeof mount>> | null>(null);
  const [districtKind, setDistrictKind] = useState<ProjectKind>("market");
  const [journalOpen, setJournalOpen] = useState(false);
  const districtButton = useRef<HTMLButtonElement>(null);
  const restoreCamera = useRef<(() => void) | null>(null);
  const [improvement, setImprovement] = useState<Building | "upgrade" | null>(
    null,
  );
  function chooseDistrict(at: number | null) {
    setImprovement(null);
    setDistrictAt(at);
  }
  const [districtAt, setDistrictAt] = useState<number | null>(null);
  const district = useMemo(
    () =>
      districtAt === null
        ? null
        : previewConstruction(view, {
            at: districtAt,
            kind: districtKind,
            improvement,
          }),
    [view, districtAt, districtKind, improvement],
  );
  function openDistrict() {
    if (!map.current) return;
    setError("");
    setHover(null);
    restoreCamera.current = map.current.previewLocation(view.fortress);
    setDistrictKind("market");
    chooseDistrict(farmMarket);
  }
  function closeDistrict() {
    chooseDistrict(null);
    setHover(null);
    restoreCamera.current?.();
    restoreCamera.current = null;
    districtButton.current?.focus();
  }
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
    if (!current && districtReservesSite(view.city, view.stack.at)) {
      setError("A district occupies this tile.");
      return;
    }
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
    if (!order && !trail && !district) return;
    function guardPreview(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.repeat) {
        if (district) closeDistrict();
        else if (order) setOrder(null);
        else closeSupply();
      }
      if (event.key === "Enter" && event.repeat) event.preventDefault();
    }
    document.addEventListener("keydown", guardPreview);
    return () => document.removeEventListener("keydown", guardPreview);
  }, [order, trail, district]);
  const domainLocked = busy || !ready || !!preview || !!district || !!supply;
  useEffect(() => {
    function mapShortcut(event: KeyboardEvent) {
      if (
        event.target !== document.body ||
        !ready ||
        busy ||
        event.repeat ||
        event.defaultPrevented ||
        event.isComposing ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey
      )
        return;
      const key = event.key.toLowerCase();
      if (key === "g") setGrid((active) => !active);
      if (key === "d" && !domainLocked) setShowDomain((active) => !active);
    }
    window.addEventListener("keydown", mapShortcut);
    return () => window.removeEventListener("keydown", mapShortcut);
  }, [busy, ready, domainLocked]);
  const target =
    view.encounter?.at ??
    hover ??
    order?.at ??
    inspected ??
    view.stack.destination ??
    view.stack.at;

  const planning = !!district || !!supply;
  const savedRoute = useMemo(
    () =>
      view.stack.destination === null
        ? null
        : previewRoute(view, view.stack.destination),
    [view],
  );
  const route = district
    ? savedRoute
    : selected && !planning && !preview
      ? previewRoute(view, target)
      : null;
  const scene = {
    grid,
    view,
    district,
    selected: selected && !planning,
    hover: planning ? null : hover,
    supply,
    route,
    inspected: planning ? null : (order?.at ?? inspected),
    showDomain: !planning && (showDomain || !!preview),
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
    const construction =
      command.type === "clearForest" ||
      command.type === "buildRoad" ||
      command.type === "upgradeDistrict" ||
      command.type === "construct" ||
      command.type === "buildDistrict";
    if (journalOpen || (district && !construction)) return;
    if (trail && command.type !== "supply" && command.type !== "reinforce")
      return;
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
      if (construction) closeDistrict();
      else if (command.type === "supply" || command.type === "reinforce") {
        closeSupply();
        if (command.type === "reinforce") {
          setShowDomain(true);
          setInspected(view.fortress);
          renderer.center(view.fortress);
        }
      } else if (command.type === "ward") {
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
  const latest = useRef({ selected, dispatch, scene, chooseTrail });
  const specialize = useCallback(
    (command: Specialize) => latest.current.dispatch(command),
    [],
  );
  useLayoutEffect(() => {
    latest.current = { selected, dispatch, scene, chooseTrail };
    map.current?.update(scene);
  });
  useEffect(() => {
    let disposed = false;
    mount(host.current!, scene, {
      hover: (tileId) => {
        if (latest.current.scene.district) return;
        setHover(tileId);
        setError("");
      },
      select: (tileId) => {
        if (latest.current.scene.preview) return;
        if (latest.current.scene.district) {
          if (tileId !== null) chooseDistrict(tileId);
          return;
        }
        const plan = latest.current.scene.supply;
        if (plan) {
          if (
            tileId === null ||
            tileId === plan.mine.at ||
            tileId === latest.current.scene.view.fortress
          )
            return;
          latest.current.chooseTrail(toggleWaypoint(plan, tileId));
          return;
        }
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
          className="journal-open"
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.repeat) event.preventDefault();
          }}
          aria-haspopup="dialog"
          disabled={
            !ready ||
            busy ||
            planning ||
            !!preview ||
            !!victory ||
            !!view.encounter ||
            powerOpen
          }
          onClick={() => setJournalOpen(true)}
        >
          Journal
        </button>
        <button
          className="power-open"
          aria-haspopup="dialog"
          disabled={
            !ready ||
            busy ||
            planning ||
            !!preview ||
            !!victory ||
            !!view.encounter
          }
          onClick={() => setPowerOpen(true)}
        >
          Power · {view.power.generation} / turn
        </button>
        {mine && (
          <button
            className="supply-open"
            aria-pressed={!!supply}
            disabled={
              !ready ||
              busy ||
              !!district ||
              !!preview ||
              !!victory ||
              !!view.encounter ||
              journalOpen ||
              powerOpen
            }
            onClick={
              supply
                ? closeSupply
                : () => chooseTrail(selectedTrail(view, mine))
            }
          >
            Supply · {view.industry.ore} ore
          </button>
        )}
        <span className="turn">Turn {view.turn}</span>
      </header>
      {journalOpen && (
        <Journal view={view} close={() => setJournalOpen(false)} />
      )}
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
          <button
            aria-pressed={grid}
            aria-keyshortcuts="G"
            title="Grid (G)"
            disabled={busy || !ready}
            onClick={() => setGrid(!grid)}
          >
            Grid
          </button>
          <button disabled={busy || planning} onClick={centerExpedition}>
            Center expedition
          </button>
          <button
            disabled={domainLocked}
            title="Domain (D)"
            aria-keyshortcuts="D"
            aria-pressed={scene.showDomain}
            onClick={() => setShowDomain((enabled) => !enabled)}
          >
            Domain
          </button>
          <button
            disabled={busy || !ready || !!preview || planning}
            onClick={openWard}
          >
            Wardstone
          </button>
          <button
            ref={districtButton}
            onKeyDown={(event) => {
              // Cancel returns focus here before the player releases Enter.
              if (event.key === "Enter" && event.repeat) event.preventDefault();
            }}
            aria-pressed={!!district}
            disabled={
              !ready ||
              busy ||
              !!preview ||
              !!supply ||
              powerOpen ||
              !!view.encounter ||
              !!victory
            }
            onClick={district ? closeDistrict : openDistrict}
          >
            Districts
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
      {district && (
        <DistrictPanel
          view={view}
          selectImprovement={setImprovement}
          kind={(next) => {
            setImprovement(null);
            setDistrictKind(next);
          }}
          placementKind={districtKind}
          build={() => {
            const { at, kind, building } = district;
            if (kind === "clear") dispatch({ type: "clearForest", at });
            else if (kind === "road") dispatch({ type: "buildRoad", at });
            else if (district.upgrade)
              dispatch({ type: "upgradeDistrict", at });
            else if (building) dispatch({ type: "construct", at, building });
            else dispatch({ type: "buildDistrict", at, kind });
          }}
          plan={district}
          choose={chooseDistrict}
          close={closeDistrict}
        />
      )}
      {supply && (
        <SupplyPanel
          view={view}
          plan={supply}
          mines={mines}
          choose={chooseTrail}
          undo={edits.length > 1 ? undoRoute : undefined}
          routeError={routeError}
          issue={dispatch}
          close={closeSupply}
        />
      )}
      <aside hidden={!!preview || planning}>
        <h2>
          {view.stack.units.length === 1 ? view.stack.units[0].name : "Company"}{" "}
          <span>{selected ? "Selected" : "Idle"}</span>
        </h2>
        <Expedition
          fortress={view.fortress}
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
              planning ||
              journalOpen ||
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
        {district ? (
          <span>Click a tile to inspect · Drag to pan · Esc to close</span>
        ) : supply ? (
          <span>
            {hover !== null && <b>{formatCoordinates(hover)}　</b>}Gold ·
            Route　 Mint · Road　 Dots · Outside sight　{" "}
            <b className="unsafe">Coral · Exposed</b>　 Esc · Close
          </span>
        ) : preview ? (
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
              ● This turn　<i>● Later</i>　Numbers · Turn
            </span>
          </>
        )}
      </nav>
    </main>
  );
}
