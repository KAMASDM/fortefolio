import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import blogManifest from "../../scripts/blog-manifest-plugin.mjs";
const file = (name) => fileURLToPath(new URL(name, import.meta.url));
export default defineConfig({
  plugins: [
    {
      name: "isolated-browser-test-services",
      enforce: "pre",
      resolveId(source) {
        if (
          /\/context\/AuthContext(?:\.jsx)?$/.test(source) ||
          /\/firebaseConfig(?:\.js)?$/.test(source)
        )
          return file("./mockAuth.jsx");
        if (/\/services\/resumeService(?:\.js)?$/.test(source))
          return file("./mockResumeService.js");
        // Admin panel, usage events and the announcement never reach Firebase.
        if (/\/services\/(?:adminService|usage|announcement)(?:\.js)?$/.test(source))
          return file("./mockAdminServices.js");
        if (/\/services\/jobsService(?:\.js)?$/.test(source))
          return file("./mockJobsService.js");
        if (/\/services\/employerService(?:\.js)?$/.test(source))
          return file("./mockEmployerService.js");
      },
    },
    react(),
    blogManifest(),
  ],
  server: {
    host: "127.0.0.1",
    port: 5180,
    strictPort: true,
    // Posts being written must not reload pages in the middle of a test.
    watch: { ignored: ["**/src/content/blog/posts/**"] },
  },
});
