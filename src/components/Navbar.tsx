import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { usePricing } from "../context/PricingContext";
import { useI18n } from "../i18n/context";
import { cn } from "../utils/cn";
import { ModeSwitch } from "./ModeSwitch";
import SaleBanner from "./SaleBanner";
import { Logo } from "./ui/Logo";

/** The strip above the header: the flash sale while one is live, otherwise the shipping promise. */
export function AnnouncementBar() {
  const { t } = useI18n();
  const { sale } = usePricing();

  if (sale) return <SaleBanner sale={sale} />;
  return <p className="bg-ink px-4 py-2 text-center text-sm text-white/85">{t.announcement.text}</p>;
}

function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();

  return (
    <button
      type="button"
      onClick={() => setLang(lang === "es" ? "en" : "es")}
      aria-label={t.nav.switchLabel}
      title={t.nav.switchTo}
      className={cn(
        "h-10 rounded-full px-3.5 text-[15px] font-medium text-ink/75 transition-colors hover:bg-tint hover:text-ink",
        className
      )}
    >
      {t.nav.langShort}
    </button>
  );
}

export default function Navbar() {
  const { t } = useI18n();
  const { count, openBag } = useCart();
  const { mode } = usePricing();
  const [menuOpen, setMenuOpen] = useState(false);

  // A red thread along the bottom of the header that grows as you scroll down the page.
  const { scrollY, scrollYProgress } = useScroll();
  const [floating, setFloating] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setFloating(y > 80));
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  const threadClip = useTransform(progress, (p) => `inset(0 ${(1 - p) * 100}% 0 0)`);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 h-16">
      <div
        className={cn(
          "relative mx-auto h-16 overflow-hidden bg-paper transition-[transform,max-width,border-radius,box-shadow] duration-500 ease-out-soft",
          floating
            ? "max-w-[min(72rem,calc(100%-1.5rem))] translate-y-2 rounded-full border border-line shadow-xl shadow-ink/10"
            : "max-w-full border-b border-line"
        )}
      >
      <motion.div
        aria-hidden="true"
        style={{ clipPath: threadClip }}
        className="stitch-line absolute inset-x-0 bottom-0 h-[2px] text-accent"
      />
      <div className="mx-auto grid h-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-2 sm:px-6 lg:px-8">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="menu-movil"
            aria-label={menuOpen ? t.a11y.closeMenu : t.a11y.openMenu}
            className="grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-tint lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>

          <nav aria-label={t.a11y.mainNav} className="hidden lg:block">
            <ul className="flex gap-7 text-[15px]">
              {t.nav.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-ink/75 transition-colors hover:text-ink">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Logo />

        <div className="flex items-center justify-end gap-1">
          <LanguageToggle className="hidden sm:inline-flex sm:items-center" />
          <button
            type="button"
            id="bag-button"
            onClick={openBag}
            aria-haspopup="dialog"
            aria-label={mode === "wholesale" ? t.a11y.cartLabelWholesale(count) : t.a11y.cartLabel(count)}
            className="relative grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-tint"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
            {count > 0 && (
              <motion.span
                key={count}
                aria-hidden="true"
                initial={{ scale: 0.3 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 520, damping: 15 }}
                className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold leading-none text-white"
              >
                {count}
              </motion.span>
            )}
          </button>
        </div>
      </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="menu-movil"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-3 top-full mt-4 rounded-[2rem] border border-line bg-paper px-5 pb-6 pt-2 shadow-2xl shadow-ink/15 lg:hidden"
          >
            <nav aria-label={t.a11y.mobileMenu}>
              <ul>
                {t.nav.links.map((link, i) => (
                  <motion.li
                    key={link.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 + i * 0.05, duration: 0.35 }}
                    className="border-b border-line"
                  >
                    <a href={link.href} onClick={closeMenu} className="block py-3.5 font-display text-2xl text-ink">
                      {link.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>
            {/* Phones reach the price type from anywhere, not only from the collection header. */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <ModeSwitch />
              <LanguageToggle className="border border-line" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
