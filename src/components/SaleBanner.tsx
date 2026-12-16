import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { useI18n } from "../i18n/context";
import type { Sale } from "../lib/catalog";
import { saleTimeLeft, splitDuration } from "../lib/pricing";

/** The current time, every second while `running`. Lives here so only the banner re-renders each second. */
function useSecondTick(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  return now;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The flash sale banner at the very top: "-20% · Venta flash · Termina en 02d 05h 13m 09s".
 * Shown in place of the announcement bar while the sale is live (PricingContext takes it away, and
 * puts the prices back, when the end time passes).
 */
export default function SaleBanner({ sale }: { sale: Sale }) {
  const { t, L } = useI18n();
  const now = useSecondTick(Boolean(sale.endsAt));
  const left = saleTimeLeft(sale, now);
  const title = L(sale.title) || t.sale.defaultTitle;

  let countdown: string | null = null;
  if (left !== null && left > 0) {
    const { days, hours, minutes, seconds } = splitDuration(left);
    countdown = `${pad(days)}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  }

  return (
    <div className="bg-brand px-4 py-2 text-white">
      <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-sm">
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[13px] font-bold text-brand">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span aria-hidden="true">-{sale.discount}%</span>
          <span className="sr-only">{t.sale.offAria(sale.discount)}</span>
        </span>
        <span className="font-bold">{title}</span>
        {countdown && sale.endsAt && (
          <>
            <span aria-hidden="true" className="text-white/60">
              ·
            </span>
            {/* Not a live region: a countdown announced every second would drown everything else out. */}
            <span className="rounded-full bg-ink/25 px-2.5 py-0.5">
              {t.sale.endsIn}{" "}
              <time dateTime={sale.endsAt} className="font-bold tabular-nums">
                {countdown}
              </time>
            </span>
          </>
        )}
      </p>
    </div>
  );
}
