import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Lift with no signal",
  description: "After one visit the app opens and logs without a connection, for gyms with no signal.",
  run: async ({ page, check }) => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.context().setOffline(true);
    await page.reload();
    await page.getByRole("button", { name: "Walk", exact: true }).click();
    await page.getByRole("button", { name: "30 min" }).click();
    await check("the app opens offline and logs a walk", async () => {
      await expect(page.getByRole("img", { name: "1 day streak on the bar", exact: true })).toBeVisible();
    });
    await page.context().setOffline(false);
  },
});
