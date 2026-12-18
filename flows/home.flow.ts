import { defineFlow, expect } from "builtwright";

export default defineFlow({
  title: "Open the Starship homepage",
  description: "The site opens on Homeworld, and older Starship bookmarks still open the same entries.",
  run: async ({ page, check }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await check("the homepage opens Starship in Ship view", async () => {
      await expect(page).toHaveURL(/\/#ship$/);
      await expect(page.getByRole("heading", { name: "Bryce DesBrisay" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Enter the bridge" })).toBeVisible();
    });

    await page.goto("/starship.html?source=bookmark#course=mobile&orbit=ready&note=2");
    await check("older Starship links keep their destination and query parameters", async () => {
      await expect(page).toHaveURL(/\/\?source=bookmark#course=mobile&orbit=ready&note=2$/);
      await expect(page.getByRole("heading", { name: "Ready.net", exact: true })).toBeVisible();
      await expect(page.locator("#bridge-lead")).toContainText("shared React component library");
    });
  },
});
