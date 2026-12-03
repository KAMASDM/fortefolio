// Loads blog content in Node, for the build scripts and the Vite plugin.
// The app itself reads posts through src/content/blog/index.js.

import { readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";
import { mergePosts, normalizePost, sortPosts } from "../src/content/blog/posts-model.js";

export const POSTS_DIR = fileURLToPath(new URL("../src/content/blog/posts/", import.meta.url));

/** Every built-in post, normalised, with its Markdown body. */
export const loadBuiltInPosts = async ({ fresh = false } = {}) => {
  let files = [];
  try {
    files = readdirSync(POSTS_DIR).filter((name) => name.endsWith(".js")).sort();
  } catch {
    return [];
  }
  const posts = [];
  for (const name of files) {
    const url = pathToFileURL(join(POSTS_DIR, name)).href + (fresh ? `?t=${Date.now()}` : "");
    try {
      const post = normalizePost((await import(url)).default, "builtin");
      if (!post) console.warn(`[blog] ${name}: missing or invalid slug/title, skipped`);
      else if (`${post.slug}.js` !== name)
        console.warn(`[blog] ${name}: file name does not match slug "${post.slug}", skipped`);
      else posts.push(post);
    } catch (error) {
      // A post that is still being written must not break the build.
      console.warn(`[blog] ${name}: could not be loaded (${error.message}), skipped`);
    }
  }
  return sortPosts(posts);
};

const fetchJson = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Admin-written posts and overrides from the public REST endpoint of the
 * Realtime Database. Returns nulls (silently) when no database is
 * configured or it cannot be reached, so offline builds still work.
 */
export const loadRemoteContent = async (env = process.env) => {
  // Local builds keep the database URL in .env, which Node does not read by
  // itself. Variables already set (as on Netlify) are left alone.
  if (env === process.env && !env.VITE_FIREBASE_DATABASE_URL && !env.FIREBASE_DATABASE_URL) {
    try {
      process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
    } catch {
      // No .env file: fine.
    }
  }
  const database = (env.VITE_FIREBASE_DATABASE_URL || env.FIREBASE_DATABASE_URL || "").replace(/\/+$/, "");
  if (!/^https:\/\//.test(database) || env.BLOG_SKIP_REMOTE === "1") return { posts: null, overrides: null };
  try {
    const [posts, overrides] = await Promise.all([
      fetchJson(`${database}/content/blogPosts.json`),
      fetchJson(`${database}/content/blogOverrides.json`),
    ]);
    return {
      posts: posts && typeof posts === "object" ? posts : null,
      overrides: overrides && typeof overrides === "object" ? overrides : null,
    };
  } catch {
    return { posts: null, overrides: null };
  }
};

/** Built-in posts merged with reachable admin content, as the app shows them. */
export const loadAllPosts = async (env = process.env) => {
  const builtIn = await loadBuiltInPosts();
  const remote = await loadRemoteContent(env);
  const posts = mergePosts(builtIn, remote.posts || {}, remote.overrides || {});
  return {
    posts,
    builtInCount: builtIn.length,
    remoteCount: posts.filter((post) => post.source === "remote").length,
    remoteReachable: Boolean(remote.posts || remote.overrides),
  };
};
