// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { createStack, type Unit } from "../core/units";
import { valley } from "../core/valley";
import { Expedition } from "./Expedition";

test("a full stack shows individual health and opens only the right-clicked formation", () => {
  const start = valley().stack;
  const troops = Array.from({ length: 8 }, (_, index): Unit => ({
    id: "guard-" + index,
    name: "Guard " + (index + 1),
    kind: "troops",
    figures: 6,
    hpPerFigure: 2,
    attackPerFigure: 3,
    hp: index === 7 ? 3 : 6,
    capabilities: [],
  }));
  const stack = createStack({ ...start, units: [...start.units, ...troops] });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // Native modality and focus restoration are covered by the browser test.
  const prototype = HTMLDialogElement.prototype;
  const original = Object.getOwnPropertyDescriptor(prototype, "showModal");
  Object.defineProperty(prototype, "showModal", {
    configurable: true,
    value: vi.fn(),
  });
  try {
    act(() => root.render(<Expedition stack={stack} busy={false} specialize={vi.fn()} />));
    const icons = host.querySelectorAll(".unit-slot");
    expect(icons).toHaveLength(9);
    expect(host.querySelector(".empty-slot")).toBeNull();
    function healthBar(slot: number) {
      return icons[slot].querySelector<HTMLElement>(".health-track span")!;
    }
    expect(healthBar(0).style.width).toBe("100%");
    expect(healthBar(0).className).toBe("healthy");
    expect(healthBar(1).style.width).toBe("50%");
    expect(healthBar(1).className).toBe("wounded");
    expect(healthBar(8).style.width).toBe("25%");
    expect(healthBar(8).className).toBe("critical");
    expect(icons[8].querySelector(".figure-count")?.textContent).toBe("2");
    const rightClick = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      icons[8].dispatchEvent(rightClick);
    });
    expect(rightClick.defaultPrevented).toBe(true);
    expect(host.querySelector("dialog h3")?.textContent).toBe("Guard 8");
    expect(
      [...host.querySelectorAll("dialog dd")].map((stat) => stat.textContent),
    ).toEqual(["2 / 6", "3 / 12", "6"]);
  } finally {
    act(() => root.unmount());
    host.remove();
    if (original) Object.defineProperty(prototype, "showModal", original);
    else Reflect.deleteProperty(prototype, "showModal");
    vi.unstubAllGlobals();
  }
});
