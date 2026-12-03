// The built-in blog posts, as the app sees them.
//
// To add a post, create src/content/blog/posts/<slug>.js (see README,
// "SEO and blog"). Nothing else needs registering: the manifest and the
// lazy body loaders below pick it up, and so do prerendering, the sitemap
// and the feed.

import manifest from "virtual:blog-manifest";

// Metadata only (no bodies), already normalised and sorted.
export const builtInPosts = manifest;

const loaders = import.meta.glob("./posts/*.js", { import: "default" });

/** Resolves to the full built-in post, body included, or null. */
export const loadBuiltInPost = async (slug) => {
  const load = loaders[`./posts/${slug}.js`];
  if (!load) return null;
  return load();
};

export const hasBuiltInPost = (slug) => Boolean(loaders[`./posts/${slug}.js`]);
