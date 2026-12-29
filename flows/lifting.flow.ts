import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Open the lifting app",
  description: "The first visit asks for days, lifts, sets and reps on one screen that is already filled in. One tap opens Monday's squat and bench.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.setFixedTime(new Date(2026, 11, 28, 17, 30)); // a Monday
    await page.goto("/lifting/");
    await check("the first screen is already filled in", async () => {
      await expect(page.getByRole("button", { name: "Wednesday" })).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByRole("button", { name: "3 × 5" })).toHaveAttribute("aria-pressed", "true");
    });
    await page.getByRole("button", { name: "Looks good, let’s lift" }).click();
    await check("one tap later, Monday's squat is ready with a weight on the bar", async () => {
      await expect(page.getByRole("heading", { name: "Monday’s lifts" })).toBeVisible();
      await expect(page.getByRole("button", { name: "165 pounds. Change it." })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Bench press" })).toBeVisible();
      await expect(page.getByRole("img", { name: "0 day streak on the bar, with room for today" })).toBeVisible();
    });
    await check("the button for the first set is on screen without scrolling", async () => {
      await expect(page.getByRole("button", { name: "Log set 1: 5 reps" })).toBeInViewport({ ratio: 1 });
    });
    await check("nothing runs off the side of a phone", async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });
  },
});
