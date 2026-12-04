import { test, expect } from "@playwright/test";

test("an employer registers, posts a job and reads an applicant's resume", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Post a job" }).click();
  await expect(page).toHaveURL(/\/employer$/);
  await expect(page.getByRole("heading", { level: 1, name: "Hire through MakeMyForte" })).toBeVisible();

  // Registration checks the details before saving.
  await page.getByRole("button", { name: "Create employer account" }).click();
  await expect(page.getByText("Enter your company name (2 to 100 characters).")).toBeVisible();
  await expect(page.getByLabel("Contact email")).toHaveValue("alex@example.com");
  await page.getByLabel("Company name").fill("Northwind Labs");
  await page.getByLabel("Website (optional)").fill("northwind.example");
  await page.getByRole("button", { name: "Create employer account" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Northwind Labs" })).toBeVisible();
  await expect(page.getByText("No jobs posted yet")).toBeVisible();

  // Post a job.
  await page.getByRole("button", { name: "Post a job" }).click();
  const dialog = page.getByRole("dialog", { name: "Post a job" });
  await dialog.getByRole("button", { name: "Post job" }).click();
  await expect(dialog.getByText("Enter the job title (3 to 120 characters).")).toBeVisible();
  await dialog.getByLabel("Job title").fill("UX Researcher");
  await dialog.getByLabel("City or region").fill("London");
  await dialog.getByLabel("Salary from").fill("40000");
  await dialog.getByLabel("Salary to").fill("52000");
  await dialog.getByLabel("Job description").fill("Plan and run user Research, then turn findings into Prototyping briefs.");
  await dialog.getByRole("button", { name: "Post job" }).click();
  await expect(dialog).toHaveCount(0);
  const posting = page.getByTestId("posting");
  await expect(posting).toHaveCount(1);
  await expect(posting).toContainText("UX Researcher");
  await expect(posting).toContainText("Open");
  await expect(posting.getByRole("button", { name: "0 applicants for UX Researcher" })).toBeVisible();

  // Someone applies (written straight into the mock store).
  await page.evaluate(() => {
    const state = JSON.parse(window.localStorage.getItem("mock.employer"));
    state.applications["post-1"] = {
      "applicant-1": { name: "Priya Shah", email: "priya@example.com", note: "I ran research at two startups.", resumeTitle: "Priya CV", appliedAt: Date.now() },
    };
    state.resumes["post-1"] = {
      "applicant-1": {
        resumeData: { personalInfo: { fullName: "Priya Shah", jobTitle: "UX Researcher", email: "priya@example.com" } },
        presentation: { template: "modern" },
      },
    };
    window.localStorage.setItem("mock.employer", JSON.stringify(state));
  });
  await page.reload();
  const applicants = page.getByRole("dialog", { name: "Applicants for UX Researcher" });
  const resume = page.getByRole("dialog", { name: "Priya Shah’s resume" });
  // Retried as a whole: the first time the dev server meets the resume
  // templates it may reload the page, which closes the dialog.
  await expect(async () => {
    if (!(await resume.isVisible())) {
      if (!(await applicants.isVisible()))
        await page.getByRole("button", { name: "1 applicant for UX Researcher" }).click();
      await expect(applicants.getByTestId("applicant")).toContainText("I ran research at two startups.");
      await expect(applicants.getByRole("link", { name: "priya@example.com" })).toHaveAttribute("href", "mailto:priya@example.com");
      await applicants.getByRole("button", { name: "View Priya Shah's resume" }).click();
    }
    await expect(resume.locator("#print-resume-root")).toContainText("Priya Shah", { timeout: 3000 });
  }).toPass({ timeout: 20000 });
  await resume.getByRole("button", { name: "All applicants" }).click();
  await applicants.getByRole("button", { name: "Close" }).click();

  // The employer sees their own posting among the jobs, but cannot apply to it.
  await page.goto("/jobs");
  await page.getByLabel("Job title or keyword").fill("UX researcher");
  await page.getByRole("button", { name: "Search jobs" }).click();
  const own = page.getByTestId("job-card").filter({ hasText: "UX Researcher" });
  await expect(own).toContainText("Northwind Labs");
  await expect(own.getByRole("link", { name: "Manage your posting" })).toHaveAttribute("href", "/employer");

  // Close, edit and delete.
  await page.goto("/employer");
  await page.getByRole("button", { name: "Close UX Researcher" }).click();
  await expect(posting).toContainText("Closed");
  await page.getByRole("button", { name: "Edit UX Researcher" }).click();
  const edit = page.getByRole("dialog", { name: "Edit job" });
  await expect(edit.getByLabel("Salary to")).toHaveValue("52000");
  await edit.getByLabel("Job title").fill("Senior UX Researcher");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(posting).toContainText("Senior UX Researcher");
  await expect(posting).toContainText("Closed");
  await page.getByRole("button", { name: "Delete Senior UX Researcher" }).click();
  await page.getByRole("dialog", { name: "Delete this job?" }).getByRole("button", { name: "Delete job" }).click();
  await expect(page.getByText("No jobs posted yet")).toBeVisible();

  expect(errors).toEqual([]);
});

test("a job seeker applies to a posted job with their resume and can withdraw", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => window.localStorage.setItem("mock.employerSeed", "1"));

  await page.goto("/jobs");
  await expect(page.getByRole("heading", { level: 2, name: "Hiring on MakeMyForte" })).toBeVisible();
  const card = page.getByTestId("job-card").filter({ hasText: "Kite Studio" });
  await expect(card).toContainText("Direct apply");
  await expect(card).toContainText("Mentions your skills: Figma, Research");
  // The job board listings are still there underneath.
  await expect(page.getByTestId("job-card")).toHaveCount(4);

  await card.getByRole("button", { name: "Apply with your resume for Brand Designer at Kite Studio" }).click();
  const dialog = page.getByRole("dialog", { name: /Apply for Brand Designer/ });
  // Contact details come from the resume.
  await expect(dialog.getByLabel("Your name")).toHaveValue("Alex Morgan");
  await expect(dialog.getByLabel("Email for replies")).toHaveValue("alex@example.com");
  await expect(dialog).toContainText("Kite Studio will receive a copy of this resume");
  await dialog.getByLabel("Email for replies").fill("nope");
  await dialog.getByRole("button", { name: "Send application" }).click();
  await expect(dialog.getByText("Enter the email address the employer should reply to.")).toBeVisible();
  await dialog.getByLabel("Email for replies").fill("alex@example.com");
  await dialog.getByLabel("Note to the employer (optional)").fill("I'd love to work on your brand.");

  // A refused write keeps the dialog open with what was typed.
  await page.evaluate(() => window.localStorage.setItem("mock.applyFail", "1"));
  await dialog.getByRole("button", { name: "Send application" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Your application was not sent");
  await page.evaluate(() => window.localStorage.removeItem("mock.applyFail"));
  await dialog.getByRole("button", { name: "Send application" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Application sent to Kite Studio.")).toBeVisible();
  await expect(card).toContainText("Applied");

  const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem("mock.employer")));
  expect(stored.applications["seed-1"]["test-user"]).toMatchObject({
    name: "Alex Morgan",
    email: "alex@example.com",
    note: "I'd love to work on your brand.",
  });
  expect(stored.resumes["seed-1"]["test-user"].resumeData.personalInfo.fullName).toBe("Alex Morgan");

  // It is listed under Applied after a reload, and can be withdrawn.
  await page.reload();
  await page.getByRole("tab", { name: "Applied (1)" }).click();
  await expect(page.getByTestId("job-card")).toContainText("Brand Designer");
  await page.getByRole("button", { name: "Withdraw your application for Brand Designer" }).click();
  await page.getByRole("dialog", { name: "Withdraw this application?" }).getByRole("button", { name: "Withdraw" }).click();
  await expect(page.getByText("No applications tracked yet")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Applied (0)" })).toBeVisible();

  expect(errors).toEqual([]);
});

test("the employer page fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/employer");
  await expect(page.getByRole("heading", { level: 2, name: "Register as an employer" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
