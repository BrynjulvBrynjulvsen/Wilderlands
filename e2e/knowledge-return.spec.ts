import { hexOffset } from "./hex-camera";
import { expect, test } from "@playwright/test";

test("the inscription travels with the expedition during the Vesper round trip", async ({
  page,
}, info) => {
  await page.clock.install();
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  const observatory = page.getByRole("button", { name: /Vesper Observatory/ });
  const openJournal = page.getByRole("button", { name: /^Journal/ });
  const journal = page.getByRole("dialog", { name: "Journal" });
  const report = page.locator(".report");
  async function checkInventory(prompt: string) {
    await openJournal.click();
    await expect(journal).toContainText("Inscription copy");
    await expect(journal).toContainText("Vesper Observatory · Turn 5");
    await expect(journal).toContainText("Carried by Vaelith");
    await expect(journal).toContainText(prompt);
    await journal.getByRole("button", { name: /Close/ }).focus();
    await page.keyboard.down("Enter");
    await expect(openJournal).toBeFocused();
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(journal).toHaveCount(0);
  }
  await expect(end).toBeEnabled();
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
  await page.mouse.click(...hexOffset({ east: 11, south: -6, zoom: 0.5 }), {
    button: "right",
  });
  await resume("25, 11");
  await resume("25, 11");
  await expect(observatory).toContainText("Sighted");
  await openJournal.click();
  await expect(journal).toContainText("Vesper Observatory");
  await expect(journal).not.toContainText("Inscription copy");
  await page.keyboard.press("Escape");
  await resume("25, 11");
  await end.click();
  // Hold the final approach so even a slow renderer can inspect pre-skip state.
  const time = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(time + 1000));
  await page.getByRole("button", { name: "Continue to 25, 11" }).click();
  await expect(openJournal).toBeDisabled();
  await page.getByRole("button", { name: "Skip walk" }).click();
  await page.clock.resume();
  await expect(observatory).toContainText("Visited");
  await expect(page.locator(".expedition-heading")).toContainText(
    "Copy acquired",
  );
  await expect(report).not.toContainText("copy");
  await checkInventory("Bring the copy to Highkeep");
  await page.getByRole("button", { name: /Inspect Vaelith/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Inscription copy");
  await page.keyboard.press("Escape");
  await expect(page.locator(".report")).toContainText("star seals");
  await page.screenshot({ path: info.outputPath("vesper.png"), scale: "css" });

  await page.mouse.click(...hexOffset({ east: -3, zoom: 0.5 }), {
    button: "right",
  });
  for (let leg = 0; leg < 5; leg++) await resume("11, 17");
  await expect(page.locator(".turn")).toHaveText("Turn 10");
  await observatory.click();
  await expect(report).not.toContainText("Copy at Highkeep");
  await checkInventory("Copy at Highkeep");
  await expect(page.locator(".report")).toContainText("Last seen");
  await end.click();
  await expect(report).not.toContainText("Copy at Highkeep");
  await checkInventory("Copy at Highkeep");
  await page.getByRole("button", { name: "Center expedition" }).click();
  await page.mouse.click(...hexOffset({ east: 1, zoom: 0.5 }), {
    button: "right",
  });
  await observatory.click();
  await checkInventory("Bring the copy to Highkeep");
});
