import react from "@vitejs/plugin-react-swc";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { projects } from "./src/data/projects";
import { site } from "./src/data/site";

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Link previews and some search engines do not run JavaScript, so each project
 * gets its own copy of index.html with the right title, description and image.
 */
function projectPages(): Plugin {
  let outDir = "dist";
  return {
    name: "project-pages",
    apply: "build",
    configResolved: (config) => {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(path.join(outDir, "index.html"), "utf8");
      for (const project of projects) {
        const title = escapeHtml(`${project.name}, by ${site.name}`);
        const description = escapeHtml(project.summary);
        const url = `${site.url}/project/${project.slug}`;
        const html = template
          .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
          .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, `$1${description}`)
          .replace(/(<meta property="og:title" content=")[^"]*/, `$1${title}`)
          .replace(/(<meta property="og:url" content="|<link rel="canonical" href=")[^"]*/g, `$1${url}`)
          .replace(/\/stills\/start-/g, `/stills/${project.slug}-`)
          .replace("/social/home.jpg", `/social/${project.slug}.jpg`);
        const directory = path.join(outDir, "project", project.slug);
        mkdirSync(directory, { recursive: true });
        writeFileSync(path.join(directory, "index.html"), html);
      }
      const pages = ["", ...projects.map((project) => `project/${project.slug}`)];
      writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
          .map((page) => `  <url><loc>${site.url}/${page}</loc></url>`)
          .join("\n")}\n</urlset>\n`,
      );
    },
  };
}

export default defineConfig({
  server: { host: "::", port: 8080, hmr: { overlay: false } },
  plugins: [react(), projectPages()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  build: {
    target: "es2022",
    // The scene is its own lazy chunk, and three.js makes up nearly all of it.
    chunkSizeWarningLimit: 700,
  },
});
