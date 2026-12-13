import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { inViewOnce } from "../../lib/motion";
import { cn } from "../../utils/cn";

type StarsProps = {
  rating: number;
  size?: number;
  className?: string;
  /** Accessible text; defaults to "★ 4.9 / 5". */
  label?: string;
  /** Stars pop in one by one when scrolled into view. */
  animated?: boolean;
};

/** Five-star rating display with an accessible text equivalent. */
export function Stars({ rating, size = 14, className, label, animated = false }: StarsProps) {
  const filled = Math.round(rating);

  return (
    <span role="img" aria-label={label ?? `★ ${rating} / 5`} className={cn("inline-flex items-center gap-0.5", className)}>
      {Array.from({ length: 5 }, (_, i) => {
        const star = (
          <Star
            size={size}
            aria-hidden="true"
            className={i < filled ? "fill-accent text-accent" : "fill-ink/10 text-ink/10"}
          />
        );
        return animated ? (
          <motion.span
            key={i}
            className="inline-flex"
            initial={{ scale: 0, rotate: -60 }}
            whileInView={{ scale: 1, rotate: 0 }}
            viewport={inViewOnce}
            transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.25 + i * 0.08 }}
          >
            {star}
          </motion.span>
        ) : (
          <span key={i} className="inline-flex">
            {star}
          </span>
        );
      })}
    </span>
  );
}
