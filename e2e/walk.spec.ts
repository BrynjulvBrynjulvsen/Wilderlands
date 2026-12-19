import { test, expect } from "@playwright/test";
test("pick, preview and finish the same journey with and without playback", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const playback of ["animate", "skip"]) {
    await page.goto("/");
    const end = page.getByText("End Turn");
    await expect(end).toBeEnabled();
    const mouse = page.mouse;
    const center = { x: 500, y: 422 };
    const hero = { x: center.x - 72, y: center.y + 60 };
    const zoomedTileSize = 60;
    const ridge = { x: hero.x + 5 * zoomedTileSize, y: hero.y };
    await mouse.move(center.x, center.y);
    await mouse.down();
    await mouse.move(hero.x, hero.y, { steps: 5 });
    await mouse.up();
    await mouse.wheel(0, -100);
    await expect(page.locator(".camera")).toContainText("125%");
    await mouse.click(hero.x + zoomedTileSize, hero.y);
    await expect(page.locator("h2")).toContainText("Idle");
    await mouse.click(hero.x, hero.y);
    await expect(page.locator("h2")).toContainText("Selected");
    await mouse.move(ridge.x, ridge.y);
    await expect(page.locator("aside")).toContainText("19, 17");
    await expect(page.getByRole("status")).toHaveText("Arrival · Turn 2");
    if (playback === "animate")
      await page.screenshot({
        path: info.outputPath("route.png"),
        scale: "css",
      });
    await mouse.click(ridge.x, ridge.y, { button: "right" });
    if (playback === "skip") {
      await expect(end).toBeDisabled();
      await page.getByText("Skip walk").click();
    }
    await expect(page.locator("strong")).toHaveText("0 / 40");
    await expect(page.locator(".turn")).toHaveText("Turn 1");
    if (playback === "skip") await end.click();
    else await page.keyboard.press("Enter");
    await expect(page.locator(".turn")).toHaveText("Turn 2");
    await expect(page.locator("strong")).toHaveText("40 / 40");
    await page.getByText("Continue to 19, 17").click();
    await expect(page.locator("strong")).toHaveText("20 / 40");
    await expect(page.locator(".info")).toContainText("Position 19, 17");
    await expect(page.locator(".turn")).toHaveText("Turn 2");
  }
  expect(errors).toEqual([]);
});

test("Enter respects keyboard focus and advances once per press", async ({
  page,
}) => {
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  await expect(end).toBeEnabled();
  await page.getByRole("button", { name: "Zoom in" }).press("Enter");
  await expect(page.locator(".camera")).toContainText("125%");
  await expect(page.locator(".turn")).toHaveText("Turn 1");
  await end.focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.locator(".turn")).toHaveText("Turn 2");
});
