/**
 * Bottom nav drawn entirely in SVG (no images, exact scaling):
 *  - one continuous gold-rimmed blue silhouette whose centre bulges into a
 *    big convex DOME (true convex, part of the shape)
 *  - 4 recessed circular sockets (icons overlaid by BottomNav at SOCKETS)
 *  - a glowing neon ring inside the dome for the main button
 *
 * All geometry is shared via NAV so icon placement is pixel-exact.
 */

const VBW = 1000;
const VBH = 360;

const CR = 46; // corner radius
const Y_TOP = 128; // bar top edge
const Y_BOT = 338; // bar bottom edge

const DOME_CX = 500;
const DOME_R = 123; // taller dome, +10%
const JOIN = 121; // half-width where the dome meets the bar top edge

const SOCKET_R = 70;
const SOCKET_Y = 233;
const RING_CX = DOME_CX;
const RING_CY = 130; // raised
const RING_R = 90; // +10%, still clears the side sockets

export const NAV = {
  viewBox: { w: VBW, h: VBH },
  /** centre points (SVG units) for the 5 nav targets, left→right */
  points: {
    shop: { x: 126, y: SOCKET_Y, r: SOCKET_R },
    inventory: { x: 340, y: SOCKET_Y, r: SOCKET_R },
    factory: { x: RING_CX, y: RING_CY, r: RING_R },
    upgrades: { x: 660, y: SOCKET_Y, r: SOCKET_R },
    missions: { x: 874, y: SOCKET_Y, r: SOCKET_R },
  },
} as const;

const SILHOUETTE = [
  `M ${CR} ${Y_TOP}`,
  `H ${DOME_CX - JOIN}`,
  `A ${DOME_R} ${DOME_R} 0 0 0 ${DOME_CX + JOIN} ${Y_TOP}`, // convex dome
  `H ${VBW - CR}`,
  `A ${CR} ${CR} 0 0 1 ${VBW} ${Y_TOP + CR}`,
  `V ${Y_BOT - CR}`,
  `A ${CR} ${CR} 0 0 1 ${VBW - CR} ${Y_BOT}`,
  `H ${CR}`,
  `A ${CR} ${CR} 0 0 1 0 ${Y_BOT - CR}`,
  `V ${Y_TOP + CR}`,
  `A ${CR} ${CR} 0 0 1 ${CR} ${Y_TOP}`,
  "Z",
].join(" ");

export function NavFrame({ className }: { className?: string }) {
  const sockets = [NAV.points.shop, NAV.points.inventory, NAV.points.upgrades, NAV.points.missions];
  return (
    <svg
      className={className}
      viewBox={`0 0 ${VBW} ${VBH}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nfGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe6a0" />
          <stop offset="45%" stopColor="#e0a233" />
          <stop offset="100%" stopColor="#9c5e1a" />
        </linearGradient>
        <linearGradient id="nfBlue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f7fe0" />
          <stop offset="52%" stopColor="#21459f" />
          <stop offset="100%" stopColor="#0d1c54" />
        </linearGradient>
        <linearGradient id="nfGloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.32)" />
          <stop offset="40%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="60%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <radialGradient id="nfRecess" cx="50%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#16276a" />
          <stop offset="82%" stopColor="#050b24" />
        </radialGradient>
        <radialGradient id="nfRing" cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#0c1f50" />
          <stop offset="100%" stopColor="#04102c" />
        </radialGradient>
        <filter id="nfShadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#000" floodOpacity="0.55" />
        </filter>
        <filter id="nfGlow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="9" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* bar body: blue fill + gold rim */}
      <path
        d={SILHOUETTE}
        fill="url(#nfBlue)"
        stroke="url(#nfGold)"
        strokeWidth="12"
        strokeLinejoin="round"
        filter="url(#nfShadow)"
      />
      <path d={SILHOUETTE} fill="url(#nfGloss)" pointerEvents="none" />

      {/* recessed sockets */}
      {sockets.map((s, i) => (
        <g key={i}>
          <circle cx={s.x} cy={s.y} r={s.r} fill="url(#nfRecess)" />
          <circle
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill="none"
            stroke="#000"
            strokeOpacity="0.45"
            strokeWidth="6"
          />
        </g>
      ))}

      {/* convex dome's neon ring (main button) */}
      <circle
        cx={RING_CX}
        cy={RING_CY}
        r={RING_R - 6}
        fill="url(#nfRing)"
      />
      <circle
        cx={RING_CX}
        cy={RING_CY}
        r={RING_R}
        fill="none"
        stroke="#5aaaff"
        strokeWidth="9"
        filter="url(#nfGlow)"
      />
    </svg>
  );
}
