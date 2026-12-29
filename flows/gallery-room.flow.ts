import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Page through the résumé, a room at a time",
  slow: true,
  timeout: 180000,
  description: "`/gallery.html` is a slideshow of rooms, each staged around one project's artwork with the words on the wall. A visitor can read the plaque, look closely or go to another room.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    // The needle and the misprint move every visit, so the flow asks the artwork where they are.
    for (const [file, name] of [["haystack", "needle: [nx, ny]"], ["specimen", "wrong"]]) {
      await page.route(`**/gallery-room/art/${file}.js`, async route => {
        const response = await route.fetch(), body = await response.text(), at = body.lastIndexOf(name);
        await route.fulfill({ response, body: body.slice(0, at) + `spot: (globalThis.spot = ${file === "haystack" ? "[nx, ny]" : "wrong"}), ` + body.slice(at) });
      });
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    const html = page.locator("html"), wall = page.locator(".wall:visible");
    const standing = async (room: string, mode = "room") => {
      await expect(html).toHaveAttribute("data-room", room, { timeout: 30000 });
      await expect(html).toHaveAttribute("data-mode", mode);
    };
    // Up close, the pointer's place in the frame is its place on the artwork.
    const touch = async (w: number, h: number, words: string) => {
      const [x, y] = await page.evaluate(() => (globalThis as any).spot as [number, number]);
      const box = (await page.locator("#view").boundingBox())!;
      const px = box.x + box.width * (.5 + x / (w + .2)), py = box.y + box.height * (.5 - y / (h + .2));
      await expect(async () => {
        await page.mouse.move(px, py);
        await page.mouse.click(px, py);
        await expect(page.locator("#aside")).toContainText(words, { timeout: 500 });
      }).toPass({ timeout: 20000 });
    };

    await page.goto("/gallery.html?presearch=A");
    await standing("profile");
    await check("the first room has the portrait, and the same bio and links as Starship", async () => {
      const year = new Date().getFullYear();
      await expect(page.locator("#status")).toContainText("Self-Portrait in ASCII");
      await expect(wall.getByRole("heading")).toHaveText("Bryce DesBrisay");
      await expect(wall).toContainText(`about ${year - 2011} years ago`);
      await expect(wall).toContainText(`the last ${year - 2016} building software`);
      await expect(wall.locator(".words > .links").getByRole("link")).toHaveText(["Boring Resume", "GitHub", "LinkedIn", "Contact me"]);
      await expect(page.locator("#ticks button")).toHaveCount(14);
      await expect(wall).toHaveCSS("opacity", "1");
    });
    await check("the light switch swaps the portrait for the computer, and back", async () => {
      const button = page.getByRole("button", { name: "Light switch" }), work = (name: string) => expect(html).toHaveAttribute("data-work", name, { timeout: 30000 });
      await work("portrait");
      await button.click();
      await work("crt");
      await button.click();
      await work("portrait");
      await expect(wall).toHaveCSS("opacity", "1");
    });
    await check("the whole bio is on the wall from the start, and stays there", async () => {
      await expect(wall.locator(".words > .about")).toContainText("I specialize in building startups from the ground up");
      await expect(wall.locator(".words > .about")).toBeInViewport({ ratio: .99 });
    });
    const plate = wall.locator(".plate"), width = async () => (await plate.boundingBox())!.width, far = await width();
    await wall.getByRole("button", { name: "Read the plaque for Bryce DesBrisay" }).click();
    await check("the plaque comes up close enough to read, all of it on screen", async () => {
      await standing("profile", "label");
      await expect(async () => expect(await width()).toBeGreaterThan(far * 3)).toPass({ timeout: 10000 });
      await expect(plate.getByText("Self-Portrait in ASCII")).toBeInViewport({ ratio: .99 });
      await expect(plate.getByRole("link", { name: "Contact me" })).toBeInViewport({ ratio: .99 });
    });
    await page.keyboard.press("Escape");
    await standing("profile");
    await page.getByRole("button", { name: "Next room: Fulcrum" }).click();
    await check("previous, next and every other control sit on one rail under the room", async () => {
      const rail = page.getByRole("navigation", { name: "Gallery" }), floor = (await page.locator("#view").boundingBox())!, strip = (await rail.boundingBox())!;
      expect(strip.y).toBeGreaterThanOrEqual(floor.y + floor.height - 1);
      expect(strip.y + strip.height).toBeCloseTo(640, 0);
      for (const name of [/^Previous room/, "Read the plaque", "Look closely", "All the work", /^Next room/]) await expect(rail.getByRole("button", { name }).first()).toBeInViewport({ ratio: 1 });
    });
    await check("the next room holds the newest project", async () => {
      await standing("fulcrum");
      await expect(page).toHaveURL(/#fulcrum$/);
      await expect(wall).toHaveCount(1);
      await expect(wall.locator(".words > .job .role")).toHaveText("Senior Software Engineer");
    });
    await page.mouse.move(480, 200);
    await page.mouse.wheel(0, 120);
    await check("one turn of the wheel moves one room", async () => { await standing("greenline"); });
    await page.keyboard.press("ArrowLeft");
    await standing("fulcrum");
    await page.keyboard.press("ArrowLeft");
    await standing("profile");
    await page.keyboard.press("ArrowLeft");
    await check("the arrow keys go both ways, and before the first room comes the last: all the work on one wall", async () => {
      await standing("all");
      await expect(wall.getByRole("button")).toHaveCount(13);
      for (const img of await wall.locator("img").all()) expect(await img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(300);
    });
    await wall.getByRole("button", { name: /Presearch/ }).click();
    await check("a picture on that wall opens its own room", async () => { await standing("presearch"); });
    await page.getByRole("button", { name: "Look closely" }).click();
    await standing("presearch", "close");
    await touch(3.6, 2.35, "needle");
    await check("the needle in the haystack can be found", async () => {
      await expect(page.locator("#aside")).toContainText("You found the needle");
    });
    await page.getByRole("button", { name: "Step back" }).click();
    await standing("presearch");

    await page.goto("about:blank");
    await page.goto("/gallery.html", { waitUntil: "commit" });
    await page.getByRole("button", { name: /^Next room/ }).click();
    await check("a press before the first room has loaded is kept, not lost", async () => { await standing("fulcrum"); await expect(wall).toHaveCSS("opacity", "1"); });

    await page.goto("about:blank");
    await page.goto("/gallery.html?realid=A#realid/closer");
    await standing("realid", "close");
    await touch(3.3, 2.08, "fake");
    await check("a shared link opens a close view, where the misprint can be spotted", async () => {
      await expect(page.locator("#aside")).toContainText("IDENTITLES");
    });

    await page.goto("about:blank");
    await page.goto("/gallery.html?choose#fulcrum");
    await standing("fulcrum");
    const tray = page.locator("#tray"), note = tray.getByLabel("Note about this artwork");
    const hung = (name: string) => expect(html).toHaveAttribute("data-work", name, { timeout: 30000 });
    await check("the picking page flips through every artwork for a room and remembers the choice", async () => {
      await expect(tray.locator(".chip:visible")).toHaveCount(5);
      await page.keyboard.press("4");
      await hung("erasure");
      await tray.getByRole("button", { name: "Pick this one" }).click();
      await note.fill("bigger");
      await page.reload();
      await standing("fulcrum");
      await hung("erasure");
      await expect(tray.getByRole("button", { name: "Picked" })).toBeVisible();
      await expect(note).toHaveValue("bigger");
    });
    await page.goto("about:blank");
    await page.goto("/gallery.html#fulcrum");
    await check("a visitor does not see the picking tray or an unpublished choice", async () => {
      await standing("fulcrum");
      await hung("birds");
      await expect(tray).toHaveCount(0);
    });

    await page.goto("about:blank");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/gallery.html#ready/label");
    await standing("ready", "label");
    const sheet = page.locator("#sheet");
    await check("on a phone the longest label opens over the room and scrolls", async () => {
      await expect(sheet).toContainText("shared React.js component library");
      await sheet.getByRole("link", { name: "Website" }).scrollIntoViewIfNeeded();
      await expect(sheet.getByRole("link", { name: "Website" })).toBeInViewport();
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide).toBeLessThanOrEqual(0);
    });
    await check("no script errors or missing files along the way", async () => { expect(errors).toEqual([]); });

    await page.goto("about:blank");
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext as any;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: any[]) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); } as any;
    });
    await page.goto("/gallery.html");
    await check("without WebGL the pictures and labels become a plain page", async () => {
      await expect(page.locator("#flat section")).toHaveCount(13);
      await expect(page.locator("#flat").getByRole("heading", { name: "Harvix" })).toBeAttached();
    });
  }
});
