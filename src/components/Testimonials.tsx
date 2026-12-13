import { motion } from "framer-motion";
import { testimonials } from "../data/content";
import { useI18n } from "../i18n/context";
import { inViewOnce, rise } from "../lib/motion";
import { ScrollRow } from "./ui/ScrollRow";
import { SectionTitle } from "./ui/SectionTitle";
import { Stars } from "./ui/Stars";

export default function Testimonials() {
  const { t, L } = useI18n();

  return (
    <section id="resenas" aria-labelledby="resenas-title" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionTitle
          id="resenas-title"
          title={`${t.testimonials.titleLead}${t.testimonials.titleAccent}`}
          description={t.testimonials.description}
        />

        <ScrollRow
          className="mt-10"
          label={t.a11y.carousel}
          prevLabel={t.a11y.prevReview}
          nextLabel={t.a11y.nextReview}
        >
          {testimonials.map((item, i) => (
            <motion.li
              key={item.id}
              variants={rise}
              custom={(i % 3) * 0.1}
              initial="hidden"
              whileInView="show"
              viewport={inViewOnce}
              className="flex w-[85%] shrink-0 snap-start sm:w-[45%] lg:w-[calc((100%-2rem)/3)]"
            >
              <figure className="flex w-full flex-col rounded-[2rem] bg-tint p-7 transition-transform duration-500 ease-out-soft hover:-translate-y-1.5 sm:p-8">
                <Stars rating={item.rating} size={16} label={t.testimonials.ratingImg(item.rating)} animated />
                <blockquote className="mt-4 flex-1 font-display text-[1.35rem] leading-snug">“{L(item.quote)}”</blockquote>
                <figcaption className="mt-6 text-[15px]">
                  <span className="font-bold">{item.name}</span>, {L(item.city)}
                  <span className="block text-muted">{t.testimonials.bought(L(item.product))}</span>
                </figcaption>
              </figure>
            </motion.li>
          ))}
        </ScrollRow>
      </div>
    </section>
  );
}
