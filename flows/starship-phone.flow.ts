import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Browse a short route on a phone",
  description: "A reader on a narrow screen chooses founder experience, visits the last project and returns to the complete tour.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/starship.html#chart=founder");
    await check("the founder chart keeps both the first and last ventures in reach", async () => {
      await expect(page.locator('[data-world="greenline"]')).toBeInViewport();
      await expect(page.locator('[data-world="harvix"]')).toBeInViewport();
      await expect(page.locator("#chart-read")).toBeInViewport();
    });
    await page.locator('[data-world="harvix"]').click();
    await page.locator("#chart-read").click();
    await check("Harvix finishes the five-project founder route", async () => {
      await expect(page.locator("#stop-title")).toHaveText("Harvix");
      await expect(page.locator("#route-count")).toHaveText("05 / 5");
      await expect(page.locator("#next-stop")).toHaveAccessibleName("Finish tour");
    });
    await page.locator("#next-stop").click();
    await check("the closing screen credits only the founder project opened", async () => {
      await expect(page.locator("#campaign-saved")).toContainText("Founder route · 1 / 5");
      await expect(page.locator("#closing-contact")).toBeInViewport();
    });
    await page.locator("#engage").click();
    await check("revisiting the résumé starts at the bio with the entire Jobs log", async () => {
      await expect(page.locator("#stop-title")).toHaveText("Bryce DesBrisay");
      await expect(page.locator("#route-label")).toHaveText("Jobs log");
      await expect(page.locator("#next-stop")).toHaveAccessibleName("Next planet, Fulcrum");
      await expect(page.locator("#next-short small")).toHaveText("Next planet");
      await expect(page.locator("#next-short")).toContainText("Fulcrum");
      await expect(page.locator("#next-stop")).toBeInViewport({ ratio: 1 });
    });
  },
});
