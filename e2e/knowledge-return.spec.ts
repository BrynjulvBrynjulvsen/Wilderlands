import { expect, test } from "@playwright/test";

test("the inscription travels with the expedition during the Vesper round trip", async ({
  page,
}, info) => {
  await page.clock.install();
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  const observatory = page.getByRole("button", { name: /Vesper Observatory/ });
  const prompt = page.locator(".knowledge-return");
  await expect(end).toBeEnabled();
  await expect(page.getByRole("button", { name: "Districts" })).toHaveCount(0);
  await expect(observatory).toHaveCount(0);

  async function resume(destination: string) {
    await end.click();
    await page
      .getByRole("button", { name: "Continue to " + destination })
      .click();
    await expect(end).toBeEnabled();
  }

  // Keep the whole journey in frame, with the initial expedition at (500, 422).
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  await zoomOut.click();
  await zoomOut.click();
  await expect(page.locator(".camera")).toContainText("50%");
  await page.mouse.click(764, 278, { button: "right" });
  await resume("25, 11");
  await resume("25, 11");
  await expect(observatory).toContainText("Sighted");
  await expect(prompt).toHaveCount(0);
  await resume("25, 11");
  await end.click();
  // Hold the final approach so even a slow renderer can inspect pre-skip state.
  const time = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(time + 1000));
  await page.getByRole("button", { name: "Continue to 25, 11" }).click();
  await expect(prompt).toHaveCount(0);
  await page.getByRole("button", { name: "Skip walk" }).click();
  await page.clock.resume();
  await expect(observatory).toContainText("Visited");
  await expect(prompt).toHaveText("Bring the copy to Highkeep");
  await expect(page.locator(".report")).toContainText("star seals");
  await page.screenshot({ path: info.outputPath("vesper.png"), scale: "css" });

  await page.mouse.click(428, 422, { button: "right" });
  for (let leg = 0; leg < 5; leg++) await resume("11, 17");
  await expect(page.locator(".turn")).toHaveText("Turn 10");
  await observatory.click();
  await expect(prompt).toHaveText("Copy at Highkeep");
  await expect(page.locator(".report")).toContainText("Last seen");
  await end.click();
  await expect(prompt).toHaveText("Copy at Highkeep");
  await page.getByRole("button", { name: "Center expedition" }).click();
  await page.mouse.click(524, 422, { button: "right" });
  await observatory.click();
  await expect(prompt).toHaveText("Bring the copy to Highkeep");
});
