import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cn } from "../../utils/cn";

export type ButtonVariant = "solid" | "light";

// On hover a second colour rises from the bottom of the button (a transform on a pseudo-element).
const base =
  "group relative isolate inline-flex h-12 select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-7 text-[15px] font-bold transition-[color,transform] duration-300 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 before:absolute before:inset-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-300 before:ease-out-soft hover:before:scale-y-100";

const variants: Record<ButtonVariant, string> = {
  solid: "bg-ink text-white before:bg-brand",
  light: "bg-white text-brand before:bg-tint",
};

export function buttonStyles(variant: ButtonVariant = "solid", className?: string) {
  return cn(base, variants[variant], className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles(variant, className)} {...props} />;
}

type LinkButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant };

export function LinkButton({ variant, className, ...props }: LinkButtonProps) {
  return <a className={buttonStyles(variant, className)} {...props} />;
}
