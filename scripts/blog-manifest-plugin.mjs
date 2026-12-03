// Vite plugin: provides `virtual:blog-manifest`, the list of built-in posts
// without their bodies. The blog index needs every title and description
// but none of the article text, so bodies stay in per-post chunks that are
// fetched only when a post is opened.

import { loadBuiltInPosts, POSTS_DIR } from "./load-posts.mjs";
import { withoutBody } from "../src/content/blog/posts-model.js";

const VIRTUAL_ID = "virtual:blog-manifest";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export default function blogManifest() {
  return {
    name: "blog-manifest",
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return null;
      const posts = await loadBuiltInPosts({ fresh: true });
      return `export default ${JSON.stringify(posts.map(withoutBody))};`;
    },
    configureServer(server) {
      // Posts added, removed or edited while the dev server runs.
      const refresh = (file) => {
        if (!file.startsWith(POSTS_DIR)) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.add(POSTS_DIR);
      server.watcher.on("add", refresh);
      server.watcher.on("unlink", refresh);
      server.watcher.on("change", refresh);
    },
  };
}
