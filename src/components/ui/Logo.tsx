import { useI18n } from "../../i18n/context";
import { cn } from "../../utils/cn";

type LogoProps = {
  className?: string;
  tone?: "dark" | "light";
};

export function Logo({ className, tone = "dark" }: LogoProps) {
  const { t } = useI18n();

  return (
    <a
      href="/#inicio"
      aria-label={t.a11y.logoHome}
      // The shop's name stays as it is when a browser translates the page.
      translate="no"
      className={cn(
        "notranslate",
        "whitespace-nowrap font-display text-[1.55rem] leading-none",
        tone === "light" ? "text-white" : "text-ink",
        className
      )}
    >
      Dubai Outfits
    </a>
  );
}
