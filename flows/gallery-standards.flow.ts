import { defineFlow, expect } from "builtwright";

// Every room says who it is about in the same way.
const rooms = ["Fulcrum", "Greenline Trading", "InspectMind.ai", "Ready.net", "Howlix", "Donedingo", "Soapely", "Appearix", "Presearch", "Magnify.Progress", "Real Identities", "Harvix"];

export default defineFlow({
  title: "Every room names its company the same way",
  slow: true,
  timeout: 180000,
  description: "In `/gallery.html` each project room has the company's logo, its name on one line, a tagline, the job and dates, and a plaque that hangs clear of the floor. The names are the same size and typeface in every room.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 1180, height: 700 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [], looks = new Set<string>(), html = page.locator("html"), wall = page.locator(".wall:visible");
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/gallery.html#fulcrum");
    await check("all twelve rooms have a logo, a one-line name, a tagline, the job, the dates and a plaque clear of the floor", async () => {
      for (const [i, name] of rooms.entries()) {
        const title = wall.locator(".title"), logo = wall.locator(".mark img"), plate = wall.locator(".plate");
        await expect(title).toHaveText(name, { timeout: 30000 });
        await expect(wall).toHaveCSS("opacity", "1", { timeout: 30000 });
        expect(await logo.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
        for (const part of [title, logo, plate, wall.locator(".words > .tagline"), wall.locator(".words > .job .role"), wall.locator(".words > .job .dates")]) await expect(part).toBeInViewport({ ratio: .99 });
        const look = await title.evaluate(e => { const s = getComputedStyle(e); return { font: `${s.fontSize} ${s.fontWeight} ${s.fontFamily}`, lines: (e as HTMLElement).offsetHeight / parseFloat(s.fontSize) }; });
        expect(look.lines).toBeLessThan(1.3);
        looks.add(look.font);
        await expect(plate.locator(".about")).not.toBeEmpty();
        expect(Number(await wall.getAttribute("data-low")), `${name}: metres from the floor to the plaque`).toBeGreaterThan(.6);
        if (i < rooms.length - 1) await page.getByRole("button", { name: `Next room: ${rooms[i + 1]}` }).click();
      }
    });
    await check("all twelve names are one size in one typeface", async () => { expect([...looks]).toHaveLength(1); });
    await check("no script errors along the way", async () => { expect(errors).toEqual([]); });
  }
});
