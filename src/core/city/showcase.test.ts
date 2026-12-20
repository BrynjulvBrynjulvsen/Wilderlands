import { expect, test } from "vitest";
import { resolve } from "../movement";
import { snapshot, valley, tile } from "../valley";
import { districtKinds, farmMarket, previewDistrict } from "./placement";
import { cityShowcase } from "./showcase";

test("developed Highkeep uses visible meadow without displacing sites or the expedition", () => {
  const game = cityShowcase();
  const view = snapshot(game);
  const reserved = new Set([
    view.fortress,
    view.stack.at,
    ...game.sites.map((site) => site.at),
  ]);
  for (const { at } of view.city.districts) {
    expect(view.terrain[at], String(at)).toBe("Meadow");
    expect(view.visible.has(at)).toBe(true);
    expect(reserved.has(at)).toBe(false);
    reserved.add(at);
  }
  expect(new Set(view.city.districts.map((district) => district.kind))).toEqual(
    new Set(
      districtKinds.filter((kind) => kind !== "forestry" && kind !== "canopy"),
    ),
  );
  for (const road of view.roads) expect(view.terrain[road]).toBe("Meadow");
});

const neighborhoods = districtKinds.filter(
  (kind) =>
    kind !== "terraces" &&
    kind !== "tenements" &&
    kind !== "market" &&
    kind !== "farm" &&
    kind !== "forestry" &&
    kind !== "canopy",
);
test.each(neighborhoods)(
  "%s preserves farm income until a well serves both neighbors",
  (kind) => {
    const game = valley();
    const view = snapshot(game);
    expect(previewDistrict(view, tile(0, 0), kind).blocked).toMatch(/Scout/);
    expect(previewDistrict(view, farmMarket, kind).foodGain).toBe(0);
    const placed = resolve(game, {
      type: "buildDistrict",
      kind,
      at: farmMarket,
    });
    expect(placed.facts).toEqual([
      { type: "districtBuilt", kind, at: farmMarket },
    ]);
    const well = {
      type: "construct",
      at: farmMarket,
      building: "well",
    } as const;
    expect(resolve(placed.state, well).error).toMatch(/Already built/);
    const next = resolve(placed.state, { type: "end" }).state;
    expect(next.city.food).toBe(2);
    const watered = resolve(next, well).state;
    const following = resolve(watered, { type: "end" }).state;
    expect(following.city.food).toBe(6);
    const stocked = resolve(following, {
      ...well,
      building: "warehouse",
    });
    expect(stocked.error).toMatch(/slot is full/);
    const upgraded = resolve(following, {
      type: "upgradeDistrict",
      at: farmMarket,
    });
    expect(upgraded.error).toBeUndefined();
    const nextTurn = resolve(upgraded.state, { type: "end" }).state;
    const warehouse = resolve(nextTurn, { ...well, building: "warehouse" });
    expect(warehouse.error).toBeUndefined();
    expect(resolve(warehouse.state, { type: "end" }).state.city.food).toBe(16);
  },
);
