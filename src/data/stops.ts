import { projects } from "./projects";

export interface JourneyStop {
  /** Section id, and the name of its still image. */
  id: string;
  label: string;
}

/** Every stop on the home page, in the same order as the scene's keyframes. */
export const stops: JourneyStop[] = [
  { id: "start", label: "Start" },
  ...projects.map((project) => ({ id: project.slug, label: project.name })),
  { id: "experience", label: "Beyond the code" },
  { id: "contact", label: "Contact" },
];
