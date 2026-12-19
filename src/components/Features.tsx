import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { images } from "../data/content";
import { productImage } from "../data/images";
import { useI18n } from "../i18n/context";
import { ease, inViewOnce, rise } from "../lib/motion";
import { LinkButton } from "./ui/Button";
import { MaskText } from "./ui/MaskText";
import { Reveal } from "./ui/Reveal";
import { StitchFrame, StitchLine } from "./ui/Stitch";

// A close crop of the red kurti's yoke shows the hand embroidery better than a stock photo.
const detailPhoto = productImage("07-rojo-chikankari", images.embroidery);

export default function Features() {
  const { t } = useI18n();
  const f = t.features;
  const points = f.items.slice(0, 4);
  const sectionRef = useRef<HTMLElement>(null);

  // The photo drifts inside its frame while the section scrolls past.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);

  return (
    <section ref={sectionRef} id="oficio" aria-labelledby="oficio-title" className="overflow-hidden bg-tint py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-16 lg:px-8">
        <figure className="lg:col-span-5">
          {/* Unrolls from the top like fabric, then a stitch is sewn around it. */}
          <motion.div
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
            viewport={inViewOnce}
            transition={{ duration: 1.3, ease }}
            className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-paper shadow-xl shadow-brand/10"
          >
            <motion.img
              src={detailPhoto}
              alt={f.heroAlt}
              width={912}
              height={1136}
              loading="lazy"
              decoding="async"
              style={{ y: photoY, scale: 1.6, transformOrigin: "50% 16%" }}
              className="h-full w-full object-cover"
            />
            <StitchFrame trigger="view" delay={1000} rx={26} className="text-white/90" />
          </motion.div>
          <Reveal delay={0.4}>
            <figcaption className="mt-3 text-sm text-muted">{f.heroHours}</figcaption>
          </Reveal>
        </figure>

        <div className="lg:col-span-7">
          <MaskText
            as="h2"
            id="oficio-title"
            text={`${f.heroTitleLead}${f.heroTitleAccent}`}
            className="font-display text-[2.25rem] leading-[1.1] sm:text-5xl"
          />
          <StitchLine className="mt-5" delay={350} />
          <Reveal delay={0.2}>
            <p className="mt-5 max-w-[36rem] text-lg leading-relaxed text-muted">{f.heroBody}</p>
          </Reveal>

          <motion.dl
            initial="hidden"
            whileInView="show"
            viewport={inViewOnce}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.25 } } }}
            className="mt-10 grid gap-4 sm:grid-cols-2"
          >
            {points.map((point) => (
              <motion.div key={point.title} variants={rise} className="rounded-3xl bg-paper p-6 shadow-sm shadow-ink/5">
                <dt className="font-bold">{point.title}</dt>
                <dd className="mt-1.5 leading-relaxed text-muted">{point.text}</dd>
              </motion.div>
            ))}
          </motion.dl>

          <Reveal delay={0.3}>
            <LinkButton href="/#coleccion" className="mt-10">
              {t.benefits.cta}
            </LinkButton>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
