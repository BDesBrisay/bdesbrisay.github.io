import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Play a job on each world",
  slow: true,
  timeout: 260000,
  description: "Play the campaign in order, trade a share, skip a shift and continue from the planet to the next project.",
  run: async ({ page, check }) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => {if (/Shader Error|Survey scene unavailable|GL_INVALID/.test(m.text())) errors.push(m.text());});
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const start = new Date("2026-12-15T09:00:00Z");
    await page.clock.install({ time: start });
    await page.goto("/#mission=fulcrum");
    const button = (name: string) => page.getByRole("button", {name, exact: true});
    const press = (name: string) => button(name).click({timeout: 5000});
    const walkTo = async (action: string, move = "Walk") => {
      await button(move).focus();
      await page.keyboard.down("Space");
      await expect(button(action)).toBeVisible({timeout: 20000});
      await page.keyboard.up("Space");
    };
    const ticket = page.locator("#wash-tip"), onward = page.locator("#onward");
    const next = async (id: string) => {
      await onward.click();
      await expect(page).toHaveURL(new RegExp("#orbit="+id+"$"));
      await page.locator("#beam-down").click();
      await expect(page).toHaveURL(new RegExp("#mission="+id+"$"));
    };
    await expect(button("Start report")).toBeInViewport({timeout:30000});
    await press("Start report");
    await press("Delivery van");
    await expect(page.locator("#job-hint")).toContainText("parking lot");
    await press("Diner roof");
    await page.locator(".clauses button").first().click();
    await expect(page.locator("#job-hint")).toContainText("orbit");
    await page.getByRole("button", { name:/Falling objects/ }).click();
    await press("Show coverage");
    await check("correct the diner report, find the clause and show the owner", async () => {
      await expect(ticket).toHaveText("Claim approved");
      await expect(page.locator(".bar #tracker")).toHaveAccessibleName(/1 of 12 jobs/);
      await expect(onward).toHaveAttribute("title",/greenline\.trading$/);
      await expect(page.locator("#flight-deck")).toBeHidden();
    });

    // Hold the clock still while checking the executed prices. The quote varies
    // on each play, but the selloff and recovery have predictable time ranges.
    await onward.click();
    await expect(page).toHaveURL(/#orbit=greenline$/);
    await expect(page.locator("#beam-down")).toBeInViewport();
    await page.clock.pauseAt(new Date(+start + 90000));
    await page.locator("#beam-down").click();
    const quote = async () => Number((await page.locator(".exchange b").innerText()).slice(1));
    await page.clock.fastForward(64);
    const first = await quote();
    await expect(button("Sell")).toBeDisabled();
    await page.clock.fastForward(63*118);
    const paid = await quote();
    await press("Buy");
    await expect(button("Buy")).toBeDisabled();
    await page.clock.fastForward(36*118);
    const sold = await quote();
    await press("Sell");
    await page.clock.resume();
    await check("the executed prices determine the profit on one simulated share", async () => {
      expect(paid).toBeLessThan(first-13);
      expect(sold).toBeGreaterThan(paid+18);
      await expect(ticket).toHaveText("+$"+(sold-paid).toFixed(2)+" · 1 share");
    });

    await next("inspectmind");
    await walkTo("Zoom in", "Row");
    await press("Zoom in");
    await press("Zoom out");
    await press("Zoom in");
    await press("Take photo");
    await check("row under the bridge, frame the crack and save the photo offline", async () => {
      await expect(ticket).toHaveText("Saved offline");
    });
    await next("ready");
    const altitude = async () => Number((await page.locator("#job-tag").innerText()).match(/(\d+) m\s*\//i)?.[1]);
    // Hold until the altitude shows the move happened: with a fixed hold, a stalled page could release Descend
    // late and land on the ground. Starting high leaves room for that.
    const holdUntil = async (action: string, there: (metres: number) => boolean) => {
      await button(action).focus();
      await page.keyboard.down("Space");
      await expect.poll(async () => there(await altitude()), {timeout: 15000, intervals: [50]}).toBe(true);
      await page.keyboard.up("Space");
    };
    await holdUntil("Climb", metres => metres >= 11);
    const height = await altitude();
    await holdUntil("Descend", metres => metres < height);
    const lower = await altitude();
    await press("Skip job");
    await check("reversing partway down and leaving gets a specific reaction", async () => {
      expect(lower).toBeLessThan(height);
      expect(lower).toBeGreaterThan(0);
      await expect(ticket).toHaveText("No dish");
      await expect(onward).toHaveAttribute("title",/Howlix$/);
    });
    await next("blazebuddies");
    const destination = (await page.locator("#job-title").textContent())!.split(" ").pop()!;
    await press("Pick up plug");
    await press(destination === "Lab" ? "Bridge" : "Lab");
    await expect(page.locator("#job-hint")).toContainText("Try the "+destination);
    await press(destination);
    await check("correct a misdial and connect the requested line", async () => {
      await expect(ticket).toHaveText("Peer to peer");
    });
    await next("donedingo");
    await press("Fuel engines");
    await press("Seal hatch");
    await expect(page.locator(".flight-list .check")).toHaveCount(2);
    await expect(page.locator(".flight-list input:checked")).toHaveCount(2);
    await expect(page.locator(".flight-list .check b").first()).toHaveCSS("text-decoration-line","line-through");
    await expect(button("Launch")).toHaveCount(0);
    await press("Load confetti");
    await expect(page.locator(".flight-list .check")).toHaveCount(3);
    await expect(page.locator(".flight-list input:checked")).toHaveCount(3);
    await expect(page.locator("#job-bar .lc-frame #job-tag")).toHaveText(/DoneDingo\s*\/\s*Preflight 3\/3/i);
    const rows=await page.locator(".flight-list span").evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().top));
    expect(rows[0]).toBeLessThan(rows[1]);
    expect(rows[1]).toBeLessThan(rows[2]);
    await press("Launch");
    await check("launch is separate and available only once all three tasks are done", async () => {
      await expect(ticket).toHaveText("Launch rocket · 3/3");
    });
    // A direct hash change can skip the intermediate bridge entirely.
    await page.goto("/#mission=soapely");
    await page.locator("#wash-field").click({ position:{ x:195, y:422 }, timeout:20000 });
    await check("opening the wash directly from the launch ending accepts a first spray", async () => {
      await expect(page.locator("#wash-job")).not.toHaveAttribute("data-outcome", "won");
      await expect(page.locator("#wash-progress")).not.toHaveJSProperty("value", 0);
    });
    await press("Skip job");
    await next("appearix");
    await press("Scan Lunar Disco");
    await expect(page.locator(".ticket img")).toBeVisible();
    await expect(page.locator(".ticket")).toContainText("Lunar Disco");
    await expect(page.locator(".ticket")).toContainText("20 going");
    await press("Save & invite Rae");
    await check("the poster becomes an in-game calendar invite with one more attendee", async () => {
      await expect(ticket).toContainText("21 going");
    });
    await next("presearch");
    await expect(page.locator(".buried.show")).toHaveCount(0);
    await press("Hint"); await press("Hint");
    await expect(page.locator(".buried.show")).toHaveCount(1);
    for (const name of ["Ring","Phone","Key"]) { await button(name).focus(); await page.keyboard.press("Enter"); }
    await check("find the objects in any order, with an optional hint, for a demo token", async () => {
      await expect(ticket).toHaveText("+1 PRE · demo");
    });
    await next("magnifyprogress");
    await walkTo("Submit ballot");
    await expect(button("Submit ballot")).toBeDisabled();
    await press("Yes");
    await press("No");
    await press("Submit ballot");
    await expect(ticket).toContainText("Rejected");
    await page.locator("#again").click();
    await walkTo("Submit ballot");
    await press("Yes");
    await press("Submit ballot");
    await check("a voter can revise the mark until submission and change the outcome", async () => {
      await expect(ticket).toContainText("Passed");
    });
    await next("realid");
    const flip = page.locator(".robot-pass");
    for (let i=0; i<3; i++) {
      await expect(button("Let in")).toBeDisabled();
      await flip.click();
      await press("Let in");
    }
    await expect(ticket).toHaveText("2 / 3 correct");
    await page.locator("#again").click();
    for(const eyes of [2,1,3]){
      await flip.click();
      const pass = await page.locator(".pass-back strong").innerText();
      await press(pass.toLowerCase().includes(eyes+" eye") ? "Let in" : "Turn away");
    }
    await check("flipping and matching each pass catches the fake", async () => {
      await expect(ticket).toHaveText("3 / 3 correct");
      await expect(page.locator("#wash-job")).toHaveAttribute("data-outcome","won");
    });
    await next("harvix");
    const q = await page.locator("#job-title").innerText();
    const book = /owls/i.test(q) ? "Birds" : /tides/i.test(q) ? "Oceans" : /plants/i.test(q) ? "Botany" : "Geology";
    await press(book==="Birds" ? "Botany" : "Birds");
    await expect(page.locator("#job-hint")).toContainText("different subject");
    await press(book);
    await expect(page.locator(".excerpt")).toContainText(book);
    await page.getByRole("button",{name:/Cite page/}).click();
    await check("cite the right textbook to finish the tour", async () => {
      await expect(ticket).toContainText(book+" · p.");
      await expect(page.locator(".bar #tracker")).toHaveAccessibleName(/10 of 12 jobs/);
      await expect(onward).toHaveAccessibleName("Finish tour, beam me up");
      expect(errors).toEqual([]);
    });
    await onward.click();
    await expect(page.locator("#engage-label")).toHaveText("Revisit my résumé");
  },
});
