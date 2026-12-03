import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  classifyLink,
  escapeHtml,
  estimateReadMinutes,
  markdownToText,
  renderInline,
  renderMarkdown,
} from "../src/content/blog/markdown";

const html = (markdown) => renderMarkdown(markdown).html;

describe("blog Markdown renderer", () => {
  it("renders headings with unique anchor ids and reports them", () => {
    const result = renderMarkdown("## Why it matters\n\ntext\n\n### A *detail*\n\n## Why it matters");
    expect(result.html).toContain('<h2 id="why-it-matters">Why it matters</h2>');
    expect(result.html).toContain('<h3 id="a-detail">A <em>detail</em></h3>');
    expect(result.html).toContain('<h2 id="why-it-matters-2">');
    expect(result.headings).toEqual([
      { id: "why-it-matters", text: "Why it matters", level: 2 },
      { id: "a-detail", text: "A detail", level: 3 },
      { id: "why-it-matters-2", text: "Why it matters", level: 2 },
    ]);
  });

  it("never emits an h1 and treats single # as text", () => {
    expect(html("# Title")).toBe("<p># Title</p>");
  });

  it("joins wrapped lines into one paragraph", () => {
    expect(html("one\ntwo\n\nthree")).toBe("<p>one two</p>\n<p>three</p>");
  });

  it("renders bullet and numbered lists, discarding typed numbers", () => {
    expect(html("- a\n- **b**")).toBe("<ul><li>a</li><li><strong>b</strong></li></ul>");
    expect(html("1. first\n1. second\n1. third")).toBe(
      "<ol><li>first</li><li>second</li><li>third</li></ol>",
    );
    expect(html("1. a\n- b")).toBe("<ol><li>a</li></ol>\n<ul><li>b</li></ul>");
  });

  it("renders blockquotes with paragraphs and nested lists", () => {
    expect(html("> one\n> two")).toBe("<blockquote><p>one two</p></blockquote>");
    expect(html("> first\n>\n> second")).toBe(
      "<blockquote><p>first</p>\n<p>second</p></blockquote>",
    );
    expect(html("> Intro:\n> - a\n> - b")).toBe(
      "<blockquote><p>Intro:</p>\n<ul><li>a</li><li>b</li></ul></blockquote>",
    );
    expect(html("> one\n\n> two")).toBe(
      "<blockquote><p>one</p></blockquote>\n<blockquote><p>two</p></blockquote>",
    );
    expect(html("> Designer | Writer | Speaker")).toBe(
      "<blockquote><p>Designer | Writer | Speaker</p></blockquote>",
    );
  });

  it("escapes all HTML in the source", () => {
    const out = html('<script>alert("x")</script>\n\n## <img src=x onerror=1>\n\n- <b>bold</b>');
    expect(out).not.toMatch(/<script|<img|<b>/);
    expect(out).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(escapeHtml(`<a href='x'>&`)).toBe("&lt;a href=&#39;x&#39;&gt;&amp;");
  });

  it("marks internal links for the router and hardens external ones", () => {
    expect(renderInline("[guide](/blog/some-post)")).toBe(
      '<a href="/blog/some-post" data-internal="true">guide</a>',
    );
    expect(renderInline("[home](/)")).toBe('<a href="/" data-internal="true">home</a>');
    expect(renderInline("[site](https://example.com/?a=1&b=2)")).toBe(
      '<a href="https://example.com/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">site</a>',
    );
  });

  it("drops unsafe link targets but keeps their text", () => {
    expect(renderInline("[x](javascript:alert(1))")).not.toContain("<a");
    expect(renderInline("[x](data:text/html,hi)")).toBe("x");
    expect(renderInline("[x](//evil.example)")).toBe("x");
    expect(renderInline('[x](/a"onmouseover="1)')).not.toContain('"onmouseover');
    expect(classifyLink("JAVASCRIPT:alert(1)")).toBeNull();
    expect(classifyLink("mailto:a@b.co")).toEqual({ href: "mailto:a@b.co", internal: false });
  });

  it("handles bold and italic without touching bare asterisks", () => {
    expect(renderInline("**bold** and *italic*")).toBe("<strong>bold</strong> and <em>italic</em>");
    expect(renderInline("2 * 3 * 4")).toBe("2 * 3 * 4");
  });

  it("extracts plain text and estimates reading time", () => {
    expect(markdownToText("## Head\n\n> - **a** [b](/c)\n1. d")).toBe("Head a b d");
    expect(estimateReadMinutes("word ".repeat(660))).toBe(3);
    expect(estimateReadMinutes("")).toBe(1);
  });
});

describe("every built-in post", async () => {
  const dir = `${process.cwd()}/src/content/blog/posts`;
  const files = readdirSync(dir).filter((name) => name.endsWith(".js"));
  const posts = await Promise.all(
    files.map(async (name) => [name, (await import(`${dir}/${name}`)).default]),
  );

  it("exists", () => expect(posts.length).toBeGreaterThan(0));

  it.each(posts)("%s renders cleanly", (name, post) => {
    const { html: out, headings } = renderMarkdown(post.body);
    // Only the renderer's own tags appear; everything else was escaped.
    const tags = new Set([...out.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9]*)/g)].map((match) => match[1]));
    for (const tag of tags)
      expect(["p", "h2", "h3", "ul", "ol", "li", "strong", "em", "blockquote", "a"]).toContain(tag);
    expect(out).not.toMatch(/<(?!\/?(p|h2|h3|ul|ol|li|strong|em|blockquote|a)\b)/);
    for (const [, attributes] of out.matchAll(/<a ([^>]*)>/g))
      expect(attributes).toMatch(
        /^href="[^"]*" (data-internal="true"|target="_blank" rel="noopener noreferrer")$/,
      );
    // No Markdown block syntax left as literal text: no paragraph or list
    // item begins with "> ", "- ", "1. " or "#". (Numbered headings such
    // as "## 1. Volume" and bold "**1. …**" checklist lines are intended.)
    expect(out).not.toMatch(/<(p|li|blockquote)>\s*(&gt;|[-*]\s|\d+[.)]\s|#{1,6}\s)/);
    expect(out).not.toMatch(/(^|\n)\s*(&gt;|>\s|[-*]\s|\d+[.)]\s|#)/);
    expect(out).not.toMatch(/\*\*|\]\(/);
    // Balanced tags.
    for (const tag of ["p", "ul", "ol", "li", "blockquote", "h2", "h3", "a", "strong", "em"])
      expect((out.match(new RegExp(`<${tag}[ >]`, "g")) || []).length).toBe(
        (out.match(new RegExp(`</${tag}>`, "g")) || []).length,
      );
    expect(new Set(headings.map((heading) => heading.id)).size).toBe(headings.length);
    expect(headings.filter((heading) => heading.level === 2).length).toBeGreaterThan(0);
    // Contract checks that the UI and prerendering rely on.
    expect(`${post.slug}.js`).toBe(name);
    expect(post.title.length).toBeGreaterThan(0);
    expect(post.description.length).toBeGreaterThan(0);
    expect(post.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("only links to posts and pages that exist", () => {
    const slugs = new Set(posts.map(([, post]) => post.slug));
    const broken = [];
    for (const [name, post] of posts)
      for (const [, target] of renderMarkdown(post.body).html.matchAll(/href="(\/[^"#]*)/g)) {
        const ok =
          target === "/" ||
          target === "/blogs" ||
          (target.startsWith("/blog/") && slugs.has(target.slice(6)));
        if (!ok) broken.push(`${name} -> ${target}`);
      }
    expect(broken).toEqual([]);
  });
});
