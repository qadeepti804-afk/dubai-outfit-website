import { motion, type Variants } from "framer-motion";
import { ease, inViewOnce } from "../../lib/motion";

type MaskTextProps = {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  className?: string;
  /** Seconds before the first word moves. */
  delay?: number;
  /** Play on page load instead of when scrolled into view. */
  onLoad?: boolean;
};

const word: Variants = {
  hidden: { y: "115%" },
  show: { y: "0%", transition: { duration: 0.95, ease } },
};

/** Each word slides up out of its own mask, one after another. Transform only. */
export function MaskText({ text, as: Tag = "h2", id, className, delay = 0, onLoad = false }: MaskTextProps) {
  const words = text.split(" ");
  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.055, delayChildren: delay } },
  };
  const trigger = onLoad ? { animate: "show" } : { whileInView: "show", viewport: inViewOnce };

  return (
    <Tag id={id} className={className}>
      <motion.span className="block" variants={container} initial="hidden" {...trigger}>
        {words.map((w, i) => (
          <span key={`${w}-${i}`}>
            <span className="-mb-[0.16em] -mt-[0.1em] inline-block overflow-hidden pb-[0.16em] pt-[0.1em] align-top">
              <motion.span className="inline-block" variants={word}>
                {w}
              </motion.span>
            </span>
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
