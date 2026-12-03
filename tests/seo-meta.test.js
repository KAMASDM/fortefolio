import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { faqs } from "../src/content/faq";
import { CATEGORIES } from "../src/content/blog/categories";
import {
  adjacentPosts,
  filterPosts,
  mergePosts,
  normalizePost,
  relatedPosts,
  sortPosts,
  toIsoDate,
} from "../src/content/blog/posts-model";
import {
  blogIndexMeta,
  headTags,
  homeMeta,
  metaForPath,
  notFoundMeta,
  postMeta,
  publicResumeMeta,
  serializeJsonLd,
  staticPageMeta,
} from "../src/seo/meta";
import { BLOG_INDEX, HOME, isPrivatePath, STATIC_PAGES } from "../src/seo/routes";
import { absoluteUrl, normalizePath } from "../src/seo/site";
import { robotsTxt, sitemapEntries, feedXml } from "../generate-sitemap";

const post = (overrides = {}) =>
  normalizePost({
    slug: "a-post",
    title: 'How to Answer "Tell Me About Yourself" </script>',
    description: "A description that is long enough to be useful to a reader of the result.",
    category: "interviews",
    tags: ["interviews", "answers"],
    publishedAt: "2026-05-01",
    updatedAt: "2026-06-01",
    readMinutes: 6,
    body: "## One\n\ntext",
    ...overrides,
  });

const find = (tags, key, value) =>
  tags.filter((tag) => tag.attrs[key] === value).map((tag) => tag.attrs.content ?? tag.attrs.href);

describe("URLs", () => {
  it("uses one trailing-slash policy and drops query strings", () => {
    expect(normalizePath("/blogs/")).toBe("/blogs");
    expect(normalizePath("/blog/x?utm=1#top")).toBe("/blog/x");
    expect(normalizePath("/")).toBe("/");
    expect(absoluteUrl("/blogs/")).toBe("https://makemyforte.com/blogs");
    expect(absoluteUrl("/")).toBe("https://makemyforte.com/");
  });

  it("knows which paths are private", () => {
    for (const path of ["/dashboard", "/resume/abc", "/admin", "/admin/posts", "/preview-only/u/r", "/portfolio/u/r"])
      expect(isPrivatePath(path)).toBe(true);
    for (const path of ["/", "/blogs", "/blog/x", "/r/alex-k3x9wq", "/resumes-guide", "/administrator"])
      expect(isPrivatePath(path)).toBe(false);
  });
});

describe("page meta", () => {
  it("gives every static page a unique, sensibly sized title and description", () => {
    const pages = [HOME, BLOG_INDEX, ...STATIC_PAGES];
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
    for (const page of pages) {
      expect(page.title.length, page.path).toBeLessThanOrEqual(60);
      expect(page.description.length, page.path).toBeGreaterThanOrEqual(110);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
    }
    for (const category of CATEGORIES) {
      const meta = blogIndexMeta({ categoryId: category.id, posts: [post()] });
      expect(meta.title.length, category.id).toBeLessThanOrEqual(60);
      expect(meta.path).toBe(`/blogs/category/${category.id}`);
    }
  });

  it("emits exactly one of each singular tag, with absolute URLs", () => {
    for (const meta of [homeMeta(), staticPageMeta(STATIC_PAGES[0]), blogIndexMeta(), postMeta(post())]) {
      const tags = headTags(meta);
      for (const [key, value] of [
        ["name", "description"],
        ["name", "robots"],
        ["rel", "canonical"],
        ["property", "og:title"],
        ["property", "og:url"],
        ["property", "og:image"],
        ["name", "twitter:card"],
      ])
        expect(find(tags, key, value), value).toHaveLength(1);
      expect(find(tags, "rel", "canonical")[0]).toBe(absoluteUrl(meta.path));
      expect(find(tags, "property", "og:url")[0]).toBe(absoluteUrl(meta.path));
      expect(find(tags, "property", "og:image")[0]).toBe("https://makemyforte.com/og-default.png");
      expect(find(tags, "name", "twitter:card")[0]).toBe("summary_large_image");
      expect(find(tags, "name", "robots")[0]).toMatch(/^index, follow/);
    }
  });

  it("describes the home page without invented ratings or prices", () => {
    const [graph, faq] = homeMeta().jsonLd;
    const types = graph["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["Organization", "WebSite", "WebApplication"]);
    const text = JSON.stringify(homeMeta().jsonLd);
    expect(text).not.toMatch(/aggregateRating|"review"|ratingValue|"price"/);
    // The FAQ structured data is the visible FAQ, word for word.
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity.map((item) => [item.name, item.acceptedAnswer.text])).toEqual(
      faqs.map((item) => [item.q, item.a]),
    );
    const closing = readFileSync(`${process.cwd()}/src/components/Landing/Closing.jsx`, "utf8");
    expect(closing).toContain('from "../../content/faq"');
  });

  it("marks posts as articles with dates, section, tags and breadcrumbs", () => {
    const meta = postMeta(post());
    const tags = headTags(meta);
    expect(find(tags, "property", "og:type")).toEqual(["article"]);
    expect(find(tags, "property", "article:published_time")).toEqual(["2026-05-01T00:00:00.000Z"]);
    expect(find(tags, "property", "article:modified_time")).toEqual(["2026-06-01T00:00:00.000Z"]);
    expect(find(tags, "property", "article:section")).toEqual(["Interviews"]);
    expect(find(tags, "property", "article:tag")).toEqual(["interviews", "answers"]);
    const [article, crumbs] = meta.jsonLd;
    expect(article["@type"]).toBe("BlogPosting");
    expect(article.headline).toContain('"Tell Me About Yourself"');
    expect(article.author).toMatchObject({ "@type": "Organization" });
    expect(article.datePublished).toBe("2026-05-01T00:00:00.000Z");
    expect(crumbs.itemListElement.map((item) => item.item)).toEqual([
      "https://makemyforte.com/",
      "https://makemyforte.com/blogs",
      "https://makemyforte.com/blogs/category/interviews",
      "https://makemyforte.com/blog/a-post",
    ]);
  });

  it("serialises JSON-LD so a title cannot close the script element", () => {
    const text = serializeJsonLd(postMeta(post()).jsonLd[0]);
    expect(text).not.toContain("</script>");
    expect(JSON.parse(text).headline).toBe(post().title);
  });

  it("never indexes private, unknown or not-found pages", () => {
    for (const path of ["/dashboard", "/resume/x", "/admin/posts", "/preview-only/u/r", "/nope", "/blog/unknown", "/r/x-k3x9wq"]) {
      const tags = headTags(metaForPath(path));
      expect(find(tags, "name", "robots"), path).toEqual(["noindex, nofollow"]);
      expect(find(tags, "rel", "canonical"), path).toEqual([]);
    }
    expect(find(headTags(notFoundMeta()), "name", "robots")).toEqual(["noindex, nofollow"]);
    expect(find(headTags(blogIndexMeta({ categoryId: "interviews", posts: [] })), "name", "robots")).toEqual([
      "noindex, follow",
    ]);
  });
});

describe("public resume meta", () => {
  const record = (overrides = {}) => ({
    title: "My resume",
    publishedAt: 1780000000000,
    slug: "alex-morgan-product-designer-k3x9wq",
    resumeData: {
      personalInfo: {
        fullName: "Alex Morgan",
        jobTitle: "Product Designer",
        summary: "Designs things.",
        location: "London",
        linkedin: "linkedin.com/in/alex",
      },
    },
    ...overrides,
  });

  it("is noindex by default and has no structured data", () => {
    const meta = publicResumeMeta(record(), { slug: record().slug });
    expect(meta.title).toBe("Alex Morgan, Product Designer | Resume");
    expect(meta.robots).toBe("noindex, nofollow");
    expect(meta.jsonLd).toEqual([]);
    expect(meta.path).toBe("/r/alex-morgan-product-designer-k3x9wq");
  });

  it("adds ProfilePage data from shared fields only when the owner opts in", () => {
    const meta = publicResumeMeta(record({ indexable: true }), { slug: record().slug });
    expect(meta.robots).toBe("index, follow");
    const [profile] = meta.jsonLd;
    expect(profile["@type"]).toBe("ProfilePage");
    expect(profile.mainEntity).toMatchObject({
      "@type": "Person",
      name: "Alex Morgan",
      jobTitle: "Product Designer",
      address: { addressLocality: "London" },
      sameAs: ["https://linkedin.com/in/alex"],
    });
    // Email and phone were removed from the snapshot by the sharing options.
    expect(profile.mainEntity).not.toHaveProperty("email");
    expect(profile.mainEntity).not.toHaveProperty("telephone");
  });

  it("stays noindex without a slug or a name, even if opted in", () => {
    expect(publicResumeMeta(record({ indexable: true }), {}).robots).toBe("noindex, nofollow");
    const nameless = record({ indexable: true, resumeData: { personalInfo: {} } });
    expect(publicResumeMeta(nameless, { slug: "resume-k3x9wq" }).robots).toBe("noindex, nofollow");
  });
});

describe("posts model", () => {
  it("normalises admin posts (millisecond dates, object tags)", () => {
    const remote = normalizePost(
      { title: "T", description: "D", body: "word ".repeat(440), category: "job-search", tags: { 0: "a", 1: "b" }, publishedAt: Date.UTC(2026, 6, 4), updatedAt: Date.UTC(2026, 6, 9) },
      "remote",
      "from-admin",
    );
    expect(remote).toMatchObject({ slug: "from-admin", publishedAt: "2026-07-04", updatedAt: "2026-07-09", tags: ["a", "b"], readMinutes: 2, source: "remote", featured: false });
    expect(toIsoDate("2026-01-02T10:00:00Z")).toBe("2026-01-02");
    expect(normalizePost({ slug: "Bad Slug", title: "x" })).toBeNull();
    expect(normalizePost({ slug: "ok", title: "" })).toBeNull();
    expect(normalizePost({ slug: "ok", title: "x", status: "draft" })).toBeNull();
  });

  it("sorts featured first, then newest, with a stable tie-break", () => {
    const list = sortPosts([
      post({ slug: "b", publishedAt: "2026-01-01" }),
      post({ slug: "a", publishedAt: "2026-01-01" }),
      post({ slug: "old-featured", publishedAt: "2025-01-01", featured: true }),
      post({ slug: "new", publishedAt: "2026-02-01" }),
    ]);
    expect(list.map((item) => item.slug)).toEqual(["old-featured", "new", "a", "b"]);
  });

  it("merges admin posts and applies overrides to built-in posts", () => {
    const builtIn = [post({ slug: "one" }), post({ slug: "two" }), post({ slug: "three" })];
    const merged = mergePosts(
      builtIn,
      { extra: { title: "Extra", body: "x", category: "job-search", publishedAt: Date.UTC(2027, 0, 1) }, one: { title: "Replaced", body: "y", publishedAt: Date.UTC(2020, 0, 1) } },
      { two: { hidden: true, featured: false }, three: { hidden: false, featured: true } },
    );
    expect(merged.map((item) => item.slug)).toEqual(["three", "extra", "one"]);
    expect(merged.find((item) => item.slug === "one")).toMatchObject({ title: "Replaced", source: "remote" });
    expect(mergePosts(builtIn, null, undefined)).toHaveLength(3);
  });

  it("filters by category and words, and finds related and adjacent posts", () => {
    const list = [
      post({ slug: "a", title: "Cover letter openings", category: "cover-letters", tags: ["openings"], publishedAt: "2026-03-01" }),
      post({ slug: "b", title: "Cover letter endings", category: "cover-letters", tags: ["closings"], publishedAt: "2026-02-01" }),
      post({ slug: "c", title: "Interview answers", category: "interviews", tags: ["openings"], publishedAt: "2026-01-01" }),
      post({ slug: "d", title: "Unrelated", category: "job-search", tags: [], publishedAt: "2025-01-01" }),
    ];
    expect(filterPosts(list, { category: "cover-letters" }).map((item) => item.slug)).toEqual(["a", "b"]);
    expect(filterPosts(list, { query: "LETTER end" }).map((item) => item.slug)).toEqual(["b"]);
    expect(filterPosts(list, { query: "cover letters" }).map((item) => item.slug)).toEqual(["a", "b"]);
    expect(relatedPosts(list, list[0]).map((item) => item.slug)).toEqual(["b", "c"]);
    expect(adjacentPosts(list, list[1])).toMatchObject({ newer: { slug: "a" }, older: { slug: "c" } });
  });
});

describe("sitemap, robots and feed", () => {
  const posts = [post({ slug: "one", updatedAt: "2026-06-01" }), post({ slug: "two", category: "job-search", publishedAt: "2026-07-01", updatedAt: "2026-07-02" })];

  it("lists every indexable URL once, with real lastmod only", () => {
    const entries = sitemapEntries(posts);
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toEqual(expect.arrayContaining(["/", "/blogs", "/about-us", "/blogs/category/interviews", "/blogs/category/job-search", "/blog/one", "/blog/two"]));
    expect(urls.some(isPrivatePath)).toBe(false);
    expect(entries.find((entry) => entry.url === "/blog/two").lastmod).toBe("2026-07-02");
    expect(entries.find((entry) => entry.url === "/blogs").lastmod).toBe("2026-07-02");
    expect(entries.find((entry) => entry.url === "/about-us")).toEqual({ url: "/about-us" });
    expect(JSON.stringify(entries)).not.toMatch(/changefreq|priority/);
  });

  it("disallows private areas and points to the sitemap", () => {
    const robots = robotsTxt();
    for (const path of ["/dashboard", "/resume/", "/admin", "/preview-only/", "/.netlify/"])
      expect(robots).toContain(`Disallow: ${path}\n`);
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Sitemap: https://makemyforte.com/sitemap.xml");
    expect(robots).not.toMatch(/Disallow: \/\n|Disallow: \/blog|Disallow: \/r\//);
  });

  it("writes a well-formed Atom feed with escaped titles", () => {
    const feed = feedXml(posts);
    expect(feed).toContain("<id>https://makemyforte.com/blog/two</id>");
    expect(feed).toContain("&quot;Tell Me About Yourself&quot; &lt;/script&gt;");
    expect(feed.match(/<entry>/g)).toHaveLength(2);
  });
});
