import { useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import lookbook2 from "../assets/lookbook-2.jpg";
import lookbook3 from "../assets/lookbook-3.jpg";
import lookbook4 from "../assets/lookbook-4.jpg";
import lookbook5 from "../assets/lookbook-5.jpg";
import { useI18n } from "../i18n/context";
import { inViewOnce, rise } from "../lib/motion";
import { useMediaQuery } from "../lib/useMediaQuery";
import { Scallops } from "./ui/Decor";
import { ScrollRow } from "./ui/ScrollRow";
import { StitchArch } from "./ui/Stitch";
import { SectionTitle } from "./ui/SectionTitle";

// lookbook-1 is the hero photo, so the gallery starts at the second shot.
const photos = [lookbook2, lookbook3, lookbook4, lookbook5];

type Slide = { title: string; text: string; alt: string };

export default function Lookbook() {
  const { t } = useI18n();
  const slides = t.lookbook.slides.slice(1);
  // Large screens with motion allowed get the pinned, scroll-driven gallery; phones get a swipe row.
  const pinned = useMediaQuery("(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)");
  const title = `${t.lookbook.titleLead}${t.lookbook.titleAccent}`;

  return (
    <section id="lookbook" aria-labelledby="lookbook-title" className="relative bg-ink text-white">
      <Scallops direction="up" className="absolute inset-x-0 -top-[13px] text-ink" />
      {pinned ? (
        <PinnedGallery title={title} description={t.lookbook.description} label={t.lookbook.regionLabel} slides={slides} />
      ) : (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <SectionTitle tone="dark" id="lookbook-title" title={title} description={t.lookbook.description} />
          <ScrollRow
            className="mt-10"
            tone="dark"
            label={t.lookbook.regionLabel}
            prevLabel={t.lookbook.prev}
            nextLabel={t.lookbook.next}
          >
            {photos.map((src, i) => (
              <motion.li
                key={src}
                variants={rise}
                custom={i * 0.08}
                initial="hidden"
                whileInView="show"
                viewport={inViewOnce}
                className="w-[78%] shrink-0 snap-start sm:w-[45%]"
              >
                <Photo src={src} slide={slides[i]} />
              </motion.li>
            ))}
          </ScrollRow>
        </div>
      )}
    </section>
  );
}

function Photo({ src, slide }: { src: string; slide: Slide }) {
  return (
    <figure>
      <div className="relative overflow-hidden rounded-b-[2rem] rounded-t-full">
        <img
          src={src}
          alt={slide.alt}
          width={832}
          height={1248}
          loading="lazy"
          decoding="async"
          className="aspect-[2/3] w-full object-cover transition-transform duration-700 ease-out-soft hover:scale-[1.04]"
        />
        <StitchArch trigger="view" delay={250} bottomRadius={20} className="text-white/85" />
      </div>
      <figcaption className="mt-3">
        <p className="font-display text-xl">{slide.title}</p>
        <p className="mt-1 text-[15px] text-white/70">{slide.text}</p>
      </figcaption>
    </figure>
  );
}

/**
 * The section stays pinned while vertical scrolling slides the photos sideways.
 * Scroll position drives a single translateX, so the browser never re-lays out the page.
 */
function PinnedGallery({
  title,
  description,
  label,
  slides,
}: {
  title: string;
  description: string;
  label: string;
  slides: Slide[];
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const distance = useMotionValue(0);
  const [extra, setExtra] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const d = Math.max(0, track.scrollWidth - window.innerWidth);
      distance.set(d);
      setExtra(d);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [distance]);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(() => -scrollYProgress.get() * distance.get());
  // A thin thread under the strip shows how far through the gallery you are.
  const thread = useTransform(scrollYProgress, (p) => `inset(0 ${(1 - p) * 100}% 0 0)`);

  return (
    <div ref={sectionRef} className="relative" style={{ height: `calc(100vh - 4rem + ${extra}px)` }}>
      <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col justify-center overflow-hidden">
        {/* The title is the first panel of the strip, so the photos get the full height. */}
        <motion.div ref={trackRef} style={{ x }} className="flex w-max items-center gap-10 pl-[max(2rem,calc((100vw-80rem)/2+2rem))] pr-[12vw]">
          <div className="w-[26rem] shrink-0 pr-6">
            <SectionTitle tone="dark" id="lookbook-title" title={title} description={description} />
          </div>
          <ul aria-label={label} className="flex gap-10">
            {photos.map((src, i) => (
              <li key={src} className="w-[min(40vh,24rem)] shrink-0">
                <Photo src={src} slide={slides[i]} />
              </li>
            ))}
          </ul>
        </motion.div>
        <div className="mx-auto mt-8 h-[2px] w-full max-w-7xl px-8">
          <motion.div aria-hidden="true" style={{ clipPath: thread }} className="stitch-line h-full text-white/50" />
        </div>
      </div>
    </div>
  );
}
