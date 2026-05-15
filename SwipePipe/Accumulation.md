# Swipe Pipe — Accumulation

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Accumulation element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Accumulation**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Pipe.md](Pipe.md) — Accumulation drives Pipe's periodic `tick()`; the Pipe owns `accumulatedValue`
- [Engine.md](Engine.md) — supplies the four global tracks: base input value, spit speed, spit amount, split count
- [EngineUpgrade.md](EngineUpgrade.md) — Cash/Keystone actions that raise Engine track levels
- [Merge.md](Merge.md) / [MultiplierSlot.md](MultiplierSlot.md) — placed gears add a global `gear_speed_bonus` on top of spit speed
- [Capacity.md](Capacity.md) — ceiling that clamps accumulated value; behavior at ceiling is the open question here
- [ParallelBoards.md](ParallelBoards.md) — cleared boards accumulate headlessly; offline earnings apply to all
- [Glossary: Faucet](../Docs/SemanticDictionary/Glossary.md) — a source of currency entering the player's wallet; Accumulation is the upstream faucet for Cash

## What This Element Is

Accumulation is the rule set that governs how a Pipe's `accumulatedValue` grows over time. Each tick, a computed `delta` is added to the Pipe's current value up to its `capacity`. The delta is derived from the Engine's global tracks (`spit_amount × spit_speed`) multiplied by the Pipe's tier, scaled by `base_earn_rate`, and further accelerated by the global `gear_speed_bonus` — the summed tier-scaled speed contribution of all placed [Merge.md](Merge.md) gears (this is the "gears increase the speed of production" intent; gears feed speed globally across every board). Online accumulation runs on a game-loop tick. Offline accumulation runs as a catch-up calculation on session resume: elapsed time × online rate, capped at `offline_earning_cap × capacity` to prevent unlimited offline stockpiling. Accumulation does not interact with player input directly — it is a passive background process until a Swipe calls `eject()`.

## Locked Properties

- The online delta per tick is always `base_earn_rate × spit_amount × spit_speed × (1 + gear_speed_bonus) × pipe.tier`.
- `gear_speed_bonus` is the sum of `speedBonus(tier)` over all placed [MultiplierSlot.md](MultiplierSlot.md) gears; it is global (applies to every Pipe on every board) and `≥ 0` (0 when no gears placed).
- `accumulatedValue` is always clamped to `[0, capacity]` after every tick.
- Offline earnings on session resume use: `min(elapsed_seconds × online_rate_per_second, offline_earning_cap × capacity)`.
- `offline_earning_cap` range is `0.1–1.0` (from the reusable idle params; default recommendation: `0.5`).
- `base_earn_rate` range is `0.1–10.0` (reusable idle param; tuned by Engine upgrade tracks).
- `passive_rate` (0.0–100.0) expresses the fraction of the Engine's `spit_amount` that applies while no active swipes are occurring in a session; it does not reduce offline rate.
- Accumulation applies independently to every Pipe on every active board, including ParallelBoards running headlessly.

## Open Design Questions

1. **What happens when a Pipe's `accumulatedValue` reaches `capacity` (the ceiling)?**
   — Option A: Hard stall. Accumulation stops entirely until the player swipes. No value is lost; the pipe just freezes.
   — Option B: Slow overflow. After reaching capacity, the pipe continues accumulating at a sharply reduced rate (e.g., 10% of normal delta) into a small overflow buffer. The overflow is lost on swipe reset, not added to the ejected value.
   — Option C: Waste. Accumulation continues at full rate but any delta that would exceed capacity is silently discarded. The pipe appears full but misses production until ejected.

   **Recommendation: Option A — hard stall.** Hard stall is the correct choice for the swipe-frequency trade-off. The entire central mechanic is about the tension between swiping often (many small tokens) and waiting (few large tokens). If pipes stall visibly at capacity, the player has a clear, honest signal: "swipe now or you are leaving production on the table." Option B (slow overflow) softens the consequence of waiting too long, reducing the urgency that makes the frequency decision interesting. Option C (waste) is punitive and opaque — the player who waits gets silently penalized, which feels unfair rather than skillful. Hard stall is unambiguous, reversible by swiping, and directly powers the swipe-timing tension the game is designed around.

## Output Sections to Produce

1. **TypeScript-style interfaces:**

```typescript
interface IAccumulationParams {
  base_earn_rate: number;        // 0.1–10.0; global Engine base
  spit_amount: number;           // per-tick magnitude from Engine track
  spit_speed: number;            // tick rate multiplier from Engine track
  passive_rate: number;          // 0.0–100.0; fraction active with no recent swipe
  offline_earning_cap: number;   // 0.1–1.0; max offline gain as fraction of capacity
  gear_speed_bonus: number;      // ≥ 0; Σ speedBonus(tier) of all placed Merge gears (global)
}

interface IAccumulationResult {
  newAccumulatedValue: bigint;
  delta: bigint;                 // amount actually added this tick (may be < computed if clamped)
  isStalled: boolean;            // true when value === capacity after clamp
}

interface IOfflineEarningsResult {
  earned: bigint;                // amount added per pipe on resume
  elapsedSeconds: number;
  wasCapCapped: boolean;         // true if offline_earning_cap kicked in
}
```

2. **Invariants:**
   - `computedDelta = base_earn_rate × spit_amount × spit_speed × (1 + gear_speed_bonus) × pipe.tier`
   - `effectiveDelta = min(computedDelta, capacity - accumulatedValue)` — never negative
   - `isStalled = (accumulatedValue === capacity)`
   - `offlineEarned = min(elapsedSeconds × onlineRatePerSecond, offline_earning_cap × capacity)`
   - Stalled pipes do not emit additional `onPipeFull` events; the event fires once on the transition tick.

3. **Operations:**
   - `tick(pipe: IPipe, params: IAccumulationParams, deltaMs: number): IAccumulationResult` — compute and apply one tick of accumulation.
   - `computeOfflineEarnings(pipe: IPipe, params: IAccumulationParams, elapsedMs: number): IOfflineEarningsResult` — called on session resume for each pipe on each active board.
   - `applyOfflineEarnings(pipe: IPipe, earned: bigint): IPipe` — adds earned amount clamped to capacity; returns new Pipe.
   - `onlineRatePerSecond(pipe: IPipe, params: IAccumulationParams): number` — derived stat exposed to HUD and ParallelBoards aggregate cash/sec.

4. **State-derivable predicates / events:**
   - `isStalled(pipe)` — `accumulatedValue >= capacity`
   - `isAccumulating(pipe)` — `accumulatedValue < capacity`
   - Event `onPipeStalled(pipeId)` — fires once when accumulation transitions to stalled state; useful for HUD indicators and optional Boost triggers.
   - Event `onOfflineEarningsApplied(pipeId, earned, wasCapCapped)` — fires on session resume.
   - Feeds into `IMechanic.onCurrencyEarned` (downstream via Collection) — see [00_SharedInterfaces.md](../Docs/Verticals/00_SharedInterfaces.md).

5. **Theming data hooks:** expose `isStalled` and `fillFraction` (from Pipe) for the Theme layer to show stall indicators (pressure-gauge maxed out, steam venting). Defer all animation and visual detail to [Theme.md](Theme.md).

## Related Elements

- [Pipe.md](Pipe.md) — owns `accumulatedValue`; Accumulation calls `tick()` on it
- [Engine.md](Engine.md) — supplies `base_earn_rate`, `spit_speed`, `spit_amount`
- [Merge.md](Merge.md) / [MultiplierSlot.md](MultiplierSlot.md) — placed gears supply the global `gear_speed_bonus`
- [Capacity.md](Capacity.md) — supplies the ceiling; stall behavior defined here
- [Swipe.md](Swipe.md) — calls `eject()` which un-stalls a Pipe
- [ParallelBoards.md](ParallelBoards.md) — headless boards use the same accumulation rules
- [Boost.md](Boost.md) — may temporarily multiply `base_earn_rate` or `spit_amount`

## Out of Scope

- Economy tuning of actual `base_earn_rate` values per Level or Engine tier (Vertical 04)
- Monetization hooks for Boost purchases (Vertical 03)
- Procedural generation of accumulation curves per Level (Vertical 05)
- Analytics dashboards for production rate telemetry (Vertical 08)
- Asset production for fill animations (Vertical 09)
