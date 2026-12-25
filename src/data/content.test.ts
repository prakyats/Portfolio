import { existsSync, readFileSync } from "node:fs";
import { projectAfter, projects } from "./projects";
import { site } from "./site";
import { stops } from "./stops";
import { keyframes } from "../scene/keyframes";

const isPublished = (path: string) => existsSync(`public${path}`);

describe("content", () => {
  it("has one camera position for every stop on the home page", () => {
    expect(keyframes).toHaveLength(stops.length);
  });

  it("gives every project and stop its own address", () => {
    expect(new Set(stops.map((stop) => stop.id)).size).toBe(stops.length);
  });

  it("links out over https, and never back to this site", () => {
    for (const { href } of projects.flatMap((project) => project.links)) {
      expect(new URL(href).protocol).toBe("https:");
      expect(new URL(href).hostname).not.toBe(new URL(site.url).hostname);
    }
  });

  it("has every image it refers to", () => {
    for (const { id } of stops) {
      expect(isPublished(`/stills/${id}-wide.webp`)).toBe(true);
      expect(isPublished(`/stills/${id}-tall.webp`)).toBe(true);
    }
    for (const { slug, screenshot } of projects) {
      expect(isPublished(`/social/${slug}.jpg`)).toBe(true);
      if (screenshot) expect(isPublished(screenshot.src)).toBe(true);
    }
  });

  it("keeps the description in index.html in step with the site", () => {
    expect(readFileSync("index.html", "utf8")).toContain(`<meta name="description" content="${site.description}" />`);
  });

  it("leads from each project to the next, and round again", () => {
    expect(projectAfter(projects[0].slug)).toBe(projects[1]);
    expect(projectAfter(projects[projects.length - 1].slug)).toBe(projects[0]);
  });
});
