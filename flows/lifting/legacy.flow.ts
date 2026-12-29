import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Visit the original lifting page",
  description: "The 2020 page still opens from Setup, at its new address.",
  run: async ({ page, check }) => {
    await page.getByRole("button", { name: "Setup" }).click();
    await page.getByRole("link", { name: "The original 2020 page" }).click();
    await check("the 2020 chart page opens", async () => {
      await expect(page).toHaveURL(/\/legacy\/lifting\/$/);
      await expect(page.getByRole("heading", { name: "Lifting Over Time" })).toBeVisible();
    });
  },
});
