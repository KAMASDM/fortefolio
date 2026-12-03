// Builds the complete head description of a page: title, description,
// canonical, robots, Open Graph, Twitter and JSON-LD. Used by the runtime
// <Seo> component and by scripts/prerender.mjs, so a crawler that does not
// run JavaScript sees the same tags a browser ends up with.

import { faqs } from "../content/faq.js";
import { categoryPath, getCategory } from "../content/blog/categories.js";
import { postPath, toIsoDateTime } from "../content/blog/posts-model.js";
import {
  absoluteUrl,
  assetUrl,
  BLOG_AUTHOR,
  DEFAULT_OG_IMAGE,
  FEED_PATH,
  LOGO_PATH,
  SITE_LANG,
  SITE_LOCALE,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "./site.js";
import { BLOG_INDEX, findStaticPage, HOME, isPrivatePath } from "./routes.js";

export const ROBOTS_INDEX = "index, follow, max-image-preview:large";
export const ROBOTS_NOINDEX = "noindex, nofollow";

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const organization = () => ({
  "@type": "Organization",
  "@id": ORG_ID,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: { "@type": "ImageObject", url: assetUrl(LOGO_PATH), width: 512, height: 512 },
});

const breadcrumbs = (trail) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.path),
  })),
});

const base = (overrides) => ({
  robots: ROBOTS_INDEX,
  ogType: "website",
  image: DEFAULT_OG_IMAGE,
  imageAlt: `${SITE_NAME}: ${SITE_TAGLINE}`,
  jsonLd: [],
  ...overrides,
});

export const homeMeta = () =>
  base({
    title: HOME.title,
    description: HOME.description,
    path: "/",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@graph": [
          organization(),
          {
            "@type": "WebSite",
            "@id": WEBSITE_ID,
            url: `${SITE_URL}/`,
            name: SITE_NAME,
            description: HOME.description,
            inLanguage: SITE_LANG,
            publisher: { "@id": ORG_ID },
          },
          {
            // Only facts that are true of the product: no ratings, reviews
            // or prices are claimed.
            "@type": "WebApplication",
            "@id": `${SITE_URL}/#app`,
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            description: HOME.description,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires JavaScript and a modern web browser.",
            isAccessibleForFree: true,
            inLanguage: SITE_LANG,
            featureList: [
              "24 resume layouts",
              "AI writing suggestions that you review before they are applied",
              "Read-only public share link that can be switched off",
              "PDF and editable Word (DOCX) export",
              "Installable on phones and computers",
            ],
            publisher: { "@id": ORG_ID },
          },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  });

export const staticPageMeta = (page) =>
  base({
    title: page.title,
    description: page.description,
    path: page.path,
    jsonLd: [
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: page.name, path: page.path },
      ]),
    ],
  });

const postListItems = (posts) =>
  posts.slice(0, 30).map((post) => ({
    "@type": "BlogPosting",
    headline: post.title,
    url: absoluteUrl(postPath(post.slug)),
    datePublished: toIsoDateTime(post.publishedAt),
    dateModified: toIsoDateTime(post.updatedAt),
  }));

/** The blog index, or one category's listing when `categoryId` is given. */
export const blogIndexMeta = ({ categoryId, posts = [] } = {}) => {
  if (categoryId) {
    const category = getCategory(categoryId);
    const path = categoryPath(category.id);
    const title = `${category.label}: guides and advice | ${SITE_NAME} Blog`;
    return base({
      title: title.length <= 60 ? title : `${category.label} | ${SITE_NAME} Blog`,
      description:
        category.description ||
        `Articles about ${category.label.toLowerCase()} from the ${SITE_NAME} blog.`,
      path,
      // A category with nothing in it is not worth a search result.
      robots: posts.length ? ROBOTS_INDEX : "noindex, follow",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${absoluteUrl(path)}#collection`,
          url: absoluteUrl(path),
          name: `${category.label} | ${SITE_NAME} Blog`,
          description: category.description || undefined,
          inLanguage: SITE_LANG,
          isPartOf: { "@type": "Blog", "@id": `${absoluteUrl(BLOG_INDEX.path)}#blog` },
          hasPart: postListItems(posts),
        },
        breadcrumbs([
          { name: "Home", path: "/" },
          { name: BLOG_INDEX.name, path: BLOG_INDEX.path },
          { name: category.label, path },
        ]),
      ],
    });
  }
  return base({
    title: BLOG_INDEX.title,
    description: BLOG_INDEX.description,
    path: BLOG_INDEX.path,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Blog",
        "@id": `${absoluteUrl(BLOG_INDEX.path)}#blog`,
        url: absoluteUrl(BLOG_INDEX.path),
        name: `${SITE_NAME} Blog`,
        description: BLOG_INDEX.description,
        inLanguage: SITE_LANG,
        publisher: organization(),
        blogPost: postListItems(posts),
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: BLOG_INDEX.name, path: BLOG_INDEX.path },
      ]),
    ],
  });
};

export const postMeta = (post) => {
  const category = getCategory(post.category);
  const path = postPath(post.slug);
  const suffixed = `${post.title} | ${SITE_NAME}`;
  return base({
    title: suffixed.length <= 60 ? suffixed : post.title,
    ogTitle: post.title,
    description: post.description,
    path,
    ogType: "article",
    article: {
      publishedTime: toIsoDateTime(post.publishedAt),
      modifiedTime: toIsoDateTime(post.updatedAt),
      section: category.label,
      tags: post.tags,
    },
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "@id": `${absoluteUrl(path)}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(path) },
        headline: post.title,
        description: post.description,
        image: [assetUrl(DEFAULT_OG_IMAGE.path)],
        datePublished: toIsoDateTime(post.publishedAt),
        dateModified: toIsoDateTime(post.updatedAt),
        articleSection: category.label,
        keywords: post.tags.join(", ") || undefined,
        inLanguage: SITE_LANG,
        timeRequired: `PT${post.readMinutes}M`,
        isAccessibleForFree: true,
        // Posts are written by the organisation, not a named person.
        author: { "@type": "Organization", name: BLOG_AUTHOR, url: `${SITE_URL}/` },
        publisher: organization(),
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: BLOG_INDEX.name, path: BLOG_INDEX.path },
        { name: category.label, path: categoryPath(category.id) },
        { name: post.title, path },
      ]),
    ],
  });
};

export const notFoundMeta = () =>
  base({
    title: `Page not found | ${SITE_NAME}`,
    description: "This page doesn't exist or has moved.",
    path: null,
    robots: ROBOTS_NOINDEX,
  });

export const privateMeta = (title = SITE_NAME) =>
  base({
    title,
    description: "",
    path: null,
    robots: ROBOTS_NOINDEX,
  });

const sameAsLinks = (info) =>
  ["linkedin", "github", "website"]
    .map((key) => String(info[key] || "").trim())
    .filter(Boolean)
    .map((value) => (/^https?:\/\//i.test(value) ? value : `https://${value}`))
    .filter((value, index, all) => all.indexOf(value) === index);

/**
 * A published resume. `record` is the public snapshot, which already has
 * the fields the owner chose not to share removed. Indexing is opt-in.
 */
export const publicResumeMeta = (record, { slug } = {}) => {
  const info = record?.resumeData?.personalInfo || {};
  const name = String(info.fullName || "").trim();
  const jobTitle = String(info.jobTitle || "").trim();
  const who = [name, jobTitle].filter(Boolean).join(", ") || record?.title || "Resume";
  const indexable = Boolean(record?.indexable && slug && name);
  const path = slug ? `/r/${slug}` : null;
  const description = `${who}. Resume published with ${SITE_NAME}.`.slice(0, 200);
  const jsonLd = [];
  if (indexable) {
    const person = { "@type": "Person", name };
    if (jobTitle) person.jobTitle = jobTitle;
    if (info.summary) person.description = String(info.summary).slice(0, 500);
    if (info.email) person.email = info.email;
    if (info.phone) person.telephone = info.phone;
    if (info.location) person.address = { "@type": "PostalAddress", addressLocality: info.location };
    const sameAs = sameAsLinks(info);
    if (sameAs.length) person.sameAs = sameAs;
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url: absoluteUrl(path),
      name: `${who} | Resume`,
      dateModified: record.publishedAt ? new Date(record.publishedAt).toISOString() : undefined,
      mainEntity: person,
    });
  }
  return base({
    title: `${who} | Resume`,
    description,
    path,
    ogType: "profile",
    // Personal data: not listed by search engines unless the owner opts in.
    robots: indexable ? "index, follow" : "noindex, nofollow",
    jsonLd,
  });
};

/** Default meta for a pathname, before any page supplies its own. */
export const metaForPath = (pathname = "/") => {
  if (pathname === "/") return homeMeta();
  const page = findStaticPage(pathname);
  if (page) return staticPageMeta(page);
  if (pathname === BLOG_INDEX.path) return blogIndexMeta();
  if (isPrivatePath(pathname)) return privateMeta();
  // Blog posts, public resumes and unknown URLs set their own tags once
  // their data has loaded; until then nothing should be indexed.
  return privateMeta();
};

const clean = (value) =>
  value === undefined || value === null || value === "" ? null : String(value);

/**
 * The managed head tags for a page as plain descriptors:
 * { tag: "meta" | "link" | "script", attrs: {...}, text?: string }.
 * The <title> element is handled separately by callers.
 */
export const headTags = (meta) => {
  const tags = [];
  const add = (tag, attrs, text) => {
    if (Object.values(attrs).some((value) => value === null)) return;
    tags.push(text === undefined ? { tag, attrs } : { tag, attrs, text });
  };
  const canonical = meta.path ? absoluteUrl(meta.path) : null;
  const image = meta.image ? assetUrl(meta.image.path) : null;
  const ogTitle = meta.ogTitle || meta.title;

  add("meta", { name: "description", content: clean(meta.description) });
  add("meta", { name: "robots", content: clean(meta.robots) });
  add("link", { rel: "canonical", href: canonical });
  add("meta", { property: "og:site_name", content: SITE_NAME });
  add("meta", { property: "og:locale", content: SITE_LOCALE });
  add("meta", { property: "og:type", content: meta.ogType });
  add("meta", { property: "og:title", content: clean(ogTitle) });
  add("meta", { property: "og:description", content: clean(meta.description) });
  add("meta", { property: "og:url", content: canonical });
  add("meta", { property: "og:image", content: image });
  if (image) {
    add("meta", { property: "og:image:width", content: String(meta.image.width) });
    add("meta", { property: "og:image:height", content: String(meta.image.height) });
    add("meta", { property: "og:image:alt", content: clean(meta.imageAlt) });
  }
  if (meta.article) {
    add("meta", { property: "article:published_time", content: clean(meta.article.publishedTime) });
    add("meta", { property: "article:modified_time", content: clean(meta.article.modifiedTime) });
    add("meta", { property: "article:section", content: clean(meta.article.section) });
    for (const tag of meta.article.tags || [])
      add("meta", { property: "article:tag", content: clean(tag) });
  }
  add("meta", { name: "twitter:card", content: image ? "summary_large_image" : "summary" });
  add("meta", { name: "twitter:title", content: clean(ogTitle) });
  add("meta", { name: "twitter:description", content: clean(meta.description) });
  add("meta", { name: "twitter:image", content: image });
  if (image) add("meta", { name: "twitter:image:alt", content: clean(meta.imageAlt) });
  add("link", {
    rel: "alternate",
    type: "application/atom+xml",
    title: `${SITE_NAME} Blog`,
    href: absoluteUrl(FEED_PATH),
  });
  for (const block of meta.jsonLd || [])
    add("script", { type: "application/ld+json" }, serializeJsonLd(block));
  return tags;
};

// "<" is escaped so a title containing "</script>" cannot end the block.
export const serializeJsonLd = (data) => JSON.stringify(data).replace(/</g, "\\u003c");
