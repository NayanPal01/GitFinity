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

test("choose a complete look, undo randomizing and keep later edits", async ({page}) => {
  await page.goto("/studio");
  const pick = page.getByRole("radio", { name: "Ember look" });
  await pick.click();
  await expect(pick).toBeChecked();
  const action = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(action("Ponytail")).toHaveAttribute("aria-pressed", "true");
  await action("Randomize").click();
  await action("Undo").click();
  await expect(pick).toBeChecked();
  await action("Randomize").press("Enter");
  await action("Ocean").click();
  await expect(action("Undo")).toHaveCount(0);
  await action("Save avatar").click();
  await page.reload();
  await expect(action("Ocean")).toHaveAttribute("aria-pressed", "true");
});

test("studio fits the available width without WebGL", async ({page, isMobile}) => {
  if (!isMobile) await page.setViewportSize({width: 1910, height: 883});
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, canvas, args) {
        return args[0] === "webgl2" ? null : Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.goto("/studio");
  const panel = page.locator(".studio");
  await expect(panel).toBeVisible();
  await expect(page.locator(".micro-slats")).toBeAttached();
  expect((await panel.boundingBox())!.width).toBeGreaterThan(page.viewportSize()!.width * .78);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (!isMobile) await expect(page.getByRole("button", {name: "Save avatar"})).toBeInViewport({ratio: 1});
});
