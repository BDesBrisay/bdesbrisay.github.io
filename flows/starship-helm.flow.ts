import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Read the career log at the helm",
  description: "Use the same Career log from orbit and on the ground, read each project and revisit Homeworld.",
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
      await expect(tracker).toHaveAccessibleName(/0 of 12 jobs complete/);
      await tracker.click();
      const jobs=page.locator("#job-list button");
      await expect(jobs).toHaveCount(12);
      await expect(page.locator("#homeworld")).toBeInViewport();
      await page.locator("#log-chart").click();
      await expect(page.locator("#atlas")).toBeVisible();
      await page.locator("#close-chart").click();
      for (let i=0;i<12;i++) {
        if(i){
          await tracker.click();
          await jobs.nth(i).click();
        }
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
      await page.locator("#job-list button").nth(3).click();
      await expect(page.locator("#stop-title")).toHaveText("Ready.net");
      const entry=page.locator("#stop-reading");
      await expect(page.locator(".read-depth")).toBeVisible();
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
    await check("the job panel clears both utility buttons at 320 pixels, even after skipping",async () => {
      await page.setViewportSize({width:320,height:568});
      await expect(page.locator("#job-tag")).toContainText("0 m / 14 m");
      const fits=await page.locator("#job-tag").evaluate(el=>el.scrollWidth<=el.clientWidth);
      expect(fits).toBe(true);
      for(const action of ["Skip job","Beam me up"]){
        const button=page.getByRole("button",{name:action,exact:true});
        await expect(button).toBeVisible();
        const a=await tracker.boundingBox(), b=await button.boundingBox(), settings=await page.locator("#settings-toggle").boundingBox();
        expect(a!.x+a!.width).toBeLessThan(b!.x);
        expect(b!.height).toEqual(settings!.height);
        await button.click();
      }
      await expect(page.locator("#flight-deck #tracker")).toHaveAccessibleName(/0 of 12 jobs complete/);
    });
    await check("the same log can take the crew straight from a mission to the bio", async () => {
      await page.locator("#beam-down").click();
      await page.keyboard.press("j");
      await page.locator("#homeworld").click();
      await expect(page).toHaveURL(/#orbit=bio$/);
      await expect(page.locator("#stop-title")).toHaveText("Bryce DesBrisay");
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
      expect(faults).toEqual([]);
    });
  },
});
