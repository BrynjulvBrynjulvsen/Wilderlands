import { test, expect } from "@playwright/test";
test("preview and follow a multi-turn hex journey", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/art/hex-walk/");
  const map = page.getByLabel("Northvale expedition map");
  await expect(map).toBeVisible();
  await page.waitForLoadState("networkidle");
  const bounds = (await map.boundingBox())!;
  const middle = bounds.y + bounds.height / 2;
  function column(col: number) {
    return bounds.x + (bounds.width * (720 + (col - 10) * 103.159)) / 2304;
  }
  await page.mouse.move(column(21), middle);
  await expect(page.getByText(/Ironfall Mine/)).toBeVisible();
  await page.keyboard.press("g");
  await page.keyboard.press("d");
  await expect(page.getByText(/Influence/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("hex.png"), scale: "css" });
  await page.mouse.click(column(21), middle);
  await page.getByRole("button", { name: /^Move/ }).click();
  const end = page.getByRole("button", { name: /End Turn/ });
  await expect(end).toBeDisabled();
  await expect(end).toBeEnabled();
  await expect(page.getByText("Vaelith · 0/40 MP")).toBeVisible();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.getByText("Turn 2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Continue/ }).click();
  await expect(end).toBeDisabled();
  await expect(end).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.keyboard.press("z");
  await expect(map).toHaveCSS("width", "2304px");
  await page.keyboard.press("z");
  await page.mouse.click(column(8), middle);
  await expect(page.getByText("Impassable")).toBeVisible();
  await page.keyboard.press("Enter");
  await page.mouse.click(column(16), middle, { button: "right" });
  await expect(end).toBeDisabled();
  await expect(end).toBeEnabled();
  expect(errors).toEqual([]);
});

test("domain preview respects focus and zoomed drag keeps the hero selected", async ({
  page,
}) => {
  await page.goto("/art/hex-walk/");
  await page.getByRole("button", { name: /Domain/ }).click();
  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Turn 1", { exact: true })).toBeVisible();
  await expect(page.getByText(/Influence 1 vs land 1 · Wild/)).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText(/Influence 2 vs land 1 · Held/)).toBeVisible();
  for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: /Zoom/ }).click();
  const view = page.getByRole("main");
  await expect
    .poll(() => view.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(0);
  const left = await view.evaluate((node) => node.scrollLeft);
  await page.mouse.move(550, 300);
  await page.mouse.down();
  await page.mouse.move(410, 300, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(() => view.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(left + 100);
  await expect(page.getByRole("button", { name: /Cancel/ })).toBeDisabled();
});
