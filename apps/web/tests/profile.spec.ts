import { test, expect } from "@playwright/test";

test("private profile, editor, synced avatar, preview, publishing and revocation", async ({page}, info) => {
  const profile = {
    handle: "pixelbuilder", displayName: "", profession: "", location: "", bio: "",
    availability: "", skills: [], website: "", linkedin: "", github: null as string | null,
    avatar: null, isPublic: false, revision: 1,
  };
  await page.route("**/api/v1/auth/session", route => route.fulfill({json: {user: {login: "dev", handle: profile.handle}}}));
  await page.route("**/api/v1/me/profile", route => {
    const req = route.request();
    if (req.method() === "PATCH") {
      expect(req.headers()["x-gitfinity"]).toBe("1");
      const { revision, changes } = req.postDataJSON();
      expect(revision).toBe(profile.revision);
      if ("showGithub" in changes) profile.github = changes.showGithub ? "dev" : null;
      Object.assign(profile, changes);
      profile.revision++;
    }
    return route.fulfill({ json: profile });
  });
  const visitor = "/u/" + profile.handle;
  await page.route("**/api/v1/users/*", route => route.fulfill(profile.isPublic
    ? { json: profile } : { status: 404, json: {error: "not_found"} }));
  const view = (name: string) => page.getByRole("radio", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto(visitor);
  await expect(page.getByText("Profile unavailable")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("Private profile")).toBeVisible();
  await view("Profile").press("ArrowRight");
  await expect(view("Room")).toBeChecked();
  await view("Room").press("End");
  await expect(view("Avatar studio")).toBeChecked();
  await view("Avatar studio").press("Home");
  await expect(view("Profile")).toBeChecked();
  await page.screenshot({path: "test-results/blank-" + info.project.name + ".png", fullPage:true});
  await button("Edit profile").click();
  await page.getByLabel("Display name").fill("Ada Miller");
  await page.getByLabel("Profession").fill("Frontend engineer");
  await page.getByLabel("Location").fill("Kolkata, India");
  await page.getByLabel("Availability").selectOption("Open to collaborate");
  await page.getByLabel("Bio").fill("I build accessible interfaces and small tools for open source teams.");
  await page.getByLabel("Skills").fill("React, TypeScript, Node.js, PostgreSQL");
  await button("Add skill").click();
  await page.getByLabel("Website").fill("https://example.com");
  await page.getByRole("switch").check();
  await page.getByRole("switch").scrollIntoViewIfNeeded();
  const panel = page.getByRole("dialog");
  for (const control of [panel.getByRole("heading"), button("Save changes")]) {
    await expect(control).toBeInViewport({ ratio: 1 });
  }
  const switchBox = await page.getByRole("switch").boundingBox();
  const saveBox = await button("Save changes").boundingBox();
  expect(switchBox!.y + switchBox!.height).toBeLessThan(saveBox!.y);
  await page.screenshot({path:"test-results/editor-" + info.project.name + ".png"});
  await button("Save changes").click();
  await expect(page.getByRole("heading", {name:"Ada Miller"})).toBeVisible();
  await button("Customize avatar").click();
  await button("Bob").click();
  await button("Mint").click();
  await button("Save avatar").click();
  await expect(page.getByText("Avatar saved to your profile.")).toBeVisible();
  await page.reload();
  await view("Avatar studio").click();
  await expect(button("Bob")).toHaveAttribute("aria-pressed", "true");
  await expect(button("Mint")).toHaveAttribute("aria-pressed", "true");
  await view("Profile").click();
  await button("Preview").click();
  expect(profile.isPublic).toBe(false);
  await expect(button("Edit profile")).toHaveCount(0);
  await button("Publish profile").click();
  await expect(page.getByText("Public profile")).toBeVisible();
  await page.reload();
  await expect(button("Make private")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:"test-results/profile-" + info.project.name + ".png",fullPage:true});
  await page.goto(visitor);
  await expect(page.getByRole("link",{name:"GitHub", exact:true})).toHaveAttribute("href","https://github.com/dev");
  await expect(button("Edit profile")).toHaveCount(0);
  await button("Visit room").click();
  await expect(view("Room")).toBeChecked();
  await expect(button("Edit room")).toHaveCount(0);
  await page.goto("/");
  await button("Make private").click();
  await expect(page.getByText("Private profile")).toBeVisible();
  await page.goto(visitor);
  await expect(page.getByText("Profile unavailable")).toBeVisible();
});

test("profile animations respect reduced motion without adding playback controls", async ({page}) => {
  await page.route("**/api/v1/users/dev", route => route.fulfill({ json: {
    handle:"dev", displayName:"Pixel Developer", profession:"Full Stack", location:"Kolkata",
    availability:"Open to work", skills:["React"], avatar:null, website:"", linkedin:"",
    bio:"Open source and pixel art.", projects:[{title:"Project", description:"A developer tool."}],
  } }));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/u/dev");
  const scene = page.locator(".miniature");
  await expect(scene).toHaveCSS("animation-name", "drift-room");
  await expect(page.getByRole("button", {name:/pause|play|resume/i})).toHaveCount(0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.reload();
  await expect(scene).toHaveCSS("animation-name", "none");
  await expect(page.getByRole("button", {name:/pause|play|resume/i})).toHaveCount(0);
  await expect(page.locator(".project-summary")).toContainText("A developer tool.");
});
