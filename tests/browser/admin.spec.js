import { test, expect } from "@playwright/test";

const asAdmin = (page) =>
  page.addInitScript(() => window.localStorage.setItem("mock.admin", "1"));

test("a signed-in user who is not an admin is refused", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /^Hi, Alex/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin panel" })).toHaveCount(0);

  await page.goto("/admin/users");
  await expect(
    page.getByRole("heading", { name: "You don't have access" }),
  ).toBeVisible();
  await expect(page.getByText("Registered users")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to my resumes" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("an admin sees the numbers, opens a user and publishes an announcement", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await asAdmin(page);

  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Admin panel" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await expect(page.getByTestId("stat-users")).toHaveText("48");
  // Charts carry their numbers as a table for screen readers.
  await expect(
    page.getByRole("table", { name: "Sign-ups per day, last 30 days" }),
  ).toHaveCount(1);

  // Users: search, open the detail drawer, see metadata but no resume content.
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Users" })
    .click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await page.getByLabel("Search by name or email").fill("priya");
  await expect(page.getByRole("list", { name: "Users" }).getByRole("listitem")).toHaveCount(4);
  await page.getByRole("button", { name: "Open Priya Shah", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Account details" });
  await expect(drawer.getByText("priya.shah@example.com")).toBeVisible();
  await expect(drawer.getByText("Titles and dates only.")).toBeVisible();
  await drawer.getByRole("button", { name: "Delete account" }).click();
  const confirm = page.getByRole("dialog", { name: "Delete this account?" });
  await expect(confirm.getByRole("button", { name: "Delete permanently" })).toBeDisabled();
  await confirm.getByLabel("Type the email address to confirm").fill("priya.shah@example.com");
  await expect(confirm.getByRole("button", { name: "Delete permanently" })).toBeEnabled();
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Close account details" }).click();
  await expect(drawer).toBeHidden();

  // Content: the announcement validates its link, then saves.
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Content" })
    .click();
  await page.getByLabel("Show the announcement").check();
  await page.getByLabel("Announcement text").fill("New interview guides are live.");
  await page.getByLabel("Link (optional)").fill("javascript:alert(1)");
  await expect(page.getByRole("button", { name: "Save announcement" })).toBeDisabled();
  await page.getByLabel("Link (optional)").fill("/blogs");
  await page.getByRole("button", { name: "Save announcement" }).click();
  await expect(page.getByText("Announcement saved. It is now showing on the site.")).toBeVisible();

  // Built-in posts are listed read-only; an admin draft opens in the editor.
  await expect(page.getByText(/Built-in posts are edited in the code/)).toBeVisible();
  await page.getByRole("button", { name: /^Edit Five Questions/ }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Five Questions to Ask Your Interviewer");
  await page.getByLabel("Article (Markdown)").fill("## Safe\n\n<script>alert(1)</script> and **bold**");
  const preview = page.getByRole("region", { name: "Preview" });
  await expect(preview.getByRole("heading", { name: "Safe" })).toBeVisible();
  await expect(preview.getByText("<script>alert(1)</script> and")).toBeVisible();
  await expect(preview.locator("script")).toHaveCount(0);

  // The announcement now shows on the dashboard and can be dismissed.
  await page.goto("/dashboard");
  const bar = page.getByRole("complementary", { name: "Announcement" });
  await expect(bar).toContainText("New interview guides are live.");
  await expect(bar.getByRole("link", { name: "Learn more" })).toHaveAttribute("href", "/blogs");
  await bar.getByRole("button", { name: "Dismiss announcement" }).click();
  await expect(bar).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("using the editor records usage events without resume content", async ({
  page,
}) => {
  await page.goto("/resume/demo?view=preview");
  await expect(page.getByRole("button", { name: "Export / Print" })).toBeVisible();
  const events = await page.evaluate(() => window.__usageEvents || []);
  expect(events).toEqual(expect.arrayContaining(["resume_opened", "preview_opened"]));
  // An event is only ever a type from the fixed list.
  expect(events.every((event) => /^[a-z_]+$/.test(event))).toBe(true);
});

test("the admin panel fits a small phone and explains a missing server", async ({
  page,
}) => {
  await asAdmin(page);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/admin", "/admin/users", "/admin/content", "/admin/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: "Admin sections" })).toBeVisible();
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 2,
      ),
      `${path} has no horizontal overflow`,
    ).toBe(true);
  }
  // The dock reaches the sections that don't fit in the bar.
  await page.getByRole("button", { name: "More sections" }).click();
  await page.getByRole("link", { name: /^Published/ }).click();
  await expect(page).toHaveURL(/\/admin\/published$/);

  await page.evaluate(() => window.localStorage.setItem("mock.adminOffline", "1"));
  await page.goto("/admin/activity");
  await expect(
    page.getByText("Admin tools need the server functions. Start the app with `npx netlify dev`.").first(),
  ).toBeVisible();
});
