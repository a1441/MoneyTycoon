import { useEffect, useState } from "react";
import { animate, useMotionValue } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
  className?: string;
}

/**
 * Count-up animated number (juice). Animates 0 → value on mount and on any
 * value change. Pure presentation — no game logic.
 */
export function AnimatedNumber({
  value,
  suffix = "",
  decimals = 1,
  durationMs = 1100,
  className,
}: AnimatedNumberProps) {
  const mv = useMotionValue(0);
  const [text, setText] = useState(`${(0).toFixed(decimals)}${suffix}`);

  useEffect(() => {
    const unsub = mv.on("change", (v) => {
      setText(`${v.toFixed(decimals)}${suffix}`);
    });
    const controls = animate(mv, value, {
      duration: durationMs / 1000,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => {
      controls.stop();
      unsub();
    };
  }, [value, suffix, decimals, durationMs, mv]);

  return (
    <span className={className} aria-label={`${value.toFixed(decimals)}${suffix}`}>
      {text}
    </span>
  );
}
