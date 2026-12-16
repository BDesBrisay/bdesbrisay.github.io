import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Wash Pip’s car for Soapely",
  description: "One guided wash has a tip for finishing and two reactions for leaving. Restart, view the project, or go straight to the next stop.",
  run: async ({ page, check }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (/Shader Error|Survey scene unavailable/.test(message.text())) errors.push(message.text());
    });
    // Freeze the cutscene while the software renderer and evidence capture run.
    const start = new Date("2026-12-14T10:00:00Z");
    await page.setViewportSize({ width: 900, height: 600 });
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(+start + 1000));
    await page.goto("/starship.html#mission=soapely");
    const tick = async (ms = 550) => { await page.clock.fastForward(32); await page.clock.fastForward(ms); };
    const back = page.locator("#back");
    const field = page.locator("#wash-field");
    const job = page.locator("#wash-job");
    const meter = page.locator("#wash-progress");
    await tick();
    await check("the car wash opens immediately with one objective and an exit", async () => {
      await expect(page.locator("#wash-title")).toHaveText("Wash Pip’s car");
      await expect(page.locator("#wash-flat")).toBeHidden();
      await expect(page.locator("#local-map")).toBeHidden();
      await expect(back).toHaveText("Skip job");
      await expect(meter).toHaveJSProperty("value", 0);
    });
    await back.click();
    await tick(1400);
    await check("leaving a dirty car earns a complaint and no tip", async () => {
      await expect(job).toHaveAttribute("data-outcome", "left");
      await expect(page.locator("#wash-line")).toContainText("five-star review");
      await expect(page.locator("#wash-tip")).toHaveText("No tip");
      await expect(back).toHaveText("Back to bridge");
    });
    await back.click();
    await tick();
    await check("the optional project button opens the résumé without marking the wash complete", async () => {
      await expect(page.locator("#bridge-lead")).toBeHidden();
      await expect(page.locator("#entry-details")).toContainText("Soapely brings car washes and detailing");
      await expect(page.locator("#entry-details")).toContainText("Apollo + GraphQL");
      await expect(page.locator("#beam-down")).toHaveAccessibleName(/Send the away team.*Beam down/i);
    });
    await page.locator("#beam-down").click();
    await tick();
    await page.mouse.move(350, 305);
    await page.mouse.down();
    await page.mouse.move(480, 305);
    await tick(100);
    await page.mouse.up();
    const partial = await meter.evaluate((el: HTMLProgressElement) => el.value);
    await field.click({ position: { x: 480, y: 305 } });
    await check("spraying clean paint twice gives no extra credit", async () => {
      expect(partial).toBeGreaterThan(0);
      expect(partial).toBeLessThan(100);
      await expect(meter).toHaveJSProperty("value", partial);
    });
    await page.keyboard.press("Escape");
    await tick(1500);
    await check("leaving halfway gets a different reaction", async () => {
      await expect(job).toHaveAttribute("data-outcome", "partial");
      await expect(page.locator("#wash-line")).toContainText("clean side");
    });
    // Replay stays on the planet, even after a rotation.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.evaluate(() => innerWidth)).toBe(390);
    await tick(2200);
    await tick();
    await expect(page.locator("#again")).toBeInViewport();
    await page.locator("#again").click();
    await tick();
    await page.mouse.move(59, 410);
    await page.mouse.down();
    await page.mouse.move(340, 410);
    await page.mouse.move(340, 451);
    await page.mouse.move(43, 451);
    await page.mouse.up();
    await tick(1500);
    await check("two passes on a phone-sized screen reveal the blue car and a tip", async () => {
      await expect(job).toHaveAttribute("data-outcome", "clean");
      await expect(page.locator("#wash-tip")).toHaveText("+$20 tip");
      await expect(page.locator("#wash-line")).toBeInViewport();
      await expect(back).toBeHidden();
      await expect(page.locator("#again .bcopy")).toHaveText("Restart");
      await expect(page.locator("#onward small")).toHaveText("Beam me up");
    });
    await tick(1600);
    await tick();
    await expect(page.locator("#onward")).toHaveAttribute("title",/Appearix$/);
    await page.locator("#tracker").click();
    await expect(page.locator('[data-project="soapely"] .earned-check')).toBeVisible();
    await page.locator("#view-entry").click();
    await tick(850);
    await check("the project button keeps the original résumé and the earned replay after finishing", async () => {
      await expect(page).toHaveURL(/#orbit=soapely$/);
      await expect(page.locator("#beam-down")).toHaveAccessibleName(/Send the away team.*Beam down/i);
      await expect(page.locator("#next-stop")).toHaveAccessibleName("Next project, Appearix");
      await expect(page.locator("#entry-details")).toBeInViewport();
      await expect(page.locator("#flight-deck #tracker")).toHaveAccessibleName(/1 of 12 jobs/);
      expect(errors).toEqual([]);
    });
  },
});
