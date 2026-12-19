// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { tile } from "../core/valley";
import { mount } from "../render/map";
import { App } from "./App";

vi.mock("../render/map", () => ({ mount: vi.fn() }));

test("inspection and recentering preserve the order until Vaelith investigates", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const renderer: Awaited<ReturnType<typeof mount>> = {
    update: vi.fn(),
    center: vi.fn(),
    previewLocation: vi.fn(),
    zoom: vi.fn(),
    play: (_walk, finish) => finish(),
    skip: vi.fn(),
    destroy: vi.fn(),
  };
  vi.mocked(mount).mockResolvedValue(renderer);
  function button(label: string) {
    const match = [...host.querySelectorAll("button")].find((button) =>
      button.textContent?.includes(label),
    );
    if (!match) throw Error("Missing button " + label);
    return match;
  }
  try {
    await act(async () => root.render(<App />));
    const input = vi.mocked(mount).mock.calls[0][2];
    const mine = tile(21, 16);
    expect(host.textContent).not.toContain("Ironfall");
    act(() => input.move(mine));
    expect(button("Ironfall Mine").textContent).toContain("Sighted");
    expect(host.textContent).not.toContain("iron veins");
    act(() => button("Thornmaw Lair").click());
    expect(renderer.center).toHaveBeenCalledWith(tile(19, 20));
    expect(host.querySelector(".report")?.textContent).toContain("Occupied");
    expect(button("Continue to 22, 17").disabled).toBe(true);
    act(() => input.hover(null));
    expect(host.querySelector(".info h3")?.textContent).toBe("Thornmaw Lair");
    for (let turn = 2; turn <= 3; turn++) {
      act(() => button("End Turn").click());
      act(() => button("Continue to 22, 17").click());
    }
    expect(button("Ironfall Mine").textContent).toContain("Visited");
    expect(host.querySelector(".report")?.textContent).toContain("iron veins");
    act(() => input.select(tile(24, 10)));
    expect(host.querySelector(".report")?.textContent).toContain("Sealed");
    expect(host.textContent).not.toContain("star seals");
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

test("the market trial cannot interrupt a walk or replace a pending order", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const previousUrl = location.href;
  history.replaceState(null, "", "/?city=1");
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const restore = vi.fn();
  let finishWalk: (() => void) | undefined;
  const renderer: Awaited<ReturnType<typeof mount>> = {
    update: vi.fn(),
    center: vi.fn(),
    zoom: vi.fn(),
    previewLocation: vi.fn(() => restore),
    play: (_, finish) => {
      finishWalk = finish;
    },
    skip: () => finishWalk?.(),
    destroy: vi.fn(),
  };
  vi.mocked(mount).mockResolvedValue(renderer);
  function button(label: string) {
    const match = [...host.querySelectorAll("button")].find((control) =>
      control.textContent?.includes(label),
    );
    if (!match) throw Error("Missing button " + label);
    return match;
  }
  try {
    await act(async () => root.render(<App />));
    const input = vi.mocked(mount).mock.calls.at(-1)![2];
    act(() => input.move(tile(21, 16)));
    expect(button("Districts").disabled).toBe(true);
    act(() => button("Skip walk").click());
    act(() => button("Districts").click());
    expect(renderer.previewLocation).toHaveBeenCalledWith(tile(10, 16));
    expect(button("Supply ·").disabled).toBe(true);
    expect(button("Power ·").disabled).toBe(true);
    act(() => input.move(tile(10, 16)));
    act(() => button("Cancel").click());
    expect(restore).toHaveBeenCalledOnce();
    expect(button("Continue to 22, 17").closest("[hidden]")).toBeNull();
    expect(host.querySelector(".turn")?.textContent).toBe("Turn 1");
  } finally {
    act(() => root.unmount());
    host.remove();
    history.replaceState(null, "", previousUrl);
    vi.unstubAllGlobals();
  }
});
