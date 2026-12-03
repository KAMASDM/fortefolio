// A deliberately small Markdown renderer for the post preview. It builds
// React elements and never injects HTML, so any markup typed into a post is
// shown as text. Supported: ## and ### headings, paragraphs, bulleted and
// numbered lists, > quotes, **bold**, *italic* and [links](https://…).

import { Box } from "@mui/material";
import { ink, neu } from "../../design/tokens";

const safeHref = (href) => {
  const value = String(href || "").trim();
  if (/[\s<>"']/.test(value)) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^https?:\/\//i.test(value) || /^mailto:/i.test(value)) return value;
  return null;
};

const INLINE = /(\*\*([^*]+)\*\*)|(\*([^*\s][^*]*)\*)|(_([^_\s][^_]*)_)|(\[([^\]]+)\]\(([^)\s]+)\))/g;

const inline = (text, keyPrefix) => {
  const nodes = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${index++}`;
    if (match[1]) nodes.push(<strong key={key}>{match[2]}</strong>);
    else if (match[3]) nodes.push(<em key={key}>{match[4]}</em>);
    else if (match[5]) nodes.push(<em key={key}>{match[6]}</em>);
    else {
      const href = safeHref(match[9]);
      nodes.push(
        href ? (
          <a
            key={key}
            href={href}
            {...(href.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {match[8]}
          </a>
        ) : (
          match[8]
        ),
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
};

/** Turns Markdown text into a list of block descriptions. Exported for tests. */
// eslint-disable-next-line react-refresh/only-export-components
export const parseMarkdown = (source) => {
  const blocks = [];
  let paragraph = [];
  let list = null;
  let quote = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
    if (list) blocks.push(list);
    if (quote.length) blocks.push({ type: "quote", text: quote.join(" ") });
    paragraph = [];
    list = null;
    quote = [];
  };

  String(source || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((raw) => {
      const line = raw.trim();
      if (!line) return flush();
      const heading = line.match(/^(#{2,3})\s+(.*)$/);
      if (heading) {
        flush();
        return blocks.push({ type: heading[1].length === 2 ? "h2" : "h3", text: heading[2] });
      }
      const bullet = line.match(/^[-*]\s+(.*)$/);
      const numbered = line.match(/^\d+[.)]\s+(.*)$/);
      if (bullet || numbered) {
        const type = bullet ? "ul" : "ol";
        if (!list || list.type !== type) {
          flush();
          list = { type, items: [] };
        }
        return list.items.push((bullet || numbered)[1]);
      }
      const quoted = line.match(/^>\s?(.*)$/);
      if (quoted) {
        if (!quote.length) flush();
        return quote.push(quoted[1]);
      }
      if (list || quote.length) flush();
      return paragraph.push(line);
    });
  flush();
  return blocks;
};

const styles = {
  color: ink[700],
  fontSize: "1rem",
  lineHeight: 1.7,
  overflowWrap: "anywhere",
  "& h2": { fontSize: "1.375rem", fontWeight: 800, color: ink[900], lineHeight: 1.3, mt: 3, mb: 1 },
  "& h3": { fontSize: "1.125rem", fontWeight: 700, color: ink[900], lineHeight: 1.35, mt: 2.5, mb: 0.75 },
  "& p": { my: 1.5 },
  "& ul, & ol": { pl: 3, my: 1.5 },
  "& li": { mb: 0.5 },
  "& a": { color: "primary.dark", fontWeight: 600, textDecoration: "underline" },
  "& blockquote": {
    m: 0,
    my: 2,
    px: 2,
    py: 1,
    borderLeft: `4px solid ${neu.border}`,
    borderRadius: "0 12px 12px 0",
    backgroundColor: neu.sunken,
    color: ink[700],
  },
  "& > :first-of-type": { mt: 0 },
  "& > :last-child": { mb: 0 },
};

const Markdown = ({ source, sx }) => (
  <Box sx={{ ...styles, ...sx }}>
    {parseMarkdown(source).map((block, index) => {
      const key = `b${index}`;
      if (block.type === "h2") return <h2 key={key}>{inline(block.text, key)}</h2>;
      if (block.type === "h3") return <h3 key={key}>{inline(block.text, key)}</h3>;
      if (block.type === "quote") return <blockquote key={key}>{inline(block.text, key)}</blockquote>;
      if (block.type === "ul" || block.type === "ol") {
        const List = block.type;
        return (
          <List key={key}>
            {block.items.map((item, itemIndex) => (
              <li key={`${key}-${itemIndex}`}>{inline(item, `${key}-${itemIndex}`)}</li>
            ))}
          </List>
        );
      }
      return <p key={key}>{inline(block.text, key)}</p>;
    })}
  </Box>
);

export default Markdown;
