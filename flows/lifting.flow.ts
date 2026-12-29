import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Open the lifting app",
  description: "On a Monday with nothing logged, Plate a Day shows an empty bar and Monday's squat and bench from the 2020 schedule.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.setFixedTime(new Date(2026, 11, 28, 17, 30)); // a Monday
    await page.goto("/lifting/");
    await check("the streak starts at zero with a place for today's plate", async () => {
      await expect(page.getByRole("img", { name: "0 day streak on the bar, with room for today" })).toBeVisible();
    });
    await check("Monday's lifts are squat and bench press", async () => {
      await expect(page.getByRole("heading", { name: "Monday’s lifts" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Squat" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Bench press" })).toBeVisible();
    });
    await check("nothing runs off the side of a phone", async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });
  },
});
