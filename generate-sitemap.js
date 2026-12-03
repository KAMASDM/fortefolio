// Writes sitemap.xml, robots.txt and feed.xml.
//
// Called by scripts/prerender.mjs at the end of `npm run build` with the
// posts it has already loaded. Can also be run on its own
// (`npm run generate-sitemap`), which refreshes the copies in public/.

import { SitemapStream, streamToPromise } from "sitemap";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { categoryPath } from "./src/content/blog/categories.js";
import { escapeHtml } from "./src/content/blog/markdown.js";
import { postPath, toIsoDateTime } from "./src/content/blog/posts-model.js";
import { BLOG_INDEX, ROBOTS_DISALLOW, STATIC_PAGES } from "./src/seo/routes.js";
import { absoluteUrl, BLOG_AUTHOR, FEED_PATH, SITE_NAME, SITE_URL } from "./src/seo/site.js";

const newest = (posts) =>
  posts.reduce((latest, post) => (post.updatedAt > latest ? post.updatedAt : latest), "");

/**
 * Every indexable URL. `lastmod` is given only where it is actually known
 * (posts, and listings from their newest post); `changefreq` and `priority`
 * are left out because search engines ignore them.
 */
export const sitemapEntries = (posts) => {
  const categories = [...new Set(posts.map((post) => post.category))].sort();
  return [
    { url: "/" },
    ...STATIC_PAGES.map((page) => ({ url: page.path })),
    { url: BLOG_INDEX.path, lastmod: newest(posts) },
    ...categories.map((id) => ({
      url: categoryPath(id),
      lastmod: newest(posts.filter((post) => post.category === id)),
    })),
    ...posts.map((post) => ({ url: postPath(post.slug), lastmod: post.updatedAt })),
  ].map((entry) => (entry.lastmod ? entry : { url: entry.url }));
};

const sitemapXml = async (posts) => {
  const stream = new SitemapStream({ hostname: `${SITE_URL}/` });
  for (const entry of sitemapEntries(posts)) stream.write(entry);
  stream.end();
  return (await streamToPromise(stream)).toString();
};

export const robotsTxt = () =>
  `User-agent: *\n${ROBOTS_DISALLOW.map((path) => `Disallow: ${path}`).join("\n")}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;

export const feedXml = (posts) => {
  const e = escapeHtml;
  const latest = [...posts]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 30);
  const updated = toIsoDateTime(newest(posts)) || new Date().toISOString();
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${e(SITE_NAME)} Blog</title>
  <subtitle>${e(BLOG_INDEX.description)}</subtitle>
  <id>${absoluteUrl(BLOG_INDEX.path)}</id>
  <link rel="alternate" type="text/html" href="${absoluteUrl(BLOG_INDEX.path)}"/>
  <link rel="self" type="application/atom+xml" href="${absoluteUrl(FEED_PATH)}"/>
  <updated>${updated}</updated>
  <author><name>${e(BLOG_AUTHOR)}</name></author>
${latest
  .map(
    (post) => `  <entry>
    <title>${e(post.title)}</title>
    <id>${absoluteUrl(postPath(post.slug))}</id>
    <link rel="alternate" type="text/html" href="${absoluteUrl(postPath(post.slug))}"/>
    <published>${toIsoDateTime(post.publishedAt)}</published>
    <updated>${toIsoDateTime(post.updatedAt)}</updated>
    <summary>${e(post.description)}</summary>
${[post.category, ...post.tags].map((term) => `    <category term="${e(term)}"/>`).join("\n")}
  </entry>`,
  )
  .join("\n")}
</feed>
`;
};

export const generateSitemap = async ({ posts, outputDirs }) => {
  const files = {
    "sitemap.xml": await sitemapXml(posts),
    "robots.txt": robotsTxt(),
    [FEED_PATH.slice(1)]: feedXml(posts),
  };
  for (const dir of outputDirs.filter((path) => existsSync(path)))
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return sitemapEntries(posts).length;
};

// Run directly: node generate-sitemap.js
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadAllPosts } = await import("./scripts/load-posts.mjs");
  const root = fileURLToPath(new URL(".", import.meta.url));
  try {
    const { posts } = await loadAllPosts();
    const count = await generateSitemap({ posts, outputDirs: [join(root, "public")] });
    console.log(`✓ sitemap.xml (${count} URLs), robots.txt and feed.xml written to public/`);
  } catch (error) {
    console.error("Error generating sitemap:", error);
    process.exit(1);
  }
}
