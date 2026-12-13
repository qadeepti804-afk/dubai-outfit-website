import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

/**
 * A scalloped edge, like the lace hems on the kurtis. Paints in `currentColor`.
 * direction="down": half-circles hang from the top edge; "up": they rise from the bottom edge.
 */
export function Scallops({
  className,
  direction = "down",
  size = 28,
}: {
  className?: string;
  direction?: "down" | "up";
  size?: number;
}) {
  const r = size / 2;
  const mask = `radial-gradient(circle at 50% ${direction === "down" ? "0" : "100%"}, #000 ${r}px, transparent ${r + 0.5}px)`;
  const style = {
    height: r,
    maskImage: mask,
    WebkitMaskImage: mask,
    maskSize: `${size}px ${r}px`,
    WebkitMaskSize: `${size}px ${r}px`,
    maskRepeat: "repeat-x",
    WebkitMaskRepeat: "repeat-x",
  };
  return <div aria-hidden="true" className={cn("pointer-events-none w-full bg-current", className)} style={style} />;
}

// One papel picado flag (40×50): a zigzag-cut sheet with a flower, diamonds and dots punched out.
const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const diamond = (cx: number, cy: number, s: number) => `M${cx} ${cy - s}L${cx + s} ${cy}L${cx} ${cy + s}L${cx - s} ${cy}Z`;
const SHEET = "M0 0H40V44L36.7 50 33.3 44 30 50 26.7 44 23.3 50 20 44 16.7 50 13.3 44 10 50 6.7 44 3.3 50 0 44Z";
const CUTS = [
  circle(20, 22, 3),
  circle(20, 14.6, 2.6),
  circle(27.4, 22, 2.6),
  circle(20, 29.4, 2.6),
  circle(12.6, 22, 2.6),
  diamond(7, 8, 3),
  diamond(33, 8, 3),
  diamond(7, 36, 2.6),
  diamond(33, 36, 2.6),
  circle(14, 40, 1.2),
  circle(20, 40, 1.2),
  circle(26, 40, 1.2),
].join("");

const FLAG_COLORS = ["#ffffff", "var(--color-flag)", "var(--color-accent)"];

/**
 * Papel picado: cut-paper flags strung across the top of the hero. They drop in on load,
 * then each sways gently on its own rhythm (CSS transform only).
 */
export function PapelPicado({ count = 15, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0 h-24", className)}>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-8 w-full">
        <path
          d="M0 2 Q50 30 100 2"
          fill="none"
          style={{ stroke: "var(--color-on-hero)" }}
          strokeOpacity={0.3}
          strokeWidth={1.2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {Array.from({ length: count }, (_, i) => {
        // Sit each flag on the drooping string: x = t, y follows the same curve.
        const t = (i + 0.5) / count;
        const y = 2 + 56 * t * (1 - t);
        return (
          <motion.div
            key={i}
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 120, damping: 12, delay: 0.25 + i * 0.05 }}
            className="absolute"
            style={{ left: `calc(${t * 100}% - 16px)`, top: y - 1 }}
          >
            <div
              className="sway"
              style={{ animationDelay: `${-((i * 0.37) % 3.2)}s`, animationDuration: `${2.8 + (i % 4) * 0.35}s` }}
            >
              <svg viewBox="0 0 40 50" className="h-10 w-8 drop-shadow-sm" style={{ fill: FLAG_COLORS[i % FLAG_COLORS.length] }}>
                <path d={SHEET + CUTS} fillRule="evenodd" />
              </svg>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
