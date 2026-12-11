import type { ButtonHTMLAttributes } from "react";

const STYLES = {
  primary:
    "bg-brand-600 text-white shadow-md shadow-brand-600/25 hover:bg-brand-700 hover:shadow-lg disabled:bg-brand-200 disabled:shadow-none",
  secondary:
    "border border-slate-300 bg-white/80 text-slate-700 backdrop-blur hover:border-brand-300 hover:bg-white disabled:text-slate-400",
  ghost: "text-brand-600 hover:bg-brand-50 disabled:text-slate-400",
  // Actions with a meaning of their own: start or correct, pause or hint, stop or delete.
  success: "bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50",
  warning: "bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50",
  danger: "bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50",
} as const;

const SIZES = {
  sm: "px-3.5 py-1.5 text-sm",
  md: "px-5 py-2.5 text-sm",
} as const;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof STYLES;
  size?: keyof typeof SIZES;
}

export function Button({ variant = "primary", size = "md", className = "", ...rest }: Props) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition disabled:cursor-not-allowed ${SIZES[size]} ${STYLES[variant]} ${className}`}
    />
  );
}
