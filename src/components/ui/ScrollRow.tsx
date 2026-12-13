import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils/cn";

type ScrollRowProps = {
  label: string;
  prevLabel: string;
  nextLabel: string;
  tone?: "light" | "dark";
  className?: string;
  children: ReactNode;
};

/** A native, swipeable row (CSS scroll snap) with previous/next buttons. No timers, no JS animation. */
export function ScrollRow({ label, prevLabel, nextLabel, tone = "light", className, children }: ScrollRowProps) {
  const trackRef = useRef<HTMLUListElement>(null);

  const scroll = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const item = track.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = item ? item.offsetWidth + gap : track.clientWidth * 0.8;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * step, behavior: reduce ? "auto" : "smooth" });
  };

  const dark = tone === "dark";
  const buttonClass = cn(
    "grid h-11 w-11 place-items-center rounded-full border transition-colors",
    dark ? "border-white/30 text-white hover:bg-white/10" : "border-ink/20 text-ink hover:bg-tint"
  );

  return (
    <div className={className}>
      <ul
        ref={trackRef}
        aria-label={label}
        tabIndex={0}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      {/* Left on phones so the floating WhatsApp button never covers them. */}
      <div className="mt-6 flex justify-start gap-2 sm:justify-end">
        <button type="button" onClick={() => scroll(-1)} aria-label={prevLabel} className={buttonClass}>
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => scroll(1)} aria-label={nextLabel} className={buttonClass}>
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
