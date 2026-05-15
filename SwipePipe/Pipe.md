# Swipe Pipe — Pipe

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Pipe element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Pipe**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [PipeSlot.md](PipeSlot.md) — the mount that holds exactly one Pipe; slot state governs whether the Pipe is active
- [Accumulation.md](Accumulation.md) — the rule that grows `accumulatedValue` over time
- [Swipe.md](Swipe.md) — the input that reads and resets `accumulatedValue`
- [Capacity.md](Capacity.md) — sets the ceiling on `accumulatedValue`
- [Upgrade.md](Upgrade.md) — Cash-gated action that raises the Pipe's tier

## What This Element Is

A Pipe is the producer entity that occupies a PipeSlot. It holds a single numeric value — `accumulatedValue` — that grows over time according to the Accumulation rules and is hard-capped at `capacity`. When the player swipes the Pipe, its entire `accumulatedValue` is ejected into the Split/Token pipeline and the counter resets to zero. The Pipe also tracks its own `tier`: a Cash-upgradeable integer that acts as a local multiplier on the accumulation rate and capacity, layered on top of the global Engine tracks. Tier is per-Pipe — each Pipe on a board can be at a different tier independently.

## Locked Properties

- A Pipe always belongs to exactly one PipeSlot (identified by `slotId`).
- `accumulatedValue` is always in `[0, capacity]`; it cannot exceed `capacity`.
- A swipe always ejects the *entire* `accumulatedValue` and resets it to exactly `0` — partial ejects are not supported.
- `tier` starts at 1 and increments by 1 per upgrade; there is no tier ceiling imposed by this element (caps are a Level or Upgrade concern).
- `capacity` is derived from the Capacity element using the Pipe's tier and Engine parameters; it is not stored as a raw constant.
- `lastSwipeAt` is a timestamp used by Accumulation for offline-earnings calculation.

## Open Design Questions

1. **What is the exact split of responsibility between Pipe tier and the Engine's global tracks?**
   — Option A: Pipe tier is a local multiplier on accumulation output only (rate × tier × engine_base). Engine tracks are global additive/multiplicative inputs that feed all pipes equally. Tier amplifies a single pipe's output relative to others on the same board.
   — Option B: Pipe tier gates capacity only (capacity = base_capacity × tier). Engine tracks control rate and amount for all pipes uniformly. Tier is a capacity unlock progression.
   — Option C: Pipe tier affects both accumulation multiplier and capacity proportionally (capacity = base_capacity × tier; effective_rate = engine_rate × tier).

   **Recommendation: Option C — tier scales both rate multiplier and capacity together.** This makes upgrading a Pipe feel unambiguously powerful (you earn faster and can store more before the next swipe) and keeps the player's per-pipe spend decision meaningful at every tier. Option A (rate only) creates a mismatch where a high-tier pipe fills its capacity too fast but can't hold the value of a big swipe. Option B (capacity only) makes early tiers feel inert since rate stays flat. Option C ensures each tier unlock compounds: fill rate goes up AND the ceiling rises, so swipe timing remains relevant across all tiers.

## Output Sections to Produce

1. **TypeScript-style interface:**

```typescript
interface IPipe {
  id: string;
  slotId: string;                  // owning PipeSlot
  tier: number;                    // positive integer, starts at 1
  accumulatedValue: bigint;        // current stored value; 0 ≤ value ≤ capacity
  capacity: bigint;                // derived ceiling; read-only (owned by Capacity)
  lastSwipeAt: number;             // Unix ms timestamp of last eject; 0 if never swiped
  upgradeCost: bigint;             // Cash cost to raise tier by 1 (escalates per tier)
}
```

2. **Invariants:**
   - `accumulatedValue >= 0n`
   - `accumulatedValue <= capacity`
   - `tier >= 1`
   - `capacity > 0n`
   - `upgradeCost` for `tier t` = `basePipeCost × upgrade_cost_scale^(t - 1)` (upgrade_cost_scale range 1.1–3.0)

3. **Operations:**
   - `tick(pipe: IPipe, delta: bigint): IPipe` — adds `delta` to `accumulatedValue`, clamped to `capacity`; returns new Pipe (immutable update).
   - `eject(pipe: IPipe, now: number): { pipe: IPipe; ejectedValue: bigint }` — sets `accumulatedValue` to `0n` and `lastSwipeAt` to `now`; returns new Pipe and the ejected amount.
   - `upgradeTier(pipe: IPipe, cashBalance: bigint): Result<IPipe>` — increments `tier` by 1; errors if insufficient Cash.
   - `fillFraction(pipe: IPipe): number` — `Number(pipe.accumulatedValue) / Number(pipe.capacity)` → `[0, 1]` for HUD display.

4. **State-derivable predicates / events:**
   - `isEmpty(pipe)` — `accumulatedValue === 0n`
   - `isFull(pipe)` — `accumulatedValue === capacity`
   - `isUpgradeAffordable(pipe, cashBalance)` — `cashBalance >= upgradeCost`
   - Event `onPipeFull(pipeId, slotId)` — fires when `accumulatedValue` reaches `capacity`; used by HUD and optional Boost effects.
   - Event `onPipeEjected(pipeId, slotId, ejectedValue)` — fires on eject; consumed by Split and Analytics.
   - Event `onPipeUpgraded(pipeId, newTier)` — fires on tier increment.
   - Maps to `IMechanic.onScoreChanged` (via Collection downstream) and `onCurrencyEarned` — see [00_SharedInterfaces.md](../Docs/Verticals/00_SharedInterfaces.md).

5. **Theming data hooks:** expose `fillFraction`, `tier`, and `isFull` for the Theme layer to drive visual states (fill level on a brass valve, tier badge, overflow glow). All visual treatment deferred to [Theme.md](Theme.md).

## Related Elements

- [PipeSlot.md](PipeSlot.md) — the mount; slot state determines whether this Pipe is active
- [Accumulation.md](Accumulation.md) — drives periodic `tick()` calls
- [Swipe.md](Swipe.md) — calls `eject()`
- [Capacity.md](Capacity.md) — computes `capacity` from tier and Engine params
- [Upgrade.md](Upgrade.md) — calls `upgradeTier()`
- [Split.md](Split.md) — consumes `ejectedValue` to produce Tokens
- [Engine.md](Engine.md) — global tracks that feed into Accumulation's delta calculation

## Out of Scope

- Visual rendering of pipe fill states (Vertical 01)
- Economy tuning of `basePipeCost` or tier cap per level (Vertical 04)
- IAP fast-tier purchases (Vertical 03)
- Procedural tier assignment at Level start (Vertical 05)
- Asset production for pipe sprites and animations (Vertical 09)
