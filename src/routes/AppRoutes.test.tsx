import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { projects } from "../data/projects";
import { AppRoutes } from "./AppRoutes";

// jsdom has no WebGL, so this also proves the page works when the scene cannot start.
describe("pages", () => {
  let container: HTMLElement;
  let root: Root;

  const visit = async (path: string) => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>,
      );
    });
    return container.querySelector("h1")?.textContent;
  };

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("scrollTo", vi.fn());
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    container = document.body.appendChild(document.createElement("div"));
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it("shows every project on the home page, linked to its story", async () => {
    expect(await visit("/")).toBe("Prakyat Shetty");
    for (const { slug } of projects) expect(container.querySelector(`main a[href="/project/${slug}"]`)).not.toBeNull();
  });

  it.each(projects.map(({ slug, name }) => [slug, name]))("opens /project/%s", async (slug, name) => {
    expect(await visit(`/project/${slug}`)).toBe(name);
    expect(document.title).toContain(name);
  });

  it.each(["/nowhere", "/project/unknown"])("says so when %s does not exist", async (path) => {
    expect(await visit(path)).toBe("Nothing out here");
  });
});
