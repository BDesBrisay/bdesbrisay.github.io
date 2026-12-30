import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Race 2020 and change the plan",
  description: "Stats set today's squat beside the 2020 chart. Sets and reps change for every lift at once, a new lift goes into Monday, and another day's workout can be done today.",
  run: async ({ page, check }) => {
    await page.getByRole("button", { name: "Say it" }).click();
    await page.getByRole("textbox", { name: "What did you do?" }).fill("squat 240 for 5, 5, 5");
    await page.getByRole("button", { name: "Log it", exact: true }).click();
    await page.getByRole("button", { name: "Stats" }).click();
    await check("stats say how far today's squat is from the 2020 best of 255", async () => {
      await expect(page.getByText("Squat: 15 lb to go to match your 2020 best of 255.")).toBeVisible();
      await expect(page.getByRole("heading", { name: "You against 2020" })).toBeVisible();
    });
    await page.getByRole("button", { name: "Plan", exact: true }).click();
    await page.getByRole("button", { name: "3 × 8" }).click();
    await page.getByRole("button", { name: "Add a lift to Monday" }).click();
    await page.getByRole("button", { name: "Row", exact: true }).click();
    await page.getByRole("button", { name: "More: Sets" }).click();
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: "Today" }).click();
    await check("the new lift and the new reps are in Monday's workout", async () => {
      await expect(page.getByRole("button", { name: /Row 4 × 8/ })).toBeVisible();
      await expect(page.getByRole("button", { name: "Log set 1: 8 reps" })).toBeVisible();
    });
    await page.getByRole("button", { name: "Different workout" }).click();
    await page.getByRole("button", { name: /Wednesday’s lifts/ }).click();
    await check("Wednesday's workout can be done on a Monday", async () => {
      await expect(page.getByRole("heading", { name: "Wednesday’s lifts" })).toBeVisible();
    });
  },
});
