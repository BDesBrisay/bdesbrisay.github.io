import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Explore the résumé by project",
  slow: true,
  description: "A visitor uses the star chart to find mobile work, reads a project immediately and follows the same route through the bridge and landing site.",
  run: async ({ page, check }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/starship.html");
    await check("the launch screen offers the guided tour and project chart", async () => {
      await expect(page.getByText("Tour my résumé", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Explore projects" })).toBeVisible();
    });
    await page.getByRole("button", { name: "Explore projects" }).click();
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
      await page.getByRole("button", { name: "Full résumé entry" }).click();
      await expect(page.locator("#entry-details")).toContainText("component library");
    });
    await page.getByRole("button", { name: "Back to brief" }).click();
    await page.getByRole("button", { name: "Developer tools" }).click();
    await page.getByRole("button", { name: "Climb the tower" }).click();
    await page.getByRole("button", { name: "Climb ↑" }).click();
    await page.getByRole("button", { name: "Install dish" }).click();
    await check("the dish starts the family call with direct access to the next mobile project", async () => {
      await expect(page.locator("#wash-tip")).toHaveText("Wi-Fi online");
      await expect(page.locator("#onward")).toContainText("Appearix");
      await expect(page.locator("#mission-screen")).toBeHidden();
    });
    await page.getByRole("button", { name: "View project" }).click();
    await page.getByRole("button", { name: "Star chart" }).click();
    await page.getByRole("button", { name: "Founder", exact: true }).click();
    await page.keyboard.press("Escape");
    await check("dismissing another course keeps the chosen field note and the original route", async () => {
      await expect(page.locator(".bridge-notes [aria-pressed=true]")).toHaveText("Developer tools");
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
      await expect(page.locator("#stop-type")).toHaveText("Mobile / 02");
      await expect(page.locator("#route-label")).toHaveText("Mobile");
    });
    await expect(page).toHaveURL(/#course=mobile&orbit=ready&note=2$/);
    await page.reload();
    await check("a link to a specific field note restores that story on the bridge", async () => {
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
      await page.locator(".bridge-notes [aria-pressed=true]").click();
      await expect(page).toHaveURL(/#course=mobile&orbit=ready$/);
      await expect(page.locator("#bridge-lead")).toContainText("subscriber portal");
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
