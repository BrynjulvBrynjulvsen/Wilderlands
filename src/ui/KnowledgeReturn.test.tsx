import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { reveal, snapshot, tile, valley } from "../core/valley";
import { KnowledgeReturn } from "./KnowledgeReturn";

test("only a visited observatory has a return line", () => {
  const game = valley();
  const view = snapshot(
    reveal({ ...game, stack: { ...game.stack, at: tile(24, 10) } }).state,
  );
  const vesper = view.reports.find((report) => report.id === "vesper")!;
  const mine = view.reports.find((report) => report.id === "ironfall")!;
  const home = { ...view, stack: { ...view.stack, at: view.fortress } };

  expect(
    renderToStaticMarkup(
      <KnowledgeReturn view={view} report={{ ...vesper, visit: undefined }} />,
    ),
  ).toBe("");
  expect(
    renderToStaticMarkup(
      <KnowledgeReturn view={view} report={{ ...mine, visit: vesper.visit }} />,
    ),
  ).toBe("");
  expect(
    renderToStaticMarkup(<KnowledgeReturn view={view} report={vesper} />),
  ).toContain("Bring the copy to Highkeep");
  expect(
    renderToStaticMarkup(<KnowledgeReturn view={home} report={vesper} />),
  ).toContain("Copy at Highkeep");
});
