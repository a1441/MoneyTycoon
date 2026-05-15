# Swipe Pipe — ParallelBoards

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the ParallelBoards element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **ParallelBoards**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions; parallelism is the NON-NEGOTIABLE core
- [Level.md](Level.md) — the unit handed to this registry on advance
- [Accumulation.md](Accumulation.md) — the per-pipe rate model that informs headless rates
- [Collection.md](Collection.md) — the Cash-emission model a board would run if rendered
- [Engine.md](Engine.md) — global multipliers that apply across ALL registered boards
- [Progression.md](Progression.md) — consumes `aggregateCashPerSecond()` for offline and prestige math
- [Capacity.md](Capacity.md) — per-pipe capacity ceiling still applies to headless boards
- [Glossary: Faucet](../Docs/SemanticDictionary/Glossary.md) — each ParallelBoard is a persistent Faucet

## What This Element Is

ParallelBoards is the parallelization meta-loop — the heart of the game's long arc. It is a registry of every Level the player has ever cleared, each one modelled as a headless board that permanently emits Cash/sec. When the player advances a Level, that Level is registered here and never removed, never paused, and never reset. The aggregate Cash-per-second of all registered boards plus the active board is the game's total production rate, and this rate is what grows into the bajillions as the player progresses. Engine and Keystone upgrades apply globally, so every multiplier purchased compounds across every entry in the registry simultaneously.

**This invariant must be encoded explicitly: advancing NEVER stops or resets a prior board.**

## Locked Properties

- A board is registered exactly once, at the moment `onLevelComplete` fires for that Level.
- Registered boards are never removed, paused, or reset for any reason (including prestige — see Progression.md for what prestige does to this registry).
- Engine and Keystone global multipliers apply to every registered board's rate in real time.
- The active board's Cash production is tracked separately (by Level) but summed here for the aggregate rate.
- `aggregateCashPerSecond()` is the single source of truth for total production rate consumed by Progression, HUD, and offline earnings.

## Open Design Questions

1. **How should old boards compute their Cash/sec — full physics simulation, sampled-average, or analytic closed-form?** — Option A: full headless physics sim (step every token, every peg, every frame for every board). Option B: sample the board for N seconds on registration, compute a mean Cash/sec, store that as a fixed rate, re-sample periodically. Option C: analytic closed-form — derive Cash/sec algebraically from the board's pipe parameters, multiplier slots, and global Engine multipliers, with no simulation at all.

   **Recommend Option C — analytic closed-form.**

   Argument from performance: at 30+ cleared boards, Option A runs 30+ independent physics worlds every frame. Even at a headless tick rate of 10 Hz, this scales O(boards × tokens × pegs) per second and will degrade frame rate on mid-range Android devices — the primary target platform. Option B avoids per-frame cost but the stored rate becomes stale as Engine/Keystone multipliers change; re-sampling on every upgrade is expensive and introduces transient inconsistencies. Option C computes rate as a pure function of the board's static parameters and the current global multiplier state: `boardRate = slotCount × pipeAccumRate × avgMultiplier × splitFactor × globalEngineMultiplier`. This evaluates in O(1) per board per tick, scales to hundreds of boards with negligible cost, updates instantly when any multiplier changes, and is trivially serialisable for offline calculation. The trade-off — it approximates the physics distribution rather than simulating it exactly — is acceptable for an idle game where long-run average rate is what matters, not moment-to-moment variance.

## Output Sections to Produce

1. **TypeScript-style interfaces**

```typescript
interface ParallelBoard {
  levelId:          string;     // matches Level.levelId
  levelIndex:       number;     // matches Level.index — for ordering and display
  slotCount:        number;     // pipe-slot count of the cleared Level
  baseRateHz:       number;     // analytic Cash/sec at registration, before global multipliers
  registeredAt:     number;     // epoch ms when this board was registered
  lastTickAt:       number;     // epoch ms of last headless tick (used by offline calc)
}

// Closed-form rate model inputs — populated from Engine state at registration
interface BoardRateParams {
  slotCount:         number;
  pipeAccumRate:     number;    // base_earn_rate from MechanicCatalog §5 (0.1–10)
  avgMultiplierFactor: number;  // geometric mean of installed MultiplierSlot multipliers
  splitFactor:       number;    // splitCount effect on per-token value (inverse of splitCount)
  swipesPerSecond:   number;    // estimated player swipe cadence or passive rate
}

interface BoardRegistry {
  boards:            ParallelBoard[];
  activeBoard:       ParallelBoard | null;  // the Level currently being played; null during prestige reset
}
```

2. **Invariants**

- `boards` is append-only. No entries are ever removed or mutated in place (immutable update pattern).
- `boards[i].levelIndex` values are strictly ascending and match the Level advancement order.
- `activeBoard` is never present in `boards` — the two sets are disjoint.
- `baseRateHz >= 0` for all entries. A board with zero slots has rate 0 and is still retained (invariant preserved).
- Global Engine/Keystone multipliers are applied at read time (`aggregateCashPerSecond()`), not stored on the board. This ensures instant propagation of any upgrade.

3. **Operations / methods**

```typescript
// Register a cleared Level as a new headless board. Called by the game loop on onLevelComplete.
function register(
  registry: BoardRegistry,
  level: Level,
  params: BoardRateParams,
  globalMultiplier: number,
  nowMs: number
): BoardRegistry {
  const baseRateHz = computeBaseRate(params);
  const newBoard: ParallelBoard = {
    levelId:      level.levelId,
    levelIndex:   level.index,
    slotCount:    level.slotCount,
    baseRateHz,
    registeredAt: nowMs,
    lastTickAt:   nowMs,
  };
  return { ...registry, boards: [...registry.boards, newBoard] };
}

// Analytic closed-form rate for a single board, incorporating current global multipliers.
function boardCashPerSecond(board: ParallelBoard, globalMultiplier: number): number {
  return board.baseRateHz * globalMultiplier;
}

// Aggregate Cash/sec = active board rate + sum of all parallel board rates.
function aggregateCashPerSecond(
  registry: BoardRegistry,
  globalMultiplier: number,
  activeBoardRate: number   // supplied by the active Level's own rate calculation
): number {
  const parallelSum = registry.boards.reduce(
    (acc, b) => acc + boardCashPerSecond(b, globalMultiplier),
    0
  );
  return activeBoardRate + parallelSum;
}

// Advance all boards' lastTickAt by dt seconds, returning the Cash produced.
// Used by the game loop each frame and by the offline earnings calculation.
function tickAll(
  registry: BoardRegistry,
  dtSeconds: number,
  globalMultiplier: number
): { updatedRegistry: BoardRegistry; cashProduced: number } {
  let cashProduced = 0;
  const updatedBoards = registry.boards.map(b => {
    const earned = boardCashPerSecond(b, globalMultiplier) * dtSeconds;
    cashProduced += earned;
    return { ...b, lastTickAt: b.lastTickAt + dtSeconds * 1000 };
  });
  return {
    updatedRegistry: { ...registry, boards: updatedBoards },
    cashProduced,
  };
}

// Compute the analytic base rate from BoardRateParams.
function computeBaseRate(p: BoardRateParams): number {
  // Closed-form: each slot produces pipeAccumRate units/swipe at swipesPerSecond,
  // multiplied by the field's average multiplier factor, divided by splitFactor (>= 1).
  return p.slotCount * p.pipeAccumRate * p.swipesPerSecond * p.avgMultiplierFactor / p.splitFactor;
}
```

4. **State-derivable predicates / event schema**

```typescript
// Predicates
const boardCount          = (r: BoardRegistry) => r.boards.length;
const highestIndex        = (r: BoardRegistry) => r.boards.at(-1)?.levelIndex ?? -1;
const hasParallelBoards   = (r: BoardRegistry) => r.boards.length > 0;

// IMechanic events (defined in 00_SharedInterfaces.md — reference only)
// onLevelComplete — consumed here to trigger register(); payload: LevelAdvancePayload
// onScoreChanged  — ParallelBoards emits an updated aggregateCashPerSecond each tick
//   payload: { totalCashPerSecond: number, parallelBoardCount: number }
// onCurrencyEarned — emitted each tick with the Cash produced by tickAll()
//   payload: { source: "parallel", amount: number, boardCount: number }
```

5. **Theming data hooks** (defer visuals to [Theme.md](Theme.md))

```typescript
// Theme reads these to render the "parallel stack" visualisation (mini-boards, ticker, etc.)
interface ParallelBoardsThemeHints {
  boardCount:           number;    // how many cleared boards to render as icons/rows
  aggregateCashPerSec:  number;    // formatted by NumberFormat for the HUD ticker
  boards: Array<{
    levelIndex:  number;
    baseRateHz:  number;
  }>;
}
```

## Related Elements

- [Overview.md](Overview.md) — parallelism locked decision; the non-negotiable core
- [Level.md](Level.md) — unit registered on `onLevelComplete`; provides `LevelAdvancePayload`
- [Accumulation.md](Accumulation.md) — per-pipe rate inputs that feed `BoardRateParams`
- [Collection.md](Collection.md) — the emission model approximated by the closed-form rate
- [Engine.md](Engine.md) — source of the `globalMultiplier` applied across all boards
- [Keystone.md](Keystone.md) — structural multiplier upgrades that raise `globalMultiplier`
- [Progression.md](Progression.md) — consumes `aggregateCashPerSecond()` for offline and prestige
- [Capacity.md](Capacity.md) — per-pipe capacity ceiling informs `pipeAccumRate` in headless model
- [NumberFormat.md](NumberFormat.md) — all rate values displayed to the player must pass through it

## Out of Scope

- Rendering of headless boards (→ V01 UI, Theme.md)
- Economy tuning of rate coefficients (→ V04)
- Monetization of board-speed boosts (→ V03)
- Procedural layout generation for new Levels (→ V05)
- LiveOps board events (→ V06)
- Asset art for parallel-board UI (→ V09)
