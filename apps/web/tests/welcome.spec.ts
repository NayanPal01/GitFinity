import { expect, test } from "@playwright/test";

test("guest can explore the starter room and try the studio", async ({page, isMobile}, info) => {
  await page.route("**/api/v1/auth/session", route => route.fulfill({json: {user: null}}));
  await page.goto("/");
  const lamp = page.getByRole("button", { name: "Floor lamp" });
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("group", { name: "Try the starter room" })).toBeVisible();
  await page.screenshot({path: "test-results/welcome-" + info.project.name + ".png", fullPage: true});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (isMobile) await lamp.tap();
  else await lamp.press("Space");
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  const guide = page.getByRole("button", { name: "How it works" });
  await guide.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide).toBeFocused();
  await page.getByRole("button", { name: "How projects work" }).click();
  await page.getByRole("button", { name: "Close guide" }).click();
  await page.getByRole("link", {name: "Try avatar studio"}).click();
  await expect(page.getByRole("heading", {name: "Avatar studio"})).toBeVisible();
  await page.getByRole("link", {name: "GitFinity home"}).click();
  await page.getByRole("button", {name: "Open avatar studio"}).click();
  await expect(page).toHaveURL(/\/studio$/);
});

test("room changes transfer to the guest studio and save only on request", async ({page}) => {
  await page.route("**/api/v1/auth/session", route => route.fulfill({json: {user: null}}));
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.getByRole("link", { name: /Twilight room/ }).click();
  await button("Curls").click();
  await button("Mint").click();
  await page.getByRole("link", { name: "Continue in studio" }).click();
  await expect(page).toHaveURL(/\/studio#look=/);
  await expect(button("Curls")).toHaveAttribute("aria-pressed", "true");
  await expect(button("Mint")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("gitfinity.avatar.v1"))).toBeNull();
  await button("Save avatar").click();
  await expect(page).toHaveURL(/\/studio$/);
  await page.goto("/studio#look=invalid");
  await expect(button("Curls")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(button("Mint")).toHaveAttribute("aria-pressed", "true");
});

test("slow and failed sessions keep a reduced-motion guest path", async ({page}) => {
  await page.emulateMedia({reducedMotion: "reduce"});
  let resume!: () => void;
  const paused = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/api/v1/auth/session", async route => {
    await paused;
    await route.fulfill({status: 503});
  });
  await page.goto("/");
  const loading = page.getByRole("status", {name: "Checking sign-in"});
  await expect(loading).toBeVisible();
  expect(await loading.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
  resume();
  await expect(page.getByRole("alert")).toContainText("unavailable");
  await page.getByRole("link", {name: "Try avatar studio"}).click();
  await expect(page.getByRole("button", {name:"Save avatar"})).toBeVisible();
});
