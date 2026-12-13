import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { useInView } from "framer-motion";
import { inViewOnce, prefersReducedMotion } from "../../lib/motion";
import { useSew } from "../../lib/useSew";
import { cn } from "../../utils/cn";

function useMaskId() {
  return `stitch-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/** A short running stitch in thread colour that sews itself in when it scrolls into view. */
export function StitchLine({ className, delay = 0 }: { className?: string; delay?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const threadRef = useRef<SVGLineElement>(null);
  const inView = useInView(svgRef, inViewOnce);
  const maskId = useMaskId();

  useSew(threadRef, () => svgRef.current?.getBoundingClientRect().width ?? 0, inView, { delay, duration: 1100 });

  return (
    <svg ref={svgRef} aria-hidden="true" className={cn("block h-1 w-28 overflow-visible text-accent", className)}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-4" y="-8" width="110%" height="20">
          <line ref={threadRef} x1="0" y1="2" x2="100%" y2="2" stroke="white" strokeWidth={8} />
        </mask>
      </defs>
      <line
        x1="1"
        y1="2"
        x2="100%"
        y2="2"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="7 6"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

/**
 * A running stitch sewn around a photo (the parent must be `relative`). Thread colour = `text-stitch`.
 * trigger="load" sews right away; trigger="view" waits until the photo is on screen.
 */
export function StitchFrame({
  className,
  delay = 500,
  trigger = "load",
  rx = 2,
}: {
  className?: string;
  delay?: number;
  trigger?: "load" | "view";
  /** Corner radius of the stitched rectangle, in px. */
  rx?: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const threadRef = useRef<SVGRectElement>(null);
  const inView = useInView(svgRef, inViewOnce);
  const maskId = useMaskId();

  useSew(
    threadRef,
    () => {
      const box = svgRef.current?.getBoundingClientRect();
      return box ? 2 * (box.width + box.height) : 0;
    },
    trigger === "load" || inView,
    { delay, duration: 2200 }
  );

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] overflow-visible text-stitch sm:inset-4 sm:h-[calc(100%-2rem)] sm:w-[calc(100%-2rem)]",
        className
      )}
    >
      <defs>
        <mask id={maskId}>
          <rect ref={threadRef} width="100%" height="100%" rx={rx} fill="none" stroke="white" strokeWidth={8} />
        </mask>
      </defs>
      <rect
        width="100%"
        height="100%"
        rx={rx}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="7 6"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

/** Arch outline (half-circle top, like a colonial doorway) for a box of the given size. */
function archPath(width: number, height: number, bottomRadius: number) {
  const r = width / 2;
  const b = Math.min(bottomRadius, r);
  return [
    `M0 ${r}`,
    `A${r} ${r} 0 0 1 ${width} ${r}`,
    `V${height - b}`,
    `Q${width} ${height} ${width - b} ${height}`,
    `H${b}`,
    `Q0 ${height} 0 ${height - b}`,
    "Z",
  ].join(" ");
}

/**
 * A running stitch sewn around an arch-topped photo (parent: `relative` with `rounded-t-full`).
 * The arch is measured in px so the stitches keep their real 7px length at any size.
 */
export function StitchArch({
  className,
  delay = 500,
  trigger = "load",
  bottomRadius = 20,
}: {
  className?: string;
  delay?: number;
  trigger?: "load" | "view";
  bottomRadius?: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const threadRef = useRef<SVGPathElement>(null);
  const visibleRef = useRef<SVGPathElement>(null);
  const inView = useInView(svgRef, inViewOnce);
  const maskId = useMaskId();

  // Draw the arch for the current size (runs before useSew measures it, and again on resize).
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const update = () => {
      const width = svg.clientWidth || svg.getBoundingClientRect().width;
      const height = svg.clientHeight || svg.getBoundingClientRect().height;
      if (!width || !height) return;
      const d = archPath(width, height, bottomRadius);
      threadRef.current?.setAttribute("d", d);
      visibleRef.current?.setAttribute("d", d);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [bottomRadius]);

  useSew(threadRef, () => threadRef.current?.getTotalLength() ?? 0, trigger === "load" || inView, {
    delay,
    duration: 2400,
  });

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] overflow-visible text-stitch sm:inset-4 sm:h-[calc(100%-2rem)] sm:w-[calc(100%-2rem)]",
        className
      )}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="4000" height="4000">
          <path ref={threadRef} fill="none" stroke="white" strokeWidth={8} />
        </mask>
      </defs>
      <path
        ref={visibleRef}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="7 6"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

// An embroidered flower: two rings of petals, a centre, a stem and two leaves (viewBox 0 0 200 200).
const PETAL = "M100 100 C 80 80, 80 40, 100 20 C 120 40, 120 80, 100 100 Z";
const SMALL_PETAL = "M100 100 C 91 88, 91 66, 100 56 C 109 66, 109 88, 100 100 Z";
const FLOWER: { d: string; t?: string }[] = [
  ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({ d: PETAL, t: `rotate(${a} 100 100)` })),
  ...[22.5, 112.5, 202.5, 292.5].map((a) => ({ d: SMALL_PETAL, t: `rotate(${a} 100 100)` })),
  { d: "M88 100 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0" },
];

/**
 * The brand's embroidered flower, sewn petal by petal with a running stitch.
 * Each petal is revealed by its own mask path (one Web Animation each, then they stop).
 */
export function SewnFlower({
  className,
  delay = 0,
  trigger = "load",
  stagger = 110,
}: {
  className?: string;
  delay?: number;
  trigger?: "load" | "view";
  stagger?: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const threads = useRef<(SVGPathElement | null)[]>([]);
  const inView = useInView(svgRef, inViewOnce);
  const maskId = useMaskId();
  const start = trigger === "load" || inView;

  // Hide every thread before first paint.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    for (const path of threads.current) {
      if (!path) continue;
      const length = Math.ceil(path.getTotalLength()) + 2;
      path.dataset.length = String(length);
      path.style.strokeDasharray = `${length} ${length}`;
      path.style.strokeDashoffset = `${length}`;
    }
  }, []);

  useEffect(() => {
    if (!start || prefersReducedMotion()) return;
    const animations = threads.current.map((path, i) => {
      if (!path) return null;
      const length = Number(path.dataset.length);
      return path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
        duration: 900,
        delay: delay + i * stagger,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "forwards",
      });
    });
    return () => animations.forEach((animation) => animation?.cancel());
  }, [start, delay, stagger]);

  return (
    <svg ref={svgRef} viewBox="0 0 200 200" aria-hidden="true" className={cn("overflow-visible", className)}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240">
          {FLOWER.map((part, i) => (
            <path
              key={i}
              ref={(el) => {
                threads.current[i] = el;
              }}
              d={part.d}
              transform={part.t}
              fill="none"
              stroke="white"
              strokeWidth={7}
              strokeLinecap="round"
            />
          ))}
        </mask>
      </defs>
      <g
        mask={`url(#${maskId})`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeDasharray="3.6 2.8"
      >
        {FLOWER.map((part, i) => (
          <path key={i} d={part.d} transform={part.t} />
        ))}
      </g>
    </svg>
  );
}

/** A tiny cross-stitch mark. */
export function CrossStitch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("h-3 w-3 shrink-0 text-accent", className)}>
      <path d="M2 2 L10 10 M10 2 L2 10" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />
    </svg>
  );
}
