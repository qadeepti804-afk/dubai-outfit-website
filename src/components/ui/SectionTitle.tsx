import type { ReactNode } from "react";
import { cn } from "../../utils/cn";
import { MaskText } from "./MaskText";
import { Reveal } from "./Reveal";
import { StitchLine } from "./Stitch";

type SectionTitleProps = {
  id: string;
  title: string;
  description?: ReactNode;
  tone?: "light" | "dark";
  className?: string;
  /** h1 on a page whose main heading this is (a collection page); h2 for home-page sections. */
  as?: "h1" | "h2";
};

/** Title slides in word by word, a short stitch sews itself underneath, then the description rises. */
export function SectionTitle({ id, title, description, tone = "light", className, as = "h2" }: SectionTitleProps) {
  const dark = tone === "dark";

  return (
    <div className={cn("max-w-2xl", className)}>
      <MaskText
        as={as}
        id={id}
        text={title}
        className={cn("font-display text-[2.25rem] leading-[1.1] sm:text-5xl", dark ? "text-white" : "text-ink")}
      />
      <StitchLine className={cn("mt-5", dark && "text-white/55")} delay={350} />
      {description && (
        <Reveal delay={0.2}>
          <p className={cn("mt-5 text-lg leading-relaxed", dark ? "text-white/70" : "text-muted")}>{description}</p>
        </Reveal>
      )}
    </div>
  );
}
