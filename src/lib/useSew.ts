import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "./motion";

type SewOptions = { delay?: number; duration?: number };

/**
 * "Sews" an SVG mask shape: animates its stroke-dashoffset from its full length to 0, once,
 * so the dashed stitches it masks appear as if a thread were pulled through them.
 * Uses one Web Animation on a single small SVG, so it is cheap even on phones.
 */
export function useSew(
  threadRef: RefObject<SVGGeometryElement | null>,
  measure: () => number,
  start: boolean,
  { delay = 0, duration = 1400 }: SewOptions = {}
) {
  const length = useRef(0);
  const done = useRef(false);

  // Hide the thread before first paint (measured once).
  useLayoutEffect(() => {
    const thread = threadRef.current;
    if (!thread) return;
    if (prefersReducedMotion()) {
      done.current = true;
      return;
    }
    length.current = Math.ceil(measure()) + 8;
    thread.style.strokeDasharray = `${length.current} ${length.current}`;
    thread.style.strokeDashoffset = `${length.current}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread || !start || done.current) return;
    const full = length.current;
    const animation = thread.animate([{ strokeDashoffset: full }, { strokeDashoffset: 0 }], {
      duration,
      delay,
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
      fill: "forwards",
    });
    // Once sewn, keep it fully drawn even if the shape later resizes.
    animation.onfinish = () => {
      done.current = true;
      thread.style.strokeDasharray = "none";
      thread.style.strokeDashoffset = "0";
    };
    return () => animation.cancel();
  }, [threadRef, start, delay, duration]);
}
