import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Bank toward a field note",
  description: "Flying from a chart preview lets the visitor steer into a specific story or tap its name, then read it on the bridge.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    // Separate simulated flight time from the time it takes CI to draw 3D.
    const departure = new Date("2026-01-01T12:00:00Z");
    await page.clock.install({ time: departure });
    await page.clock.pauseAt(new Date(departure.getTime() + 1000));
    await page.goto("/starship.html#chart=mobile&project=ready");
    await page.clock.fastForward(100);
    await check("the shared link selects Ready.net and offers a flight", async () => {
      await expect(page.locator("#chart-name")).toHaveText("Ready.net");
      await expect(page.getByRole("button", { name: "Fly to project" })).toBeVisible();
    });
    await page.getByRole("button", { name: "Fly to project" }).click();
    await page.keyboard.press("ArrowRight");
    await page.clock.fastForward(2100);
    await check("banking right selects Developer tools in warp", async () => {
      await expect(page.locator("#signal-right")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#signal-right")).toHaveText("Developer tools");
    });
    await page.locator("#skip-flight").click();
    await page.clock.fastForward(1200);
    await check("the selected story appears on the bridge with the full entry one click away", async () => {
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
      await expect(page).toHaveURL(/#course=mobile&orbit=ready&note=2$/);
      await expect(page.locator(".bridge-notes [aria-pressed=true]")).toHaveText("Developer tools");
      await expect(page.locator("#read-more")).toBeVisible();
    });
    await page.locator("#next-stop").click();
    await page.locator("#signal-left").click();
    await page.clock.fastForward(4700);
    await page.clock.fastForward(1200);
    await check("tapping the left signal opens the mobile release story at Appearix", async () => {
      await expect(page.locator("#bridge-lead")).toContainText("iOS App Store", { timeout: 9500 });
      await expect(page.locator("#stop-title")).toHaveText("Appearix");
      await expect(page.locator(".bridge-notes [aria-pressed=true]")).toHaveText("Mobile release");
    });
  },
});
