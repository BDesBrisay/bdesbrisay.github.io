import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Log a workout in one sentence",
  description: "A spoken-style note becomes sets and a walk. The lifter checks them, fixes one, and saves. A reload keeps them.",
  run: async ({ page, check }) => {
    await page.getByRole("button", { name: "Say it" }).click();
    await page.getByRole("textbox", { name: "What did you do?" }).fill("squat two twenty five for five, five, five then bench one fifty five 3 by 5 and a 20 minute walk");
    await page.getByRole("button", { name: "Read it" }).click();
    await check("the note is read as six sets and a walk", async () => {
      await expect(page.getByRole("spinbutton", { name: "Pounds" })).toHaveCount(6);
      await expect(page.getByRole("spinbutton", { name: "Pounds" }).first()).toHaveValue("225");
      await expect(page.getByRole("spinbutton", { name: "Pounds" }).last()).toHaveValue("155");
      await expect(page.getByRole("spinbutton", { name: "Minutes" })).toHaveValue("20");
    });
    await page.getByRole("spinbutton", { name: "Reps" }).nth(2).fill("4");
    await page.getByRole("button", { name: "Log it" }).click();
    await check("saving loads today's plate and logs the corrected sets", async () => {
      await expect(page.getByRole("img", { name: "1 day streak on the bar", exact: true })).toBeVisible();
      await expect(page.getByText("Squat 225 × 5, 5, 4")).toBeVisible();
    });
    await page.reload();
    await check("the log is still there after a reload", async () => {
      await expect(page.getByText("Squat 225 × 5, 5, 4")).toBeVisible();
      await expect(page.getByText("Bench press 155 × 5, 5, 5")).toBeVisible();
    });
  },
});
