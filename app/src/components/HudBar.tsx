import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import coinImg from "@/assets/coin.png";
import diamondImg from "@/assets/diamond.png";
import dollarImg from "@/assets/dollar.png";

/**
 * Static placeholder HUD data. NO game/economy logic yet (scaffolding only).
 */
const PLACEHOLDER = {
  moneyPerSec: { n: 210.0, s: "bn" },
  coinsPerSec: { n: 210.0, s: "bn" },
  money: { n: 999.9, s: "t" },
  coins: { n: 123.2, s: "t" },
  gems: { n: 123.2, s: "t" },
};

/** Angled right edge — evokes the reference's profile chip silhouette. */
const PROFILE_CLIP = {
  clipPath: "polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%)",
};

function ProfileRates() {
  return (
    <div
      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0f1222] py-1 pl-1 pr-3.5 ring-1 ring-white/10"
      style={PROFILE_CLIP}
    >
      <div className="grid size-7 place-items-center rounded-md bg-[#272c52]">
        <TrendingUp className="size-4 text-white/80" />
      </div>
      <div className="flex flex-col gap-0.5 leading-none">
        <span className="flex items-baseline gap-0.5 text-[10px] font-bold text-emerald-300">
          <AnimatedNumber
            value={PLACEHOLDER.moneyPerSec.n}
            suffix={PLACEHOLDER.moneyPerSec.s}
            className="tabular-nums"
          />
          <span className="text-[8px] text-white/40">/s</span>
        </span>
        <span className="flex items-baseline gap-0.5 text-[10px] font-bold text-yellow-300">
          <AnimatedNumber
            value={PLACEHOLDER.coinsPerSec.n}
            suffix={PLACEHOLDER.coinsPerSec.s}
            className="tabular-nums"
          />
          <span className="text-[8px] text-white/40">/s</span>
        </span>
      </div>
    </div>
  );
}

interface PillProps {
  src: string;
  alt: string;
  n: number;
  suffix: string;
  delay: number;
}

function CurrencyPill({ src, alt, n, suffix, delay }: PillProps) {
  return (
    <motion.div
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 22, delay }}
      className="flex items-center gap-0.5 rounded-full bg-[#0f1222] py-0.5 pl-0.5 pr-1.5 ring-1 ring-white/10"
      aria-label={alt}
    >
      <span className="grid size-4 place-items-center rounded-full bg-emerald-500 text-[11px] font-extrabold leading-none text-white">
        +
      </span>
      <img
        src={src}
        alt=""
        className="size-[17px] shrink-0 object-contain"
        draggable={false}
      />
      <AnimatedNumber
        value={n}
        suffix={suffix}
        className="font-display text-[12px] leading-none tabular-nums text-white"
      />
    </motion.div>
  );
}

export function HudBar() {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-white/5 bg-[#161a2e] px-3 pb-2 pt-[max(0.55rem,env(safe-area-inset-top))]">
      <ProfileRates />
      <div className="flex items-center gap-1.5">
        <CurrencyPill
          src={dollarImg}
          alt="Money"
          n={PLACEHOLDER.money.n}
          suffix={PLACEHOLDER.money.s}
          delay={0.04}
        />
        <CurrencyPill
          src={coinImg}
          alt="Coins"
          n={PLACEHOLDER.coins.n}
          suffix={PLACEHOLDER.coins.s}
          delay={0.1}
        />
        <CurrencyPill
          src={diamondImg}
          alt="Gems"
          n={PLACEHOLDER.gems.n}
          suffix={PLACEHOLDER.gems.s}
          delay={0.16}
        />
      </div>
    </div>
  );
}
