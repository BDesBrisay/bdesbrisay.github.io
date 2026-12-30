import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Lift with one button",
  description: "Set the weight, then press the same button for every set. Later days work out their own weights from Monday's reps.",
  run: async ({ page, check }) => {
    await page.getByRole("button", { name: "165 pounds. Change it." }).click();
    await page.getByRole("spinbutton", { name: "Pounds" }).fill("220");
    await page.getByRole("button", { name: "Use this weight" }).click();
    await check("the app says which plates go on each side", async () => {
      await expect(page.getByRole("main").getByText("45 + 35 + 5 + 2.5 a side")).toBeVisible();
    });
    for (const n of [1, 2]) await page.getByRole("button", { name: `Log set ${n}: 5 reps` }).click();
    await page.getByRole("button", { name: "Got a different number" }).click();
    await page.getByRole("button", { name: "4", exact: true }).click();
    await check("the squat folds away and bench is next", async () => {
      await expect(page.getByRole("button", { name: /Squat 220 × 5, 5, 4/ })).toBeVisible();
      await expect(page.getByRole("button", { name: "115 pounds. Change it." })).toBeVisible();
    });
    await page.getByRole("button", { name: /Squat 220/ }).click();
    await page.getByRole("button", { name: "Set 3: 4 reps at 220. Change it." }).click();
    await page.getByRole("button", { name: "5", exact: true }).click();
    await page.getByRole("button", { name: /Bench press/ }).click();
    for (const n of [1, 2, 3]) await page.getByRole("button", { name: `Log set ${n}: 5 reps` }).click();
    await check("the last set brings up the summary, with the corrected rep counted", async () => {
      await expect(page.getByRole("heading", { name: "That’s the workout" })).toBeVisible();
      await expect(page.getByText("5,025", { exact: true })).toBeVisible();
    });
    await page.getByRole("button", { name: "Nice" }).click();
    await page.clock.setFixedTime(new Date(2026, 11, 30, 17, 30));
    await page.reload();
    await check("Wednesday is light, at 75 percent", async () => {
      await expect(page.getByText("Light day, 75% of 220.")).toBeVisible();
      await expect(page.getByRole("button", { name: "165 pounds. Change it." })).toBeVisible();
    });
    await page.clock.setFixedTime(new Date(2027, 0, 1, 17, 30));
    await page.reload();
    await check("Friday goes up five pounds because Monday's reps were all made", async () => {
      await expect(page.getByText("You got every rep at 220, so up 5.")).toBeVisible();
      await expect(page.getByText("Last time, Dec 28: 220 × 5, 5, 5")).toBeVisible();
      await expect(page.getByRole("button", { name: "225 pounds. Change it." })).toBeVisible();
    });
  },
});
