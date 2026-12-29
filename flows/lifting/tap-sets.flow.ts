import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Work through the plan by tapping",
  description: "Set a starting weight, tap each set as it is done, and let the plan decide Wednesday's and Friday's weight.",
  run: async ({ page, check }) => {
    await page.getByRole("spinbutton", { name: "Starting weight for Squat" }).fill("220");
    await page.getByRole("button", { name: "Set weight" }).first().click();
    await check("the app says which plates go on each side", async () => {
      await expect(page.getByText("45 + 35 + 5 + 2.5 a side")).toBeVisible();
    });
    for (const n of [1, 2, 3]) await page.getByRole("button", { name: `Log set ${n}, 5 reps` }).click();
    await check("each tap logs a set", async () => {
      await expect(page.getByText("Squat 220 × 5, 5, 5")).toBeVisible();
      await expect(page.getByText("3,300 lb moved")).toBeVisible();
    });
    await page.clock.setFixedTime(new Date(2026, 11, 30, 17, 30));
    await page.reload();
    await check("Wednesday is light, at 75 percent", async () => {
      await expect(page.getByText("Light day, 75% of 220")).toBeVisible();
      await expect(page.getByText("165lb")).toBeVisible();
    });
    await page.clock.setFixedTime(new Date(2027, 0, 1, 17, 30));
    await page.reload();
    await check("Friday goes up five pounds because Monday's reps were all made", async () => {
      await expect(page.getByText("You got every rep at 220, so up 5")).toBeVisible();
      await expect(page.getByText("225lb")).toBeVisible();
    });
  },
});
