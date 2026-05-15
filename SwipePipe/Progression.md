# Swipe Pipe — Progression

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Progression element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Progression**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions; pure incremental arc, prestige, offline
- [ParallelBoards.md](ParallelBoards.md) — `aggregateCashPerSecond()` is the engine of all offline and prestige math
- [Level.md](Level.md) — `cashTarget` Curve pacing; `onLevelComplete` drives advancement
- [Currency.md](Currency.md) — Cash, Gold, and Diamonds; prestige affects which persist
- [Capacity.md](Capacity.md) — `offline_earning_cap` is the fraction of Capacity earned offline
- [Keystone.md](Keystone.md) — prestige multiplier is a permanent structural upgrade
- [Glossary: Curve](../Docs/SemanticDictionary/Glossary.md) — cashTarget scaling over Level index is a Curve
- [Glossary: Segment](../Docs/SemanticDictionary/Glossary.md) — prestige pacing differs by player Segment

## What This Element Is

Progression is the long incremental arc that sits on top of ParallelBoards. It owns three interlocking systems: the Cash-target Curve that paces how quickly each new Level is reached; offline/away earnings that credit the player with passive income generated while the app was closed (bounded by `offline_earning_cap` and per-pipe Capacity); and prestige, which allows the player to reset their current run in exchange for a permanent global `prestige_multiplier` once total lifetime production crosses `prestige_threshold`. Together these systems ensure the game is meaningful both during active sessions and between them, and that it has a multi-week retention arc beyond the first prestige cycle.

## Locked Properties

- Progression is purely incremental — there are no win states, no failure states, no time limits.
- Offline earnings are calculated as `aggregateCashPerSecond × elapsedSeconds × offline_earning_cap`, where `offline_earning_cap ∈ [0.1, 1]` (from MechanicCatalog §5).
- Offline earnings are additionally gated by per-pipe Capacity: a pipe cannot have accumulated more than its Capacity ceiling while offline, so the offline multiplier on a per-pipe basis is `min(capacity, accumRate × elapsedSeconds)`.
- Prestige fires only when `lifetimeProductionTotal >= prestige_threshold`.
- `prestige_multiplier` is permanent and stacks multiplicatively across prestige cycles.
- `passive_rate ∈ [0, 100]` (from MechanicCatalog §5) governs the fraction of accumulation that occurs without player swipes — the floor of idle income even for inactive players.

## Open Design Questions

1. **What survives prestige — nothing, a meta-currency, or permanent multipliers scaled by lifetime boards cleared?** — Option A: nothing survives; full reset to Level 1, zero boards, zero Cash, zero upgrades. Option B: a meta-currency (e.g. "Ingots") is awarded scaled by lifetime boards cleared at prestige time; Ingots buy permanent upgrades from a separate prestige shop. Option C: a single permanent `prestige_multiplier` is awarded (magnitude proportional to boards cleared at the time of prestige) and stacked multiplicatively on all future runs; no meta-currency, no shop.

   **Recommend Option C — a single permanent stacking prestige_multiplier.**

   Argument from long-term retention without trivialising the parallel stack: Option A (total wipe) destroys the parallel stack completely and removes the satisfaction of watching dozens of boards hum along — the game's core emotional reward. Option B introduces a second economy layer (the prestige shop) that is essentially V04 territory; it also creates design debt where the prestige shop's contents must be balanced against each other, which is complex and out of scope for V02. Option C is the cleanest expression of the locked "pure incremental, prestige grants permanent global multipliers" decision: the player resets their boards and Cash, the `prestige_multiplier` grows (rewarding large parallel stacks at prestige time), and the next run ramps faster. Crucially, the *existence* of the parallel-stack mechanic is preserved as the *reason* to delay prestige — the longer you hold off and clear more boards, the higher your multiplier jump. This creates natural tension between "prestige now for a quick gain" (Segment: optimizer) and "build the stack further for a bigger jump" (Segment: builder), extending session depth across both player types.

   **What resets at prestige:** Cash balance, active Level index (returns to Level 1), all cleared boards in BoardRegistry, all non-Keystone Upgrade tiers, Engine upgrade levels. **What persists:** Gold balance, Diamond balance, Keystone structural unlocks, the new permanent `prestige_multiplier` (stacked with all prior ones), and the count of total lifetime boards cleared (used only to compute the prestige multiplier award, displayed as a trophy stat).

## Output Sections to Produce

1. **TypeScript-style interfaces**

```typescript
// MechanicCatalog §5 idle parameters reused verbatim
interface ProgressionParams {
  passive_rate:          number;   // [0, 100] — % of accumulation rate that runs without swipes
  prestige_threshold:    bigint;   // lifetime production total required to unlock prestige
  prestige_multiplier:   number;   // [1.1, 5] per cycle; stacks multiplicatively
  offline_earning_cap:   number;   // [0.1, 1] — fraction of normal rate earned offline
  upgrade_cost_scale:    number;   // [1.1, 3] — cost curve exponent for Engine upgrades (V04 tunes)
}

interface ProgressionState {
  prestigeCount:         number;   // how many times the player has prestiged
  cumulativeMultiplier:  number;   // product of all prestige_multiplier awards so far (starts 1.0)
  lifetimeBoardsCleared: number;   // total boards ever cleared across all runs (never resets)
  lifetimeProduction:    bigint;   // total Cash ever produced across all runs (never resets)
  offlineEarnedLastSession: bigint;  // Cash credited on last app-open from offline calc
}

interface PrestigeAward {
  multiplierGained:  number;   // the prestige_multiplier for this cycle
  boardsAtPrestige:  number;   // how many parallel boards were running at the moment of prestige
  newCumulative:     number;   // updated cumulativeMultiplier after stacking
}
```

2. **Invariants**

- `cumulativeMultiplier >= 1.0` always; starts at 1.0 before any prestige.
- `lifetimeBoardsCleared` is monotonically non-decreasing; never reset by prestige.
- `lifetimeProduction` is monotonically non-decreasing; never reset by prestige.
- `offline_earning_cap` caps the offline multiplier but the per-pipe Capacity ceiling is applied first — both constraints must be satisfied simultaneously.
- `passive_rate` is always in `[0, 100]`; a value of 0 means the game is fully active-input; 100 means pipes fill at full rate even with zero swipes.
- Prestige is never automatic — it requires an explicit player action; the system only unlocks the option.

3. **Operations / methods**

```typescript
// Compute offline Cash earned while the app was closed.
function computeOfflineEarnings(
  aggregateRateHz:    number,     // from ParallelBoards.aggregateCashPerSecond()
  elapsedSeconds:     number,     // seconds since last session
  params:             ProgressionParams,
  perPipeCapacitySum: bigint      // sum of all pipes' Capacity ceilings across all boards
): bigint {
  const rawEarned     = BigInt(Math.floor(aggregateRateHz * elapsedSeconds));
  const cappedByRate  = BigInt(Math.floor(Number(rawEarned) * params.offline_earning_cap));
  // Per-pipe Capacity ceiling: offline accumulation cannot exceed total fillable capacity
  const cappedByCap   = cappedByRate < perPipeCapacitySum ? cappedByRate : perPipeCapacitySum;
  return cappedByCap;
}

// Check if prestige is available.
function canPrestige(state: ProgressionState, lifetimeProduction: bigint, params: ProgressionParams): boolean {
  return lifetimeProduction >= params.prestige_threshold;
}

// Execute a prestige cycle. Returns the award and the reset state.
function executePrestige(
  state:   ProgressionState,
  boardsAtPrestige: number,
  params:  ProgressionParams
): { award: PrestigeAward; newState: ProgressionState } {
  // Multiplier scales with boards cleared at prestige time (V04 tunes the scaling function).
  const multiplierGained = params.prestige_multiplier * (1 + boardsAtPrestige * 0.01);
  const newCumulative    = state.cumulativeMultiplier * multiplierGained;
  const award: PrestigeAward = {
    multiplierGained,
    boardsAtPrestige,
    newCumulative,
  };
  const newState: ProgressionState = {
    prestigeCount:            state.prestigeCount + 1,
    cumulativeMultiplier:     newCumulative,
    lifetimeBoardsCleared:    state.lifetimeBoardsCleared,   // persists
    lifetimeProduction:       state.lifetimeProduction,      // persists
    offlineEarnedLastSession: 0n,
  };
  return { award, newState };
}

// Cash-target Curve: exponential scaling over Level index.
// V04 owns the coefficient values; V02 declares the shape.
function levelCashTarget(index: number, baseTarget: bigint, scaleFactor: number): bigint {
  return BigInt(Math.round(Number(baseTarget) * Math.pow(scaleFactor, index)));
}
```

4. **State-derivable predicates / event schema**

```typescript
// Predicates
const prestigeAvailable  = (s: ProgressionState, prod: bigint, p: ProgressionParams) =>
  prod >= p.prestige_threshold;
const isFirstRun         = (s: ProgressionState) => s.prestigeCount === 0;
const currentMultiplier  = (s: ProgressionState) => s.cumulativeMultiplier;

// IMechanic events (defined in 00_SharedInterfaces.md — reference only)
// onLevelComplete  — consumed here to update lifetimeBoardsCleared and lifetimeProduction
// onCurrencyEarned — emitted after offline earnings are credited on app-open
//   payload: { source: "offline", amount: bigint, elapsedSeconds: number }
// onCurrencyEarned — emitted on prestige multiplier grant
//   payload: { source: "prestige", multiplierGained: number, newCumulative: number }
// onScoreChanged   — emitted when lifetimeProduction crosses prestige_threshold (unlock signal)
//   payload: { prestigeAvailable: true, boardsAtPrestige: number }
// onPlayerDied     — not applicable to this genre; prestige is the soft-reset equivalent
//   use onCurrencyEarned with source "prestige" for analytics tracking instead
```

5. **Theming data hooks** (defer visuals to [Theme.md](Theme.md))

```typescript
// Theme reads these to render prestige screen, offline popup, and Progression HUD elements
interface ProgressionThemeHints {
  prestigeCount:           number;    // badge depth, star count, etc.
  cumulativeMultiplier:    number;    // formatted by NumberFormat; shown as "×1.45T" etc.
  offlineEarnedLastSession: bigint;   // formatted by NumberFormat for the offline-welcome popup
  prestigeAvailable:       boolean;   // Theme may pulse/glow the prestige button
  lifetimeBoardsCleared:   number;    // trophy stat display
}
```

## Related Elements

- [Overview.md](Overview.md) — locked decisions: pure incremental, prestige, offline gating
- [ParallelBoards.md](ParallelBoards.md) — `aggregateCashPerSecond()` drives offline earnings and prestige scale
- [Level.md](Level.md) — `cashTarget` Curve pacing; `onLevelComplete` increments `lifetimeBoardsCleared`
- [Currency.md](Currency.md) — Cash, Gold (persists through prestige), Diamonds (persists through prestige)
- [Capacity.md](Capacity.md) — per-pipe ceiling constrains offline earnings alongside `offline_earning_cap`
- [Keystone.md](Keystone.md) — permanent structural unlocks; persist through prestige resets
- [Engine.md](Engine.md) — Engine upgrade levels reset on prestige; `cumulativeMultiplier` amplifies them next run
- [NumberFormat.md](NumberFormat.md) — all Progression values displayed must be formatted

## Out of Scope

- UI for the prestige screen, offline earnings popup, or Progression HUD (→ V01, Theme.md)
- Economy tuning of `prestige_threshold` absolute values and `upgrade_cost_scale` (→ V04)
- Monetization of offline earning boosts or prestige skip (→ V03)
- LiveOps seasonal prestige events (→ V06)
- AB tests on prestige timing or multiplier magnitude (→ V07)
- Analytics dashboards for prestige funnel (→ V08)
- Asset art for prestige ceremony (→ V09)
