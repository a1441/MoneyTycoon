# Swipe Pipe — Boost

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Boost element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Boost**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Currency.md](Currency.md) — Diamonds are the cost; Boost is the only Diamond sink
- [Accumulation.md](Accumulation.md) — global-multiplier and auto-swipe boosts modify accumulation behavior
- [Swipe.md](Swipe.md) — auto-swipe boost synthesizes swipe events programmatically
- [ParallelBoards.md](ParallelBoards.md) — time-skip and capacity-surge boosts affect aggregate production
- [Glossary: Sink](../Docs/SemanticDictionary/Glossary.md) — Boost is the exclusive Diamond sink
- [Glossary: Premium Currency](../Docs/SemanticDictionary/Glossary.md) — Diamonds are premium

## What This Element Is

Boost is the exclusive Diamond sink: the only place in the game where Diamonds are spent. A Boost is a temporary, time-bounded effect that amplifies one dimension of production — global value multiplier, automated swipe input, instant time-skip of aggregate output, or expanded in-play Token capacity. The mechanic declares the catalog floor (minimum viable set of boost kinds), the activation/expiry lifecycle, and the stacking rule. Pricing, balance, and promotional scheduling are not mechanic concerns — they belong to Monetization (Vertical 03) and Economy (Vertical 04), which receive the hook surface declared here.

## Locked Properties

- Diamonds are the **only** payment currency for any Boost — no Cash or Gold paths.
- Activation calls `Currency.spend('diamonds', costDiamonds, 'boost')`.
- Every Boost has a finite `durationSec`; there are no permanent Boosts (those are Keystones).
- A Boost that expires is removed from the active set automatically.
- The mechanic emits `onBoostActivated` and `onBoostExpired` events.
- Pricing (`costDiamonds`) and magnitude (`magnitude`) are data-driven config, not hardcoded.

## Catalog Floor (minimum viable set)

| Kind | Effect | Mechanic hook |
|---|---|---|
| `globalMultiplier` | All Token values × `magnitude` for `durationSec` | Multiplies `Collection` payout before currency earn |
| `autoSwipe` | Automatically ejects pipes at the normal max-swipe rate for `durationSec` | Synthesizes `Swipe` events on all active boards |
| `timeSkip` | Instantly credits `magnitude` seconds of aggregate passive production | Calls `ParallelBoards.simulateOfflineTick(seconds)` |
| `capacitySurge` | Raises the in-play Token cap by `magnitude` units for `durationSec` | Modifies `Capacity.activeInPlayCap` temporarily |

Additional Boost kinds may be added by Monetization / LiveOps without mechanic changes, provided they map to one of the above hook surfaces or a new hook surface is added to this element page first.

## Open Design Questions

1. **Stacking rule for concurrent active Boosts of the same kind** — Option A: exclusive (only one active per kind; new activation replaces the old one, resetting the timer) — prevents duration stacking exploits but penalizes players who activate the same boost twice. Option B: additive stacking (magnitudes sum; durations extend) — intuitive but allows stacking a `globalMultiplier` boost 10× to produce an absurdly large multiplier, trivializing the production curve for its duration. Option C: multiplicative with a per-kind cap (each stack multiplies by `magnitude` up to a configurable `maxStacks`; excess activation is rejected with an error) — flexible, caps degenerate cases, easy to tune.
   **Recommend Option C (multiplicative with per-kind cap).** Pure additive stacking is dangerous for `globalMultiplier`: three simultaneous 2× boosts become 6×, which is a linear increase and not particularly explosive, but uncapped stacking across IAP purchases and Daily Task rewards can still compress a 30-minute session into 30 seconds, which destroys the production curve. Exclusive stacking frustrates players who accidentally re-tap. A per-kind `maxStacks` cap (default 2–3, tuned by V03/V04) delivers satisfying reward layering while Economy retains control over the ceiling. This is the stacking pattern used in Egg Inc's boost system.

## Output Sections to Produce

1. **TypeScript-style interface(s)**
```typescript
type BoostKind =
  | 'globalMultiplier'
  | 'autoSwipe'
  | 'timeSkip'
  | 'capacitySurge';

interface BoostDefinition {
  id:            string;       // stable catalog key (e.g. "boost_2x_30s")
  kind:          BoostKind;
  magnitude:     number;       // multiplier factor or capacity units (tuned by V03/V04)
  durationSec:   number;       // 0 = instant effect (timeSkip); >0 = timed effect
  costDiamonds:  number;       // Diamond price (tuned by V03)
  maxStacks:     number;       // max concurrent active instances of this kind (default 2)
}

interface ActiveBoost {
  definitionId:  string;
  kind:          BoostKind;
  magnitude:     number;
  expiresAt:     number;       // UTC epoch ms; 0 for instant boosts (already consumed)
  stackIndex:    number;       // 1-based index within the kind's active stack
}

interface BoostActivatedEvent {
  definitionId:  string;
  kind:          BoostKind;
  costDiamonds:  number;
  expiresAt:     number;
}

interface BoostExpiredEvent {
  definitionId:  string;
  kind:          BoostKind;
}
```

2. **Invariants list**
   - Only Diamonds may be spent to activate a Boost; `Currency.spend('diamonds', ...)` is the sole payment path.
   - `timeSkip` boosts have `durationSec = 0`; they are applied instantly and never enter `activeBoosts`.
   - `Active boosts` count for a kind never exceeds `maxStacks` from the corresponding `BoostDefinition`.
   - `expiresAt > Date.now()` for all entries in `activeBoosts` (expired entries are removed on tick).
   - `magnitude` is always positive and non-zero.
   - An activation attempt when stacks are at `maxStacks` must fail gracefully (return error; do not charge Diamonds).

3. **Operations / methods**
```typescript
interface BoostService {
  // Catalog management (loaded from config; not hardcoded)
  loadDefinitions(defs: BoostDefinition[]): void;
  getDefinitions(): Readonly<BoostDefinition[]>;

  // Activation
  canActivate(definitionId: string): boolean;  // checks affordability + stack cap
  activate(definitionId: string): void;         // spends Diamonds, registers ActiveBoost

  // Active state queries
  getActiveBoosts(): Readonly<ActiveBoost[]>;
  isActive(kind: BoostKind): boolean;
  getStackedMagnitude(kind: BoostKind): number;  // product of all active magnitudes for kind

  // Called each game tick to expire finished boosts
  tick(nowMs: number): void;
}
```

4. **State-derivable predicates / event schema**
   - `isGlobalMultiplierActive()` → `isActive('globalMultiplier')`
   - `isAutoSwipeActive()` → `isActive('autoSwipe')`
   - `effectiveGlobalMultiplier()` → `getStackedMagnitude('globalMultiplier')` (1.0 if none active)
   - `effectiveCapacitySurge()` → `getStackedMagnitude('capacitySurge')` (0 if none active)
   - `timeUntilExpiry(kind)` → `Math.max(0, earliestExpiresAt(kind) - Date.now())`
   - Events: `onBoostActivated(BoostActivatedEvent)` — emitted on successful activation.
   - Events: `onBoostExpired(BoostExpiredEvent)` — emitted when a timed boost's `expiresAt` passes.

5. **Theming / data hooks**
   - `BoostDefinition.id` maps to a Theme asset key for the boost's icon and activation particle effect.
   - `ActiveBoost.expiresAt` exposed as remaining ms; UI layer (Vertical 01) renders as countdown timer.
   - `getStackedMagnitude('globalMultiplier')` exposed to HUD as a live display value, formatted via `NumberFormat`.
   - `BoostDefinition.costDiamonds` rendered in the shop with `NumberFormat` + Diamond icon (Theme key `currency.diamonds`).

## Related Elements

- [Currency.md](Currency.md) — Diamond spend on activation; Boost is the exclusive Diamond sink
- [Accumulation.md](Accumulation.md) — `globalMultiplier` and `autoSwipe` boosts modify accumulation output
- [Swipe.md](Swipe.md) — `autoSwipe` boost synthesizes Swipe events at normal cadence
- [ParallelBoards.md](ParallelBoards.md) — `timeSkip` boost calls the offline-simulation path
- [DailyTask.md](DailyTask.md) — the Diamond faucet that makes Boosts earnable without IAP
- [Capacity.md](Capacity.md) — `capacitySurge` boost temporarily modifies the in-play Token cap

## Out of Scope

- Diamond pricing and bundle economics → Vertical 03 Monetization
- Boost magnitude and duration tuning → Vertical 04 Economy
- Promotional Boost offers, limited-time bundles → Vertical 06 LiveOps
- Shop UI layout and purchase confirmation flow → Vertical 01
- Asset art for Boost icons and particles → Vertical 09
