# Swipe Pipe — Capacity

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Capacity element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Capacity**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Pipe.md](Pipe.md) — per-Pipe accumulation ceiling is Capacity's first limit
- [Accumulation.md](Accumulation.md) — value growth is bounded by the per-Pipe ceiling
- [Physics.md](Physics.md) — max-Tokens-in-play is a physics cost and collision-density limit
- [Token.md](Token.md) — Tokens in flight are what max-Tokens-in-play counts
- [Upgrade.md](Upgrade.md) — Cash-funded incremental raises to all three limits
- [Keystone.md](Keystone.md) — Gold-gated structural ceiling raises
- [Glossary: Sink](../Docs/SemanticDictionary/Glossary.md) — Capacity upgrades are a Cash/Gold sink

## What This Element Is

Capacity is the limits system for Swipe Pipe. It defines three independently upgradeable ceilings that constrain the game's three key resource flows: (a) **pipeAccumulationCap** — the maximum value any single Pipe can hold before growth stops; (b) **maxTokensInPlay** — the maximum number of Tokens simultaneously alive in the PachinkoField, bounding physics cost and collision density; (c) **swipeRateCap** — the maximum number of swipes per second the system accepts, preventing tap-spam exploits and managing physics burst pressure. All three are expressed as `ParamDefinition`-compatible tuning entries and are raised via Cash (incremental) or Gold Keystone (structural ceiling). Capacity is intentionally restrictive early and progressively loosened; it is the primary mechanism that turns "idle waiting" into a felt reward loop.

## Locked Properties

- Three limits and exactly three: pipeAccumulationCap, maxTokensInPlay, swipeRateCap.
- pipeAccumulationCap applies per-Pipe (not globally across all Pipes).
- maxTokensInPlay is a global count across the entire active board (not per-Pipe).
- swipeRateCap is a rate limit in swipes-per-second, not a cooldown timer (the implementation may use a token-bucket or leaky-bucket, but the interface expresses it as a rate).
- All three start at low values and are raised through Upgrade (Cash) and Keystone (Gold structural ceiling raises).
- offline_earning_cap is derived from pipeAccumulationCap: offline earnings accumulate up to a multiple of pipeAccumulationCap per Pipe, not unbounded. The multiplier is a tuning parameter.

## Open Design Questions

1. **When a swipe is attempted and maxTokensInPlay would be exceeded, what is the correct behavior: queue the excess Tokens (spawn when space frees), drop excess Tokens silently, or block the swipe entirely until space is available?**
   - Option A: Queue excess Tokens — the full Split result is buffered; Tokens enter Physics as existing ones are collected. Feels fair. Risk: the queue can grow unboundedly during high-N play, creating a "hidden debt" that frustrates players when they think their swipe did nothing.
   - Option B: Drop excess Tokens — only as many Tokens as fit in remaining capacity are spawned; the rest evaporate. Simple. But losing value silently is a trust-destroying mechanic in an idle game. Players will feel cheated.
   - Option C: Block the swipe — if spawning N Tokens would exceed the cap, the swipe is rejected and the Pipe retains its value. Player is informed by a visual indicator on the Pipe (full-field warning). The player must wait for Tokens to clear before swiping again.
   - **Recommend Option C: block the swipe, retain Pipe value.** This preserves value (no silent loss), creates a legible system (the field is full — wait), and adds a strategic moment: the player must decide whether to wait for clearance or switch to a different Pipe. It turns Capacity into an active constraint rather than an invisible throttle. The block must be communicated visually (UI indicator), which is a V01 concern; the mechanic contract here is simply: swipe is rejected if capacity would be exceeded.

## Output Sections to Produce

1. TypeScript-style `ParamDefinition` entries for all three limits: `pipeAccumulationCap`, `maxTokensInPlay`, `swipeRateCap`.
2. Additional reusable idle param: `offline_earning_cap` as a fraction of `pipeAccumulationCap` (maps to the REUSABLE IDLE PARAMS family).
3. `ICapacity` interface: `getPipeAccumulationCap(pipeId)`, `getMaxTokensInPlay()`, `getSwipeRateCap()`, `canSwipe(currentTokenCount, currentRate)`, `canAccumulate(pipeId, currentValue)`.
4. `CapacitySnapshot` — serializable state used by Split and Accumulation to query limits without owning them.
5. Invariants: all three limits are always ≥ their minimum values; pipeAccumulationCap is per-Pipe (may vary by Pipe tier); maxTokensInPlay ≥ splitCount (enforced at upgrade time).
6. Operations: `upgradeLimit(limitId, newLevel)`, `checkSwipeBlocked(currentTokenCount)`, `computeOfflineEarnings(elapsed, pipes)`.
7. Event schema: `onCapacityUpgraded { limitId, fromValue, toValue }`, `onSwipeBlocked { pipeId, currentTokenCount, cap }`, `onPipeCapReached { pipeId }`.
8. Theming data hooks: pipe-full visual state flag, field-full warning flag — defer visuals to [Theme.md](Theme.md).

## Related Elements

- [Pipe.md](Pipe.md) — pipeAccumulationCap applied here; Pipe checks Capacity before each tick
- [Accumulation.md](Accumulation.md) — growth halts at pipeAccumulationCap
- [Physics.md](Physics.md) — maxTokensInPlay bounds Token count in the field
- [Split.md](Split.md) — queries CapacitySnapshot before spawning Tokens
- [Swipe.md](Swipe.md) — swipeRateCap enforced at swipe intake
- [Upgrade.md](Upgrade.md) — Cash-funded incremental raises conform to generic upgrade contract
- [Keystone.md](Keystone.md) — structural ceiling raises (e.g. raise max pipeAccumulationCap tier, raise global maxTokensInPlay ceiling)
- [Progression.md](Progression.md) — offline_earning_cap gates offline earnings between sessions

## Out of Scope

- Visual indicators for "pipe full" or "field full" states → Vertical 01
- Economy tuning of cap values and upgrade cost curves → Vertical 04
- Monetization of Capacity raises → Vertical 03
- Asset production for capacity UI → Vertical 09
- Level-design decisions about how many pipes fit → Vertical 05
