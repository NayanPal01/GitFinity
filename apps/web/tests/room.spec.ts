import { expect, test } from "@playwright/test";

test("room keeps the profile portrait, edits projects, and limits visitors to published work", async ({ page }, info) => {
  const profile = {
    handle: "pixelbuilder", displayName: "Sam", website: "", linkedin: "", skills: [],
    avatar: { style: 1, hair: 3, skin: 2, hoodie: 2 }, isPublic: false, revision: 1,
    projects: [] as { title: string; description: string; repository: string; demo: string }[],
  };
  await page.route("**/api/v1/auth/session", route => route.fulfill({json:{user:{login:"dev", handle:profile.handle}}}));
  await page.route("**/api/v1/me/profile", route => {
    const req = route.request();
    if (req.method() === "PATCH") {
      const { revision, changes } = req.postDataJSON();
      expect(revision).toBe(profile.revision);
      expect(req.headers()["x-gitfinity"]).toBe("1");
      Object.assign(profile, changes);
      profile.revision++;
    }
    return route.fulfill({ json: profile });
  });
  const visitor = "/u/" + profile.handle;
  await page.route("**/api/v1/users/*", route => route.fulfill(profile.isPublic
    ? { json: profile } : { status: 404, json: { error: "not_found" } }));
  const view = (name: string) => page.getByRole("radio", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const laptop = button("Open laptop projects");
  const dialog = page.getByRole("dialog");

  await page.goto("/");
  await expect(page.getByRole("img", { name: "Pixel avatar of pixelbuilder" })).toBeVisible();
  await view("Room").click();
  await expect(view("Room")).toHaveAttribute("aria-checked", "true");
  await expect(button("Floor lamp")).toHaveAttribute("aria-pressed", "true");
  await button("Floor lamp").click();
  await expect(button("Floor lamp")).toHaveAttribute("aria-pressed", "false");
  await button("Floor lamp").click();
  await button("Customize your character").click();
  await expect(button("Bob")).toHaveAttribute("aria-pressed", "true");
  await view("Room").click();
  await laptop.press("Enter");
  await expect(dialog).toContainText("Only you");
  await expect(button("Add project")).toBeVisible();
  for (const title of ["Atlas","Orbit","Lighthouse"]) {
    await button("Add project").click();
    await page.getByLabel("Project title").fill(title);
    await page.getByLabel("Description").fill("Built a tool to explore " + title + ".");
    await page.getByLabel("Repository URL").fill("https://github.com/example/" + title);
    await page.getByLabel("Demo URL").fill("https://example.org/");
    await button("Save project").click();
    await expect(dialog.getByRole("heading", {name:title})).toBeVisible();
  }
  await expect(button("Add project")).toHaveCount(0);
  await button("Move Orbit up").click();
  await expect(dialog.getByRole("article").first()).toContainText("Orbit");
  await button("Edit Orbit").click();
  await page.getByLabel("Project title").fill("Orbit Studio");
  await button("Save project").click();
  await button("Remove Lighthouse").click();
  await button("Keep project").click();
  await button("Remove Lighthouse").click();
  await button("Confirm removal").click();
  await expect(dialog.getByRole("article")).toHaveCount(2);
  const meter = button("Featured projects, 2 of 3 slots used");
  await meter.click();
  await expect(meter).toHaveAttribute("aria-expanded", "true");
  await expect(dialog.getByText("1 slot", {exact:true})).toBeVisible();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(dialog.locator(".context-meter__list")).toHaveCSS("background-color", "rgb(16, 16, 18)");
    await expect(dialog.locator(".context-meter__item").first()).toHaveCSS("color", "rgb(250, 250, 250)");
  }
  await page.screenshot({path:"test-results/project-meter-" + info.project.name + ".png"});
  await meter.click();
  await page.screenshot({path: "test-results/projects-" + info.project.name + ".png"});
  await page.keyboard.press("Escape");
  await expect(laptop).toBeFocused();
  await page.reload();
  await view("Room").click();
  await page.screenshot({path: "test-results/room-" + info.project.name + ".png", fullPage:true});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button("Preview").click();
  await laptop.click();
  await expect(button("Add project")).toHaveCount(0);
  await expect(button("Remove Atlas")).toHaveCount(0);
  await button("Close projects").click();
  await button("Publish profile").click();
  await expect(button("Make private")).toBeVisible();
  await page.goto(visitor);
  await expect(page.locator(".project-summary").first()).toContainText("Orbit Studio");
  await button("Featured projects (2)").click();
  await expect(dialog.getByRole("article").first()).toContainText("Orbit Studio");
  await button("Close projects").click();
  await view("Room").click();
  await laptop.click();
  await expect(dialog.getByRole("link").first()).toHaveAttribute("href", "https://github.com/example/Orbit");
  await expect(button("Add project")).toHaveCount(0);
  await button("Close projects").click();
  await button("View developer profile").click();
  await expect(view("Profile")).toHaveAttribute("aria-checked","true");
  await page.goto("/");
  await button("Make private").click();
  await expect(page.getByText("Private profile")).toBeVisible();
  await page.goto(visitor);
  await expect(page.getByText("Profile unavailable")).toBeVisible();
  await expect(view("Room")).toHaveCount(0);
});
