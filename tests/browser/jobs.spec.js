import { test, expect } from "@playwright/test";

test("jobs are searched from the resume, ranked, saved and tracked", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Find jobs" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await expect(page.getByRole("heading", { level: 1, name: "Jobs that fit your resume" })).toBeVisible();

  // The search is filled from the resume and runs by itself.
  await expect(page.getByLabel("Job title or keyword")).toHaveValue("Product Designer");
  await expect(page.getByLabel("City or region (optional)")).toHaveValue("London");
  const cards = page.getByTestId("job-card");
  await expect(cards).toHaveCount(3);
  // Best fit first, not the provider's order.
  await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText("Product Designer");
  await expect(cards.first()).toContainText("100%");
  await expect(cards.first()).toContainText("Mentions your skills: Figma, Research, Prototyping");
  await expect(cards.last().getByRole("heading", { level: 3 })).toHaveText("Office Manager");
  // No match, no badge; and every label points at a real field.
  await expect(cards.last()).not.toContainText("match");
  const orphans = await page.evaluate(() =>
    [...document.querySelectorAll("label[for]")]
      .filter((label) => !document.getElementById(label.htmlFor))
      .map((label) => label.textContent),
  );
  expect(orphans).toEqual([]);
  await expect(page.getByRole("combobox", { name: "Country" })).toBeVisible();
  const query = await page.evaluate(() => window.__jobQueries[0]);
  expect(Object.keys(query).sort()).toEqual(["country", "remoteOnly", "what", "where"]);

  // Apply goes to the listing in a new tab.
  const apply = cards.first().getByRole("link", { name: /^Apply for Product Designer at Lumen Labs/ });
  await expect(apply).toHaveAttribute("href", "https://jobs.example.com/listing/2");
  await expect(apply).toHaveAttribute("target", "_blank");
  await expect(apply).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByRole("link", { name: "Jobs by Adzuna" })).toBeVisible();

  await page.getByRole("button", { name: "Show more jobs" }).click();
  await expect(cards).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Show more jobs" })).toHaveCount(0);

  // Save one, mark another applied; both survive a reload.
  await page.getByRole("button", { name: "Save Senior Designer for later" }).click();
  await page.getByRole("button", { name: "Mark Product Designer as applied" }).click();
  await page.reload();
  await page.getByRole("tab", { name: "Saved (1)" }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Senior Designer");
  await page.getByRole("tab", { name: "Applied (1)" }).click();
  await expect(cards.first()).toContainText("Lumen Labs");
  await page.getByRole("button", { name: "Unmark Product Designer as applied" }).click();
  await expect(page.getByText("No applications tracked yet")).toBeVisible();

  // A search with no results, then a failure that can be retried.
  await page.getByRole("tab", { name: "Matches" }).click();
  await page.getByLabel("Job title or keyword").fill("zzz");
  await page.getByRole("button", { name: "Search jobs" }).click();
  await expect(page.getByText("No jobs found for that search")).toBeVisible();
  await page.evaluate(() => window.localStorage.setItem("mock.jobsFail", "1"));
  await page.getByLabel("Job title or keyword").fill("Designer");
  await page.getByRole("button", { name: "Search jobs" }).click();
  await expect(page.getByRole("alert")).toContainText("couldn't reach the job listings");
  await page.evaluate(() => window.localStorage.removeItem("mock.jobsFail"));
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(cards).toHaveCount(3);

  expect(errors).toEqual([]);
});

test("the jobs page fits a phone and is reachable from the dock", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/dashboard");
  await page.getByRole("navigation", { name: "Dashboard" }).getByRole("button", { name: "Jobs" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await expect(page.getByTestId("job-card")).toHaveCount(3);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByRole("navigation", { name: "Jobs" }).getByRole("button", { name: "Saved" }).click();
  await expect(page.getByText("Nothing saved yet")).toBeVisible();
});
