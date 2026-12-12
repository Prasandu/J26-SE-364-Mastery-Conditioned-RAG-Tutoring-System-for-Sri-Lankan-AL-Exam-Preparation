import type { PointerEvent, ReactNode } from "react";
import { useRef } from "react";

interface Props {
  readonly children: ReactNode;
  readonly className?: string;
}

const MAX_TILT = 7; // degrees

/**
 * A card that leans towards the pointer, with a soft light that follows it.
 * The lean is set through CSS variables, so moving the mouse never re-renders React.
 */
export function TiltCard({ children, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  function lean(event: PointerEvent<HTMLDivElement>) {
    const card = ref.current;
    if (!card || event.pointerType !== "mouse") {
      return;
    }
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--tilt-x", `${((0.5 - y) * 2 * MAX_TILT).toFixed(2)}deg`);
    card.style.setProperty("--tilt-y", `${((x - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
    card.style.setProperty("--light-x", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--light-y", `${(y * 100).toFixed(1)}%`);
  }

  function rest() {
    const card = ref.current;
    card?.style.setProperty("--tilt-x", "0deg");
    card?.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <div className="h-full [perspective:1100px]">
      <div
        ref={ref}
        onPointerMove={lean}
        onPointerLeave={rest}
        className={`tilt-card ${className}`}
      >
        {children}
        <span aria-hidden="true" className="tilt-card-light" />
      </div>
    </div>
  );
}
