// Site-wide facts shared by the runtime <Seo> component, the prerender
// script, the sitemap and the feed. Plain data: importable from Node.

export const SITE_URL = "https://makemyforte.com";
export const SITE_NAME = "MakeMyForte";
export const SITE_TAGLINE = "Build a resume you're proud to send";
export const SITE_LOCALE = "en_US";
export const SITE_LANG = "en";
export const DEFAULT_OG_IMAGE = { path: "/og-default.png", width: 1200, height: 630 };
export const LOGO_PATH = "/pwa-512x512.png";
export const BLOG_AUTHOR = "MakeMyForte Editorial Team";
export const FEED_PATH = "/feed.xml";

// One trailing-slash policy everywhere: no trailing slash except the root.
export const normalizePath = (path = "/") => {
  const clean = `/${String(path).split(/[?#]/)[0]}`.replace(/\/{2,}/g, "/");
  return clean.length > 1 ? clean.replace(/\/+$/, "") : "/";
};

export const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path) ? path : `${SITE_URL}${normalizePath(path)}`;

// Asset URLs keep their file name as written.
export const assetUrl = (path) => `${SITE_URL}${path}`;
