import * as React from "react";
import { cn } from "@/lib/utils";

interface GamePanelProps {
  children: React.ReactNode;
  className?: string;
  faceClassName?: string;
}

/**
 * Pure-CSS game panel: gold beveled frame + glossy blue face + sheen.
 * No images. Style lives in index.css (.gp-frame / .gp-face).
 */
export function GamePanel({
  children,
  className,
  faceClassName,
}: GamePanelProps) {
  return (
    <div className={cn("gp-frame", className)}>
      <div className={cn("gp-face", faceClassName)}>{children}</div>
    </div>
  );
}
