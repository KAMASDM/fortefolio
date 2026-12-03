import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRIVATE_PREFIXES, STATIC_PAGES } from "../src/seo/routes";

const read = (path) => readFileSync(`${process.cwd()}/${path}`, "utf8");

const redirects = read("public/_redirects")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => line.split(/\s+/));

const matches = (pattern, path) =>
  pattern.endsWith("/*") ? path.startsWith(pattern.slice(0, -1)) : pattern === path;

describe("Netlify routing", () => {
  // Prerendered at build time, so served as files before any rule.
  const prerendered = new Set(["/", "/blogs", "/blogs/category/:category", "/blog/:slug", ...STATIC_PAGES.map((page) => page.path)]);
  const appRoutes = [...read("src/App.jsx").matchAll(/path="(\/[^"]*)"/g)]
    .map((match) => match[1])
    .filter((path) => !prerendered.has(path) && path !== "/index.html");

  it("gives every client-rendered route in App.jsx the app shell", () => {
    expect(appRoutes.length).toBeGreaterThan(4);
    for (const route of appRoutes) {
      const example = route.replace(/:\w+/g, "x").replace(/\/\*$/, "/x");
      const rule = redirects.find(([from]) => from !== "/*" && matches(from, example));
      expect(rule, `${route} is missing from public/_redirects`).toBeTruthy();
      expect(rule.slice(1)).toEqual(["/app.html", "200"]);
    }
  });

  it("ends with a real 404 and never forces a rule over a file", () => {
    expect(redirects.at(-1)).toEqual(["/*", "/404.html", "404"]);
    expect(redirects.some((rule) => rule[2]?.endsWith("!"))).toBe(false);
    expect(read("netlify.toml")).not.toMatch(/\[\[redirects\]\]/);
  });

  it("sends X-Robots-Tag noindex for private areas but not for /r/", () => {
    const headers = read("public/_headers");
    for (const prefix of PRIVATE_PREFIXES) {
      const path = prefix.endsWith("/") ? `${prefix}*` : prefix;
      expect(headers).toMatch(
        new RegExp(`^${path.replace(/[/*]/g, "\\$&")}\\n\\s+X-Robots-Tag: noindex, nofollow`, "m"),
      );
    }
    expect(headers).not.toMatch(/^\/r\//m);
  });
});

describe("index.html", () => {
  const html = read("index.html");

  it("keeps the markers and elements prerendering depends on", () => {
    expect(html).toMatch(/<!--seo:start-->[\s\S]+<!--seo:end-->/);
    expect(html).toContain('<div id="root"></div>');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('data-netlify="true"');
  });

  it("marks every page-specific tag as managed, with absolute URLs", () => {
    const block = html.match(/<!--seo:start-->([\s\S]+)<!--seo:end-->/)[1];
    const tags = block.match(/<(meta|link)[^>]+>/g);
    expect(tags.length).toBeGreaterThan(8);
    for (const tag of tags) expect(tag).toContain("data-seo");
    expect(block).toContain('rel="canonical" href="https://makemyforte.com/"');
    expect(block).toContain('property="og:image" content="https://makemyforte.com/og-default.png"');
    expect(block).toContain('name="twitter:card" content="summary_large_image"');
    // Nothing page-specific is left outside the managed block.
    const outside = html.replace(/<!--seo:start-->[\s\S]+<!--seo:end-->/, "");
    expect(outside).not.toMatch(/og:|twitter:|rel="canonical"|name="description"|name="robots"/);
  });
});

describe("service worker precache", () => {
  const config = read("vite.config.js");
  it("precaches the neutral shell, not prerendered pages", () => {
    expect(config).toContain('navigateFallback: "/app.html"');
    expect(config).not.toMatch(/globPatterns:[\s\S]{0,400}html,/);
    expect(config).toContain('"app.html"');
    expect(config).toContain("blog-post-");
  });
});
