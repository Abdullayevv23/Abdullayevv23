import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
const { pagesUrl, username } = JSON.parse(
  readFileSync("config/profile.json", "utf8"),
);
const root = new URL(pagesUrl);
if (
  root.protocol !== "https:" ||
  !/^[-a-z0-9]+$/i.test(username) ||
  root.search ||
  root.hash
)
  throw Error("Invalid profile URL");
export default defineConfig({
  base: root.pathname,
  plugins: [
    {
      name: "profile-metadata",
      transformIndexHtml(html) {
        return html
          .replaceAll("__OWNER__", username)
          .replaceAll("__URL__", root.href);
      },
      generateBundle() {
        const emit = (fileName, source) =>
          this.emitFile({ type: "asset", fileName, source });
        emit(
          "robots.txt",
          "User-agent: *\nAllow: /\nSitemap: " + root.href + "sitemap.xml",
        );
        emit(
          "sitemap.xml",
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
            root.href +
            "</loc></url></urlset>",
        );
        emit("preview.svg", readFileSync("assets/generated/banner.svg"));
      },
    },
  ],
});
