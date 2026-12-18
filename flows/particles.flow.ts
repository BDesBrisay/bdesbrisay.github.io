import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Open the particle résumé",
  description: "A visitor opens the particle résumé and sees who Bryce is, his links and the work timeline.",
  run: async ({ page, check }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/particles.html");
    await check("the page renders in standards mode, not quirks mode", async () => {
      expect(await page.evaluate(() => document.compatMode)).toBe("CSS1Compat");
    });
    await check("the hero shows the name and tagline", async () => {
      await expect(page.locator("h1")).toContainText("Bryce DesBrisay");
      await expect(page.locator(".hero-sub").first()).toContainText(/developer/i);
    });
    await check("no stray text sits before the page content", async () => {
      const first = await page.evaluate(() => (document.body.innerText || "").trimStart().slice(0, 1));
      expect(first).not.toBe("'");
    });
    await check("the work timeline lists past jobs", async () => {
      expect(await page.locator("main h2").count()).toBeGreaterThan(3);
    });
    await check("no placeholder copy is visible in the timeline", async () => {
      await expect(page.locator("main")).not.toContainText(/placeholder/i);
    });
    await check("the Vibe Projects link goes to the projects page", async () => {
      await expect(page.locator("a.side-projects")).toHaveAttribute("href", "./projects/");
    });
    await check("no script errors on load", async () => {
      expect(errors).toEqual([]);
    });
  },
});
