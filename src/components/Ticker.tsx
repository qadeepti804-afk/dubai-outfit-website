import { useRef } from "react";
import { onHomePage } from "../lib/catalog";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { useCatalog } from "../context/CatalogContext";
import { products as builtInProducts } from "../data/content";
import { useI18n } from "../i18n/context";
import { cn } from "../utils/cn";
import { Scallops } from "./ui/Decor";
import { CrossStitch } from "./ui/Stitch";

/** Keep a value inside [min, max) by wrapping around, so the strip loops seamlessly. */
function wrap(min: number, max: number, value: number) {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

/**
 * A strip that drifts on its own, speeds up while the page scrolls, and turns around when you scroll
 * back up. One transform per frame from a motion value, and only while the strip is on screen.
 */
function Row({ items, className, speed }: { items: string[]; className?: string; speed: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();

  const offset = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(velocity, [-1200, 0, 1200], [-4, 0, 4], { clamp: false });
  const direction = useRef(1);
  const x = useTransform(offset, (value) => `${wrap(-50, 0, value)}%`);

  useAnimationFrame((_, delta) => {
    if (!inView || reduce) return;
    const b = boost.get();
    if (b < -0.02) direction.current = -1;
    else if (b > 0.02) direction.current = 1;
    offset.set(offset.get() + direction.current * speed * (1 + Math.abs(b)) * (delta / 1000));
  });

  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div style={{ x }} className="flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center">
            {items.map((item, i) => (
              <li key={`${i}-${item}`} className={cn("flex items-center gap-8 whitespace-nowrap pr-8 sm:gap-10 sm:pr-10", className)}>
                {item}
                <CrossStitch />
              </li>
            ))}
          </ul>
        ))}
      </motion.div>
    </div>
  );
}

/** Repeat a short list so the strip is still wider than the screen with only a few pieces for sale. */
function fillStrip(names: string[], min = 8) {
  let strip = names;
  while (strip.length > 0 && strip.length < min) strip = strip.concat(names);
  return strip;
}

/** Two strips moving in opposite directions: promises, then the pieces. */
export default function Ticker() {
  const { t, L } = useI18n();
  const { products, ready } = useCatalog();
  // Until the catalogue is known the row keeps its height but stays invisible, so no removed piece shows.
  const shown = ready && products.length > 0;
  // The main page names only the pieces the owner put on it (all of them when none is picked yet).
  const featured = products.filter(onHomePage);
  const names = fillStrip((shown ? (featured.length > 0 ? featured : products) : builtInProducts).map((product) => L(product.name)));

  return (
    <div aria-hidden="true" className="relative overflow-hidden border-b border-line bg-paper pb-5 pt-9 sm:pb-6 sm:pt-10">
      {/* Lace edge hanging from the pink hero. */}
      <Scallops className="absolute inset-x-0 top-0 text-hero" />
      <Row items={t.social.marquee} speed={-1.3} className="font-display text-2xl text-ink sm:text-3xl" />
      <div className={cn("transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")}>
        <Row
          items={names}
          speed={0.9}
          className="mt-3 text-sm font-medium uppercase tracking-[0.12em] text-brand sm:text-[15px]"
        />
      </div>
    </div>
  );
}
