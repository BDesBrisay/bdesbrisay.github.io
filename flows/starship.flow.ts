import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Explore the résumé by project",
  slow: true,
  timeout: 180000,
  description: "A visitor uses the star chart to find mobile work, reads a project immediately and follows the same route through the bridge and landing site.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    // The first landing should also work with the large panorama unavailable.
    await page.route("**/starship/worlds/alpine.webp", route => route.abort());
    await page.goto("/");
    await check("Homeworld opens in Ship view with the bio, links, jobs and star chart", async () => {
      await expect(page).toHaveURL(/#ship$/);
      await expect(page.locator("#viewport canvas")).toHaveAttribute("data-camera","exterior");
      await expect(page.locator("#intro")).toBeHidden();
      await expect(page.locator("#stop-title")).toHaveText("Bryce DesBrisay");
      await expect(page.locator("#tracker")).toHaveAccessibleName(/Jobs log, 0 of 12 visited/);
      await expect(page.locator("#flight-deck #next-stop")).toHaveAccessibleName("Enter the bridge");
      await expect(page.getByRole("button", { name: /Engage · Mission tour/ })).toHaveCount(0);
      const simple=page.locator(".stop-links a").first();
      await expect(simple).toHaveText("Boring Resume");
      await expect(simple).toHaveAttribute("href", /simple\.html$/);
      const fills=await page.locator(".stop-links a").evaluateAll(links=>links.map(link=>getComputedStyle(link).backgroundColor));
      expect(new Set(fills).size).toBe(1);
      await expect(page.locator(".stop-links a")).toHaveCount(4);
      await expect(page.getByRole("button", {name:"Star chart"})).toBeVisible();
    });
    await page.getByRole("button", { name: "Enter the bridge" }).click();
    await check("boarding offers the next planet and leaves Ship view in the header", async () => {
      await expect(page).toHaveURL(/#orbit=bio$/);
      await expect(page.locator("#next-stop")).toHaveAccessibleName("Next planet, Fulcrum");
      await expect(page.locator("#next-name")).toHaveText("Next planet / Fulcrum");
      await expect(page.locator("header #back")).toHaveAccessibleName("Ship view");
      await expect(page.getByRole("button", { name: "Enter the bridge" })).toHaveCount(0);
    });
    await page.getByRole("button", { name: "Star chart" }).click();
    await page.getByRole("button", { name: "Mobile", exact: true }).click();
    await check("the mobile route contains the four projects with mobile experience", async () => {
      await expect(page.locator(".chart-world span")).toHaveText(["InspectMind.AI", "Ready.net", "Appearix", "Magnify.Progress"]);
    });
    await page.getByRole("button", { name: "InspectMind.AI", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await check("Ready.net previews the subscriber portal and opens a shareable chart selection", async () => {
      await expect(page.locator("#chart-excerpt")).toContainText("subscriber portal");
      await expect(page.getByRole("button", { name: "Ready.net", exact: true })).toBeFocused();
      await expect(page).toHaveURL(/#chart=mobile&project=ready$/);
    });
    await page.reload();
    await page.getByRole("button", { name: /Read project/ }).click();
    await check("the bridge opens at the second mobile project with the full résumé available", async () => {
      await expect(page.locator("#route-count")).toHaveText("02 / 4");
      await expect(page.locator("#stop-type")).toHaveText("Mobile / 02");
      await expect(page.locator("#stop-title")).toHaveText("Ready.net");
      await expect(page.locator("#entry-details")).toBeVisible();
      await expect(page.locator("#bridge-lead")).toBeHidden();
      await expect(page.locator("#read-more")).toHaveCount(0);
      await expect(page.locator("#flight-deck #beam-down:visible")).toHaveCount(1);
      await expect(page.locator("#flight-deck #tracker")).toHaveAccessibleName(/0 of 12 jobs/);
      await expect(page.locator("#entry-details")).toContainText("component library");
    });
    await page.getByRole("link", { name: "Developer tools" }).click();
    const canvas = page.locator("#viewport canvas");
    await check("the tower is ready while the reader is still on the bridge", async () => {
      await expect(canvas).toHaveAttribute("data-prepared", /^ready:main:/, {timeout: 10000});
      await expect(canvas).toHaveAttribute("data-camera", "bridge");
      await expect(page.locator("#assignment")).toBeHidden();
      await expect(page.locator("#vista-alpine")).toHaveJSProperty("naturalWidth", 640);
      await expect(page.getByRole("button", { name: /Send the away team.*Beam down/i })).toBeInViewport();
    });
    await page.getByRole("button", { name: /Send the away team.*Beam down/i }).click();
    const climb = page.getByRole("button", { name: "Climb", exact: true });
    const install = page.getByRole("button", { name: "Install", exact: true });
    await check("beaming down starts at ground level and releases the prepared scene", async () => {
      await expect(canvas).toHaveAttribute("data-camera", "surface");
      await expect(canvas).not.toHaveAttribute("data-prepared", /.+/);
      await expect(page.locator("#job-tag")).toContainText("0 m / 14 m");
      await expect(page.getByRole("button", {name: "Descend"})).toBeDisabled();
    });
    await climb.focus({timeout: 5000});
    await page.keyboard.down("Space");
    await expect(install).toBeVisible({timeout: 9000});
    await page.keyboard.up("Space");
    await check("the climb stops at the mast and requires a separate installation", async () => {
      await expect(page.locator("#onward")).toBeHidden();
      await expect(page.getByRole("button", {name:"Descend"})).toBeEnabled();
    });
    await install.focus();
    await page.keyboard.down("Enter");
    await expect(page.locator("#onward")).toBeVisible({timeout: 6500});
    await page.keyboard.up("Enter");
    await check("the dish starts the family call with direct access to the next mobile project", async () => {
      await expect(page.locator("#wash-tip")).toHaveText("Wi-Fi online");
      await expect(page.locator("#onward")).toHaveAttribute("title",/Appearix$/);
      await expect(page.locator("#mission-screen")).toBeHidden();
    });
    await page.getByRole("button", { name: "Back to bridge" }).click();
    await page.getByRole("button", { name: "Star chart" }).click();
    await page.getByRole("button", { name: "Founder", exact: true }).click();
    await page.keyboard.press("Escape");
    await check("dismissing another course keeps the chosen field note and the original route", async () => {
      await expect(page.locator(".bridge-notes [aria-current=location]")).toHaveText("Developer tools");
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
      await expect(page.locator("#stop-type")).toHaveText("Mobile / 02");
      await expect(page.locator("#route-label")).toHaveText("Mobile");
    });
    await expect(page).toHaveURL(/#course=mobile&orbit=ready&note=2$/);
    await page.reload();
    await check("a link to a specific field note restores that story on the bridge", async () => {
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
      await page.locator(".bridge-notes [aria-current=location]").click();
      await expect(page).toHaveURL(/#course=mobile&orbit=ready$/);
      await expect(page.locator("#bridge-lead")).toBeHidden();
      await expect(page.locator("#entry-details")).toContainText("subscriber facing");
    });
    await page.getByRole("button", { name: /Next project, Appearix/ }).click();
    await page.reload();
    await check("the next matching project stays selected after reload", async () => {
      await expect(page.locator("#stop-title")).toHaveText("Appearix");
      await expect(page.locator("#route-count")).toHaveText("03 / 4");
      expect(errors).toEqual([]);
    });
  },
});
