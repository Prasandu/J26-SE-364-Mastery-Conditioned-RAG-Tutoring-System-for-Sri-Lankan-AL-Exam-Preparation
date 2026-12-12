import type { ButtonHTMLAttributes } from "react";

import { buttonClass, type ButtonSize, type ButtonVariant } from "./buttonStyle";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = "primary", size = "md", className = "", ...rest }: Props) {
  return <button {...rest} className={`${buttonClass(variant, size)} ${className}`} />;
}
