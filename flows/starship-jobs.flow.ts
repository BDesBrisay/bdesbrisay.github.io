import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Play a job on each world",
  slow: true,
  description: "Play the campaign in order, retry a trade, skip a shift and continue from the planet to the next project.",
  run: async ({ page, check }) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => {if (/Shader Error|Survey scene unavailable|GL_INVALID/.test(m.text())) errors.push(m.text());});
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const start = new Date("2026-12-15T09:00:00Z");
    await page.clock.install({ time: start });
    await page.goto("/starship.html#mission=fulcrum");
    const press = (name: string) => page.getByRole("button", {name, exact: true}).click({timeout: 7500});
    const ticket = page.locator("#wash-tip"), onward = page.locator("#onward");
    const next = async (id: string) => {
      await onward.click();
      await expect(page).toHaveURL(new RegExp("#orbit="+id+"$"));
      await page.locator("#beam-down").click();
      await expect(page).toHaveURL(new RegExp("#mission="+id+"$"));
    };
    await press("Flood");
    await expect(page.locator("#job-hint")).toContainText("orbit");
    await press("Falling objects");
    await check("the diner claim can be corrected before the next project", async () => {
      await expect(ticket).toHaveText("Claim filed");
      await expect(page.locator("#job-count span")).toHaveText("1 / 12 jobs");
      await expect(onward).toContainText("greenline.trading");
      await expect(page.locator("#flight-deck")).toBeHidden();
    });
    // Hold the price steady during Playwright's actionability checks. A loaded
    // software renderer can otherwise advance the market between reading and buying.
    await onward.click();
    await expect(page).toHaveURL(/#orbit=greenline$/);
    await expect(page.locator("#beam-down")).toBeInViewport();
    await page.clock.pauseAt(new Date(+start + 90000));
    await page.locator("#beam-down").click();
    await page.clock.fastForward(64);
    await press("Buy chips");
    const peak = await ticket.textContent();
    await page.locator("#again").click();
    await page.clock.fastForward(2600);
    await expect(page.locator("#job-actions button")).toHaveText("Buy · 1.00");
    await press("Buy chips");
    await page.clock.resume();
    await check("buying the dip earns more chips than buying high", async () => {
      expect(peak).toMatch(/^2 chips/);
      await expect(ticket).toHaveText("12 chips · 1.00 each");
    });
    await next("inspectmind");
    await press("Photograph crack");
    await check("finding the fracture saves the inspection photo offline", async () => {
      await expect(ticket).toHaveText("Saved offline");
    });
    await next("ready");
    await press("Climb ↑");
    await press("Skip job");
    await check("leaving halfway produces a specific reaction and never forces a recap", async () => {
      await expect(ticket).toHaveText("No dish");
      await expect(onward).toContainText("Howlix");
    });
    await next("blazebuddies");
    await press("Connect");
    await expect(ticket).toHaveText("Peer to peer");
    await next("donedingo");
    await press("Fuel the engines");
    await press("Seal the hatch");
    await expect(page.locator(".task-parent")).toContainText("2 / 3");
    await press("Pack the confetti");
    await check("all three subtasks finish the parent goal", async () => {
      await expect(ticket).toHaveText("✓ Launch rocket · 3/3");
    });
    // A direct hash change can skip the intermediate bridge entirely.
    await page.goto("/starship.html#mission=soapely");
    await page.locator("#wash-field").click({ position:{ x:195, y:422 }, timeout:5000 });
    await check("opening the wash directly from the launch ending accepts a first spray", async () => {
      await expect(page.locator("#wash-job")).not.toHaveAttribute("data-outcome", "won");
      await expect(page.locator("#wash-progress")).not.toHaveJSProperty("value", 0);
    });
    await press("Skip job");
    await next("appearix");
    await press("Scan Lunar Disco");
    await expect(page.locator(".ticket img")).toBeVisible();
    await expect(page.locator(".ticket")).toContainText("Lunar Disco");
    await press("Save & invite Rae");
    await check("the poster becomes a calendar invite in the game", async () => {
      await expect(ticket).toHaveText("On the calendar");
    });
    await next("presearch");
    for (const name of ["Ring","Spoon","Key"]) await press(name);
    await check("the crow collects the objects in any order for one simulated token", async () => {
      await expect(ticket).toHaveText("+1 PRE · demo");
    });
    await next("magnifyprogress");
    await press("Vote no");
    await expect(ticket).toContainText("Rejected");
    await page.locator("#again").click();
    await press("Vote yes");
    await expect(ticket).toContainText("Passed");
    await next("realid");
    for (let i=0; i<3; i++) await press("Let in");
    await expect(ticket).toHaveText("2 / 3 correct");
    await page.locator("#again").click();
    for(const eyes of [2,1,3]){
      const pass = await page.locator(".clue").innerText();
      await press(pass.includes(eyes+" eye") ? "Let in" : "Turn away");
    }
    await check("matching each guest catches the one fake club pass", async () => {
      await expect(ticket).toHaveText("3 / 3 correct");
      await expect(page.locator("#wash-job")).toHaveAttribute("data-outcome","won");
    });
    await next("harvix");
    await press("Zoom in");
    await press("Read plaque");
    await check("the last inscription leads to the end of the tour", async () => {
      await expect(page.locator("#wash-line")).toContainText("Made on Earth");
      await expect(page.locator("#job-count span")).toHaveText("10 / 12 jobs");
      await expect(onward).toHaveText("Finish tour →");
      expect(errors).toEqual([]);
    });
    await onward.click();
    await expect(page.locator("#engage-label")).toHaveText("Revisit my résumé");
  },
});
