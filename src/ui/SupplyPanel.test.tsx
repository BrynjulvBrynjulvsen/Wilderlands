// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { test, expect, vi } from "vitest";
import {
  isMine,
  selectedTrail,
  previewSupply,
  type Selection,
} from "../core/supply";
import { tile, reveal, snapshot, valley } from "../core/valley";
import { SupplyPanel } from "./SupplyPanel";

test("the worksite picker recalculates routes for each mine and sends only waypoint intent", async () => {
  const game = valley();
  const fortress = tile(5, 5);
  const quarry = tile(5, 7);
  const sites = [
    {
      id: "silver",
      name: "Silver Hollow",
      kind: "mine",
      condition: "abandoned",
      finding: "Silver",
      at: tile(6, 5),
      oreLimit: 1,
    },
    {
      id: "quarry",
      name: "Sunken Quarry",
      kind: "mine",
      condition: "abandoned",
      finding: "Slate",
      at: quarry,
      oreLimit: 2,
    },
  ] as const;
  const view = snapshot(
    reveal({
      ...game,
      fortress,
      sites,
      terrain: game.terrain.map(() => "Meadow" as const),
      reports: [],
      explored: new Set(),
      stack: { ...game.stack, at: quarry },
    }).state,
  );
  const mines = view.reports.filter(isMine);
  const issue = vi.fn();
  const host = document.createElement("div");
  const root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  function choose(selection: Selection) {
    const plan = previewSupply(view, selection);
    if (!plan) throw Error("Missing plan");
    root.render(
      <SupplyPanel
        view={view}
        mines={mines}
        plan={plan}
        choose={choose}
        issue={issue}
        close={vi.fn()}
      />,
    );
  }
  try {
    await act(async () => choose(selectedTrail(view, mines[0])));
    const picker = host.querySelector("select")!;
    expect(picker.value).toBe("silver");
    expect(host.querySelector(".primary")?.textContent).toBe("Use route");
    act(() => {
      picker.value = "quarry";
      picker.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(host.textContent).toContain("2 steps");
    act(() => choose({ mineId: picker.value, waypoints: [tile(4, 6)] }));
    expect(host.textContent).toContain("4 steps");
    const use = host.querySelector<HTMLButtonElement>(".primary")!;
    expect(use.textContent).toBe("Use route");
    act(() => use.click());
    expect(issue).toHaveBeenCalledWith({
      type: "supply",
      mineId: "quarry",
      waypoints: [tile(4, 6)],
    });
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
