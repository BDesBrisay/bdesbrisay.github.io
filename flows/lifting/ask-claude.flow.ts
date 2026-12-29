import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Let Claude read a messy note",
  description: "With an API key saved, a note the phone cannot fully read goes to Claude. If Claude cannot be reached, the phone's own reading is shown. The API is stubbed here.",
  run: async ({ page, check }) => {
    let sent: any = null;
    let up = true;
    await page.context().route("https://api.anthropic.com/**", async (route) => {
      if (!up) return route.fulfill({ status: 529, body: "{}" });
      sent = { key: route.request().headers()["x-api-key"], body: route.request().postDataJSON() };
      const set = { lift: "squat", weight: 225, reps: 5, rpe: null };
      const answer = { date: "2026-12-28", sets: [set, set, { ...set, reps: 4 }], moves: [], question: null };
      await route.fulfill({ json: { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(answer) }] }, headers: { "access-control-allow-origin": "*" } });
    });
    await page.getByRole("button", { name: "Setup" }).click();
    await page.getByText("Extra help with messy notes (optional)").click();
    await page.getByRole("textbox", { name: "Claude API key" }).fill("test-key");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const say = async () => {
      await page.getByRole("button", { name: "Say it" }).click();
      await page.getByRole("textbox", { name: "What did you do?" }).fill("squat 225 for 5, 5, 5 except the last one was only 4");
      await page.getByRole("button", { name: "Check and log" }).click();
    };
    await say();
    await check("Claude's reading counts the missed rep", async () => {
      await expect(page.getByRole("spinbutton", { name: "Reps" })).toHaveCount(3);
      await expect(page.getByRole("spinbutton", { name: "Reps" }).last()).toHaveValue("4");
      expect(sent.key).toBe("test-key");
      expect(sent.body.messages[0].content).toContain("except the last one");
    });
    await page.getByRole("button", { name: "Cancel" }).click();
    up = false;
    await say();
    await check("when Claude is down the phone's reading is shown with a warning", async () => {
      await expect(page.getByText("This is what the app read by itself.")).toBeVisible();
      await expect(page.getByRole("spinbutton", { name: "Reps" }).last()).toHaveValue("5");
    });
  },
});
