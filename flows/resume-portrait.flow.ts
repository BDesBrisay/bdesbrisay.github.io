import type { Locator } from "@playwright/test";
import { defineFlow, expect } from "builtwright";

async function expectNewPortrait(portrait: Locator) {
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute("src", /\/images\/bryceProfile4\.png$/);
  await expect(portrait).toHaveJSProperty("naturalWidth", 512);
  await expect(portrait).toHaveJSProperty("naturalHeight", 512);
}

export default defineFlow({
  title: "See Bryce's portrait across the résumés",
  description: "The home page, Starship, Planet Bryce, the printable résumé and earlier layouts display the same headshot.",
  run: async ({ page, check }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    await check("the homepage displays the new headshot", async () => {
      const portrait = page.getByRole("img", { name: "Bryce DesBrisay", exact: true });
      await expectNewPortrait(portrait);
      await expect(portrait).toHaveCSS("opacity", "1");
      await expect(portrait).toBeInViewport();
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/starship.html", { waitUntil: "domcontentloaded" });
    const starshipPortrait = page.locator("#stop-image");
    await check("Starship displays the headshot in Ship view on a phone", async () => {
      await expectNewPortrait(starshipPortrait);
      await expect(starshipPortrait).toBeInViewport();
    });
    await page.getByRole("button", { name: "Enter the bridge" }).click();
    await check("the Homeworld bridge displays the same headshot", async () => {
      await expectNewPortrait(starshipPortrait);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/gallery/", { waitUntil: "domcontentloaded" });
    await check("Planet Bryce displays the headshot on its title screen", async () => {
      await expectNewPortrait(page.getByRole("img", { name: "Bryce DesBrisay", exact: true }));
    });

    await check("the printable résumé and older layouts display the same headshot", async () => {
      for (const path of ["/simple.html", "/cyber.html", "/scroll.html", "/legacy/index/index-old.html"]) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await expectNewPortrait(page.locator('img[src*="/bryceProfile"]'));
      }
    });
  },
});
