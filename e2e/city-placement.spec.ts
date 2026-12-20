import { hexOffset, mapCenter } from "./hex-camera";
import { expect, test } from "@playwright/test";

test("compare market sites without changing a planned journey", async ({
  page,
}, info) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  await expect(districts).toBeEnabled();
  const center = mapCenter;
  await page.mouse.click(...hexOffset({ east: 5 }), { button: "right" });
  const journey = page.getByText("Continue to 19, 17");
  await expect(journey).toBeVisible();
  await districts.click();
  const panel = page.getByRole("complementary", { name: "District preview" });
  await expect(panel.getByRole("heading", { name: "Market" })).toBeFocused();
  await expect(page.getByText("End Turn")).toBeDisabled();
  const farm = panel.getByRole("button", { name: "Farmland" });
  const bank = panel.getByRole("button", { name: "Riverbank" });
  for (const zoom of [1, 2]) {
    if (zoom === 2) {
      const zoomIn = page.getByRole("button", { name: "Zoom in" });
      for (let step = 0; step < 4; step++) await zoomIn.click();
      await expect(page.locator(".camera")).toContainText("200%");
    }
    await farm.click();
    await expect(panel).toContainText("2 known farms benefit");
    await page.screenshot({
      path: info.outputPath(`farmland-${zoom}x.png`),
      scale: "css",
    });
    await bank.press("Enter");
    await expect(panel).toContainText("possible dock");
    await expect(panel).toContainText("0 known farms benefit");
    await page.screenshot({
      path: info.outputPath(`wooded-bank-${zoom}x.png`),
      scale: "css",
    });
    await page.mouse.click(...hexOffset({ south: -2, zoom }));
    await expect(panel).toContainText("Forest terrain");
  }
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 96, center.y, { steps: 5 });
  await page.mouse.up();
  await expect(panel).toContainText("Forest terrain");
  await page.mouse.click(center.x + 96, center.y);
  await expect(panel).toContainText("Highkeep stands here");
  await farm.click();
  await expect(panel).toContainText("2 known farms benefit");
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.keyboard.press("Escape");
  await page.mouse.move(center.x + 96, center.y);
  await page.mouse.up();
  await expect(districts).toBeFocused();
  await expect(page.locator(".camera")).toContainText("100%");
  await page.mouse.move(center.x, center.y);
  await expect(page.locator(".info")).toContainText("14, 17");
  await expect(journey).toBeVisible();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: /Cancel/ }).focus();
  await page.keyboard.down("Enter");
  await expect(districts).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(panel).toHaveCount(0);
  await expect(districts).toBeFocused();
  await expect(journey).toBeVisible();
  await expect(page.locator(".turn")).toHaveText("Turn 1");
});

test("keep wagon access and collect the market bonus", async ({ page }) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  await districts.click();
  await expect(panel).toContainText("0 food · +2/turn");
  await page.mouse.click(...hexOffset({ east: 1 }));
  await expect(panel).toContainText(
    "Keeps all building slots and the ore transport discount.",
  );
  const build = panel.getByRole("button", { name: "Build market" });
  await expect(build).toBeEnabled();
  await panel.getByRole("button", { name: "Farmland" }).click();
  await build.click();
  await expect(districts).toBeFocused();
  await districts.click();
  await expect(panel).toContainText("0 food · +4/turn");
  await panel.getByRole("button", { name: "Riverbank" }).click();
  await expect(panel).toContainText("Already built");
  await expect(build).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByText("End Turn").click();
  await districts.click();
  await expect(panel).toContainText("4 food · +4/turn");
  await panel.getByRole("button", { name: "Farm", exact: true }).click();
  await page.mouse.click(...hexOffset({ east: 3, south: -1 }));
  await expect(panel).toContainText("+2 food per turn");
  await panel.getByRole("button", { name: "Build farm" }).click();
  await districts.click();
  await expect(panel).toContainText("4 food · +6/turn");
});

test("two market slots share the construction turn and preview without committing", async ({
  page,
}, info) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  const button = (name: string) =>
    panel.getByRole("button", { name, exact: true });
  const end = page.getByRole("button", { name: "End Turn" });
  await districts.click();
  await button("Build market").click();
  await districts.click();
  await button("Market hall").click();
  await expect(button("Build Market hall")).toBeDisabled();
  await page.keyboard.press("Escape");
  await end.click();
  await districts.click();
  await button("Market hall").click();
  await expect(panel).toContainText("+2 food per turn");
  await expect(panel.getByText("Empty slot")).toHaveCount(1);
  await page.screenshot({
    path: info.outputPath("building-preview.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  await districts.click();
  await expect(panel.getByText("Empty slot")).toHaveCount(1);
  await button("Market hall").click();
  await button("Build Market hall").click();
  await expect(districts).toBeFocused();
  await end.click();
  await districts.click();
  await expect(panel).toContainText("10 food · +6/turn");
  await button("Preview upgrade to Medium").click();
  await page.screenshot({ path: info.outputPath("upgrade.png"), scale: "css" });
  await expect(panel).toContainText("2 building slots");
  await button("Upgrade to Medium").click();
  await districts.click();
  await button("Warehouse").click();
  await expect(button("Build Warehouse")).toBeDisabled();
  await page.keyboard.press("Escape");
  await end.click();
  await districts.click();
  await button("Warehouse").click();
  await expect(panel).toContainText("+2 food per turn");
  await button("Build Warehouse").click();
  await districts.click();
  await expect(panel).toContainText("Both building slots are full");
  await expect(panel).toContainText("16 food · +8/turn");
  await expect(button("Well")).toHaveCount(0);
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await expect(button("Windmill")).toBeVisible();
  await expect(panel.getByText("Empty slot")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await end.click();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await button("Granary").click();
  await button("Build Granary").click();
  await districts.click();
  await expect(panel).toContainText("24 food · +10/turn");
});

test("roadside districts retain their slot and a road can extend through a standing farm", async ({
  page,
}, info) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  const button = (name: string) =>
    panel.getByRole("button", { name, exact: true });
  const end = page.getByRole("button", { name: "End Turn" });
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1 }));
  await expect(panel).toContainText("Wagon road");
  await button("Build market").click();
  await end.click();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1 }));
  await expect(panel.getByText("Empty slot")).toHaveCount(1);
  await button("Warehouse").click();
  await expect(panel).toContainText("+2 food per turn");
  await button("Build Warehouse").click();
  await districts.click();
  await button("Road").click();
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await expect(button("Build road")).toBeDisabled();
  await page.keyboard.press("Escape");
  await end.click();
  await districts.click();
  await button("Road").click();
  // The riverbank now shares a hex edge with Highkeep. Try the disconnected stand north of it.
  await page.mouse.click(...hexOffset({ east: -1, south: -2 }));
  await expect(button("Build road")).toBeDisabled();
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await expect(button("Build road")).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(districts).toBeFocused();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await expect(panel).not.toContainText("Wagon road");
  await button("Road").click();
  await button("Build road").click();
  await end.click();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await expect(panel).toContainText("Wagon road");
  await expect(panel.getByText("Empty slot")).toHaveCount(1);
  await button("Windmill").click();
  await button("Build Windmill").click();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1, south: -1 }));
  await expect(panel.getByText("Empty slot")).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("roadside.png"),
    scale: "css",
  });
});

test("compare housing densities, settle beside a road and tour developed Highkeep", async ({
  page,
}, info) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  const choose = (name: string) =>
    panel.getByRole("button", { name, exact: true }).click();
  await districts.click();
  await choose("Housing");
  await expect(panel.getByRole("heading")).toHaveText("Cottages");
  await expect(panel).toContainText("Low density · 1 building slot");
  for (const kind of ["Shops", "Smithies", "Industry"]) {
    await choose(kind);
    await expect(panel.getByRole("heading")).toHaveText(kind);
    await expect(panel).toContainText("+0 food per turn");
  }
  await choose("Housing");
  await page.mouse.click(...hexOffset({ east: 1 }));
  await expect(panel).toContainText("Wagon road");
  await choose("Build cottages");
  const end = page.getByRole("button", { name: "End Turn" });
  for (const target of ["Terraces", "Tenements"]) {
    await end.click();
    await districts.click();
    await page.mouse.click(...hexOffset({ east: 1 }));
    await choose("Preview upgrade to " + target);
    await page.keyboard.press("Escape");
    await districts.click();
    await page.mouse.click(...hexOffset({ east: 1 }));
    await choose("Preview upgrade to " + target);
    await choose("Upgrade to " + target);
  }
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1 }));
  await expect(panel.getByRole("heading")).toHaveText("Tenements");
  await expect(panel.getByText("Empty slot")).toHaveCount(3);
  await expect(panel.getByText(/Preview upgrade/)).toHaveCount(0);
  await page.goto("/?city=developed");
  await expect(districts).toBeEnabled();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1 }));
  await expect(panel.getByRole("heading")).toHaveText("Shops");
  await page.screenshot({
    path: info.outputPath("city-tour.png"),
    scale: "css",
  });
  await choose("Road");
  await page.mouse.click(...hexOffset({ east: 1, south: 1 }));
  await page.keyboard.press("Escape");
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1, south: 1 }));
  await expect(panel).not.toContainText("Wagon road");
  await expect(panel.locator(".occupied")).toHaveText("Well");
  await choose("Road");
  await choose("Build road");
  await districts.click();
  await page.mouse.click(...hexOffset({ east: 1, south: 1 }));
  await expect(panel.getByRole("heading")).toHaveText("Tenements");
  await expect(panel).toContainText("Wagon road");
  await expect(panel.locator(".occupied")).toHaveText("Well");
});

test("preview, cancel and complete a forest farm with one order", async ({
  page,
}, info) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  const click = (name: string) =>
    panel.getByRole("button", { name, exact: true }).click();
  const inspect = async () => {
    await districts.click();
    await page.mouse.click(...hexOffset({ south: -2 }));
  };
  await inspect();
  await click("Farm");
  await expect(panel).toContainText("Nature 2 → Life 1");
  await expect(panel).toContainText("Ready turn 2");
  await page.screenshot({
    path: info.outputPath("woodland-plan.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  await inspect();
  await expect(panel).toContainText("0 timber");
  await click("Farm");
  await click("Clear & build farm");
  await inspect();
  await expect(panel).toContainText("6 timber");
  await expect(panel).toContainText("under construction");
  await page.keyboard.press("Escape");
  // Walk onto prepared land before completion. A rejected tower must not
  // leave an invisible ward order that swallows End Turn.
  await page.mouse.click(...hexOffset({ east: -3, south: -2 }), {
    button: "right",
  });
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "A district occupies this tile.",
  );
  await page.getByRole("button", { name: "End Turn" }).click();
  await inspect();
  await expect(panel.getByRole("heading")).toHaveText("Farm");
  await expect(panel).toContainText("2 food · +3/turn");
});

test("harvest a managed forest and compare canopy housing", async ({
  page,
}, info) => {
  await page.goto("/?tradition=canopy");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  const choose = (name: string) =>
    panel.getByRole("button", { name, exact: true }).click();
  const end = page.getByRole("button", { name: "End Turn" });
  await districts.click();
  await page.mouse.click(...hexOffset({ south: -2 }));
  await choose("Forestry");
  await choose("Build forestry");
  await end.click();
  await districts.click();
  await page.mouse.click(...hexOffset({ south: -2 }));
  await expect(panel).toContainText("2 timber");
  await choose("Lumber mill");
  await expect(panel).toContainText("4 timber at end of turn 4");
  await choose("Build Lumber mill");
  await end.click();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: -1, south: -2 }));
  await choose("Canopy");
  await choose("Build canopy");
  await end.click();
  await end.click();
  await districts.click();
  await page.mouse.click(...hexOffset({ east: -1, south: -2 }));
  await expect(panel.getByRole("heading")).toHaveText("Canopy");
  await expect(panel).toContainText("6 timber");
  await page.screenshot({ path: info.outputPath("canopy.png"), scale: "css" });
});
