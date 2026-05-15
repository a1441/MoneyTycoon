import * as React from "react";
import { HudBar } from "@/components/HudBar";
import { BottomNav } from "@/components/BottomNav";

interface ShellProps {
  children: React.ReactNode;
}

/**
 * Persistent app frame: top HUD + scrollable content outlet + bottom nav.
 * Mobile-portrait: centered, max-width column, full viewport height.
 */
export function Shell({ children }: ShellProps) {
  return (
    <div className="mx-auto flex h-full w-full max-w-[480px] flex-col bg-background">
      <HudBar />
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      <BottomNav />
    </div>
  );
}
