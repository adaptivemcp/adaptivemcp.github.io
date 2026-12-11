// Generates docs/.vitepress/dist/sitemap.xml from the built pages.
// Run after `vitepress build`. No external deps required.
//
// The route list used to be hardcoded, so a new page was published (and linked) but never
// listed: `/guide/agent` existed after the first build and the sitemap still had seven urls.
// Every route is now read from the build, where a page cannot exist without an `index.html`.
import { readdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const SITE_URL = "https://adaptivemcp.dev";
const DIST = resolve("docs/.vitepress/dist");

/**
 * Route for every built page, as `cleanUrls` serves it.
 *
 * VitePress writes `guide/agent.html`, not `guide/agent/index.html`, so the suffix is stripped
 * rather than assumed. `404.html` is the one page that is not a route.
 */
function routes(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...routes(full));
    } else if (entry.name.endsWith(".html") && entry.name !== "404.html") {
      const rel = relative(DIST, full).split(sep).join("/").replace(/\.html$/, "");
      found.push(rel === "index" ? "/" : `/${rel}`);
    }
  }
  return found;
}

/** `/` first, then alphabetical — stable output for the same build. */
const ROUTES = routes(DIST).sort((a, b) =>
  a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)
);

if (ROUTES.length === 0) {
  throw new Error("no built pages in docs/.vitepress/dist — run `pnpm docs:build` first");
}

function urlFor(route) {
  // `cleanUrls` serves `/guide/agent`, not `/guide/agent/`; the sitemap should list the URL a
  // visitor lands on. Root is its own case.
  return SITE_URL + route;
}

const today = new Date().toISOString().split("T")[0];

const urls = ROUTES.map(
  (route) =>
    `  <url>\n    <loc>${urlFor(route)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${route === "/" ? "1.0" : "0.8"}</priority>\n  </url>`
).join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

writeFileSync(join(DIST, "sitemap.xml"), xml);
console.log(`sitemap.xml written with ${ROUTES.length} urls: ${ROUTES.join(", ")}`);
