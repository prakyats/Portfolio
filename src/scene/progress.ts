import { clamp, lerp, smoothstep } from "./math";

export interface Stop {
  top: number;
  height: number;
}

/**
 * Turns scroll position into a position on the journey, where 0 is the first
 * stop and `stops.length - 1` is the last. The camera lingers while a stop's
 * text is on screen and travels while the next one scrolls into place.
 */
export function journeyProgress(scrollY: number, stops: Stop[], snap = false): number {
  const last = stops.length - 1;
  let index = 0;
  while (index < last && scrollY >= stops[index + 1].top) index++;
  if (index >= last) return Math.max(last, 0);

  const within = clamp((scrollY - stops[index].top) / (stops[index + 1].top - stops[index].top));
  if (snap) return Math.round(index + within);
  return index + lerp(within, smoothstep(0.4, 1, within), 0.9);
}

/** Opacity of a stop's text: fades in as it arrives, out before the camera moves on. */
export function stopOpacity(scrollY: number, viewport: number, stop: Stop, isLast: boolean): number {
  const arriving = 1 - clamp(((stop.top - scrollY) / viewport - 0.12) / 0.48);
  const leaving = isLast ? 1 : 1 - clamp(((scrollY - stop.top) / stop.height - 0.4) / 0.16);
  return arriving * leaving;
}
