// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { snapshot, tile, valley } from "../core/valley";
import { previewWard, type WardOrder } from "../core/wardstone";
import { WardPanel } from "./WardPanel";

test.each([0, 5])(
  "previewing a move preserves the original %i point request on return",
  (request) => {
    const start = valley();
    const stone = {
      at: tile(12, 16),
      influence: 2,
      power: request,
      status: "active" as const,
    };
    const allocation = { influence: 3, mana: 2, research: 5, skill: 2 };
    const view = snapshot({
      ...start,
      wardstones: [stone],
      power: { ...start.power, allocation },
    });
    function Preview() {
      const [order, revise] = useState<WardOrder>({
        type: "ward",
        revision: view.wardRevision,
        stackId: view.stack.id,
        at: stone.at,
        power: request,
      });
      const preview = previewWard(view, order);
      if (!preview) throw Error("Invalid draft");
      return (
        <WardPanel
          view={view}
          order={order}
          revise={revise}
          preview={preview}
          setForecastOffset={vi.fn()}
          confirm={vi.fn()}
          cancel={vi.fn()}
        />
      );
    }
    const host = document.createElement("div");
    const root = createRoot(host);
    function button(label: string) {
      const match = [...host.querySelectorAll("button")].find(
        (candidate) => candidate.textContent === label,
      );
      if (!match) throw Error("Missing button " + label);
      return match;
    }
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    try {
      act(() => root.render(<Preview />));
      expect(button("Apply power").disabled).toBe(true);
      act(() => button("Move here").click());
      expect(button("Move stone").disabled).toBe(false);
      act(() => button("At stone").click());
      expect(button("Apply power").disabled).toBe(true);
      act(() => button("2").click());
      act(() => button("Move here").click());
      act(() => button("1").click());
      act(() => button("At stone").click());
      expect(button("2").getAttribute("aria-pressed")).toBe("true");
    } finally {
      act(() => root.unmount());
      vi.unstubAllGlobals();
    }
  },
);
