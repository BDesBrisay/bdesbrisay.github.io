import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Bank toward a field note",
  description: "Watch the ship take off, bank toward a story, enter orbit and beam down to an event board, then ride the transporter back to the same story.",
  slow: true,
  run: async ({ page, check }) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => {
      if (/Shader Error|GL_INVALID|Survey scene unavailable/.test(m.text())) errors.push(m.text());
    });
    const scene = page.locator("#viewport canvas");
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
    await page.clock.fastForward(32);
    await page.keyboard.press("ArrowRight");
    await page.clock.fastForward(1715);
    await check("warp produces a bright central point and keeps reading available without inactive controls", async () => {
      await expect(page.locator("#phase-text")).toHaveText("Warp jump");
      await expect(page.locator("#next-stop")).toBeHidden();
      await expect(page.locator("#skip-flight")).toBeInViewport();
      // Check the painted frame. A label alone won't catch a missing shader.
      const frame = await page.screenshot({ clip: { x: 350, y: 200, width: 200, height: 200 } });
      const point = await page.evaluate(async (png) => {
        const bytes = Uint8Array.from(atob(png), char => char.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        const ctx = new OffscreenCanvas(200, 200).getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, 200, 200).data;
        let bright = 0, centered = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] < 195 || pixels[i + 1] < 225 || pixels[i + 2] < 230) continue;
          bright++;
          if (Math.hypot(i / 4 % 200 - 100, Math.floor(i / 800) - 100) < 25) centered++;
        }
        return { bright, centered };
      }, frame.toString("base64"));
      expect(point.centered).toBeGreaterThan(10);
      expect(point.bright).toBeLessThan(2000);
    });
    await page.clock.fastForward(600);
    await check("banking right selects Developer tools in warp", async () => {
      await expect(page.locator("#signal-right")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#signal-right")).toHaveText("Developer tools");
    });
    await page.locator("#skip-flight").click();
    await page.clock.fastForward(1200);
    await check("the selected story and the full résumé open together on the bridge", async () => {
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
      await expect(page).toHaveURL(/#course=mobile&orbit=ready&note=2$/);
      await expect(page.locator(".bridge-notes [aria-current=location]")).toHaveText("Developer tools");
      await expect(page.locator("#entry-details")).toBeVisible();
      await expect(page.locator("#stop-image")).toBeVisible();
    });
    await page.locator("#next-stop").click();
    await page.locator("#signal-left").click();
    await page.clock.fastForward(50);
    await page.clock.fastForward(3100);
    await check("the ship approaches the new project before the route controls return", async () => {
      await expect(page.locator("#phase-text")).toHaveText("Approaching");
      await expect(page.locator("#flight-title")).toHaveText("Appearix");
      await expect(page.locator("#open-chart")).toBeHidden();
    });
    await page.clock.fastForward(1550);
    await check("the horizon gives way to the bridge before the viewer lights up", async () => {
      await expect(scene).toHaveAttribute("data-passage", "viewscreen", { timeout: 2500 });
      await expect(scene).toHaveAttribute("data-camera", "bridge");
      await expect(page.locator("#mission-screen")).toBeHidden();
    });
    await page.clock.fastForward(1200);
    await check("tapping the left signal opens the mobile release story at Appearix", async () => {
      await expect(page.locator("#bridge-lead")).toContainText("iOS App Store", { timeout: 9500 });
      await expect(page.locator("#stop-title")).toHaveText("Appearix");
      await expect(page.locator(".bridge-notes [aria-current=location]")).toHaveText("Mobile release");
      await expect(page.locator("#next-stop")).toBeVisible();
    });
    const transit = async (direction: string) => {
      await page.clock.fastForward(24);
      await page.clock.fastForward(222);
      await expect(scene).toHaveAttribute("data-passage", direction);
      const frame = await scene.screenshot({ animations:"allow" });
      await page.clock.fastForward(320);
      await expect(scene).not.toHaveAttribute("data-passage", /.+/);
      expect(frame.equals(await scene.screenshot({ animations:"allow" }))).toBe(false);
    };
    await page.locator("#beam-down").click();
    await check("the beam clears in under a second and leaves the mission usable", async () => {
      await transit("beam-in");
      await expect(scene).toHaveAttribute("data-camera", "surface");
      await expect(page.getByRole("button", { name: "Scan Lunar Disco" })).toBeInViewport();
    });
    await page.getByRole("button", { name: "Skip job" }).click();
    await page.getByRole("button", { name: "Back to bridge" }).click();
    await check("beaming back restores the selected story and working navigation", async () => {
      await transit("beam-out");
      await expect(page.locator("#bridge-lead")).toContainText("iOS App Store");
      await expect(page.locator("#next-stop")).toBeEnabled();
      await page.emulateMedia({ reducedMotion:"reduce" });
      await page.locator("#beam-down").click();
      await page.clock.fastForward(32);
      await expect(scene).not.toHaveAttribute("data-passage", /.+/);
      await expect(scene).toHaveAttribute("data-camera", "surface");
      expect(errors).toEqual([]);
    });
    await check("Next planet beams the crew up before starting the next flight", async () => {
      await page.emulateMedia({ reducedMotion:"no-preference" });
      await page.getByRole("button", { name: "Skip job" }).click();
      await page.getByRole("button", {name:/Next planet/i}).click();
      await page.clock.fastForward(32);
      await page.clock.fastForward(200);
      await expect(scene).toHaveAttribute("data-passage","beam-out");
      await expect(page.locator("#flight-deck")).toBeHidden();
      await page.clock.fastForward(490);
      await page.clock.fastForward(32);
      await expect(page.locator("body")).toHaveAttribute("data-view","flight");
      await expect(page.locator("#skip-flight")).toBeInViewport();
      expect(errors).toEqual([]);
    });
  },
});
