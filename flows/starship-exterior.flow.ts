import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Visit Homeworld from outside the ship",
  description: "Switch between the fixed bridge and the orbiting ship, take the mission tour and revisit a job from the same log on a phone.",
  slow: true,
  run: async ({ page, check }) => {
    const faults: string[] = [];
    page.on("pageerror", e => faults.push(e.message));
    page.on("console", m => {
      if (/Shader Error|GL_INVALID|could not initialize/.test(m.text())) faults.push(m.text());
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/starship.html");
    const screen = page.locator("#mission-screen");
    const scene = page.locator("#viewport canvas");
    const tracker = page.locator("#flight-deck #tracker");
    const links = () => screen.locator(".stop-links a").evaluateAll(nodes =>
      nodes.map(node => [(node as HTMLAnchorElement).href, node.textContent]));
    const badge = () => page.locator(".brand").evaluate(el => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color, s.borderRadius, el.clientHeight];
    });
    await expect(screen).toBeVisible();
    const bio = await screen.innerText(), contacts = await links(), brand = await badge();
    const drag = async () => {
      await page.mouse.move(1120, 380);
      await page.mouse.down();
      await page.mouse.move(660, 275, { steps: 6 });
      await page.mouse.up();
    };
    await check("dragging the bridge leaves the résumé and forward console in place", async () => {
      await expect(scene).toHaveAttribute("data-camera", "bridge");
      const before = await screen.boundingBox();
      await drag();
      await scene.press("ArrowRight");
      await expect(screen).toBeVisible();
      expect(await screen.boundingBox()).toEqual(before);
    });
    await page.getByRole("button", { name: "Ship view" }).click();
    await check("Ship view keeps the badge, Homeworld bio, links, log and chart", async () => {
      await expect(page).toHaveURL(/#ship$/);
      await expect(scene).toHaveAttribute("data-camera", "exterior");
      expect(await badge()).toEqual(brand);
      expect(await screen.innerText()).toBe(bio);
      expect(await links()).toEqual(contacts);
      await expect(tracker).toBeInViewport();
      await expect(page.locator("#open-chart")).toBeInViewport();
      await expect(page.locator("#previous-stop")).toBeHidden();
      const before = await scene.screenshot();
      await drag();
      await scene.press("+");
      await expect.poll(async () => (await scene.screenshot()).equals(before)).toBe(false);
      await expect(screen).toBeVisible();
    });
    await page.getByRole("button", { name: "Engage · Mission tour", exact: false }).click();
    await check("Engage opens the first project before sending the away team", async () => {
      await expect(page.locator("#stop-title")).toHaveText("Fulcrum");
      await expect(page.locator("#beam-down")).toBeInViewport();
      await expect(tracker).toHaveAccessibleName(/1 of 12 visited/);
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/starship.html#ship");
    await check("a phone can resume the last job or board the bridge at Homeworld", async () => {
      await expect(page.locator("#back")).toHaveAccessibleName("Bridge view");
      await expect(page.locator("#next-stop")).toBeInViewport();
      await expect(tracker).toBeInViewport();
      await tracker.click();
      await expect(page.locator("#homeworld")).toHaveAttribute("aria-current", "page");
      await page.getByRole("button", { name: "Resume · Fulcrum" }).click();
      await expect(page.locator("#stop-title")).toHaveText("Fulcrum");
      await page.locator("#back").click();
      await page.locator("#back").click();
      await expect(page).toHaveURL(/#orbit=bio$/);
      await expect(page.locator("#next-stop")).toHaveAccessibleName("First job, Fulcrum");
      expect(await links()).toEqual(contacts);
    });
    await check("closing a shared chart restores the open view or gives a new visitor the selected course", async () => {
      const url = "/starship.html#chart=mobile&project=ready";
      await page.goto(url);
      await page.locator("#close-chart").click();
      await expect(page).toHaveURL(/#orbit=bio$/);
      await page.goto(url);
      await expect(page.locator("#chart-name")).toHaveText("Ready.net");
      await page.reload();
      await page.locator("#close-chart").click();
      await expect(page).toHaveURL(/#ship&course=mobile$/);
      await expect(page.locator("#stop-title")).toHaveText("Bryce DesBrisay");
      await expect(tracker).toBeInViewport();
      expect(faults).toEqual([]);
    });
  },
});
