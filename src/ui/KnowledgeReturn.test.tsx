import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { reveal, snapshot, tile, valley, type View } from "../core/valley";
import { Journal } from "./Journal";

function journal(view: View) {
  return renderToStaticMarkup(<Journal view={view} close={() => {}} />);
}

test("the journal shows only known sites, and separates sightings from possessions", () => {
  const game = valley();
  expect(journal(snapshot(game))).toContain("No finds yet");
  expect(journal(snapshot(game))).not.toContain("Vesper");
  const nearby = reveal({
    ...game,
    stack: { ...game.stack, at: tile(23, 10) },
  }).state;
  const sighting = journal(snapshot(nearby));
  expect(sighting).toContain("Vesper Observatory");
  expect(sighting).not.toMatch(/copy|star seals|Silver Torc/);
  const view = snapshot(
    reveal({ ...nearby, stack: { ...nearby.stack, at: tile(24, 10) } }).state,
  );
  const home = { ...view, stack: { ...view.stack, at: view.fortress } };
  expect(journal(view)).toContain("Bring the copy to Highkeep");
  expect(journal(view)).toContain("Carried by Vaelith");
  expect(journal(home)).toContain("Copy at Highkeep");
  expect(
    journal({
      ...home,
      trophies: [
        {
          name: "Silver Torc",
          siteId: "thornmaw",
          turn: 1,
          bearerId: null,
          stackId: home.stack.id,
        },
      ],
    }),
  ).toContain("Carried by the expedition");
});
