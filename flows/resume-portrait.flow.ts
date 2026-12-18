import type { Locator, Page } from "@playwright/test";
import { defineFlow, expect } from "builtwright";

async function expectSmilingPortrait(page: Page, portrait: Locator) {
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute("src", /\/images\/bryceProfile5\.png$/);
  await expect(portrait).toHaveJSProperty("naturalWidth", 512);
  await expect(portrait).toHaveJSProperty("naturalHeight", 512);
  await expect(page.getByRole("button", { name: /switch photo/i })).toHaveCount(0);
}

export default defineFlow({
  title: "See the smiling portrait across the résumés",
  description: "All seven résumé layouts show the smiling photo. The alternate is available as a separate image file.",
  run: async ({ page, check }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("resume-portrait", "alternate"));
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    await check("the homepage displays the smiling portrait without a switch", async () => {
      const portrait = page.getByRole("img", { name: "Bryce DesBrisay", exact: true });
      await expectSmilingPortrait(page, portrait);
      await expect(portrait).toHaveCSS("opacity", "1");
      await expect(portrait).toBeInViewport();
    });

    await check("the alternate portrait is available as an image file", async () => {
      const response = await page.request.get("/images/bryceProfile6.png");
      await expect(response).toBeOK();
      expect(response.headers()["content-type"]).toContain("image/png");
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/starship.html", { waitUntil: "domcontentloaded" });
    const starshipPortrait = page.locator("#stop-image");
    await check("Starship displays the smiling portrait in Ship view and on the bridge", async () => {
      await expectSmilingPortrait(page, starshipPortrait);
      await expect(starshipPortrait).toBeInViewport();
      await page.getByRole("button", { name: "Enter the bridge" }).click();
      await expectSmilingPortrait(page, starshipPortrait);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/gallery/", { waitUntil: "domcontentloaded" });
    await check("Planet Bryce displays the smiling portrait on its title screen", async () => {
      await expectSmilingPortrait(page, page.getByRole("img", { name: "Bryce DesBrisay", exact: true }));
    });

    await check("the printable résumé and older layouts display the smiling portrait", async () => {
      for (const path of ["/simple.html", "/cyber.html", "/scroll.html", "/legacy/index/index-old.html"]) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await expectSmilingPortrait(page, page.locator('img[src*="/bryceProfile"]'));
      }
    });
  },
});
