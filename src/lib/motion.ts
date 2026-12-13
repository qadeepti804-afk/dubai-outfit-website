import type { Variants } from "framer-motion";

/** One easing for the whole site: quick start, soft landing. */
export const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Play once, a little after the element enters the screen. */
export const inViewOnce = { once: true, margin: "0px 0px -10% 0px" } as const;

/** Fade and rise. Only opacity and transform, so it runs on the GPU. `custom` = delay in seconds. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (delay: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.8, ease, delay } }),
};

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
