import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Visit Homeworld from outside the ship",
  description: "Swivel from the forward console to the command seats, return to the ship, board again to visit the next planet and revisit a job from the same log on a phone.",
  slow: true,
  run: async ({ page, check }) => {
    const faults: string[] = [];
    page.on("pageerror", e => faults.push(e.message));
    page.on("console", m => {
      if (/Shader Error|GL_INVALID|could not initialize/.test(m.text())) faults.push(m.text());
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.clock.setFixedTime(new Date("2026-07-01T12:00:00Z"));
    await page.goto("/starship.html");
    const paragraph = page.locator("#stop-body p");
    const homeBio = "I started coding in fifth grade, about 15 years ago, and have spent the last 10 building software professionally. " +
      "I specialize in building startups from the ground up, handling everything from graphic and product design to full-stack web and mobile development.";
    await check("Homeworld shows the short bio in one paragraph", async () => {
      await expect(paragraph).toHaveCount(1);
      await expect(paragraph).toHaveText(homeBio);
    });
    const emblem = page.locator(".brand .insignia svg");
    await check("the ship insignia is visible in the header", async () => {
      await expect(emblem).toBeInViewport({ ratio: 1 });
      await expect(emblem.locator("path")).toBeVisible();
    });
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
    const board = page.getByRole("button", {name:"Enter the bridge"});
    const swivel = page.locator("#swivel");
    await check("Enter the bridge is the bottom-right action outside the scrolling bio", async () => {
      await expect(board).toHaveCount(1);
      await expect(board).toHaveAttribute("id", "next-stop");
      await expect(board).toBeInViewport({ ratio: 1 });
      await expect(screen.locator(".map-credit")).toBeVisible();
      await expect(screen.getByRole("button", {name:"Enter the bridge"})).toHaveCount(0);
      await expect(swivel).toBeHidden();
    });
    await board.click();
    await check("dragging turns the chair and Face forward restores the reading position", async () => {
      await expect(scene).toHaveAttribute("data-camera", "bridge");
      await expect(swivel).toHaveAccessibleName("Look around");
      await expect(emblem).toBeInViewport({ ratio: 1 });
      await expect(paragraph).toHaveText(homeBio);
      await expect(screen).toBeVisible();
      const before = await screen.boundingBox();
      const front = await scene.screenshot();
      await drag();
      await expect(swivel).toHaveAccessibleName("Face forward");
      await expect(screen).toBeHidden();
      expect((await scene.screenshot()).equals(front)).toBe(false);
      await swivel.click();
      await expect(screen).toBeVisible();
      expect(await screen.boundingBox()).toEqual(before);
      expect(await links()).toEqual(contacts);
      await scene.press("ArrowRight");
      await scene.press("ArrowRight");
      await expect(screen).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(screen).toBeVisible();
      await expect(page).toHaveURL(/#orbit=bio$/);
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
    await board.click();
    await check("boarding stops at Homeworld until Next planet starts the flight", async () => {
      await expect(page).toHaveURL(/#orbit=bio$/);
      await expect(tracker).toHaveAccessibleName(/0 of 12 visited/);
      await page.getByRole("button", { name: "Next planet, Fulcrum" }).click();
      await expect(page.locator("#stop-title")).toHaveText("Fulcrum");
      await expect(page.locator("#beam-down")).toBeInViewport();
      await expect(tracker).toHaveAccessibleName(/1 of 12 visited/);
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.clock.setFixedTime(new Date("2027-07-01T12:00:00Z"));
    await page.goto("/starship.html#ship");
    await check("both experience counts advance with the calendar on mobile", async () => {
      await expect(paragraph).toContainText("about 16 years ago");
      await expect(paragraph).toContainText("the last 11 building software professionally");
      await expect(screen.locator(".map-credit")).toBeInViewport({ ratio: 1 });
      await expect(emblem).toBeInViewport({ ratio: 1 });
    });
    await check("a phone can resume the last job or board the bridge at Homeworld", async () => {
      await expect(page.locator("#back")).toHaveAccessibleName("Bridge view");
      await expect(board).toBeInViewport({ ratio: 1 });
      await expect(tracker).toBeInViewport();
      await tracker.click();
      await expect(page.locator("#homeworld")).toHaveAttribute("aria-current", "page");
      await page.getByRole("button", { name: "Resume · Fulcrum" }).click();
      await expect(page.locator("#stop-title")).toHaveText("Fulcrum");
      await page.locator("#back").click();
      await expect(board).toBeInViewport();
      await board.click();
      await swivel.click();
      await expect(screen).toBeHidden();
      await expect(swivel).toBeInViewport();
      await swivel.click();
      await expect(screen).toBeVisible();
      await expect(page).toHaveURL(/#orbit=bio$/);
      await expect(page.locator("#next-stop")).toHaveAccessibleName("Next planet, Fulcrum");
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
      await board.click();
      await expect(page).toHaveURL(/#orbit=bio&course=mobile$/);
      await expect(page.locator("#next-stop")).toHaveAccessibleName("Next planet, InspectMind.AI");
      expect(faults).toEqual([]);
    });
  },
});
