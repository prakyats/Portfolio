import { useEffect } from "react";
import { site } from "../data/site";

/** Keeps the tab title and description right as visitors move between pages. */
export function usePageMeta(title: string, description: string = site.description) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
