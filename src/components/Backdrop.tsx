import { useEffect, useRef, useState } from "react";
import { stops } from "../data/stops";
import type { Journey } from "../scene/journey";
import Still from "./Still";

interface BackdropProps {
  getProgress: () => number;
  /** The stop on screen, used to choose a still image. */
  current: number;
}

type Mode = "loading" | "live" | "stills";

/** Add ?scene=on to the address to keep the scene running on a slow machine. */
const alwaysOn = () => new URLSearchParams(window.location.search).get("scene") === "on";
const prefersStillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The valley behind the home page. A still image shows at once, and the live
 * scene fades in over it. Visitors who prefer less motion, or whose device
 * cannot run the scene, keep the stills.
 */
const Backdrop = ({ getProgress, current }: BackdropProps) => {
  const container = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>(() => (prefersStillness() ? "stills" : "loading"));
  const [poster, setPoster] = useState(0);
  const wantsScene = mode !== "stills";
  // Behind the live scene the still stays put, so no more images are fetched.
  const shown = mode === "live" ? poster : current;

  useEffect(() => {
    if (!wantsScene) return;
    let journey: Journey | undefined;
    let cancelled = false;
    const giveUp = () => {
      if (!cancelled) setMode("stills");
    };

    import("../scene/journey")
      .then(({ createJourney }) => {
        if (cancelled) return;
        journey = createJourney({
          container: container.current!,
          getProgress,
          alwaysOn: alwaysOn(),
          onReady: () => {
            setPoster(Math.round(getProgress()));
            setMode("live");
          },
          onGiveUp: giveUp,
        });
        if (import.meta.env.DEV) Object.assign(window, { journey });
      })
      .catch(giveUp);

    return () => {
      cancelled = true;
      journey?.dispose();
    };
  }, [wantsScene, getProgress]);

  return (
    <div className="backdrop" data-mode={mode} aria-hidden="true">
      {stops.map((stop, index) =>
        // Load only the still being shown, and its neighbours once stills are all we have.
        index === shown || (mode === "stills" && Math.abs(index - shown) <= 1) ? (
          <div key={stop.id} className="backdrop-still" data-shown={index === shown}>
            <Still name={stop.id} priority />
          </div>
        ) : null,
      )}
      {wantsScene && <div ref={container} className="backdrop-scene" />}
    </div>
  );
};

export default Backdrop;
