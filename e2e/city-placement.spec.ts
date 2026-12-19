import { expect, test } from "@playwright/test";

test("compare market sites without changing a planned journey", async ({
  page,
}, info) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  await expect(districts).toBeEnabled();
  const center = { x: 500, y: 422 };
  await page.mouse.click(center.x + 5 * 48, center.y, { button: "right" });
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
    await page.mouse.click(center.x, center.y - 2 * 48 * zoom);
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

test("keep the road clear and collect the market bonus", async ({ page }) => {
  await page.goto("/");
  const districts = page.getByRole("button", { name: "Districts" });
  const panel = page.getByRole("complementary", { name: "District preview" });
  await districts.click();
  await expect(panel).toContainText("0 food · +2/turn");
  await page.mouse.click(500 + 48, 422);
  await expect(panel).toContainText(
    "Roads help ore shipments. Building here would block wagons.",
  );
  const build = panel.getByRole("button", { name: "Build market" });
  await expect(build).toBeDisabled();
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
  await page.mouse.click(500 + 3 * 48, 422 - 48);
  await expect(panel).toContainText("+2 food per turn");
  await panel.getByRole("button", { name: "Build farm" }).click();
  await districts.click();
  await expect(panel).toContainText("4 food · +6/turn");
});
