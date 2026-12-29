import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Bring in Watch workouts for free",
  description: "Workouts copied by a shortcut are pasted in from Setup. They join the streak once, however often they are pasted.",
  run: async ({ page, check }) => {
    const copied = "Dec 28, 2026 at 7:00 AM | Dec 28, 2026 at 7:42 AM | Outdoor Walk | 210.5 kcal\nDec 27, 2026 at 5:30 PM | Dec 27, 2026 at 6:45 PM | Basketball | 702";
    await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: { readText: async () => { throw new Error("not allowed"); } } }); });
    const paste = async () => {
      await page.getByRole("button", { name: "Setup" }).click();
      await page.getByRole("button", { name: "Bring in Watch workouts" }).click();
      await page.getByRole("button", { name: "Paste workouts" }).click();
      await page.getByRole("textbox", { name: "Copied workouts" }).fill(copied);
      await page.getByRole("button", { name: "Add workouts" }).click();
    };
    await paste();
    await page.getByRole("button", { name: "Today" }).click();
    await check("a walk and a game make a two day streak", async () => {
      await expect(page.getByRole("img", { name: "2 day streak on the bar", exact: true })).toBeVisible();
      await expect(page.getByText("75 min, 702 cal")).toBeVisible();
    });
    await paste();
    await check("pasting them again adds nothing", async () => {
      await expect(page.getByText("You already have all of those.")).toBeVisible();
    });
  },
});
