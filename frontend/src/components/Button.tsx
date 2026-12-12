import type { ButtonHTMLAttributes } from "react";

const STYLES = {
  primary:
    "bg-linear-to-b from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30 inset-shadow-sm inset-shadow-white/25 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-600/35 disabled:translate-y-0 disabled:from-brand-200 disabled:to-brand-200 disabled:shadow-none",
  secondary:
    "border border-slate-300 bg-white/80 text-slate-700 shadow-sm backdrop-blur hover:-translate-y-0.5 hover:border-brand-300 hover:bg-white hover:shadow-md disabled:translate-y-0 disabled:text-slate-400 disabled:shadow-none",
  ghost: "text-brand-600 hover:bg-brand-50 disabled:text-slate-400",
  // On a dark background, such as the home page hero.
  light:
    "bg-white text-brand-900 shadow-lg shadow-black/20 hover:-translate-y-0.5 hover:bg-brand-50 hover:shadow-xl disabled:translate-y-0 disabled:opacity-50",
  glass:
    "border border-white/25 bg-white/10 text-white backdrop-blur hover:border-white/50 hover:bg-white/20 disabled:opacity-50",
  // Actions with a meaning of their own: start or correct, pause or hint, stop or delete.
  success: "bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50",
  warning: "bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50",
  danger: "bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50",
} as const;

const SIZES = {
  sm: "px-3.5 py-1.5 text-sm",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
} as const;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof STYLES;
  size?: keyof typeof SIZES;
}

export function Button({ variant = "primary", size = "md", className = "", ...rest }: Props) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition active:translate-y-0 active:scale-[0.98] disabled:scale-100 disabled:cursor-not-allowed ${SIZES[size]} ${STYLES[variant]} ${className}`}
    />
  );
}
