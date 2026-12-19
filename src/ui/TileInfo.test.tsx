// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { snapshot, tile, valley } from "../core/valley";
import { previewRoute } from "../core/movement";
import { TileInfo } from "./TileInfo";

const view = snapshot(valley());
function inspect(target: number) {
  const scene = {
    view,
    selected: true,
    hover: target,
    route: previewRoute(view, target),
  };
  const panel = document.createElement("div");
  panel.innerHTML = renderToStaticMarkup(
    <TileInfo scene={scene} target={target} busy={false} error="" />,
  );
  return panel;
}

test("the ridge shows the displayed coordinates, entry cost and arrival turn", () => {
  const ridge = inspect(tile(18, 16));
  expect(ridge.querySelector("small")?.textContent).toBe("Inspect 19, 17");
  expect(ridge.textContent).toContain("20 MP to enter");
  expect(ridge.querySelector("p")?.textContent).toBe("Arrival · Turn 2");
});

test("uncharted tiles show estimates while visible peaks report blocked travel", () => {
  const uncharted = inspect(tile(21, 16));
  expect(uncharted.querySelector("h3")?.textContent).toBe("Uncharted");
  expect(uncharted.querySelector("p")?.textContent).toContain("Est. arrival");
  const peak = inspect(tile(18, 14));
  expect(peak.textContent).toContain("Impassable");
  expect(peak.querySelector("p")?.textContent).toBe("No available route");
});
