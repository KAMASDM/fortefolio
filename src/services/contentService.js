// Blog content for the app: the built-in posts merged with posts and
// overrides written from the admin panel.
//
// Built-in posts are available synchronously, so the blog paints at once.
// Admin content (Realtime Database, public read) is fetched once in the
// background; if Firebase is not configured, the device is offline or the
// read fails, the blog simply shows the built-in posts.
//
//   content/blogPosts/{slug}      admin-written posts (Markdown body)
//   content/blogOverrides/{slug}  { hidden, featured } for built-in posts

import { useEffect, useSyncExternalStore } from "react";
import { get, ref } from "firebase/database";
import { database } from "../firebaseConfig";
import { builtInPosts, hasBuiltInPost, loadBuiltInPost } from "../content/blog";
import { mergePosts, normalizePost, withoutBody } from "../content/blog/posts-model";

const REMOTE_TIMEOUT_MS = 7000;

let remote = { posts: {}, overrides: {} };
let snapshot = { posts: mergePosts(builtInPosts), remoteLoaded: false };
let remotePromise = null;
const listeners = new Set();

const publish = (remoteLoaded) => {
  snapshot = {
    posts: mergePosts(builtInPosts, remote.posts, remote.overrides).map(withoutBody),
    remoteLoaded,
  };
  listeners.forEach((listener) => listener());
};

const readRemote = async () => {
  const read = async (path) => {
    const result = await get(ref(database, path));
    const value = result.exists() ? result.val() : null;
    return value && typeof value === "object" ? value : {};
  };
  const [posts, overrides] = await Promise.all([
    read("content/blogPosts"),
    read("content/blogOverrides"),
  ]);
  return { posts, overrides };
};

/** Starts (once) the background load of admin content. Never rejects. */
export const loadRemoteContent = () => {
  if (!remotePromise) {
    remotePromise = Promise.race([
      readRemote(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timed out")), REMOTE_TIMEOUT_MS),
      ),
    ])
      .then((content) => {
        remote = content;
      })
      .catch(() => {
        // Offline, unconfigured or not permitted: built-in posts only.
      })
      .then(() => publish(true));
  }
  return remotePromise;
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => snapshot;

/** The merged list (no bodies): featured first, then newest. */
export const getPosts = () => snapshot.posts;

/**
 * { posts, remoteLoaded }. `posts` is usable immediately; `remoteLoaded`
 * turns true once admin content has been merged in (or given up on).
 */
export const useBlogPosts = () => {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    loadRemoteContent();
  }, []);
  return state;
};

/**
 * The full post for a slug, body included, or null when there is no such
 * visible post. A built-in post resolves without waiting for the database
 * unless an admin has replaced or hidden it.
 */
export const getPostBySlug = async (slug) => {
  if (!snapshot.remoteLoaded && !hasBuiltInPost(slug)) await loadRemoteContent();
  const meta = snapshot.posts.find((post) => post.slug === slug) || null;
  if (!meta) return null;
  if (meta.source === "remote")
    return normalizePost({ ...remote.posts[slug], slug }, "remote");
  const raw = await loadBuiltInPost(slug);
  const post = raw ? normalizePost(raw, "builtin") : null;
  if (!post) return null;
  loadedBuiltIn.set(slug, post);
  return { ...post, featured: meta.featured };
};

const loadedBuiltIn = new Map();

/**
 * A built-in post that has already been fetched, synchronously, or null.
 * Lets a page that was preloaded render its article on the first paint.
 */
export const peekPost = (slug) => {
  const meta = snapshot.posts.find((post) => post.slug === slug);
  const post = loadedBuiltIn.get(slug);
  return meta && meta.source === "builtin" && post ? { ...post, featured: meta.featured } : null;
};
