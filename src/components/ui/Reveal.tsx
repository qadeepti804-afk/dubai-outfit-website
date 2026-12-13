import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { inViewOnce, rise } from "../../lib/motion";

type RevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Play on page load instead of when scrolled into view. */
  onLoad?: boolean;
};

/** Fades and rises its content in, once. */
export function Reveal({ children, delay = 0, className, onLoad = false }: RevealProps) {
  const trigger = onLoad ? { animate: "show" } : { whileInView: "show", viewport: inViewOnce };

  return (
    <motion.div className={className} variants={rise} custom={delay} initial="hidden" {...trigger}>
      {children}
    </motion.div>
  );
}
