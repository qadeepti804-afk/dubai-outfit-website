import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import heroPhoto from "../assets/lookbook-1.jpg";
import { useI18n } from "../i18n/context";
import { ease, rise } from "../lib/motion";
import { LinkButton } from "./ui/Button";
import { MaskText } from "./ui/MaskText";
import { Reveal } from "./ui/Reveal";
import { ArrowRight } from "lucide-react";
import { PapelPicado } from "./ui/Decor";
import { Magnetic } from "./ui/Magnetic";
import { SewnFlower, StitchArch } from "./ui/Stitch";

/**
 * Page-load sequence: words slide up, the photo opens like a curtain, then a running stitch
 * sews a border around it. While scrolling, the photo drifts and the copy lifts (transform only).
 */
export default function Hero() {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const headline = `${t.hero.headlineLead} ${t.hero.headlineAccent.trim()}`;

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["-3%", "10%"]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -70]);

  return (
    <section
      ref={sectionRef}
      id="inicio"
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-hero text-on-hero"
    >
      {/* A big embroidered flower sews itself, petal by petal, behind the headline, then turns very slowly. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-32 h-[22rem] w-[22rem] opacity-40 lg:-right-44 lg:-top-32 lg:bottom-auto lg:left-auto lg:h-[32rem] lg:w-[32rem]"
      >
        <div className="slow-turn h-full w-full">
          <SewnFlower className="h-full w-full text-stitch" delay={700} />
        </div>
      </div>

      {/* Papel picado strung across the top: fewer flags on phones. */}
      <PapelPicado count={8} className="sm:hidden" />
      <PapelPicado count={17} className="hidden sm:block" />

      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-24 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:pb-16 lg:pt-28">
        <motion.div style={{ y: copyY }} className="lg:col-span-6">
          <Reveal onLoad>
            <p className="text-[15px] text-on-hero/70">{t.hero.badgeCollection}</p>
          </Reveal>
          <MaskText
            as="h1"
            onLoad
            delay={0.15}
            id="hero-title"
            text={headline}
            className="mt-4 font-display text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4rem]"
          />
          <Reveal onLoad delay={0.6}>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-on-hero/80">{t.hero.body}</p>
          </Reveal>
          <Reveal onLoad delay={0.75} className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <LinkButton href="/#coleccion" className="h-14 px-8 shadow-lg shadow-ink/20">
                {t.hero.ctaPrimary}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </LinkButton>
            </Magnetic>
            <a
              href="/#lookbook"
              className="font-medium underline decoration-on-hero/30 underline-offset-[6px] transition-colors hover:decoration-on-hero"
            >
              {t.hero.ctaSecondary}
            </a>
          </Reveal>
          <Reveal onLoad delay={0.9}>
            <ul className="mt-10 flex flex-col gap-2 border-t border-on-hero/15 pt-6 text-[15px] text-on-hero/80 sm:flex-row sm:gap-x-8">
              {t.hero.assurances.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Reveal>
        </motion.div>

        <figure className="lg:col-span-6 lg:col-start-7">
          <motion.div
            initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            transition={{ duration: 1.3, ease, delay: 0.2 }}
            className="relative mx-auto aspect-[4/5] max-w-[31rem] overflow-hidden rounded-b-[2.25rem] rounded-t-full bg-hero-deep shadow-2xl shadow-ink/20"
          >
            <motion.img
              src={heroPhoto}
              alt={t.hero.photoAlt}
              width={832}
              height={1248}
              fetchPriority="high"
              decoding="async"
              initial={{ scale: 1.35 }}
              animate={{ scale: 1.14 }}
              transition={{ duration: 1.8, ease, delay: 0.2 }}
              style={{ y: photoY, objectPosition: "50% 28%" }}
              className="h-full w-full object-cover"
            />
            <StitchArch delay={1300} bottomRadius={22} className="text-white/90" />
          </motion.div>
          <motion.figcaption
            variants={rise}
            custom={1.4}
            initial="hidden"
            animate="show"
            className="mx-auto mt-3 max-w-[31rem] text-sm text-on-hero/65"
          >
            {t.lookbook.slides[0].text}
          </motion.figcaption>
        </figure>
      </div>
    </section>
  );
}
