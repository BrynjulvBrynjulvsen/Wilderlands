import { hexOffset, mapCenter } from "./hex-camera";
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
    const center = mapCenter;
    const hero = { x: center.x - 72, y: center.y + 60 };
    const ridge = hexOffset({ east: 5, zoom: 1.25, origin: hero });
    await mouse.move(center.x, center.y);
    await mouse.down();
    await mouse.move(hero.x, hero.y, { steps: 5 });
    await mouse.up();
    await mouse.wheel(0, -100);
    await expect(page.locator(".camera")).toContainText("125%");
    await mouse.click(...hexOffset({ east: 1, zoom: 1.25, origin: hero }));
    await expect(page.locator("aside > h2")).toContainText("Idle");
    await mouse.click(hero.x, hero.y);
    await expect(page.locator("aside > h2")).toContainText("Selected");
    await mouse.move(...ridge);
    await expect(page.locator("aside")).toContainText("19, 17");
    await expect(page.getByRole("status")).toHaveText("Arrival · Turn 2");
    if (playback === "animate")
      await page.screenshot({
        path: info.outputPath("route.png"),
        scale: "css",
      });
    await mouse.click(...ridge, { button: "right" });
    if (playback === "skip") {
      await expect(end).toBeDisabled();
      await expect(
        page.getByRole("button", { name: /Inspect Vaelith/ }),
      ).toBeDisabled();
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
}, info) => {
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  await expect(end).toBeEnabled();
  await expect(page.locator(".discoveries")).toHaveCount(0);
  await page.mouse.move(...hexOffset({ east: 6, south: 4 }));
  await expect(page.locator(".info")).toContainText("Uncharted");
  await expect(page.locator(".danger")).toHaveCount(0);
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  const mine = page.getByRole("button", { name: /Ironfall Mine/ });
  await expect(mine).toContainText("Sighted");
  await page.getByRole("button", { name: /Thornmaw Lair/ }).click();
  await expect(page.locator(".report")).toContainText("Occupied");
  await expect(page.locator(".report")).not.toContainText("Wolf tracks");
  await expect(page.locator(".danger")).toContainText("Guarded approach");
  await expect(page.getByRole("status")).toHaveText("Entry · Turn 3");
  await expect(page.locator(".danger")).toContainText("Approach from 19, 20");
  await expect(
    page.getByRole("button", { name: /Thornmaw Lair/ }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("danger.png"), scale: "css" });
  await mine.click();
  await expect(page.locator(".danger")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("Arrival · Turn 3");
  for (let turn = 2; turn <= 3; turn++) {
    await end.click();
    await page.getByRole("button", { name: "Continue to 22, 17" }).click();
  }
  await expect(mine).toContainText("Visited");
  await expect(page.locator(".report")).toContainText("iron veins");
});

test("a route beyond the lair shows conditional travel without replacing the current order", async ({
  page,
}) => {
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  await expect(end).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 8 }), {
    button: "right",
  });
  await page.getByRole("button", { name: /Thornmaw Lair/ }).click();
  await end.click();
  await page.mouse.click(...hexOffset({ east: -1 }), { button: "right" });
  await expect(page.locator(".points")).toHaveText("10 / 40");
  await page.mouse.move(...hexOffset({ east: 1 }));
  await expect(page.locator(".danger")).toContainText("Thornmaw Lair");
  await expect(page.locator(".danger")).toContainText("Entry · Turn 3");
  await expect(page.getByRole("status")).toHaveText(
    "Arrival if clear · Turn 3",
  );
  // The path to (26, 20) enters unknown ground only after crossing Thornmaw.
  await page.mouse.move(...hexOffset({ east: 6, south: -1 }));
  await expect(page.locator(".danger")).toContainText("Entry · Turn 3");
  await expect(page.getByRole("status")).toHaveText(
    "Est. arrival if clear · Turn 5",
  );
  await expect(
    page.getByRole("button", { name: "Continue to 19, 21" }),
  ).toBeVisible();
});

test("scrolling discoveries keeps the report and turn controls visible in short windows", async ({
  page,
}, info) => {
  await page.goto("/");
  const endTurn = page.getByRole("button", { name: "End Turn" });
  await expect(endTurn).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  const lair = page.getByRole("button", { name: /Thornmaw Lair/ });
  await lair.click();
  for (const height of [720, 600]) {
    await page.setViewportSize({ width: 1284, height });
    await lair.click();
    await expect(
      page.getByRole("heading", { name: "Thornmaw Lair" }),
    ).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("status")).toBeInViewport({ ratio: 1 });
    await expect(endTurn).toBeInViewport({ ratio: 1 });
    await expect(lair).toBeInViewport({ ratio: 1 });
    const listBottom = await page
      .locator(".discovery-list")
      .evaluate((list) => list.getBoundingClientRect().bottom);
    const footerTop = await page
      .locator("footer")
      .evaluate((footer) => footer.getBoundingClientRect().top);
    expect(listBottom).toBeLessThanOrEqual(footerTop);
    await page.screenshot({
      path: info.outputPath(`inspection-${height}.png`),
      scale: "css",
    });
  }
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
    await page.mouse.click(...hexOffset({ east: 1 }), { button: "right" });
    await expect(
      page.getByRole("button", { name: /Ironfall Mine/ }),
    ).toBeVisible();
    await page
      .locator("#map canvas")
      .screenshot({ path: info.outputPath("illustrated.png") });
  });
}

test("inspecting the expedition preserves travel orders and keeps Enter inside the dialog", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "End Turn" })).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  await expect(page.locator(".points")).toHaveText("0 / 40");
  const grid = page.getByRole("group", { name: "Expedition units" });
  await expect(grid.locator(".empty-slot")).toHaveCount(8);
  const icon = grid.getByRole("button", {
    name: "Inspect Vaelith · 16 / 16 HP",
  });
  await icon.click({ button: "right" });
  const roster = page.getByRole("dialog", { name: "Vaelith" });
  await expect(roster).toBeVisible();
  await expect(roster.getByRole("heading", { name: "Vaelith" })).toBeVisible();
  await expect(roster.locator("dd")).toHaveText(["1 / 1", "16 / 16", "6"]);
  await expect(roster.getByRole("button", { name: /Close/ })).toBeFocused();
  await page.screenshot({
    path: info.outputPath("expedition.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  await expect(icon).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(roster).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(roster).not.toBeVisible();
  await expect(page.locator(".turn")).toHaveText("Turn 1");
  await expect(
    page.getByRole("button", { name: "Continue to 22, 17" }),
  ).toBeDisabled();
});

test("Thornmaw waits for playback, offers a safe exit and grants the torc once", async ({
  page,
}, info) => {
  await page.goto("/");
  const endTurn = page.getByRole("button", { name: "End Turn" });
  const resume = page.getByRole("button", { name: "Continue to 20, 21" });
  const points = page.locator(".points");
  const dialog = page.getByRole("dialog", { name: "Thornmaw Lair" });
  await expect(endTurn).toBeEnabled();
  const lair = hexOffset({ east: 6, south: 4 });
  async function approachLair() {
    await page.mouse.click(...lair, { button: "right" });
  }
  await approachLair();
  await expect(points).toHaveText("0 / 40");
  await endTurn.click();
  await resume.click();
  await expect(points).toHaveText("10 / 40");
  await endTurn.click();

  const start = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await resume.click();
  await expect(dialog).not.toBeVisible();
  await page.getByText("Skip walk").click();
  await page.clock.resume();
  await expect(dialog).toContainText("Wolf pack");
  await expect(dialog).toContainText("15 MP");
  await expect(dialog).toContainText("30 / 40 MP");
  await expect(dialog).not.toContainText(/Silver Torc|Treasure|Recovered/);
  await expect(dialog.getByRole("button", { name: "Withdraw" })).toBeFocused();
  await expect(endTurn).toBeDisabled();
  await expect(points).toHaveText("25 / 40");
  await page.screenshot({
    path: info.outputPath("approach.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(resume).toHaveCount(0);
  await expect(points).toHaveText("25 / 40");
  await expect(page.locator(".info")).toContainText("Position 19, 21");

  await approachLair();
  await dialog.getByRole("button", { name: "Withdraw" }).click();
  await expect(dialog).not.toBeVisible();
  await approachLair();
  await dialog.getByRole("button", { name: "Engage" }).focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(dialog).toContainText("Defeated");
  await expect(dialog).toContainText("Silver Torc");
  await expect(dialog).toContainText("30 / 40 MP");
  await expect(page.locator(".turn")).toHaveText("Turn 3");
  await expect(points).toHaveText("10 / 40");
  await page.screenshot({ path: info.outputPath("victory.png"), scale: "css" });
  const confirm = dialog.getByRole("button", { name: "Confirm" });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole("radio", { name: /Trailblazer/ }).check();
  await confirm.click();
  await expect(page.locator(".info")).toContainText("Forest · 10 MP to enter");
  await expect(page.locator(".report")).toContainText("Cleared");
  await page
    .getByRole("button", { name: /Inspect Vaelith/ })
    .click({ button: "right" });
  await expect(page.getByRole("dialog", { name: "Vaelith" })).toContainText(
    "Trailblazer",
  );
  await expect(page.getByRole("dialog", { name: "Vaelith" })).toContainText(
    "Silver Torc",
  );
  await page.keyboard.press("Escape");
  await endTurn.click();
  await expect(points).toHaveText("30 / 40");
  await endTurn.click();
  await expect(points).toHaveText("40 / 40");
});

test("winning on a through-route waits for an explicit Continue", async ({
  page,
}) => {
  await page.goto("/");
  const endTurn = page.getByRole("button", { name: "End Turn" });
  await expect(endTurn).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 6, south: 4 }), {
    button: "right",
  });
  const resume = page.getByRole("button", { name: "Continue to 20, 21" });
  await endTurn.click();
  await resume.click();
  await endTurn.click();
  await resume.click();
  const dialog = page.getByRole("dialog", { name: "Thornmaw Lair" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await endTurn.click();
  await page.mouse.click(...hexOffset({ east: 7, south: 4 }), {
    button: "right",
  });
  await dialog.getByRole("button", { name: "Engage" }).click();
  await page.setViewportSize({ width: 1284, height: 600 });
  await expect(dialog.getByRole("button", { name: "Confirm" })).toBeInViewport({
    ratio: 1,
  });
  await dialog.getByRole("button", { name: "Later" }).click();
  await page
    .getByRole("button", { name: /Inspect Vaelith/ })
    .click({ button: "right" });
  const details = page.getByRole("dialog", { name: "Vaelith" });
  await details.getByRole("radio", { name: /Lookout/ }).check();
  await details.getByRole("button", { name: "Confirm" }).click();
  await expect(details).not.toBeVisible();
  await page.setViewportSize({ width: 1284, height: 820 });
  await expect(page.locator(".points")).toHaveText("25 / 40");
  const onward = page.getByRole("button", { name: "Continue to 21, 21" });
  await expect(onward).toBeEnabled();
  await onward.click();
  await expect(page.locator(".info")).toContainText("Position 21, 21");
  await expect(dialog).not.toBeVisible();
  await page.mouse.click(...hexOffset({ east: 6, south: 4 }), {
    button: "right",
  });
  await expect(page.locator(".report")).toContainText("Cleared");
  await expect(dialog).not.toBeVisible();
});

test("Domain compares known ground without exposing Ironfall or replacing a journey", async ({
  page,
}, info) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Domain" });
  const panel = page.locator(".domain-panel");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(...hexOffset({ east: 3 }));
  await expect(panel.locator("h3")).toHaveText("Controlled");
  await expect(panel).toContainText("Highkeep 2 vs. land 1");
  await page.mouse.move(...hexOffset({ east: 4 }));
  await expect(panel.locator("h3")).toHaveText("Wild");
  await expect(panel).toContainText("Needs more than 1 influence");
  await page.screenshot({ path: info.outputPath("domain.png"), scale: "css" });
  await page.mouse.move(...hexOffset({ east: 5 }));
  await expect(panel).toContainText("Earth +2");
  await page.mouse.move(...hexOffset({ east: 8 }));
  await expect(panel).toContainText("Uncharted");
  await expect(panel).not.toContainText(/Earth|Ironfall/);
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  await expect(
    page.getByRole("button", { name: /Ironfall Mine/ }),
  ).toBeVisible();
  await expect(panel).toContainText("Nature +2");
  await expect(panel).toContainText("Earth +2");
  await expect(panel).toContainText("Needs more than 4 influence");
  await page.screenshot({
    path: info.outputPath("domain-mine.png"),
    scale: "css",
  });
  for (const zoom of ["in", "out", "out"]) {
    await page.getByRole("button", { name: "Zoom " + zoom }).click();
    const scale = await page.locator(".camera").textContent();
    const percent = scale?.match(/\d+%/)?.[0];
    if (percent !== "100%")
      await page.screenshot({
        path: info.outputPath("domain-" + percent + ".png"),
        scale: "css",
      });
  }
  await toggle.click();
  await expect(panel).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Continue to 22, 17" }),
  ).toBeVisible();
  await expect(page.locator(".turn")).toHaveText("Turn 1");
});

test("preview, build and withdraw a wardstone without issuing a travel order", async ({
  page,
}, info) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Wardstone", exact: true });
  const panel = page.getByRole("complementary", { name: "Wardstone preview" });
  const end = page.getByRole("button", { name: "End Turn" });
  await expect(open).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  const resume = page.getByRole("button", { name: "Continue to 22, 17" });
  await expect(resume).toBeVisible();
  await open.click();
  await expect(
    panel.getByRole("button", { name: "Build stone" }),
  ).toBeDisabled();
  await page.keyboard.press("Enter");
  await page.mouse.click(...hexOffset({ east: 2 }), { button: "right" });
  await page.keyboard.press("Escape");
  await expect(resume).toBeVisible();
  await expect(page.locator(".turn")).toHaveText("Turn 1");
  for (const turn of [2, 3]) {
    await end.click();
    await expect(page.locator(".turn")).toHaveText("Turn " + turn);
    await resume.click();
  }
  await expect(page.locator(".points")).toHaveText("15 / 40");
  await open.click();
  const mine = panel.locator(".ward-report").filter({ hasText: "Ironfall" });
  await expect(mine).toContainText("Wild");
  await panel.getByRole("button", { name: "5", exact: true }).click();
  await expect(mine).toContainText("Gained");
  await expect(panel).toContainText("1 / 6 free");
  await expect(panel).toContainText("Next 2.5");
  const forecast = panel.getByRole("slider", { name: "Preview turn" });
  await forecast.press("Home");
  await expect(mine).toContainText("Wild");
  await forecast.press("ArrowRight");
  await forecast.press("ArrowRight");
  await expect(mine).toContainText("Wild");
  await forecast.press("ArrowRight");
  await expect(mine).toContainText("Gained");
  await expect(panel).toContainText("4.4 · Turn 6");
  await page.screenshot({
    path: info.outputPath("ward-build.png"),
    scale: "css",
  });
  await panel.getByRole("button", { name: "Build stone" }).click();
  await expect(page.locator(".points")).toHaveText("5 / 40");
  const field = page.locator(".domain-panel");
  await expect(field).toContainText("Wild");
  for (const influence of [2.5, 3.8, 4.4]) {
    await end.click();
    await expect(field).toContainText(
      "Stone influence · " + influence + " / 5 cap",
    );
  }
  await expect(field).toContainText("Controlled");
  await open.click();
  const applyPower = panel.getByRole("button", { name: "Apply power" });
  await expect(forecast).toHaveAccessibleDescription(
    "Preview turns without changing power.",
  );
  await forecast.press("Home");
  await expect(applyPower).toBeDisabled();
  await expect(applyPower).toHaveAccessibleDescription(/Power unchanged/);
  await page.screenshot({
    path: info.outputPath("ward-unchanged.png"),
    scale: "css",
  });
  await panel.getByRole("button", { name: "0", exact: true }).click();
  await expect(applyPower).toBeEnabled();
  await expect(panel).not.toContainText("Power unchanged");
  await expect(panel).toContainText("Next 2.2");
  await panel.getByRole("button", { name: "Apply power" }).click();
  await expect(field).toContainText("Controlled");
  await end.click();
  await expect(field).toContainText("Wild");
  await open.click();
  await panel.getByRole("button", { name: "5", exact: true }).click();
  await panel.getByRole("button", { name: "Apply power" }).click();
  await end.click();
  await end.click();
  await page.mouse.click(...hexOffset({ east: -1 }), { button: "right" });
  await expect(page.locator(".info")).toContainText("Position 21, 17");
  await open.click();
  await expect(mine).toContainText("Held");
  await panel.getByRole("button", { name: "Move here" }).click();
  await expect(mine).toContainText("Lost");
  await panel.getByRole("button", { name: "6", exact: true }).click();
  await expect(mine).toContainText("Held");
  await panel.getByRole("button", { name: "Preview removal" }).click();
  await expect(panel).toContainText("6 / 6 free");
  await expect(mine).toContainText("Lost");
  await page.setViewportSize({ width: 1284, height: 600 });
  await expect(
    panel.getByRole("button", { name: "Remove stone" }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({
    path: info.outputPath("ward-remove.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  await expect(page.locator(".domain-panel")).toContainText("1 / 6 free");
  await open.click();
  await panel.getByRole("button", { name: "Preview removal" }).click();
  await panel.getByRole("button", { name: "Remove stone" }).click();
  await expect(page.locator(".domain-panel")).toContainText("6 / 6 free");
});

test("a ward over Thornmaw preserves the fight and protects the cleared pass", async ({
  page,
}) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Wardstone", exact: true });
  const panel = page.getByRole("complementary", { name: "Wardstone preview" });
  const end = page.getByRole("button", { name: "End Turn" });
  const den = panel.locator(".ward-report").filter({ hasText: "Thornmaw" });
  await expect(open).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 5, south: 4 }), {
    button: "right",
  });
  for (let turn = 2; turn <= 3; turn++) {
    await end.click();
    await page.getByRole("button", { name: "Continue to 19, 21" }).click();
  }
  await expect(page.locator(".points")).toHaveText("25 / 40");
  await open.click();
  await expect(den).toContainText("Wild");
  await panel.getByRole("button", { name: "5", exact: true }).click();
  await expect(den).toContainText("Gained");
  await expect(den).toContainText("Pack still present");
  await panel.getByRole("button", { name: "Build stone" }).click();
  await expect(page.locator(".points")).toHaveText("15 / 40");
  await end.click();
  await end.click();
  await end.click();
  await page.mouse.click(...hexOffset({ east: 1 }), { button: "right" });
  await page.getByRole("button", { name: "Engage" }).click();
  await page.getByRole("button", { name: "Later" }).click();
  await open.click();
  await expect(den).toContainText("Reoccupation suppressed");
  await panel.getByRole("button", { name: "Preview removal" }).click();
  await expect(den).toContainText("Open to reoccupation");
  await page.keyboard.press("Escape");
  await expect(page.locator(".report")).toContainText("Cleared");
});

test("Power reallocates unlocked income and warns before Ironfall loses protection", async ({
  page,
}, info) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: /^Power ·/ });
  const dialog = page.getByRole("dialog", { name: "Power allocation" });
  const end = page.getByRole("button", { name: "End Turn" });
  const influence = dialog.getByRole("slider", { name: "Influence" });
  const research = dialog.getByRole("slider", { name: "Research" });
  await open.click();
  await expect(influence).toHaveValue("6");
  const gauge = await research.boundingBox();
  if (!gauge) throw Error("Research gauge missing");
  const center = gauge.x + gauge.width / 2;
  await page.mouse.move(
    center,
    gauge.y + gauge.height - 10 - (gauge.height - 20) / 6,
  );
  await page.mouse.down();
  await page.mouse.move(center, gauge.y + 10, { steps: 8 });
  await page.mouse.up();
  await expect(research).toHaveValue("12");
  await page.keyboard.press("Escape");
  await expect(page.locator(".turn")).toHaveText("Turn 1");
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  for (const turn of [2, 3]) {
    await end.click();
    await expect(page.locator(".turn")).toHaveText("Turn " + turn);
    await page.getByRole("button", { name: "Continue to 22, 17" }).click();
  }
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: "Build stone" }).click();
  for (let step = 0; step < 3; step++) await end.click();
  await open.click();
  await expect(dialog.locator(".research .balance")).toHaveText("10 → 12");
  await dialog.getByRole("button", { name: "Lock Mana" }).click();
  await dialog.getByRole("button", { name: "Lock Skill" }).click();
  const initialPosition = await influence.boundingBox();
  for (let step = 0; step < 3; step++) await influence.press("ArrowDown");
  await expect(influence).toHaveValue("3");
  await expect(research).toHaveValue("5");
  await expect(dialog).toContainText("Ironfall Mine · Wild on turn 7");
  expect(await influence.boundingBox()).toEqual(initialPosition);
  await page.screenshot({ path: info.outputPath("power.png"), scale: "css" });
  await page.setViewportSize({ width: 1284, height: 600 });
  const apply = dialog.getByRole("button", { name: "Apply allocation" });
  await expect(apply).toBeInViewport({ ratio: 1 });
  await apply.click();
  await expect(page.locator(".domain-panel")).toContainText("Controlled");
  await end.click();
  await expect(page.locator(".domain-panel")).toContainText("Wild");
  await open.click();
  await expect(dialog.locator(".research .balance")).toHaveText("15 → 20");
  await expect(dialog.getByRole("slider", { name: "Mana" })).toBeDisabled();
  await expect(dialog).toContainText("3 of 5 funded");
  await page.screenshot({
    path: info.outputPath("power-short.png"),
    scale: "css",
  });
  for (let step = 0; step < 3; step++) await influence.press("ArrowUp");
  await expect(dialog).toContainText("Ironfall Mine · Controlled on turn 8");
  await apply.click();
  await end.click();
  await expect(page.locator(".domain-panel")).toContainText("Controlled");
});

test("Power handles a fully locked budget, cancelled edits and a zero-influence journey", async ({
  page,
}) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: /^Power ·/ });
  const dialog = page.getByRole("dialog", { name: "Power allocation" });
  const research = dialog.getByRole("slider", { name: "Research" });
  const influence = dialog.getByRole("slider", { name: "Influence" });
  const lock = dialog.getByRole("button", { name: "Lock Research" });
  const apply = dialog.getByRole("button", { name: "Apply allocation" });
  await expect(open).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  const resume = page.getByRole("button", { name: "Continue to 22, 17" });
  await expect(resume).toBeVisible();
  await open.click();
  await research.press("End");
  await lock.click();
  await expect(influence).toBeDisabled();
  await expect(dialog).toContainText("All power is locked");
  await lock.click();
  await research.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(resume).toBeVisible();
  await open.click();
  await expect(research).toHaveValue("2");
  await expect(apply).toBeDisabled();
  await research.press("End");
  await apply.focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".turn")).toHaveText("Turn 1");
  await expect(resume).toBeVisible();
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  await expect(dialog).toContainText("Assign power to influence");
  await influence.press("End");
  await apply.click();
  await page.getByRole("button", { name: "End Turn" }).click();
  await expect(resume).toBeEnabled();
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Wardstone preview" });
  await panel.getByRole("button", { name: "12", exact: true }).click();
  await expect(panel).toContainText("0 / 12 free");
  await page.keyboard.press("Escape");
  await expect(resume).toBeEnabled();
});

test("Amberheart supplies next turn's power only after the ward overtakes the ridge", async ({
  page,
}, info) => {
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  const power = page.getByRole("button", { name: /^Power ·/ });
  await expect(end).toBeEnabled();
  await page.mouse.click(...hexOffset({ east: 5, south: -7 }), {
    button: "right",
  });
  const resume = page.getByRole("button", { name: "Continue to 19, 10" });
  await expect(resume).toBeVisible();
  await page.screenshot({ path: info.outputPath("node.png"), scale: "css" });
  for (const turn of [2, 3, 4]) {
    await end.click();
    await expect(page.locator(".turn")).toHaveText("Turn " + turn);
    await resume.click();
  }
  const encounter = page.getByRole("dialog", { name: "Amberheart" });
  await expect(encounter).toContainText("Stone sentinels");
  await encounter.getByRole("button", { name: "Engage" }).click();
  await encounter.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  await page.getByRole("button", { name: "6", exact: true }).click();
  await expect(
    page.locator(".ward-report").filter({ hasText: "Amberheart" }),
  ).toContainText("+6 power");
  await expect(page.locator(".supply")).toContainText("Turn 7 · Power 12 → 18");
  await expect(page.locator(".supply")).toContainText("Mana 2 → 8");
  await page.getByRole("button", { name: "Build stone" }).click();
  for (const turn of [5, 6, 7]) {
    await expect(power).toContainText("12 / turn");
    await end.click();
    await expect(page.locator(".turn")).toHaveText("Turn " + turn);
  }
  await expect(power).toContainText("18 / turn");
  await power.click();
  await expect(page.locator(".mana .balance")).toHaveText("12 → 20");
  const dialog = page.getByRole("dialog", { name: "Power allocation" });
  await dialog.getByRole("slider", { name: "Influence" }).press("Home");
  await expect(dialog).toContainText("Turn 8 · Power 18 → 12");
  await expect(dialog).toContainText("Mana 12 → 6");
  await expect(dialog).toContainText("Amberheart · Wild on turn 8");
  await page.screenshot({ path: info.outputPath("supply.png"), scale: "css" });
  await page.keyboard.press("Escape");
  const ward = page.getByRole("button", { name: "Wardstone", exact: true });
  await ward.click();
  await page.getByRole("button", { name: "Preview removal" }).click();
  await expect(page.locator(".supply")).toContainText("Turn 8 · Power 18 → 12");
  await expect(page.locator(".supply")).toContainText("Mana 8 → 2");
  await page.screenshot({
    path: info.outputPath("supply-removal.png"),
    scale: "css",
  });
  await page.getByRole("button", { name: "Remove stone" }).click();
  await expect(power).toContainText("18 / turn");
  await power.click();
  await expect(dialog).toContainText("Turn 8 · Power 18 → 12");
  await page.keyboard.press("Escape");
  await end.click();
  await expect(power).toContainText("12 / turn");
  await power.click();
  await expect(page.locator(".mana .balance")).toHaveText("20 → 22");
});

test("build two wards four tiles apart and remove only the selected tower", async ({
  page,
}, info) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Wardstone", exact: true });
  const panel = page.getByRole("complementary", { name: "Wardstone preview" });
  const buildHere = panel.getByRole("button", { name: "Build here" });
  const build = panel.getByRole("button", { name: "Build stone" });
  await open.click();
  await panel.getByRole("button", { name: "3", exact: true }).click();
  await build.click();
  await page.mouse.click(...hexOffset({ east: 4 }), { button: "right" });
  await expect(page.locator(".points")).toHaveText("0 / 40");
  await open.click();
  await expect(buildHere).toBeDisabled();
  await expect(panel).toContainText("at least 4 tiles from 14, 17");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "End Turn" }).click();
  await page.getByRole("button", { name: "Continue to 18, 17" }).click();
  await open.click();
  await buildHere.click();
  await expect(
    panel.getByRole("button", { name: "4", exact: true }),
  ).toBeDisabled();
  await build.click();
  await expect(page.locator(".points")).toHaveText("20 / 40");
  await page.getByRole("button", { name: /^Power ·/ }).click();
  const dialog = page.getByRole("dialog", { name: "Power allocation" });
  const influence = dialog.getByRole("slider", { name: "Influence" });
  await influence.press("ArrowDown");
  await influence.press("ArrowDown");
  await expect(dialog).toContainText("14, 17 · 3 of 3 funded");
  await expect(dialog).toContainText("18, 17 · 1 of 3 funded");
  await page.keyboard.press("Escape");
  await open.click();
  const select = panel.getByRole("combobox", { name: "Manage wardstone" });
  await expect(select.locator("option")).toHaveCount(2);
  await select.selectOption({ index: 0 });
  await expect(panel).toContainText("14, 17");
  await page.screenshot({
    path: info.outputPath("two-wards.png"),
    scale: "css",
  });
  await panel.getByRole("button", { name: "Preview removal" }).click();
  await panel.getByRole("button", { name: "Remove stone" }).click();
  await open.click();
  await expect(select).toHaveCount(0);
  await expect(panel).toContainText("18, 17");
  await expect(panel).toContainText("3 / 6 free");
});

test("Ironfall detour funds stronger wards at Highkeep", async ({
  page,
}, info) => {
  await page.goto("/");
  const end = page.getByRole("button", { name: "End Turn" });
  const open = page.getByRole("button", { name: /^Supply ·/ });
  await expect(end).toBeEnabled();
  await expect(open).toHaveCount(0);
  await page.mouse.click(...hexOffset({ east: 8 }), { button: "right" });
  for (const turn of [2, 3]) {
    await end.click();
    await expect(page.locator(".turn")).toHaveText("Turn " + turn);
    await page.getByRole("button", { name: "Continue to 22, 17" }).click();
  }
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: "Build stone" }).click();
  for (let step = 0; step < 3; step++) await end.click();
  await open.click();
  const panel = page.locator(".mine-panel");
  await expect(panel).toContainText("Controlled");
  await expect(panel).toContainText("0 ore / turn");
  await expect(panel).toContainText("18, 17 · 19, 17");
  await expect(panel).toContainText("Thornmaw");
  await page.screenshot({
    path: info.outputPath("supply-road.png"),
    scale: "css",
  });
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.locator(".turn")).toHaveText("Turn 6");
  await open.click();
  await page.mouse.click(...hexOffset({ east: 3, south: -1 }));
  await expect(panel).toContainText("Via 20, 16");
  await expect(panel).toContainText("12 steps");
  await panel.getByRole("button", { name: "Undo last" }).click();
  await expect(panel).toContainText("11 steps");
  // Start near the mine, then work back toward the fortress.
  await page.mouse.click(...hexOffset({ east: 5, south: -1 }));
  await page.mouse.click(...hexOffset({ east: 3, south: -1 }));
  await page.mouse.click(...hexOffset({ east: 2 }));
  await expect(panel).toContainText("Via 19, 17 → 20, 16 → 22, 16");
  await expect(panel).toContainText("13 steps");
  await panel.getByRole("button", { name: "Undo last" }).click();
  await expect(panel).toContainText("Via 20, 16 → 22, 16");
  await page.mouse.click(...hexOffset({ east: 3, south: -1 }));
  await expect(panel).toContainText("Via 22, 16");
  await panel.getByRole("button", { name: "Undo last" }).click();
  await expect(panel).toContainText("Via 20, 16 → 22, 16");
  await page.mouse.click(...hexOffset({ east: 2, south: -2 }));
  await expect(panel).toContainText("No charted path through those points");
  await expect(panel).toContainText("13 steps");
  await page.mouse.click(...hexOffset({ east: 5, south: -1 }));
  await page.screenshot({ path: info.outputPath("detour.png"), scale: "css" });
  await expect(panel.locator("strong")).toContainText("1 ore / turn");
  await panel.getByRole("button", { name: "Use route" }).click();
  await page.getByRole("button", { name: "Wardstone", exact: true }).click();
  const ward = page.locator(".ward-panel");
  await ward.getByRole("button", { name: "Preview removal" }).click();
  await expect(ward).toContainText("Turn 7 delivery 1 → 0 ore");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Power ·/ }).click();
  const power = page.locator(".power-dialog");
  const influence = power.getByRole("slider", { name: "Influence" });
  for (let cut = 0; cut < 3; cut++) await influence.press("ArrowDown");
  await expect(power).toContainText("Wild on turn 7");
  await expect(power).toContainText("Turn 8 delivery 1 → 0 ore");
  await page.screenshot({
    path: info.outputPath("ore-forecast.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  for (let step = 0; step < 4; step++) await end.click();
  await expect(open).toContainText("4 ore");
  await open.click();
  await panel.getByRole("button", { name: /Reinforce/ }).click();
  await expect(open).toContainText("0 ore");
  await expect(page.locator(".domain-panel")).toContainText("Highkeep 9");
});

test("Sloping meadow steps across an odd row preserve the grid and end turn controls", async ({
  page,
}, info) => {
  await page.goto("/");
  const grid = page.getByRole("button", { name: "Grid", exact: true });
  await expect(grid).toBeEnabled();
  await page.keyboard.press("g");
  await expect(grid).toHaveAttribute("aria-pressed", "true");
  await page.mouse.click(...hexOffset({ south: -1 }), { button: "right" });
  await expect(page.locator(".points")).toHaveText("30 / 40");
  await page.mouse.move(...hexOffset({ east: 1 }));
  await expect(page.locator(".info")).toContainText("15, 17");
  await page.screenshot({
    path: info.outputPath("hex-grid.png"),
    scale: "css",
  });
  await page.mouse.click(...hexOffset({ east: 1 }), { button: "right" });
  await expect(page.locator(".points")).toHaveText("20 / 40");
  await page.keyboard.press("Enter");
  await expect(page.locator(".turn")).toHaveText("Turn 2");
  await expect(grid).toHaveAttribute("aria-pressed", "true");
});
