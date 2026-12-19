import { test, expect } from "@playwright/test";
test("pick, preview and finish the same journey with and without playback", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const playback of ["animate", "skip"]) {
    if (playback === "skip") {
      // Keep the walk active while Playwright checks the button on slow renderers.
      const start = new Date("2026-01-01T12:00:00Z");
      await page.clock.install({ time: start });
      await page.clock.pauseAt(new Date(start.getTime() + 1000));
    }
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
      await page.clock.resume();
    }
    await expect(page.locator(".points")).toHaveText("0 / 40");
    await expect(page.locator(".turn")).toHaveText("Turn 1");
    if (playback === "skip") await end.click();
    else await page.keyboard.press("Enter");
    await expect(page.locator(".turn")).toHaveText("Turn 2");
    await expect(page.locator(".points")).toHaveText("40 / 40");
    await page.getByText("Continue to 19, 17").click();
    await expect(page.locator(".points")).toHaveText("20 / 40");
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

test("find a landmark, inspect another and resume the original order", async ({
  page,
}) => {
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  await expect(end).toBeEnabled();
  await expect(page.locator(".discoveries")).toHaveCount(0);
  const hero = { x: 500, y: 422 };
  await page.mouse.click(hero.x + 8 * 48, hero.y, { button: "right" });
  const mine = page.getByRole("button", { name: /Ironfall Mine/ });
  await expect(mine).toContainText("Sighted");
  await page.getByRole("button", { name: /Thornmaw Lair/ }).click();
  await expect(page.locator(".report")).toContainText("Occupied");
  await expect(page.locator(".report")).not.toContainText("Wolf tracks");
  for (let turn = 2; turn <= 3; turn++) {
    await end.click();
    await page.getByRole("button", { name: "Continue to 22, 17" }).click();
  }
  await expect(mine).toContainText("Visited");
  await expect(page.locator(".report")).toContainText("iron veins");
});

for (const mode of ["study", "forest", "painted"]) {
  test(`the ${mode} atlas loads and keeps ordinary discovery rules`, async ({
    page,
  }, info) => {
    const atlas = page.waitForResponse(
      (response) =>
        response.url().includes("northvale") && response.url().endsWith(".png"),
    );
    await page.goto(mode === "painted" ? "/" : "/?art=" + mode);
    const response = await atlas;
    expect(response.ok()).toBe(true);
    expect(response.url().includes("northvale-painted")).toBe(
      mode === "painted",
    );
    await expect(page.getByRole("button", { name: "End Turn" })).toBeEnabled();
    await expect(page.locator(".discoveries")).toHaveCount(0);
    await page.mouse.click(548, 422, { button: "right" });
    await expect(
      page.getByRole("button", { name: /Ironfall Mine/ }),
    ).toBeVisible();
    await page
      .locator("#map canvas")
      .screenshot({ path: info.outputPath("illustrated.png") });
  });
}
