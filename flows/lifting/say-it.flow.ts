import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Log a workout in one sentence",
  description: "A spoken-style note turns into sets and a walk while it is being said, and one tap logs it. Anything can be fixed by hand.",
  run: async ({ page, check }) => {
    const note = page.getByRole("textbox", { name: "What did you do?" });
    await page.getByRole("button", { name: "Say it" }).click();
    await note.fill("squat two twenty five for five, five, five but I missed the last rep. bench one fifty five 3 by 5 and a 20 minute walk");
    await check("the sheet shows what it heard before anything is saved", async () => {
      await expect(page.getByRole("listitem").filter({ hasText: "Squat" })).toContainText("225 × 5, 5, 4");
      await expect(page.getByRole("listitem").filter({ hasText: "Bench press" })).toContainText("155 × 5, 5, 5");
      await expect(page.getByRole("listitem").filter({ hasText: "Walk" })).toContainText("20 min");
    });
    await page.getByRole("button", { name: "Log it", exact: true }).click();
    await check("one tap loads today's plate and logs it all", async () => {
      await expect(page.getByRole("img", { name: "1 day streak on the bar", exact: true })).toBeVisible();
      await expect(page.getByText("Squat 225 × 5, 5, 4")).toBeVisible();
    });
    await page.reload();
    await check("the log is still there after a reload", async () => {
      await expect(page.getByText("Bench press 155 × 5, 5, 5")).toBeVisible();
    });
    await page.getByRole("button", { name: "Say it" }).click();
    await note.fill("yesterday curls 30 for 10, 10");
    await page.getByRole("button", { name: "Fix by hand" }).click();
    await page.getByRole("spinbutton", { name: "Reps" }).last().fill("8");
    await page.getByRole("button", { name: "Log it", exact: true }).click();
    await check("a fixed note lands on the right day", async () => {
      await expect(page.getByText("Curl 30 × 10, 8")).toBeVisible();
      await expect(page.getByRole("img", { name: "2 day streak on the bar", exact: true })).toBeVisible();
    });
  },
});
