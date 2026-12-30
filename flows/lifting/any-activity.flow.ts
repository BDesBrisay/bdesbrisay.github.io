import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Keep the streak with any activity",
  description: "A basketball game counts as much as a lift. A mistake can be undone, and a missed day ends a short streak.",
  run: async ({ page, check }) => {
    const game = async () => {
      await page.getByRole("button", { name: "Basketball", exact: true }).click();
      await page.getByRole("button", { name: "45 min" }).click();
    };
    await game();
    await check("a game of basketball starts the streak", async () => {
      await expect(page.getByRole("img", { name: "1 day streak on the bar", exact: true })).toBeVisible();
    });
    await page.getByRole("button", { name: "Undo" }).click();
    await check("undo takes it back off", async () => {
      await expect(page.getByRole("img", { name: "0 day streak on the bar, with room for today" })).toBeVisible();
    });
    await game();
    await page.clock.setFixedTime(new Date(2026, 11, 29, 9));
    await page.reload();
    await check("the next morning the streak holds and waits for that day", async () => {
      await expect(page.getByRole("img", { name: "1 day streak on the bar, with room for today" })).toBeVisible();
    });
    await page.clock.setFixedTime(new Date(2026, 11, 30, 9));
    await page.reload();
    await check("a missed day resets a streak that has not earned a spotter", async () => {
      await expect(page.getByRole("img", { name: "0 day streak on the bar, with room for today" })).toBeVisible();
    });
  },
});
