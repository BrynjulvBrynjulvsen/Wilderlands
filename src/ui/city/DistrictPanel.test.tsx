// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import {
  starterCity,
  farmMarket,
  previewDistrict,
} from "../../core/city/placement";
import { snapshot, valley } from "../../core/valley";
import { DistrictPanel } from "./DistrictPanel";

test("focus the heading only on entry and preserve the selected control during comparison", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const view = { ...snapshot(valley()), city: starterCity() };
  const close = vi.fn();
  function choose(at: number) {
    root.render(
      <DistrictPanel
        placementKind="market"
        selectImprovement={vi.fn()}
        view={view}
        kind={vi.fn()}
        build={vi.fn()}
        plan={previewDistrict(view, at)}
        choose={choose}
        close={close}
      />,
    );
  }
  try {
    await act(async () => choose(farmMarket));
    expect(document.activeElement).toBe(host.querySelector("h2"));
    expect(host.textContent).toContain("2 known farms benefit");
    const bank = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent === "Riverbank",
    )!;
    bank.focus();
    act(() => bank.click());
    expect(document.activeElement).toBe(bank);
    expect(bank.getAttribute("aria-pressed")).toBe("true");
    expect(host.textContent).toContain("possible dock");
    expect(host.textContent).not.toContain("Less spoilage");
    expect(close).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
