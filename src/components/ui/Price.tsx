import { useI18n } from "../../i18n/context";
import { formatPrice } from "../../lib/order";
import type { UnitPrice } from "../../lib/pricing";
import { cn } from "../../utils/cn";

type PriceProps = {
  /** From usePricing().priceOf(product). Nothing is shown while the price is to be confirmed. */
  unit: UnitPrice;
  /** Wholesale prices are per piece: adds "/ pieza". */
  perPiece?: boolean;
  /** Text after the price, e.g. "MXN" in the quick view. */
  suffix?: string;
  className?: string;
};

/**
 * A price as the customer sees it: the sale price with the regular one struck through (screen readers
 * hear "regular price" before it, since most do not announce strikethrough), and "/ pieza" in wholesale.
 */
export function Price({ unit, perPiece = false, suffix, className }: PriceProps) {
  const { t } = useI18n();
  if (unit.price === undefined) return null;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5", className)}>
      <span>{formatPrice(unit.price, t.locale)}</span>
      {suffix && <span className="text-[0.8em] font-normal text-muted">{suffix}</span>}
      {perPiece && (
        <span className="text-[0.8em] font-medium">
          <span aria-hidden="true">{t.mode.perPiece}</span>
          <span className="sr-only">{t.mode.perPieceSr}</span>
        </span>
      )}
      {unit.original !== undefined && (
        <s className="text-[0.8em] font-medium text-muted decoration-1">
          <span className="sr-only">{t.sale.regularPrice}: </span>
          {formatPrice(unit.original, t.locale)}
        </s>
      )}
    </span>
  );
}
