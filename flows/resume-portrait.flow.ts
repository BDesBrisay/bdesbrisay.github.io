import type { Locator } from "@playwright/test";
import { defineFlow, expect } from "builtwright";

const smilingPhoto = /\/images\/bryceProfile5\.png$/;
const alternatePhoto = /\/images\/bryceProfile6\.png$/;

async function expectPortrait(portrait: Locator, source: RegExp) {
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute("src", source);
  await expect(portrait).toHaveJSProperty("naturalWidth", 512);
  await expect(portrait).toHaveJSProperty("naturalHeight", 512);
}

export default defineFlow({
  title: "Switch portraits across the résumés",
  description: "The smiling photo opens by default, and a visitor can switch photos and keep their choice across the résumé layouts.",
  run: async ({ page, check }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    const portrait = page.locator("resume-portrait img");
    const showAlternate = page.getByRole("button", { name: "Switch photo to alternate portrait" });
    const showSmiling = page.getByRole("button", { name: "Switch photo to smiling portrait" });

    await check("the homepage opens with the smiling portrait and a switch", async () => {
      await expectPortrait(portrait, smilingPhoto);
      await expect(portrait).toHaveCSS("opacity", "1");
      await expect(portrait).toBeInViewport();
      await expect(showAlternate).toBeVisible();
    });
    await check("the alternate photo stays selected after reloading", async () => {
      await showAlternate.getByText("Switch photo", { exact: true }).click();
      await expectPortrait(portrait, alternatePhoto);
      await page.reload({ waitUntil: "domcontentloaded" });
      await expectPortrait(portrait, alternatePhoto);
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/starship.html", { waitUntil: "domcontentloaded" });
    await check("Starship keeps the selected photo in Ship view and on the bridge", async () => {
      await expectPortrait(portrait, alternatePhoto);
      await expect(showSmiling).toBeInViewport();
      await page.getByRole("button", { name: "Enter the bridge" }).click();
      await expectPortrait(portrait, alternatePhoto);
      await showSmiling.click();
      await expectPortrait(portrait, smilingPhoto);
    });
    await page.goto("/starship.html#orbit=fulcrum", { waitUntil: "domcontentloaded" });
    await check("project records still show the project logo without a photo switch", async () => {
      await expect(page.getByRole("img", { name: "Fulcrum logo" })).toBeVisible();
      await expect(portrait).toHaveCount(0);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/gallery/", { waitUntil: "domcontentloaded" });
    await check("the Planet Bryce title screen switches photos without starting the tour", async () => {
      await expectPortrait(portrait, smilingPhoto);
      await page.keyboard.press("Tab");
      await expect(showAlternate).toBeFocused();
      await page.keyboard.press("Enter");
      await expectPortrait(portrait, alternatePhoto);
      await expect(page.getByText("Click or press any key to start")).toBeVisible();
    });

    await check("the printable résumé and earlier layouts can switch photos", async () => {
      for (const path of ["/simple.html", "/cyber.html", "/scroll.html", "/legacy/index/index-old.html"]) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await expectPortrait(portrait, alternatePhoto);
        await showSmiling.click();
        await expectPortrait(portrait, smilingPhoto);
        await showAlternate.click();
      }
    });
  },
});
