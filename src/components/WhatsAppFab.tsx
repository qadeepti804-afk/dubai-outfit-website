import { MessageCircle } from "lucide-react";
import { whatsappFor } from "../data/content";
import { useI18n } from "../i18n/context";

/** Floating WhatsApp shortcut: the main way customers in Mexico ask before buying. */
export default function WhatsAppFab() {
  const { t } = useI18n();

  return (
    <a
      href={whatsappFor(t.whatsappFab.message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.whatsappFab.label}
      className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#1a8f47] text-white shadow-lg shadow-ink/20 transition-transform hover:scale-105 sm:bottom-6 sm:right-6"
    >
      <span aria-hidden="true" className="pulse-ring absolute inset-0 rounded-full bg-[#1a8f47]" />
      <MessageCircle className="relative h-7 w-7" aria-hidden="true" />
    </a>
  );
}
