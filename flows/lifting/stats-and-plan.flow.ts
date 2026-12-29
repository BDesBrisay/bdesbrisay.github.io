import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Race 2020 and change the plan",
  description: "Stats set today's squat beside the 2020 chart. The plan takes a new lift, and it shows up in the workout.",
  run: async ({ page, check }) => {
    await page.getByRole("button", { name: "Say it" }).click();
    await page.getByRole("textbox", { name: "What did you do?" }).fill("squat 240 for 5, 5, 5");
    await page.getByRole("button", { name: "Read it" }).click();
    await page.getByRole("button", { name: "Log it" }).click();
    await page.getByRole("button", { name: "Stats" }).click();
    await check("stats say how far today's squat is from the 2020 best of 255", async () => {
      await expect(page.getByText("Squat: 15 lb to go to match your 2020 best of 255.")).toBeVisible();
      await expect(page.getByRole("heading", { name: "You against 2020" })).toBeVisible();
    });
    await page.getByRole("button", { name: "Plan" }).click();
    await page.getByRole("button", { name: "Add a lift" }).first().click();
    await page.getByRole("combobox", { name: "Lift" }).nth(2).selectOption({ label: "Row" });
    await page.getByRole("button", { name: "Today" }).click();
    await check("a lift added to Monday's plan appears in Monday's workout", async () => {
      await expect(page.getByRole("heading", { name: "Row" })).toBeVisible();
    });
  },
});
