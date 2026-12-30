import { expect, test } from "@playwright/test";

test("sign in, recover a taken username, restore session, sign out", async ({ page }, info) => {
  let user: { login: string; handle: string | null } | null = null;
  await page.route("**/api/v1/me/profile", route => route.fulfill({ json: {
    handle: user?.handle, displayName: "", bio: "", skills: [], website: "", linkedin: "", isPublic: false,
  } }));
  await page.route("**/api/v1/auth/**", async route => {
    const req = route.request();
    if (req.method() === "POST") expect(req.headers()["x-gitfinity"]).toBe("1");
    switch (new URL(req.url()).pathname.split("/").pop()) {
      case "session": return route.fulfill({ json: { user } });
      case "github": return route.fulfill({ json: { url: "https://github.com/login/oauth/authorize?state=test" } });
      case "handle":
        if (req.postDataJSON().handle === "taken") return route.fulfill({ status: 409, json: { error: "taken" } });
        user!.handle = req.postDataJSON().handle;
        return route.fulfill({ status: 201, json: { handle: user!.handle } });
      case "logout":
        user = null;
        return route.fulfill({ status: 204 });
      default: return route.abort();
    }
  });
  await page.route("https://github.com/login/oauth/authorize**", route => {
    user = { login: "pixel-developer", handle: null };
    return route.fulfill({ status: 303, headers: { location: "http://127.0.0.1:4173/" } });
  });
  await page.goto("/?auth=cancelled");
  await expect(page.getByRole("alert")).toContainText("cancelled");
  const login = page.getByRole("button", { name: "Get started with GitHub" });
  await login.click();
  const input = page.getByLabel("Choose your GitFinity username");
  await expect(input).toBeVisible();
  await page.screenshot({ path: "test-results/auth-" + info.project.name + ".png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await input.fill("taken");
  await page.getByText("Claim username").click();
  await expect(page.getByRole("alert")).toContainText("taken");
  await input.fill("PixelBuilder");
  await page.getByText("Claim username").click();
  await expect(page.getByRole("alert")).toContainText("private");
  await page.reload();
  await expect(page.getByRole("banner").getByText("@pixelbuilder")).toBeVisible();
  await expect(page.getByText("Private profile", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(login).toBeVisible();
  await page.reload();
  await expect(login).toBeVisible();
});
