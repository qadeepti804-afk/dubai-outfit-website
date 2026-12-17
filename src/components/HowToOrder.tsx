import { motion } from "framer-motion";
import { useI18n } from "../i18n/context";
import { inViewOnce, rise } from "../lib/motion";
import { ScrollRow } from "./ui/ScrollRow";
import { SectionTitle } from "./ui/SectionTitle";

/** "Cómo pedir": the four real steps of an order, in the same cards and spot the page had before. */
export default function HowToOrder() {
  const { t } = useI18n();

  return (
    <section id="como-pedir" aria-labelledby="como-pedir-title" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionTitle
          id="como-pedir-title"
          title={`${t.howTo.titleLead}${t.howTo.titleAccent}`}
          description={t.howTo.description}
        />

        <ScrollRow className="mt-10" label={t.a11y.steps} prevLabel={t.a11y.prevStep} nextLabel={t.a11y.nextStep}>
          {t.howTo.steps.map((step, i) => (
            <motion.li
              key={step.title}
              variants={rise}
              custom={(i % 3) * 0.1}
              initial="hidden"
              whileInView="show"
              viewport={inViewOnce}
              className="flex w-[85%] shrink-0 snap-start sm:w-[45%] lg:w-[calc((100%-2rem)/3)]"
            >
              <div className="flex w-full flex-col rounded-[2rem] bg-tint p-7 transition-transform duration-500 ease-out-soft hover:-translate-y-1.5 sm:p-8">
                <span className="w-fit rounded-full bg-paper px-3 py-0.5 text-xs font-bold uppercase tracking-[0.14em] text-brand">
                  {t.howTo.step(i + 1)}
                </span>
                <h3 className="mt-4 font-display text-[1.35rem] leading-snug">{step.title}</h3>
                <p className="mt-3 flex-1 text-[15px] leading-relaxed text-muted">{step.text}</p>
              </div>
            </motion.li>
          ))}
        </ScrollRow>
      </div>
    </section>
  );
}
