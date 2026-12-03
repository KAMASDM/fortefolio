import { useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { metaForPath } from "../../seo/meta";
import { normalizePath } from "../../seo/site";
import { setPageMeta } from "./seoManager";

/**
 * Sets the document title, description, canonical, robots, Open Graph,
 * Twitter and JSON-LD tags for the page that renders it. Build `meta` with
 * the helpers in src/seo/meta.js and memoise it.
 */
export default function Seo({ meta }) {
  useEffect(() => (meta ? setPageMeta(meta, 1) : undefined), [meta]);
  return null;
}

/**
 * Rendered once inside the router. Gives every path sensible tags from the
 * route table (and `noindex` for private or unknown paths); a page's own
 * <Seo> overrides it.
 */
export function RouteSeo() {
  const { pathname } = useLocation();
  const meta = useMemo(() => metaForPath(normalizePath(pathname)), [pathname]);
  useEffect(() => setPageMeta(meta, 0), [meta]);
  return null;
}
