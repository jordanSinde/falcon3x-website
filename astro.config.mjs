import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import { loadEnv } from "vite";

const mode = process.env.NODE_ENV || "production";
const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
const site = new URL(env.SITE_URL || "https://falcon3x.example");
const indexable = mode === "production" && env.SITE_INDEXABLE === "true";
if (
  indexable &&
  (site.protocol !== "https:" ||
    site.hostname.endsWith(".example") ||
    site.hostname === "localhost")
) {
  throw new Error(
    "Pour activer l’indexation, SITE_URL doit désigner le domaine HTTPS de production.",
  );
}
const privatePaths = ["/404", "/politique-confidentialite/"];
export default defineConfig({
  site: site.origin,
  output: "static",
  server: { host: "127.0.0.1", port: 4321 },
  adapter: node({ mode: "standalone" }),
  trailingSlash: "ignore",
  build: { format: "directory" },
  // Vérification de l’origine dans le seul endpoint qui accepte une écriture.
  security: { checkOrigin: false },
  integrations: indexable
    ? [
        sitemap({
          filter: (page) =>
            !privatePaths.some((path) =>
              new URL(page).pathname.startsWith(path),
            ),
        }),
      ]
    : [],
  vite: {
    plugins: [tailwind()],
    define: {
      "import.meta.env.PUBLIC_SITE_INDEXABLE": JSON.stringify(indexable),
      "import.meta.env.PUBLIC_SITE_VERIFICATION": JSON.stringify(
        indexable ? env.GOOGLE_SITE_VERIFICATION || "" : "",
      ),
    },
  },
});
