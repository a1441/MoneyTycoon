import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { SCREENS, DEFAULT_SCREEN, type ScreenDef } from "@/nav/screens";
import { cn } from "@/lib/utils";

function isActive(screen: ScreenDef, location: string): boolean {
  if (location === screen.path) return true;
  if (location === "/" && screen.id === DEFAULT_SCREEN.id) return true;
  return false;
}

const spring = { type: "spring", stiffness: 460, damping: 26 } as const;

export function BottomNav() {
  const [location] = useLocation();

  return (
    <div className="px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-2">
      <nav className="flex items-end justify-between gap-[3px]">
        {SCREENS.map((screen) => {
          const active = isActive(screen, location);
          return (
            <Link
              key={screen.id}
              href={screen.path}
              aria-label={screen.label}
              aria-current={active ? "page" : undefined}
              className="flex flex-1 justify-center"
            >
              <motion.div
                animate={{ scale: active ? 1.06 : 1 }}
                whileTap={{ scale: 0.92 }}
                transition={spring}
                className={cn(
                  "relative flex aspect-square w-full items-center justify-center rounded-2xl ring-1",
                  active
                    ? "bg-[#6c4cd6] ring-white/20"
                    : "bg-[#1c2138] ring-white/12",
                )}
              >
                <motion.img
                  src={screen.icon}
                  alt={screen.label}
                  draggable={false}
                  animate={{
                    y: active ? -16 : 0,
                    scale: active ? 1.18 : 1,
                    opacity: active ? 1 : 0.62,
                  }}
                  transition={spring}
                  className="size-9 object-contain"
                />
                {active && (
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-1.5 text-[11px] font-bold leading-none text-white"
                  >
                    {screen.label}
                  </motion.span>
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
