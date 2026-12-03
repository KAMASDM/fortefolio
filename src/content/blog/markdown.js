// A deliberately small Markdown renderer for blog posts.
//
// Supported: ## and ### headings, paragraphs, "- " and "1. " lists,
// **bold**, *italic*, "> " blockquotes and [text](url) links. Everything
// else is treated as text. All input is HTML-escaped before any markup is
// added, so the output is safe to inject even for admin-written posts.
//
// The same function runs in the browser (article pages) and in Node (build
// time prerendering), which keeps the crawlable HTML identical to the app's.

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => ESCAPES[character]);

export const slugifyHeading = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "section";

// Only same-site paths, in-page anchors, http(s) and mailto links survive.
// Anything else (javascript:, data:, protocol-relative…) is dropped and the
// link text is shown as plain text.
export const classifyLink = (rawUrl) => {
  const url = String(rawUrl || "").trim();
  if (/^\/(?!\/)/.test(url) || url.startsWith("#")) return { href: url, internal: true };
  if (/^(https?:\/\/|mailto:)/i.test(url)) return { href: url, internal: false };
  return null;
};

// Plain text of an inline string: markup characters removed, not escaped.
export const stripInline = (text) =>
  String(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");

export const renderInline = (text) => {
  let html = escapeHtml(text);
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
    // The URL was escaped with the rest of the line; undo only &amp; so
    // query strings keep working, then re-escape for the attribute.
    const link = classifyLink(url.replace(/&amp;/g, "&"));
    if (!link) return label;
    const href = escapeHtml(link.href);
    return link.internal
      ? `<a href="${href}" data-internal="true">${label}</a>`
      : `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");
  return html;
};

const HEADING = /^(#{2,3})\s+(.+?)\s*#*$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE = /^\s*>\s?(.*)$/;

// Renders a run of lines into block HTML. Blockquotes recurse, so a quote
// can hold several paragraphs (bare ">" lines) and lists ("> - item").
const renderBlocks = (lines, context, depth = 0) => {
  const out = [];
  let paragraph = [];
  let list = null; // { tag, items: string[] }
  let quote = null; // string[] of the quote's inner lines

  const flushParagraph = () => {
    if (paragraph.length) out.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    // Numbered items become <ol> so the browser numbers them; the number
    // typed in the source ("1." on every line is common) is discarded.
    if (list)
      out.push(
        `<${list.tag}>${list.items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</${list.tag}>`,
      );
    list = null;
  };
  const flushQuote = () => {
    if (quote) {
      const inner = depth < 3 ? renderBlocks(quote, context, depth + 1) : "";
      if (inner) out.push(`<blockquote>${inner}</blockquote>`);
    }
    quote = null;
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const quoted = line.match(QUOTE);
    if (quoted) {
      flushParagraph();
      flushList();
      if (!quote) quote = [];
      quote.push(quoted[1]);
      continue;
    }
    if (!line.trim()) {
      flushAll();
      continue;
    }
    flushQuote();
    const heading = depth === 0 ? line.match(HEADING) : null;
    if (heading) {
      flushAll();
      const level = heading[1].length;
      const text = stripInline(heading[2]);
      const base = slugifyHeading(text);
      const seen = context.usedIds.get(base) || 0;
      context.usedIds.set(base, seen + 1);
      const id = seen ? `${base}-${seen + 1}` : base;
      context.headings.push({ id, text, level });
      out.push(`<h${level} id="${id}">${renderInline(heading[2])}</h${level}>`);
      continue;
    }
    const bullet = line.match(BULLET);
    const numbered = bullet ? null : line.match(NUMBERED);
    if (bullet || numbered) {
      flushParagraph();
      const tag = bullet ? "ul" : "ol";
      if (list && list.tag !== tag) flushList();
      if (!list) list = { tag, items: [] };
      list.items.push((bullet || numbered)[1]);
      continue;
    }
    // A wrapped, indented line directly under a list item continues it.
    if (list && /^\s+\S/.test(rawLine)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }
    flushList();
    paragraph.push(line.trim());
  }
  flushAll();
  return out.join("\n");
};

/**
 * @returns {{ html: string, headings: { id: string, text: string, level: number }[] }}
 */
export const renderMarkdown = (markdown) => {
  const lines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  const context = { headings: [], usedIds: new Map() };
  const html = renderBlocks(lines, context);
  return { html, headings: context.headings };
};

export const markdownToText = (markdown) =>
  String(markdown ?? "")
    .split("\n")
    .map((line) =>
      stripInline(
        line
          .replace(/^(\s*>\s?)+/, "")
          .replace(/^#{1,6}\s+/, "")
          .replace(/^\s*([-*]|\d+[.)])\s+/, ""),
      ),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

export const estimateReadMinutes = (markdown) =>
  Math.max(1, Math.round(markdownToText(markdown).split(" ").filter(Boolean).length / 220));
