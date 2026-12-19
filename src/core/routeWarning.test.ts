import { expect, test } from "vitest";
import { previewRoute, resolve } from "./movement";
import { reveal, snapshot, tile, valley } from "./valley";

const approach = tile(18, 20);
const pass = tile(19, 20);
const beyond = tile(20, 20);

function scoutPass({ origin, lair }: { origin: number; lair: number }) {
  const game = valley();
  const sites = game.sites.map((site) =>
    site.kind === "lair" ? { ...site, at: lair } : site,
  );
  return reveal({ ...game, sites, stack: { ...game.stack, at: origin } }).state;
}

test("a den beside the trail leaves travel unchanged while one on the pass warns in either direction", () => {
  for (const origin of [approach, beyond]) {
    const target = origin === approach ? beyond : approach;
    const optional = scoutPass({ origin, lair: tile(19, 21) });
    const guarded = scoutPass({ origin, lair: pass });
    const safeRoute = previewRoute(snapshot(optional), target)!;
    const crossing = previewRoute(snapshot(guarded), target)!;
    expect(safeRoute.warning).toBeNull();
    expect(crossing.steps).toEqual(safeRoute.steps);
    expect(crossing.warning).toMatchObject({
      report: { at: pass },
      approach: origin,
      entryTurn: 1,
      estimated: false,
    });
    const order = {
      type: "move",
      stackId: guarded.stack.id,
      to: target,
    } as const;
    expect(resolve(optional, order).state.stack.at).toBe(target);
    const stopped = resolve(guarded, order).state;
    expect(stopped.stack.at).toBe(origin);
    expect(stopped.encounter?.at).toBe(pass);
  }
});

test("the first reported danger follows travel order and the entry turn uses remaining movement", () => {
  const game = scoutPass({ origin: approach, lair: pass });
  const view = snapshot(game);
  const den = view.reports.find((site) => site.at === pass)!;
  const farther = { ...den, id: "second", at: beyond };
  const route = previewRoute(
    { ...view, reports: [farther, den], stack: { ...view.stack, points: 0 } },
    beyond,
  );
  expect(route?.warning).toMatchObject({ report: den, approach, entryTurn: 2 });
});

test("unknown terrain beyond the lair affects only the onward estimate", () => {
  const view = snapshot(scoutPass({ origin: approach, lair: pass }));
  const terrain = [...view.terrain];
  terrain[beyond] = null;
  const route = previewRoute({ ...view, terrain }, beyond);
  expect(route?.estimated).toBe(true);
  expect(route?.warning?.estimated).toBe(false);
});
