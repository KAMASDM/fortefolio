import { test, expect } from "@playwright/test";

const SITE = "https://makemyforte.com";

// Exactly one of each managed tag, whatever page we are on or came from.
const expectSingleHead = async (page) => {
  for (const selector of [
    "title",
    'meta[name="description"]',
    'meta[name="robots"]',
    'meta[property="og:title"]',
    'meta[property="og:type"]',
    'meta[name="twitter:card"]',
  ])
    await expect(page.locator(`head ${selector}`), selector).toHaveCount(1);
  expect(
    await page.locator('head link[rel="canonical"]').count(),
  ).toBeLessThanOrEqual(1);
};

const jsonLdTypes = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('head script[type="application/ld+json"]')].flatMap(
      (script) => {
        const data = JSON.parse(script.textContent);
        return (data["@graph"] || [data]).map((node) => node["@type"]);
      },
    ),
  );

test("blog index filters by topic and search, and opens a post with its own head tags", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/blogs");
  await expect(
    page.getByRole("heading", { level: 1, name: "Resume and career advice" }),
  ).toBeVisible();
  await expect(page).toHaveTitle(/MakeMyForte Blog$/);
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SITE}/blogs`,
  );
  expect(await jsonLdTypes(page)).toEqual(["Blog", "BreadcrumbList"]);
  await expectSingleHead(page);

  // Topic pills are links; each topic has its own canonical address.
  const topics = page.getByRole("navigation", { name: "Topics", exact: true });
  await topics.getByRole("link", { name: /^Cover letters/ }).click();
  await expect(page).toHaveURL(/\/blogs\/category\/cover-letters$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Cover letters" }),
  ).toBeVisible();
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SITE}/blogs/category/cover-letters`,
  );
  expect(await jsonLdTypes(page)).toEqual(["CollectionPage", "BreadcrumbList"]);
  await expectSingleHead(page);
  const cards = page.locator("main ul > li article");
  const inTopic = await cards.count();
  expect(inTopic).toBeGreaterThan(0);
  for (const label of await cards.locator("p").first().allTextContents())
    expect(label).toBe("Cover letters");

  // Searching narrows the list and is reflected in the URL.
  await page.getByRole("textbox", { name: "Search articles" }).fill("zzzz-no-such");
  await expect(page).toHaveURL(/\?q=zzzz-no-such$/);
  await expect(
    page.getByRole("heading", { name: "No articles match that search" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL(/\/blogs\/category\/cover-letters$/);
  // Search views are not separate pages for search engines.
  await page.goto("/blogs?q=cover");
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SITE}/blogs`,
  );
  await expect(page.getByRole("status").filter({ hasText: /matching “cover”/ })).toBeVisible();

  // The old query form of a topic link lands on the topic page.
  await page.goto("/blogs?category=cover-letters");
  await expect(page).toHaveURL(/\/blogs\/category\/cover-letters$/);

  // Open the first post from the list.
  const firstLink = cards.first().getByRole("link");
  const title = (await firstLink.textContent()).trim();
  const href = await firstLink.getAttribute("href");
  await firstLink.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("article .post-body h2").first()).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SITE}${href}`,
  );
  await expect(page.locator('head meta[property="og:type"]')).toHaveAttribute(
    "content",
    "article",
  );
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    /^index, follow/,
  );
  await expect(
    page.locator('head meta[property="article:published_time"]'),
  ).toHaveCount(1);
  expect(await jsonLdTypes(page)).toEqual(["BlogPosting", "BreadcrumbList"]);
  await expectSingleHead(page);
  // Dates are machine-readable, the contents list links to real anchors.
  await expect(page.locator("article header time").first()).toHaveAttribute(
    "datetime",
    /^\d{4}-\d{2}-\d{2}$/,
  );
  const anchor = await page
    .getByRole("navigation", { name: "On this page" })
    .getByRole("link")
    .first()
    .getAttribute("href");
  await expect(page.locator(`article .post-body ${anchor}`)).toHaveCount(1);
  // Sharing uses the canonical address.
  await expect(page.getByRole("link", { name: "Share on LinkedIn" })).toHaveAttribute(
    "href",
    new RegExp(encodeURIComponent(`${SITE}${href}`).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  );
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Link copied" })).toBeVisible();

  // Client-side navigation replaces the head tags instead of piling up.
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Blog" }).click();
  await expect(page).toHaveURL(/\/blogs$/);
  await expect(page.locator('head meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('head meta[property="article:published_time"]')).toHaveCount(0);
  expect(await jsonLdTypes(page)).toEqual(["Blog", "BreadcrumbList"]);
  await expectSingleHead(page);
  expect(errors).toEqual([]);
});

test("blog pages fit a 320px screen and links inside an article use the router", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/blog/how-long-should-a-resume-be");
  await expect(page.locator("article .post-body")).toBeVisible();
  for (const path of ["/blog/how-long-should-a-resume-be", "/blogs"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
  await page.goto("/blog/how-long-should-a-resume-be");
  await page.evaluate(() => (window.__sameDocument = true));
  await page.locator("article .post-body a[data-internal]").first().click();
  await expect(page).toHaveURL(/\/blog\/(?!how-long-should-a-resume-be)[a-z0-9-]+$/);
  await expect(page.locator("h1")).toHaveCount(1);
  // No full page load happened.
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true);
});

test("unknown blog posts and unknown URLs show a not-found page marked noindex", async ({
  page,
}) => {
  await page.goto("/blog/this-post-does-not-exist");
  await expect(
    page.getByRole("heading", { level: 1, name: "Article not found" }),
  ).toBeVisible();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await expect(page.locator('head link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('head script[type="application/ld+json"]')).toHaveCount(0);
  await expect(page).toHaveTitle("Page not found | MakeMyForte");
  await expectSingleHead(page);
  await expect(page.getByRole("link", { name: "Browse the blog" })).toHaveAttribute(
    "href",
    "/blogs",
  );

  await page.goto("/definitely/not-a-page");
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await page.goto("/blogs/category/not-a-topic");
  await expect(
    page.getByRole("heading", { level: 1, name: "Topic not found" }),
  ).toBeVisible();

  // Leaving a not-found page restores indexable tags.
  await page.getByRole("link", { name: "Browse the blog" }).click();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    /^index, follow/,
  );
  // Private areas are never indexable.
  await page.goto("/dashboard");
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await expect(page.locator('head link[rel="canonical"]')).toHaveCount(0);
});

test("home and static pages carry their own title, canonical and structured data", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute("href", `${SITE}/`);
  expect(await jsonLdTypes(page)).toEqual([
    "Organization",
    "WebSite",
    "WebApplication",
    "FAQPage",
  ]);
  // The FAQ structured data matches the questions on the page.
  const questions = await page.evaluate(() =>
    [...document.querySelectorAll('head script[type="application/ld+json"]')]
      .map((script) => JSON.parse(script.textContent))
      .find((data) => data["@type"] === "FAQPage")
      .mainEntity.map((item) => item.name),
  );
  for (const question of questions)
    await expect(page.locator("#faq").getByText(question, { exact: true })).toHaveCount(1);
  await expectSingleHead(page);

  const seen = new Set([await page.title()]);
  for (const path of [
    "/about-us",
    "/our-team",
    "/contact-us",
    "/privacy-policy",
    "/terms-and-conditions",
    "/copyright",
  ]) {
    await page.goto(path);
    await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE}${path}`,
    );
    // The privacy page still repeats the brand name as a second h1.
    if (path !== "/privacy-policy") await expect(page.locator("h1")).toHaveCount(1);
    else await expect(page.locator("h1").first()).toBeVisible();
    expect(await jsonLdTypes(page)).toEqual(["BreadcrumbList"]);
    await expectSingleHead(page);
    const title = await page.title();
    expect(seen.has(title), `duplicate title: ${title}`).toBe(false);
    seen.add(title);
  }
});

test("share link name can be edited, is checked for availability, and search listing is opt-in", async ({
  page,
}) => {
  await page.goto("/resume/demo?view=preview");
  await page.getByRole("button", { name: "Export / Print" }).click();
  await page.getByRole("menuitem", { name: /Publish Public Link/ }).click();
  const dialog = page.getByRole("dialog", { name: "Share your resume" });
  const name = dialog.getByLabel("Link name");
  const publish = dialog.getByRole("button", { name: /Publish resume|Update public copy/ });

  // Typing is normalised to lowercase letters, digits and hyphens.
  await name.fill("Alex M!");
  await expect(name).toHaveValue("alex-m");
  await name.fill("al");
  await expect(dialog.getByText("Use at least 3 characters.")).toBeVisible();
  await expect(publish).toBeDisabled();

  await name.fill("alex-m");
  const listing = dialog.getByRole("checkbox", { name: /Let search engines list this page/ });
  await expect(listing).not.toBeChecked();
  await publish.click();
  const link = dialog.getByLabel("Public resume link");
  await expect(link).toHaveValue(/\/r\/alex-m-[a-z0-9]{6}$/);
  const first = new URL(await link.inputValue()).pathname;
  const suffix = first.slice(-6);

  // Renaming keeps the random suffix; a name someone else holds is refused.
  await page.evaluate((taken) => {
    const slugs = JSON.parse(sessionStorage.getItem("test:slugs"));
    slugs[taken] = { uid: "someone-else", resumeId: "other" };
    sessionStorage.setItem("test:slugs", JSON.stringify(slugs));
  }, `taken-name-${suffix}`);
  await page.reload();
  await page.getByRole("button", { name: "Export / Print" }).click();
  await page.getByRole("menuitem", { name: /Publish Public Link/ }).click();
  await expect(name).toHaveValue("alex-m");
  await expect(link).toHaveValue(new RegExp(`${first}$`));
  await name.fill("taken-name");
  await expect(dialog.getByText(/already taken/)).toBeVisible();
  await expect(publish).toBeDisabled();
  await name.fill("alex-morgan-design");
  await expect(dialog.getByText(/^Available\./)).toBeVisible();

  // Opt in to search listing and apply both changes.
  await listing.check();
  await publish.click();
  const renamed = `/r/alex-morgan-design-${suffix}`;
  await expect(link).toHaveValue(new RegExp(`${renamed}$`));

  await page.goto(renamed);
  await expect(page.getByText("Published resume", { exact: true })).toBeVisible();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    "index, follow",
  );
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SITE}${renamed}`,
  );
  const profile = await page.evaluate(() =>
    JSON.parse(document.querySelector('head script[type="application/ld+json"]').textContent),
  );
  expect(profile["@type"]).toBe("ProfilePage");
  expect(profile.mainEntity).toMatchObject({ name: "Alex Morgan", jobTitle: "Product Designer" });
  // Phone was not shared, so it is not in the structured data either.
  expect(JSON.stringify(profile)).not.toContain("555 0100");

  // The previous link stopped working when it was renamed.
  await page.goto(first);
  await expect(page.getByText(/This resume isn't public/)).toBeVisible();
});
