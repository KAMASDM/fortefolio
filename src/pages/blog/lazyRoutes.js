import lazyWithPreload from "../../utils/lazyWithPreload";

export const BlogIndexPage = lazyWithPreload(() => import("./BlogIndexPage"));
export const BlogPostPage = lazyWithPreload(() => import("./BlogPostPage"));

// Called before the first render when the page was prerendered, so the
// live blog page replaces the static one without a loading state between.
export const preloadRoute = (pathname) => {
  if (pathname === "/blogs" || pathname.startsWith("/blogs/")) return BlogIndexPage.preload();
  if (pathname.startsWith("/blog/")) {
    const slug = pathname.slice("/blog/".length).replace(/\/+$/, "");
    return Promise.all([
      BlogPostPage.preload(),
      import("../../services/contentService").then((service) => service.getPostBySlug(slug)),
    ]);
  }
  return Promise.resolve();
};
