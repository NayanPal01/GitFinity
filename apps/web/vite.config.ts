import { defineConfig } from "vite";

export default defineConfig({
  // No client environment variables are needed for this phase.
  envDir: false,
  envPrefix: [],
  server: { host: "127.0.0.1" },
  preview: {
    host: "127.0.0.1",
    headers: {
      "Content-Security-Policy": "default-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data:",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  },
});
