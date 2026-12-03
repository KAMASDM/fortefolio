// Build-time prerendering. Runs after `vite build`.
//
// The app is a client-rendered SPA, so without this every URL would serve
// the same empty shell to crawlers and link previews that do not run
// JavaScript. For each public route this writes a static HTML file with the
// route's own <title>, description, canonical, Open Graph, Twitter, robots
// and JSON-LD tags, and real, semantic content inside #root. React then
// mounts with createRoot and replaces that content (no hydration).
//
// Files are written as dist/<route>.html (dist/blog/<slug>.html), which
// Netlify and `vite preview` serve at /<route> with no trailing slash and
// no redirect. See README, "SEO and blog".

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAllPosts } from "./load-posts.mjs";
import { generateSitemap } from "../generate-sitemap.js";
import { faqs } from "../src/content/faq.js";
import { CATEGORIES, categoryPath, getCategory } from "../src/content/blog/categories.js";
import { escapeHtml, renderMarkdown } from "../src/content/blog/markdown.js";
import {
  adjacentPosts,
  countByCategory,
  formatDate,
  postPath,
  relatedPosts,
} from "../src/content/blog/posts-model.js";
import {
  blogIndexMeta,
  headTags,
  homeMeta,
  notFoundMeta,
  postMeta,
  staticPageMeta,
} from "../src/seo/meta.js";
import { BLOG_INDEX, HOME, PUBLIC_NAV, STATIC_PAGES } from "../src/seo/routes.js";
import { BLOG_AUTHOR, SITE_NAME } from "../src/seo/site.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
const e = escapeHtml;

// ---------------------------------------------------------------------------
// Head

const renderTag = ({ tag, attrs, text }) => {
  const attributes = Object.entries({ ...attrs, "data-seo": "" })
    .map(([name, value]) => (value === "" ? name : `${name}="${e(value)}"`))
    .join(" ");
  return tag === "script"
    ? `<script ${attributes}>${text}</script>`
    : `<${tag} ${attributes} />`;
};

const SEO_BLOCK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
const TITLE = /<title>[\s\S]*?<\/title>/;
const ROOT = '<div id="root"></div>';
const NOSCRIPT = /<noscript>[\s\S]*?<\/noscript>/;

// Colours and shapes echo the app (indigo header, light curved sheet) so
// the moment React takes over is not a jarring change.
const STYLE = `<style id="prerender-style">
.pr{font-family:"Plus Jakarta Sans Variable",Poppins,system-ui,-apple-system,"Segoe UI",sans-serif;color:#3A3357;line-height:1.6;background:#E4E5F4;min-height:100vh}
.pr a{color:#5233C2}
.pr-bar{background:#27235F;min-height:56px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 20px;padding:0 24px}
.pr-bar a{color:#C9C7EE;font-weight:600;font-size:.9375rem;text-decoration:none;padding:10px 0}
.pr-bar a.pr-brand{color:#fff;font-weight:800;font-size:1.125rem;margin-right:auto}
.pr-hero{background:linear-gradient(165deg,#2F2B6E 0%,#1C1942 52%,#131030 100%);color:#C9C7EE;padding:56px 24px 104px}
.pr-hero a{color:#C9C7EE}
.pr-wrap{max-width:1152px;margin:0 auto}
.pr-hero h1{color:#fff;font-size:clamp(1.875rem,1.25rem + 2.9vw,3.25rem);line-height:1.1;font-weight:800;letter-spacing:-.03em;margin:12px 0 0;max-width:22ch}
.pr-hero p{font-size:1.0625rem;max-width:62ch;margin:16px 0 0}
.pr-crumbs{font-size:.875rem;list-style:none;display:flex;flex-wrap:wrap;gap:6px;padding:0;margin:0}
.pr-crumbs li+li::before{content:"/";margin-right:6px;opacity:.7}
.pr-sheet{background:#E4E5F4;margin-top:-64px;border-top-right-radius:64px;padding:56px 24px 72px;position:relative}
.pr-prose{max-width:70ch;font-size:1.125rem;line-height:1.75}
.pr-prose h2,.pr-list h2,.pr-sheet>.pr-wrap>h2{color:#140F2E;font-size:1.75rem;line-height:1.25;font-weight:800;letter-spacing:-.02em;margin:2.2em 0 .6em}
.pr-prose h3,.pr-list h3{color:#140F2E;font-size:1.25rem;line-height:1.3;font-weight:800;margin:1.8em 0 .5em}
.pr-prose p,.pr-prose ul,.pr-prose ol{margin:1.15em 0}
.pr-prose ul,.pr-prose ol{padding-left:1.4em}
.pr-prose blockquote{margin:1.6em 0;padding:4px 24px;border-left:4px solid #6D4AEC;background:#DCDDEF;border-radius:20px;color:#140F2E}
.pr-list{list-style:none;padding:0;margin:0;display:grid;gap:8px 32px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
.pr-list h3{margin:.8em 0 .2em;font-size:1.125rem}
.pr-list p{margin:0;font-size:.9375rem}
.pr-meta{font-size:.875rem;color:#575176}
.pr-links{list-style:none;padding:0;margin:16px 0 0;display:flex;flex-wrap:wrap;gap:6px 20px}
.pr-foot{background:#DCDDEF;padding:40px 24px 56px;font-size:.9375rem}
.pr-foot h2{font-size:.8125rem;letter-spacing:.08em;text-transform:uppercase;color:#140F2E;margin:24px 0 0}
.pr-foot a{color:#3A3357}
@media (max-width:600px){.pr-bar,.pr-hero,.pr-sheet,.pr-foot{padding-left:16px;padding-right:16px}.pr-sheet{margin-top:-44px;border-top-right-radius:44px}}
</style>`;

const fontPreload = () => {
  try {
    const font = readdirSync(join(dist, "assets")).find((name) =>
      /^plus-jakarta-sans-latin-wght-normal-.*\.woff2$/.test(name),
    );
    return font
      ? `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />`
      : "";
  } catch {
    return "";
  }
};

const buildPage = (template, { meta, body, preload }) => {
  const head = [preload, ...(meta ? headTags(meta).map(renderTag) : []), body ? STYLE : ""]
    .filter(Boolean)
    .join("\n  ");
  let html = template
    .replace(TITLE, () => `<title>${e(meta ? meta.title : SITE_NAME)}</title>`)
    .replace(SEO_BLOCK, () => `<!--seo:start-->\n  ${head}\n  <!--seo:end-->`);
  if (body) {
    html = html
      .replace(ROOT, () => `<div id="root" data-prerendered><div class="pr">${body}</div></div>`)
      .replace(
        NOSCRIPT,
        () =>
          "<noscript>You can read this page without JavaScript. The resume builder itself needs JavaScript to run.</noscript>",
      );
  }
  return html;
};

// ---------------------------------------------------------------------------
// Body fragments

const link = (path, label) => `<a href="${e(path)}">${e(label)}</a>`;

const bar = () =>
  `<header class="pr-bar">${`<a class="pr-brand" href="/">${SITE_NAME}</a>`}<nav aria-label="Main">${[
    [BLOG_INDEX.path, "Blog"],
    ["/about-us", "About"],
    ["/contact-us", "Contact"],
  ]
    .map(([path, label]) => link(path, label))
    .join(" ")}</nav></header>`;

const crumbs = (trail) =>
  `<nav aria-label="Breadcrumb"><ol class="pr-crumbs">${trail
    .map((item, index) =>
      index === trail.length - 1
        ? `<li aria-current="page">${e(item.label)}</li>`
        : `<li>${link(item.path, item.label)}</li>`,
    )
    .join("")}</ol></nav>`;

const footer = (counts) =>
  `<footer class="pr-foot"><div class="pr-wrap">` +
  `<nav aria-label="Blog topics"><h2>Blog topics</h2><ul class="pr-links">${CATEGORIES.filter(
    (category) => counts[category.id],
  )
    .map((category) => `<li>${link(categoryPath(category.id), category.label)}</li>`)
    .join("")}</ul></nav>` +
  `<nav aria-label="${SITE_NAME}"><h2>${SITE_NAME}</h2><ul class="pr-links">${PUBLIC_NAV.map(
    (item) => `<li>${link(item.path, item.path === "/" ? "Resume builder" : item.name)}</li>`,
  ).join("")}</ul></nav>` +
  `<p class="pr-meta">© ${new Date().getFullYear()} ${SITE_NAME}. All rights reserved.</p>` +
  `</div></footer>`;

const frame = ({ hero, sheet, counts, article = false }) => {
  const inner =
    `<${article ? "header" : "div"} class="pr-hero"><div class="pr-wrap">${hero}</div></${article ? "header" : "div"}>` +
    `<div class="pr-sheet"><div class="pr-wrap">${sheet}</div></div>`;
  return `${bar()}<main>${article ? `<article>${inner}</article>` : inner}</main>${footer(counts)}`;
};

const postItem = (post, heading = "h3") =>
  `<li><${heading}>${link(postPath(post.slug), post.title)}</${heading}>` +
  `<p>${e(post.description)}</p>` +
  `<p class="pr-meta">${e(getCategory(post.category).label)} · <time datetime="${post.publishedAt}">${formatDate(post.publishedAt)}</time> · ${post.readMinutes} min read</p></li>`;

const postList = (posts, heading) =>
  `<ul class="pr-list">${posts.map((post) => postItem(post, heading)).join("")}</ul>`;

const homeBody = (posts, counts) =>
  frame({
    counts,
    hero: `<h1>${e(HOME.heading)}</h1>${HOME.summary.map((text) => `<p>${e(text)}</p>`).join("")}`,
    sheet:
      `<div class="pr-prose"><h2>Good things to ask first</h2>${faqs
        .map((item) => `<h3>${e(item.q)}</h3><p>${e(item.a)}</p>`)
        .join("")}</div>` +
      (posts.length
        ? `<h2>From the blog</h2>${postList(posts.slice(0, 6))}<p>${link(BLOG_INDEX.path, "Read all resume and career advice")}</p>`
        : ""),
  });

const staticBody = (page, counts) =>
  frame({
    counts,
    hero:
      crumbs([{ path: "/", label: "Home" }, { label: page.name }]) +
      `<h1>${e(page.heading)}</h1>`,
    sheet: `<div class="pr-prose">${page.summary.map((text) => `<p>${e(text)}</p>`).join("")}<p>${link("/", `Build your resume with ${SITE_NAME}`)}</p></div>`,
  });

const topicLinks = (posts, counts) =>
  `<nav aria-label="Topics"><ul class="pr-links"><li>${link(BLOG_INDEX.path, `All topics (${posts.length})`)}</li>${Object.keys(
    counts,
  )
    .sort(
      (a, b) =>
        CATEGORIES.findIndex((category) => category.id === a) -
        CATEGORIES.findIndex((category) => category.id === b),
    )
    .map((id) => `<li>${link(categoryPath(id), `${getCategory(id).label} (${counts[id]})`)}</li>`)
    .join("")}</ul></nav>`;

const blogIndexBody = (posts, counts, category) => {
  const listed = category ? posts.filter((post) => post.category === category.id) : posts;
  const trail = [{ path: "/", label: "Home" }];
  if (category) trail.push({ path: BLOG_INDEX.path, label: BLOG_INDEX.name }, { label: category.label });
  else trail.push({ label: BLOG_INDEX.name });
  return frame({
    counts,
    hero:
      crumbs(trail) +
      `<h1>${e(category ? category.label : BLOG_INDEX.heading)}</h1>` +
      `<p>${e(category ? category.description : BLOG_INDEX.intro)}</p>`,
    // Every post is listed (the app shows a page at a time), so each one
    // is one click from the index for a crawler.
    sheet: topicLinks(posts, counts) + postList(listed, "h2"),
  });
};

const postBody = (post, posts, counts) => {
  const category = getCategory(post.category);
  const { html } = renderMarkdown(post.body || "");
  const related = relatedPosts(posts, post, 3);
  const { newer, older } = adjacentPosts(posts, post);
  const updated = post.updatedAt !== post.publishedAt;
  return frame({
    counts,
    article: true,
    hero:
      crumbs([
        { path: "/", label: "Home" },
        { path: BLOG_INDEX.path, label: BLOG_INDEX.name },
        { path: categoryPath(category.id), label: category.label },
        { label: post.title },
      ]) +
      `<h1>${e(post.title)}</h1><p>${e(post.description)}</p>` +
      `<p>By ${e(BLOG_AUTHOR)} · Published <time datetime="${post.publishedAt}">${formatDate(post.publishedAt)}</time>` +
      (updated ? ` · Updated <time datetime="${post.updatedAt}">${formatDate(post.updatedAt)}</time>` : "") +
      ` · ${post.readMinutes} min read</p>`,
    sheet:
      `<div class="pr-prose">${html}</div>` +
      (post.tags.length ? `<p class="pr-meta">Tags: ${post.tags.map(e).join(", ")}</p>` : "") +
      `<p>${link("/", `Start your resume with ${SITE_NAME}`)}</p>` +
      (older || newer
        ? `<nav aria-label="More articles"><ul class="pr-links">${older ? `<li>Previous: ${link(postPath(older.slug), older.title)}</li>` : ""}${newer ? `<li>Next: ${link(postPath(newer.slug), newer.title)}</li>` : ""}</ul></nav>`
        : "") +
      (related.length ? `<h2>Related articles</h2>${postList(related)}` : ""),
  });
};

const notFoundBody = (counts) =>
  frame({
    counts,
    hero: `<h1>Page not found</h1><p>The page you're looking for doesn't exist or has moved.</p>`,
    sheet: `<div class="pr-prose"><p>${link("/", "Go to the home page")} or ${link(BLOG_INDEX.path, "browse the blog")}.</p></div>`,
  });

// ---------------------------------------------------------------------------

const write = (route, html) => {
  const file = route === "/" ? join(dist, "index.html") : join(dist, `${route.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
};

const main = async () => {
  const shellPath = join(dist, "app.html");
  if (!existsSync(shellPath))
    throw new Error("dist/app.html not found. Run `vite build` first (npm run build does both).");
  // app.html is the pristine copy of the built index.html (see the
  // app-shell plugin in vite.config.js), so this script can be re-run.
  const template = readFileSync(shellPath, "utf8");
  for (const [name, pattern] of [["seo markers", SEO_BLOCK], ["<title>", TITLE], ["#root", ROOT]])
    if (!(typeof pattern === "string" ? template.includes(pattern) : pattern.test(template)))
      throw new Error(`index.html is missing ${name}; prerendering cannot continue.`);

  const { posts, builtInCount, remoteCount, remoteReachable } = await loadAllPosts();
  const counts = countByCategory(posts);
  const preload = fontPreload();
  const routes = [];
  const page = (route, meta, body) => {
    write(route, buildPage(template, { meta, body, preload }));
    routes.push(route);
  };

  page("/", homeMeta(), homeBody(posts, counts));
  for (const staticPage of STATIC_PAGES)
    page(staticPage.path, staticPageMeta(staticPage), staticBody(staticPage, counts));
  page(BLOG_INDEX.path, blogIndexMeta({ posts }), blogIndexBody(posts, counts));
  const categories = Object.keys(counts).map(getCategory);
  for (const category of categories)
    page(
      categoryPath(category.id),
      blogIndexMeta({
        categoryId: category.id,
        posts: posts.filter((post) => post.category === category.id),
      }),
      blogIndexBody(posts, counts, category),
    );
  for (const post of posts) page(postPath(post.slug), postMeta(post), postBody(post, posts, counts));

  // Not routes: the neutral shell for app pages, and the 404 document.
  writeFileSync(shellPath, buildPage(template, { meta: null, body: "", preload }));
  writeFileSync(
    join(dist, "404.html"),
    buildPage(template, { meta: notFoundMeta(), body: notFoundBody(counts), preload }),
  );

  await generateSitemap({ posts, outputDirs: [join(root, "public"), dist] });

  console.log(
    `✓ prerendered ${routes.length} pages (${posts.length} posts: ${builtInCount} built-in` +
      `${remoteReachable ? `, ${remoteCount} from the database` : ", database not read"}; ` +
      `${categories.length} topics) + app.html + 404.html`,
  );
};

main().catch((error) => {
  console.error("Prerendering failed:", error);
  process.exit(1);
});
