import type { ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { ArrowUp, Mail, MapPin, MessageCircle } from "lucide-react";
import { brand, footerLinkHrefs, paymentMethods, whatsappFor } from "../data/content";
import { useI18n } from "../i18n/context";
import { ease, inViewOnce } from "../lib/motion";

// Small items (social icons, payment badges) pop up one after another.
const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const pop: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.85 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 380, damping: 22 } },
};
import { Logo } from "./ui/Logo";
import { Scallops } from "./ui/Decor";
import { SewnFlower } from "./ui/Stitch";

const letters: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
};
const letter: Variants = {
  hidden: { y: "105%" },
  show: { y: "0%", transition: { duration: 1, ease } },
};

/** The page ends with the name, letters rising one by one, and a flower sewn beside it. */
function Wordmark() {
  return (
    // Extra bottom space on phones keeps the floating WhatsApp button off the letters.
    // translate="no": the name is split into single letters, which browser translation (Chrome's "Translate
    // to English") would otherwise turn into words ("O" -> "EITHER").
    <div aria-hidden="true" translate="no" className="notranslate relative overflow-hidden px-4 pb-24 pt-8 sm:px-6 sm:pb-10 lg:px-8">
      <SewnFlower
        trigger="view"
        delay={500}
        stagger={70}
        className="absolute right-[4vw] top-2 h-[10vw] w-[10vw] text-stitch opacity-80"
      />
      {/* Taller line box plus bottom padding so the mask never cuts the bottom of the letters. */}
      <motion.p
        variants={letters}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        className="flex justify-center overflow-hidden whitespace-nowrap pb-[0.12em] pt-[0.04em] font-display text-[12.5vw] leading-[1.15] text-white"
      >
        {"Dubai Outfits".split("").map((char, i) => (
          <motion.span key={i} variants={letter} className="inline-block">
            {char === " " ? " " : char}
          </motion.span>
        ))}
      </motion.p>
    </div>
  );
}

const iconProps = { className: "h-[18px] w-[18px]", "aria-hidden": true } as const;

/**
 * Round contact buttons under the logo. The shop's Instagram, Facebook and TikTok accounts are not confirmed
 * yet, so only WhatsApp for now; add the real profiles here (label, href, icon) when they exist.
 */
const socials: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: "WhatsApp",
    href: `https://wa.me/${brand.whatsappNumber}`,
    icon: <MessageCircle {...iconProps} />,
  },
];

const linkClass = "transition-colors hover:text-white";

export default function Footer() {
  const { t } = useI18n();
  const shopLinks = t.footer.shopLinks.map((label, i) => ({ label, href: footerLinkHrefs.shop[i] }));
  const helpLinks = t.footer.helpLinks.map((label, i) => ({ label, href: footerLinkHrefs.help[i] }));

  return (
    <footer className="relative bg-ink text-white/75">
      <Scallops direction="up" className="absolute inset-x-0 -top-[13px] text-ink" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <Logo tone="light" />
          <p className="mt-4 max-w-sm leading-relaxed">{t.footer.tagline}</p>
          <motion.ul
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={inViewOnce}
            className="mt-6 flex gap-2"
          >
            {socials.map((social) => (
              <motion.li key={social.label} variants={pop}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white transition-all duration-300 hover:-translate-y-1 hover:border-stitch hover:bg-white/10"
                >
                  {social.icon}
                </a>
              </motion.li>
            ))}
          </motion.ul>
        </div>

        <nav aria-label={t.footer.navShop} className="lg:col-span-2 lg:col-start-6">
          <h2 className="font-bold text-white">{t.footer.shopHeading}</h2>
          <ul className="mt-4 space-y-2.5">
            {shopLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t.footer.navHelp} className="lg:col-span-2">
          <h2 className="font-bold text-white">{t.footer.helpHeading}</h2>
          <ul className="mt-4 space-y-2.5">
            {helpLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <h2 className="font-bold text-white">{t.footer.contactHeading}</h2>
          <ul className="mt-4 space-y-3">
            <li>
              <a
                href={whatsappFor(t.whatsappFab.message)}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 ${linkClass}`}
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t.footer.whatsapp}
              </a>
            </li>
            <li>
              <a href={`mailto:${brand.email}`} className={`flex items-center gap-3 ${linkClass}`}>
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                {brand.email}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t.footer.location}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-sm sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>{t.footer.copyright}</p>
          <motion.ul
            aria-label={t.footer.paymentsLabel}
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={inViewOnce}
            className="flex flex-wrap gap-2"
          >
            {paymentMethods.map((method) => (
              <motion.li
                key={method}
                variants={pop}
                className="rounded-full border border-white/15 px-3 py-0.5 text-xs text-white/80"
              >
                {method}
              </motion.li>
            ))}
          </motion.ul>
          <a href="/#inicio" className={`group inline-flex items-center gap-1.5 ${linkClass}`}>
            {t.footer.backToTop}
            <ArrowUp className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true" />
          </a>
        </div>
      </div>

      <Wordmark />
    </footer>
  );
}
