import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

const EXCLUDED_SITEMAP_PATHS = new Set([
  "/vehicles",
  "/pl/vehicles",
  "/roi",
  "/pl/roi",
]);

export default defineConfig({
  site: "https://gtagrinder.com",
  output: "static",
  trailingSlash: "never",
  build: {
    format: "file",
  },
  integrations: [
    react(),
    sitemap({
      // Exclude unpopulated MVP modules until real in-game stats are verified.
      filter: (page) => {
        const { pathname } = new URL(page);
        const normalized =
          pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
        return !EXCLUDED_SITEMAP_PATHS.has(normalized);
      },
      i18n: {
        defaultLocale: "en",
        locales: {
          en: "en",
          pl: "pl",
        },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
