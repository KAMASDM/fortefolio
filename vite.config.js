import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import blogManifest from "./scripts/blog-manifest-plugin.mjs";

// Publishes the release notes at /release-notes.json. An older copy of the
// app that is still open fetches this to show what the waiting update adds.
const releaseNotes = () => ({
  name: "release-notes",
  apply: "build",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "release-notes.json",
      source: readFileSync(
        fileURLToPath(new URL("./src/release-notes.json", import.meta.url)),
        "utf8",
      ),
    });
  },
});

// Emits app.html: a copy of the built index.html. After the build,
// scripts/prerender.mjs rewrites index.html into the prerendered home page,
// so the service worker and the signed-in routes need their own neutral,
// empty shell (no home-page content, canonical or robots tags).
const appShell = () => ({
  name: "app-shell",
  apply: "build",
  enforce: "post",
  generateBundle(_options, bundle) {
    const index = bundle["index.html"];
    if (!index) return;
    this.emitFile({ type: "asset", fileName: "app.html", source: index.source });
  },
});

export default defineConfig({
  plugins: [
    react(),
    blogManifest(),
    releaseNotes(),
    appShell(),
    VitePWA({
      // Registration lives in src/pwa.js so updates are user-approved and the
      // browser-test Vite config (which has no PWA plugin) still resolves.
      injectRegister: false,
      registerType: "prompt",
      filename: "sw.js",
      includeAssets: [
        "icon.svg",
        "favicon-64.png",
        "apple-touch-icon.png",
        "logo.jpg",
      ],
      manifest: {
        id: "/",
        name: "MakeMyForte — Resume Builder",
        short_name: "MakeMyForte",
        description:
          "Build, tailor and share a professional resume. 24 layouts, an AI writing assistant, and PDF or Word export.",
        lang: "en",
        dir: "ltr",
        start_url: "/dashboard?source=pwa",
        scope: "/",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "any",
        theme_color: "#1C1942",
        background_color: "#E4E5F4",
        categories: ["productivity", "business", "education"],
        icons: [
          { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/pwa-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          {
            name: "My resumes",
            short_name: "Resumes",
            url: "/dashboard?source=shortcut",
            icons: [{ src: "/pwa-192x192.png", sizes: "192x192" }],
          },
        ],
      },
      workbox: {
        // The app shell. Font subsets other than Latin and the heavy
        // export chunks are fetched and cached on first use instead.
        // Only the neutral shell is precached, never index.html or the
        // prerendered pages (60+ articles), which crawlers need and
        // returning visitors do not.
        globPatterns: [
          "**/*.{js,css,svg,png,webmanifest}",
          "app.html",
          "assets/*-latin-*.woff2",
        ],
        globIgnores: [
          "**/*-latin-ext-*.woff2",
          // Large and only needed when exporting; cached on first use.
          "**/resumePdfExport-*.js",
          "**/exportUtils-*.js",
          // Only administrators ever open the admin panel.
          "**/AdminPage-*.js",
          // Article bodies: one small chunk per post, cached when read.
          "**/blog-post-*.js",
          // Only fetched by social networks and link previews.
          "og-default.png",
        ],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "/app.html",
        // Never answer API calls or Firebase auth helper pages from cache.
        // Nor files such as /sitemap.xml, /feed.xml and /robots.txt.
        navigateFallbackDenylist: [/^\/\.netlify\//, /^\/__\//, /\.[a-z0-9]{2,5}$/i],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && url.pathname.startsWith("/assets/"),
            handler: "CacheFirst",
            options: {
              cacheName: "mmf-assets",
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: ({ url }) => url.hostname === "flagcdn.com",
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "mmf-flags",
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    proxy: {
      "/.netlify/functions": {
        target: "http://localhost:8888",
        changeOrigin: true,
        // Without `netlify dev` running, the proxy used to answer with an
        // empty 500. Reply with JSON so the app can say what is wrong.
        configure: (proxy) => {
          proxy.on("error", (_error, _request, response) => {
            if (!response || response.headersSent || !response.writeHead) return;
            response.writeHead(503, { "Content-Type": "application/json" });
            response.end(
              JSON.stringify({
                success: false,
                error:
                  "AI tools are not running locally. Start the app with `npx netlify dev` to use them.",
              }),
            );
          });
        },
      },
    },
  },
  define: {
    global: "globalThis",
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 2600,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Force new hashes
        entryFileNames: "assets/[name]-[hash].js",
        chunkFileNames: (chunk) =>
          chunk.facadeModuleId?.includes("/src/content/blog/posts/")
            ? "assets/blog-post-[name]-[hash].js"
            : "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
      },
    },
  },
  optimizeDeps: {
    include: ["html2canvas"],
  },
});
