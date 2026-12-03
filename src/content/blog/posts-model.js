// Normalising, merging and sorting blog posts. Pure functions shared by the
// app (src/services/contentService.js) and the build scripts.

import { estimateReadMinutes } from "./markdown.js";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const pad = (number) => String(number).padStart(2, "0");

// Built-in posts use "YYYY-MM-DD"; admin posts store milliseconds. Both
// become an ISO date ("YYYY-MM-DD") for display and an ISO datetime for
// structured data.
export const toIsoDate = (value) => {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = new Date(typeof value === "number" || typeof value === "string" ? value : NaN);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

export const toIsoDateTime = (isoDate) => (isoDate ? `${isoDate}T00:00:00.000Z` : "");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Formatted without Intl so the server and browser output cannot differ.
export const formatDate = (isoDate) => {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * Returns a post in the one shape the UI uses, or null if it is unusable.
 * `source` is "builtin" or "remote".
 */
export const normalizePost = (raw, source = "builtin", slugHint) => {
  if (!raw || typeof raw !== "object") return null;
  const slug = text(raw.slug || slugHint, 120);
  const title = text(raw.title, 200);
  if (!SLUG_PATTERN.test(slug) || !title) return null;
  // Admin drafts are never shown.
  if (raw.published === false || raw.status === "draft" || raw.hidden === true) return null;
  const body = typeof raw.body === "string" ? raw.body : undefined;
  const publishedAt = toIsoDate(raw.publishedAt) || toIsoDate(raw.updatedAt);
  const updatedAt = toIsoDate(raw.updatedAt) || publishedAt;
  const tags = (Array.isArray(raw.tags) ? raw.tags : Object.values(raw.tags || {}))
    .filter((tag) => typeof tag === "string" && tag.trim())
    .map((tag) => tag.trim().slice(0, 40))
    .slice(0, 12);
  const readMinutes =
    Number(raw.readMinutes) > 0
      ? Math.round(Number(raw.readMinutes))
      : body
        ? estimateReadMinutes(body)
        : 1;
  const post = {
    slug,
    title,
    description: text(raw.description, 320),
    category: text(raw.category, 60) || "general",
    tags,
    publishedAt,
    updatedAt: updatedAt < publishedAt ? publishedAt : updatedAt,
    readMinutes,
    featured: raw.featured === true,
    source,
  };
  if (body !== undefined) post.body = body;
  return post;
};

export const withoutBody = (post) => {
  const meta = { ...post };
  delete meta.body;
  return meta;
};

// Featured first, then newest; the slug breaks ties so the order is stable.
export const sortPosts = (posts) =>
  [...posts].sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      b.publishedAt.localeCompare(a.publishedAt) ||
      a.slug.localeCompare(b.slug),
  );

/**
 * Built-in posts plus admin-written posts, minus hidden ones.
 * `remotePosts` is the raw `content/blogPosts` object (slug -> post) and
 * `overrides` the raw `content/blogOverrides` object (slug -> flags).
 * An admin post replaces a built-in post with the same slug.
 */
export const mergePosts = (builtIn = [], remotePosts = {}, overrides = {}) => {
  const bySlug = new Map();
  for (const post of builtIn) {
    const normal = normalizePost(post, post.source || "builtin");
    if (normal) bySlug.set(normal.slug, normal);
  }
  for (const [slug, raw] of Object.entries(remotePosts || {})) {
    const normal = normalizePost({ ...raw, slug }, "remote");
    if (normal) bySlug.set(normal.slug, normal);
    else if (raw && (raw.published === false || raw.status === "draft")) bySlug.delete(slug);
  }
  for (const [slug, flags] of Object.entries(overrides || {})) {
    const post = bySlug.get(slug);
    if (!post || !flags || typeof flags !== "object") continue;
    if (flags.hidden === true) bySlug.delete(slug);
    else if (typeof flags.featured === "boolean") post.featured = flags.featured;
  }
  return sortPosts([...bySlug.values()]);
};

export const countByCategory = (posts) => {
  const counts = {};
  for (const post of posts) counts[post.category] = (counts[post.category] || 0) + 1;
  return counts;
};

const normalise = (value) => String(value || "").toLowerCase();

export const filterPosts = (posts, { category, query } = {}) => {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  return posts.filter((post) => {
    if (category && post.category !== category) return false;
    if (!words.length) return true;
    const haystack = normalise(
      `${post.title} ${post.description} ${post.tags.join(" ")} ${post.category.replace(/-/g, " ")}`,
    );
    return words.every((word) => haystack.includes(word));
  });
};

// Same category counts most, then shared tags, then recency.
export const relatedPosts = (posts, post, limit = 3) => {
  const tags = new Set(post.tags.map(normalise));
  return posts
    .filter((other) => other.slug !== post.slug)
    .map((other) => ({
      other,
      score:
        (other.category === post.category ? 2 : 0) +
        other.tags.filter((tag) => tags.has(normalise(tag))).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || b.other.publishedAt.localeCompare(a.other.publishedAt),
    )
    .slice(0, limit)
    .map((entry) => entry.other);
};

// Neighbours in publishing order (ignoring "featured"), newest first.
export const adjacentPosts = (posts, post) => {
  const ordered = [...posts].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
  );
  const index = ordered.findIndex((other) => other.slug === post.slug);
  if (index === -1) return { newer: null, older: null };
  return { newer: ordered[index - 1] || null, older: ordered[index + 1] || null };
};

export const postPath = (slug) => `/blog/${slug}`;
