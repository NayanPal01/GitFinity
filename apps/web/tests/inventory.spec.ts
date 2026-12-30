import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const profile = { handle: "pixelbuilder", avatar: null, website: "", linkedin: "", skills: [], projects: [], isPublic: false };
  await page.route("**/api/v1/auth/session", r => r.fulfill({json: {user: {login: "dev", handle: profile.handle}}}));
  await page.route("**/api/v1/me/profile", r => {
    expect(r.request().method()).toBe("GET");
    return r.fulfill({json: profile});
  });
  await page.route("**/api/v1/users/pixelbuilder", r => r.fulfill({json: {...profile, isPublic: true}}));
});

test("room inventory saves a private local layout, preserves essentials and supports reset", async ({page, isMobile}, info) => {
  const button = (name: string) => page.getByRole("button", { name, exact:true });
  const room = page.getByRole("radio", {name: "Room"});
  const editor = page.getByRole("dialog", {name: "Edit room"});
  const edit = button("Edit room");
  const lamp = button("Brass floor lamp");
  const save = button("Save room");
  await page.goto("/");
  await room.click();
  await edit.click();
  await expect(save).toBeDisabled();
  await expect(editor.getByText("Office chair")).toBeVisible();
  await expect(editor.getByText("Monstera")).toBeVisible();
  await expect(editor.getByRole("button", {name: /chair|monstera/i})).toHaveCount(0);
  await expect(editor.getByRole("button", {pressed:true})).toHaveCount(3);
  await expect(save).toBeInViewport({ratio:1});
  expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  if (isMobile) await lamp.tap();
  else await lamp.press("Space");
  await expect(lamp).toHaveAttribute("aria-pressed","false");
  await expect(editor.locator(".floor-light")).toHaveCount(0);
  await expect(editor.getByText("2 of 3 in room")).toBeVisible();
  await page.screenshot({path:"test-results/inventory-"+info.project.name+".png"});
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
  await expect(button("Floor lamp")).toBeVisible();

  await edit.click();
  await expect(lamp).toHaveAttribute("aria-pressed","true");
  for (const name of ["Brass floor lamp","String lights","Code sign"]) await button(name).click();
  await expect(editor.getByText("0 of 3 in room")).toBeVisible();
  await save.click();
  await expect(button("Floor lamp")).toHaveCount(0);
  await button("Open laptop projects").click();
  await button("Close projects").click();
  await page.reload();
  await room.click();
  await expect(button("Floor lamp")).toHaveCount(0);
  await button("Preview").click();
  await expect(edit).toHaveCount(0);
  await expect(button("Floor lamp")).toBeVisible();
  await button("Exit preview").click();
  await expect(button("Floor lamp")).toHaveCount(0);

  await edit.click();
  await button("Reset").click();
  await button("Cancel").click();
  await expect(button("Floor lamp")).toHaveCount(0);
  await page.goto("/u/pixelbuilder");
  await room.click();
  await expect(edit).toHaveCount(0);
  await expect(button("Floor lamp")).toBeVisible();

  await page.goto("/");
  await room.click();
  await edit.click();
  await button("Reset").click();
  await save.click();
  await expect(button("Floor lamp")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("gitfinity.room.v1.pixelbuilder"))).toBeNull();
});

test("corrupt or unavailable local storage cannot grant items or report a false save", async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem("gitfinity.room.v1.pixelbuilder", '{"chair":true,"lamp":"false","sign":true,"garland":false}');
    Storage.prototype.setItem = () => { throw new Error("Quota exceeded"); };
  });
  await page.goto("/");
  await page.getByRole("radio", {name:"Room"}).click();
  await page.getByRole("button", {name:"Edit room"}).click();
  const editor = page.getByRole("dialog");
  await expect(editor.getByText("3 of 3 in room")).toBeVisible();
  await editor.getByRole("button", {name:"String lights"}).click();
  await editor.getByRole("button", {name:"Save room"}).click();
  await expect(editor.getByRole("alert")).toContainText("Couldn’t save");
  await expect(editor.getByText("2 of 3 in room")).toBeVisible();
});
