import { useState } from "react";
import { currentPalette, palettes, setPalette, showPalettePicker, type PaletteId } from "../lib/palette";
import { cn } from "../utils/cn";

/** Small floating switcher for trying the colour palettes live. Hidden on the published site. */
export default function PalettePicker() {
  const [active, setActive] = useState<PaletteId>(currentPalette);
  if (!showPalettePicker()) return null;

  const choose = (id: PaletteId) => {
    setPalette(id);
    setActive(id);
  };

  return (
    <div
      role="group"
      aria-label="Paleta de colores"
      className="fixed bottom-5 left-4 z-[70] flex items-center gap-2 rounded-full border border-line bg-paper/95 py-1.5 pl-3 pr-1.5 shadow-lg shadow-ink/10 sm:bottom-6 sm:left-6"
    >
      <span className="hidden text-sm font-medium text-ink sm:inline">
        {palettes.find((palette) => palette.id === active)?.name}
      </span>
      {palettes.map((palette) => (
        <button
          key={palette.id}
          type="button"
          onClick={() => choose(palette.id)}
          aria-pressed={palette.id === active}
          aria-label={palette.name}
          title={palette.name}
          className={cn(
            "grid h-8 w-8 place-items-center rounded-full transition-transform hover:scale-110",
            palette.id === active && "ring-2 ring-ink ring-offset-2 ring-offset-paper"
          )}
          style={{ background: `linear-gradient(135deg, ${palette.brand} 55%, ${palette.accent} 55%)` }}
        />
      ))}
    </div>
  );
}
