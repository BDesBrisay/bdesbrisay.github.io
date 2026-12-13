import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Browse vibe projects",
  description: "From the home page a visitor opens the Vibe Projects showcase.",
  run: async ({ page, check }) => {
    await page.goto("/");
    await page.locator("a.side-projects").click();
    await check("the projects page opens and has a heading", async () => {
      await expect(page).toHaveURL(/\/projects\/$/);
      await expect(page.locator("h1, h2").first()).toBeVisible();
    });
  },
});
