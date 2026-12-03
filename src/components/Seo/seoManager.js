// Keeps <title> and the managed <head> tags in step with the current page.
//
// Pages register their meta with setPageMeta(); the most specific entry
// wins (a page's own tags beat the route default, whichever effect ran
// first). Every managed element carries data-seo, so applying a new page
// replaces the previous set instead of adding to it. The static tags in
// index.html and the prerendered pages carry the same attribute.

import { headTags } from "../../seo/meta";

const entries = [];
let nextId = 1;

const apply = () => {
  if (typeof document === "undefined" || !entries.length) return;
  const current = entries.reduce((best, entry) =>
    entry.priority > best.priority || (entry.priority === best.priority && entry.id > best.id)
      ? entry
      : best,
  );
  const { meta } = current;
  if (meta.title && document.title !== meta.title) document.title = meta.title;
  document.head.querySelectorAll("[data-seo]").forEach((element) => element.remove());
  const fragment = document.createDocumentFragment();
  for (const { tag, attrs, text } of headTags(meta)) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    element.setAttribute("data-seo", "");
    if (text !== undefined) element.textContent = text;
    fragment.appendChild(element);
  }
  document.head.appendChild(fragment);
};

/**
 * Registers `meta` as the page's head. Returns a function that removes it
 * again (the next most specific entry then takes over).
 */
export const setPageMeta = (meta, priority = 1) => {
  const entry = { id: nextId++, meta, priority };
  entries.push(entry);
  apply();
  return () => {
    const index = entries.indexOf(entry);
    if (index !== -1) entries.splice(index, 1);
    apply();
  };
};
