import type { ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { ArrowUp, Clock, Mail, MapPin, MessageCircle } from "lucide-react";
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
    <div aria-hidden="true" className="relative overflow-hidden px-4 pb-24 pt-8 sm:px-6 sm:pb-10 lg:px-8">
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

const socials: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: "Instagram",
    href: "https://instagram.com/dubaioutfits",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} {...iconProps}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    href: "https://facebook.com/dubaioutfits",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" {...iconProps}>
        <path d="M9.1 23.7v-8H6.6v-3.7h2.5V9.9c0-4.1 1.8-6 5.9-6 .4 0 1 0 1.5.1.6.1 1.1.2 1.1.2v3.3c-.2 0-.7 0-.7 0-.7 0-1.3.1-1.7.3-.3.2-.7.6-.7 1.6v1.3h3.9l-.4 2.1-.3 1.6h-3.2v8.2" />
      </svg>
    ),
  },
  {
    label: "TikTok",
    href: "https://tiktok.com/@dubaioutfits",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" {...iconProps}>
        <path d="M12.5.02c1.3-.02 2.6-.01 3.9-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
      </svg>
    ),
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
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t.footer.hours}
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
          <a href="#inicio" className={`group inline-flex items-center gap-1.5 ${linkClass}`}>
            {t.footer.backToTop}
            <ArrowUp className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true" />
          </a>
        </div>
      </div>

      <Wordmark />
    </footer>
  );
}
