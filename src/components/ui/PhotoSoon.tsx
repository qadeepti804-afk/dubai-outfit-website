import { Camera } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { cn } from "../../utils/cn";

type PhotoSoonProps = {
  /** Small version for the bag (icon and a short line). */
  compact?: boolean;
  /** Hide it from screen readers where the photo is decorative (the bag lists the name next to it). */
  decorative?: boolean;
  className?: string;
};

/**
 * Stands in for a product that has no photo yet (e.g. pasted in bulk in the admin page), instead of a
 * broken image: the brand tint with a stitched frame and "Foto pronto". Fills its parent.
 */
export function PhotoSoon({ compact = false, decorative = false, className }: PhotoSoonProps) {
  const { t } = useI18n();
  return (
    <div
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : t.products.photoSoon}
      aria-hidden={decorative || undefined}
      className={cn("relative grid h-full w-full place-items-center overflow-hidden bg-tint text-brand", className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute border-dashed border-accent/50",
          compact ? "inset-1.5 rounded-xl border" : "inset-3 rounded-[1.25rem] border-2"
        )}
      />
      <span aria-hidden="true" className="relative flex flex-col items-center gap-1.5 px-2 text-center">
        <Camera className={compact ? "h-5 w-5" : "h-9 w-9"} strokeWidth={1.4} />
        <span className={cn("leading-tight text-ink/70", compact ? "text-[11px] font-medium" : "font-display text-lg")}>
          {t.products.photoSoon}
        </span>
      </span>
    </div>
  );
}
