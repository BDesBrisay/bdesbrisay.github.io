import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Collect visits in the Jobs log",
  description: "Use the same Jobs log from orbit and on the ground, read each project and revisit Homeworld.",
  slow: true,
  timeout: 120000,
  run: async ({page, check}) => {
    const faults: string[] = [];
    page.on("pageerror", e => faults.push(e.message));
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.setViewportSize({width:390, height:844});
    await page.goto("/starship.html#orbit=fulcrum");
    const tracker=page.locator("#tracker");
    await check("each of the twelve project entries opens with its logo and one mission button", async () => {
      await expect(page.locator("#flight-deck #tracker")).toBeInViewport();
      await expect(tracker).toHaveAccessibleName(/Jobs log, 1 of 12 visited, 0 of 12 jobs complete/);
      await tracker.click();
      const jobs=page.locator("#job-list button");
      await expect(jobs).toHaveCount(12);
      await expect(page.locator("#homeworld")).toBeInViewport();
      await expect(jobs.first()).toHaveAttribute("data-project","harvix");
      await expect(jobs.last()).toHaveAttribute("data-project","fulcrum");
      await expect(page.locator('#job-list [data-visited="true"]')).toHaveCount(1);
      const rows=await jobs.evaluateAll(elements=>elements.map(b=>({
        year:Number(b.querySelector(".when")?.textContent),
        y:b.getBoundingClientRect().top
      })));
      expect(rows.every((row,i)=>i===0||(rows[i-1].year<=row.year&&rows[i-1].y<row.y))).toBe(true);
      await page.locator("#log-chart").click();
      await expect(page.locator("#atlas")).toBeVisible();
      await page.locator("#close-chart").click();
      for (let i=0;i<12;i++) {
        await tracker.click();
        await jobs.nth(i).click();
        await expect(page.locator("#stop-image")).toBeVisible();
        await expect.poll(()=>page.locator("#stop-image").evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
        await expect(page.locator("#entry-details .description").first()).toBeVisible();
        await expect(page.locator("#mission-screen button, #flight-log .lc-frame, #tracker .lc-frame")).toHaveCount(0);
        await expect(page.locator("#flight-deck #beam-down")).toHaveAccessibleName(/Send the away team.*Beam down/i);
        await expect(page.locator("#beam-down")).toBeInViewport({ratio:.98});
      }
    });
    await check("the complete Ready entry scrolls while the away action stays put", async () => {
      await tracker.click();
      await expect(page.locator('#job-list [data-visited="true"]')).toHaveCount(12);
      await page.locator('#job-list [data-project="ready"]').click();
      await expect(page.locator("#stop-title")).toHaveText("Ready.net");
      const entry=page.locator("#stop-reading");
      await expect(page.locator(".read-depth")).toBeVisible();
      const beam=await page.locator("#beam-down").boundingBox();
      const text=await entry.boundingBox(),log=await tracker.boundingBox();
      expect(beam!.x+beam!.width/2).toBeCloseTo(195,0);
      expect(beam!.y).toBeGreaterThan(text!.y+text!.height);
      expect(beam!.y+beam!.height).toBeLessThan(log!.y);
      await entry.evaluate(el=>el.scrollTop=el.scrollHeight);
      await expect(page.locator(".bridge-notes a").last()).toBeInViewport();
      await expect(page.locator("#beam-down")).toBeInViewport({ratio:.99});
      await page.locator("#beam-down").click();
      await expect(page.locator(".bar #tracker")).toBeInViewport();
      await expect(page.locator("#tracker [data-corner]")).toHaveCount(0);
      await expect(page.locator("#job-bar .lc-frame #job-tag")).toContainText("Ready.net");
      await page.locator("#settings-toggle").click();
      await expect(page.locator("#settings")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator("#settings")).toBeHidden();
    });
    await check("the small phone has a solid rounded task rail and one combined departure button",async () => {
      await page.setViewportSize({width:320,height:568});
      await expect(page.locator("#job-tag")).toContainText("0 m / 14 m");
      const fits=await page.locator("#job-tag").evaluate(el=>el.scrollWidth<=el.clientWidth);
      expect(fits).toBe(true);
      const bar=page.locator("#job-bar");
      await expect(bar).toHaveCSS("background-image","none");
      expect(await bar.evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(25);
      const skip=page.getByRole("button",{name:"Skip job"});
      const a=await tracker.boundingBox(), b=await skip.boundingBox(), settings=await page.locator("#settings-toggle").boundingBox();
      expect(a!.x+a!.width).toBeLessThan(b!.x);
      expect(b!.height).toEqual(settings!.height);
      await skip.click();
      await expect(page.locator("#back")).toBeHidden();
      await expect(page.locator("#again .bcopy")).toBeVisible();
      await expect(page.locator("#again")).toHaveAccessibleName("Restart");
      await expect(page.locator("#onward")).toHaveAccessibleName("Next planet, beam me up");
      await expect(page.locator("#onward")).toBeInViewport();
      await expect(tracker).toHaveAccessibleName(/12 of 12 visited, 0 of 12 jobs complete/);
      await page.locator("#again").click();
    });
    await check("the same log can take the crew straight from a mission to the bio", async () => {
      await expect(page.locator("#job-tag")).toBeVisible();
      await page.keyboard.press("j");
      await page.locator("#homeworld").click();
      await expect(page).toHaveURL(/#orbit=bio$/);
      await expect(page.locator("#stop-title")).toHaveText("Bryce DesBrisay");
      await expect(page.locator("#stop-reading")).toHaveJSProperty("scrollTop",0);
      await expect(page.locator("#previous-stop")).toBeHidden();
      await expect(page.locator("#beam-down")).toBeHidden();
      const next=page.locator("#next-stop");
      await expect(next).toBeInViewport();
      const radii=await next.evaluate(el=>{
        const css=getComputedStyle(el);
        return [css.borderTopLeftRadius,css.borderTopRightRadius];
      });
      expect(radii[0]).toBe(radii[1]);
      expect(parseFloat(radii[0])).toBeGreaterThanOrEqual(20);
      await page.reload();
      await expect(tracker).toHaveAccessibleName(/12 of 12 visited, 0 of 12 jobs complete/);
      await tracker.click();
      await expect(page.locator("#homeworld")).toHaveAttribute("data-visited","true");
      await expect(page.locator('#job-list [data-visited="true"]')).toHaveCount(12);
      await expect(page.locator("#job-list .earned-check")).toHaveCount(0);
      expect(faults).toEqual([]);
    });
  },
});
