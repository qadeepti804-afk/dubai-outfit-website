import { BadgePercent, LayoutGrid, ReceiptText, Shirt, type LucideIcon } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { useAdminI18n } from "./i18n";

export type TabId = "products" | "categories" | "sale" | "orders";
export const TAB_IDS: readonly TabId[] = ["products", "categories", "sale", "orders"];

const ICONS: Record<TabId, LucideIcon> = { products: Shirt, categories: LayoutGrid, sale: BadgePercent, orders: ReceiptText };

export const tabId = (base: string, tab: TabId) => `${base}-tab-${tab}`;
export const panelId = (base: string, tab: TabId) => `${base}-panel-${tab}`;

type Props = {
  /** Prefix for the tab and panel ids (useId), so aria-controls / aria-labelledby match. */
  idBase: string;
  active: TabId;
  onChange: (tab: TabId) => void;
  /** Shows a small "live" dot on the sale tab. */
  saleLive: boolean;
};

/**
 * The panel's four sections as a segmented control that stays under the header while scrolling.
 * Real ARIA tabs: arrow keys, Home and End move between them (automatic activation).
 */
export function SectionTabs({ idBase, active, onChange, saleLive }: Props) {
  const { t } = useAdminI18n();
  const refs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TAB_IDS.indexOf(active);
    const next =
      event.key === "ArrowRight"
        ? TAB_IDS[(index + 1) % TAB_IDS.length]
        : event.key === "ArrowLeft"
          ? TAB_IDS[(index - 1 + TAB_IDS.length) % TAB_IDS.length]
          : event.key === "Home"
            ? TAB_IDS[0]
            : event.key === "End"
              ? TAB_IDS[TAB_IDS.length - 1]
              : null;
    if (!next) return;
    event.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div className="sticky top-16 z-20 -mx-4 bg-paper/90 px-4 py-2.5 backdrop-blur-md sm:top-[4.5rem] sm:-mx-6 sm:px-6">
      <div
        role="tablist"
        aria-label={t.tabs.label}
        onKeyDown={onKeyDown}
        className="flex rounded-full border border-line bg-white p-1 shadow-[0_1px_2px_rgba(62,21,38,0.04)]"
      >
        {TAB_IDS.map((tab) => {
          const Icon = ICONS[tab];
          const selected = tab === active;
          return (
            <button
              key={tab}
              ref={(node) => {
                refs.current[tab] = node;
              }}
              type="button"
              role="tab"
              id={tabId(idBase, tab)}
              aria-controls={panelId(idBase, tab)}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab)}
              className={`relative inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[14px] font-bold transition-colors duration-200 sm:text-[15px] ${
                selected ? "bg-ink text-white" : "text-ink hover:bg-tint"
              }`}
            >
              <Icon className={`hidden h-4 w-4 min-[400px]:block ${selected ? "text-white" : "text-brand"}`} aria-hidden="true" />
              {t.tabs[tab]}
              {tab === "sale" && saleLive && (
                <>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent motion-safe:animate-pulse" aria-hidden="true" />
                  <span className="sr-only">({t.tabs.saleLive})</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
