import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/auth/session", route => route.fulfill({ json: { user: null } }));
});

test("choose, persist and reset a look", async ({ page, isMobile }, info) => {
  const errors: string[] = [];
  page.on("pageerror", err => errors.push(err.message));
  const response = await page.goto("/studio");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(button("Tousled")).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: "test-results/" + info.project.name + ".png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const name of ["Ponytail", "Bronze", "Copper", "Mint", "Save avatar"]) {
    if (isMobile) await button(name).tap();
    else await button(name).press("Enter");
  }
  await expect(page.getByRole("status")).toHaveText("Avatar saved in this browser.");
  await page.reload();
  await button("Bob").click();
  await button("Reset changes").click();
  for (const name of ["Ponytail", "Bronze", "Copper", "Mint"])
    await expect(button(name)).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("handles unavailable storage", async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new Error("Storage disabled"); }
  }));
  await page.goto("/studio");
  await page.getByRole("button", { name: "Save avatar" }).click();
  await expect(page.getByRole("status")).toContainText("Couldn't save");
});
