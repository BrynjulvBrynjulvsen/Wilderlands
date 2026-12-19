import { useLayoutEffect, useRef } from "react";
import type { View } from "../core/valley";
import { KnowledgeReturn } from "./KnowledgeReturn";
import { formatCoordinates } from "./TileInfo";
import "./Journal.css";

function Inventory({ view }: { view: View }) {
  const { stack, trophies, reports } = view;
  const copies = stack.units.flatMap((unit) =>
    (unit.inventory ?? []).map((item) => (
      <li key={item.siteId}>
        <KnowledgeReturn item={item} stack={stack} fortress={view.fortress} />
        Carried by {unit.name}
      </li>
    )),
  );
  if (!copies.length && !trophies.length) return <p>No finds yet.</p>;
  return (
    <ul>
      {copies}
      {trophies.map((trophy) => {
        const origin = reports.find((site) => site.id === trophy.siteId);
        const hero = stack.units.find((unit) => unit.id === trophy.bearerId);
        const carrier =
          trophy.bearerId === null && trophy.stackId === stack.id
            ? "the expedition"
            : hero?.name;
        return (
          <li key={trophy.siteId}>
            <strong>{trophy.name}</strong> · Trophy ·{" "}
            {origin?.name ?? "Unknown site"} · Turn {trophy.turn}
            <div>{carrier ? "Carried by " + carrier : "Carrier away"}</div>
          </li>
        );
      })}
    </ul>
  );
}

export function Journal({ view, close }: { view: View; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  function dismiss() {
    dialog.current?.close();
    close();
  }
  return (
    <dialog
      ref={dialog}
      className="roster journal"
      aria-labelledby="journal-title"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
    >
      <div className="journal-title">
        <h2 id="journal-title">Journal</h2>
        <button type="button" onClick={dismiss}>
          Close <kbd>Esc</kbd>
        </button>
      </div>
      <h3>Inventory</h3>
      <Inventory view={view} />
      <h3>Discoveries</h3>
      {!view.reports.length ? (
        <p>Explore Northvale to record your first sighting.</p>
      ) : (
        <ul>
          {view.reports.map((report) => (
            <li key={report.id}>
              <strong>{report.name}</strong> · {formatCoordinates(report.at)}
              <div>
                Sighted · Turn {report.discoveredTurn} ·{" "}
                {report.visit
                  ? "Investigated · Turn " + report.visit.turn
                  : "Unvisited"}
              </div>
              {report.visit && <div>{report.visit.finding}</div>}
            </li>
          ))}
        </ul>
      )}
    </dialog>
  );
}
