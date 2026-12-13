import { useState } from "react";
import { motion } from "framer-motion";
import { MessageCircle, Plus } from "lucide-react";
import { inViewOnce, rise } from "../lib/motion";
import { Reveal } from "./ui/Reveal";
import { whatsappFor } from "../data/content";
import { useI18n } from "../i18n/context";
import { cn } from "../utils/cn";
import { LinkButton } from "./ui/Button";
import { SectionTitle } from "./ui/SectionTitle";

export default function FAQ() {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
        <div className="lg:col-span-4">
          <SectionTitle id="faq-title" title={t.faq.eyebrow} description={t.faq.description} />
          <Reveal delay={0.3} className="mt-8">
            <p className="font-bold">{t.faq.stillTitle}</p>
            <p className="mt-1 text-muted">{t.faq.stillBody}</p>
            <LinkButton
              href={whatsappFor(t.whatsappFab.message)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t.faq.stillCta}
            </LinkButton>
          </Reveal>
        </div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={inViewOnce}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
          className="grid content-start gap-3 lg:col-span-8"
        >
          {t.faq.items.map((item, i) => {
            const isOpen = openIndex === i;
            return (
              <motion.div
                key={item.q}
                variants={rise}
                className={cn(
                  "rounded-3xl border border-line px-5 transition-colors duration-300 sm:px-6",
                  isOpen ? "bg-tint" : "bg-paper"
                )}
              >
                <h3>
                  <button
                    id={`faq-question-${i}`}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${i}`}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-medium transition-colors hover:text-brand"
                  >
                    {item.q}
                    <Plus
                      className={cn(
                        "h-9 w-9 shrink-0 rounded-full p-2 transition-all duration-300",
                        isOpen ? "rotate-45 bg-brand text-white" : "bg-tint text-brand"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {/* Animating grid rows from 0fr to 1fr opens the answer without measuring its height. */}
                <div
                  id={`faq-answer-${i}`}
                  role="region"
                  aria-labelledby={`faq-question-${i}`}
                  inert={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out-soft",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-2xl pb-6 pr-10 leading-relaxed text-muted">{item.a}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
