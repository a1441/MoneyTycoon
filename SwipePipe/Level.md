# Swipe Pipe — Level

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Level element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Level**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [PachinkoField.md](PachinkoField.md) — board geometry this Level declares
- [PipeSlot.md](PipeSlot.md) — slot count declared by this Level
- [Collection.md](Collection.md) — Cash accumulation that is checked against target
- [ParallelBoards.md](ParallelBoards.md) — where this Level is handed on advance
- [NumberFormat.md](NumberFormat.md) — cashTarget must pass through NumberFormat for display
- [Glossary: Curve](../Docs/SemanticDictionary/Glossary.md) — cashTarget scaling is a Curve

## What This Element Is

A Level is the atomic unit of progression in Swipe Pipe. It is a fully-specified board configuration — a layout identifier, a pipe-slot count, a peg/multiplier-mount geometry reference, and exactly one Cash target. The player advances by meeting the Cash target, at which point this Level is handed to ParallelBoards as a persistent headless generator. A Level is never discarded, paused, or reset after it is first activated. It is a permanent fixture of the player's growing parallel production stack.

## Locked Properties

- Each Level has exactly one `cashTarget` value. A Level cannot have multiple targets or conditional targets.
- `layoutRef` is immutable after the Level is constructed — the board geometry does not change mid-Level.
- `slotCount` is declared by the Level; the player may fill fewer slots than declared but cannot exceed `slotCount`.
- Advancing fires `onLevelComplete` and immediately initialises the next Level, firing `onLevelStart` for it.
- A Level that has been handed to ParallelBoards continues to exist as a live `ParallelBoard` entry — it is never destroyed.
- `levelId` is globally unique and stable across sessions.

## Open Design Questions

1. **What does `cashTarget` measure?** — Option A: the player's *total running Cash balance* at the moment of check. Option B: *this Level's lifetime cumulative output* — the sum of all Cash earned while this Level was the active board. Option C: a *session counter* reset each time this Level becomes active.

   **Recommend Option B — this Level's lifetime cumulative output.**

   Argument from the parallel-persistence locked decision: if the target is the player's *total balance* (Option A), then every prior cleared board's ongoing headless output contributes to satisfying the *new* Level's target. A player who has cleared 20 boards would satisfy a new Level's target almost instantly from aggregate passive income, trivialising the active swiping challenge entirely. A per-Level lifetime counter isolates each Level's achievement from the rest of the parallel stack — the player must actually produce that value on this board before advancing. Option C (session counter) is even weaker because it can be trivially topped up by leaving the board idle between sessions. Option B enforces that the active board earns its advancement independently, keeping the frequency-vs-magnitude skill axis meaningful at every stage of the game.

## Output Sections to Produce

1. **TypeScript-style interfaces**

```typescript
interface Level {
  levelId:        string;       // globally unique, e.g. "level_042"
  index:          number;       // 0-based progression index
  slotCount:      number;       // maximum PipeSlots available on this board
  layoutRef:      string;       // foreign key into the layout/geometry catalogue
  cashTarget:     bigint;       // formatted by NumberFormat; lifetime output threshold
  lifetimeCash:   bigint;       // running total of Cash earned while this Level is active (starts 0)
}

interface LevelAdvancePayload {
  level:          Level;        // the Level that just completed
  nextLevelIndex: number;       // index of the Level now becoming active
  snapshotRateHz: number;       // the board's Cash/sec at the moment of handoff
}
```

2. **Invariants**

- `cashTarget > 0n` always.
- `slotCount >= 1` always.
- `lifetimeCash` is monotonically non-decreasing while this Level is the active board.
- `lifetimeCash` does not increase after the Level is handed to ParallelBoards (ParallelBoards tracks its own rate model separately).
- `index` values are dense and strictly ascending; no gaps.
- Two Levels with the same `index` must not exist simultaneously in the active session.

3. **Operations / methods**

```typescript
// Returns true when this Level's lifetime Cash output meets or exceeds its target.
function isTargetMet(level: Level): boolean {
  return level.lifetimeCash >= level.cashTarget;
}

// Called by the game loop each tick to credit collected Cash to this Level's lifetime counter.
function creditCash(level: Level, amount: bigint): Level {
  return { ...level, lifetimeCash: level.lifetimeCash + amount };  // immutable update
}

// Triggers advancement: fires events, captures snapshot rate for ParallelBoards handoff.
function onAdvance(level: Level, snapshotRateHz: number): LevelAdvancePayload {
  return {
    level,
    nextLevelIndex: level.index + 1,
    snapshotRateHz,
  };
}

// Produces the Cash-target scaling for level at index n.
// Actual coefficient values are Economy (V04) tuning — this declares the shape only.
function cashTargetCurve(index: number, baseTarget: bigint, scaleFactor: number): bigint {
  // Exponential Curve; scaleFactor is a Curve parameter owned by V04.
  return BigInt(Math.round(Number(baseTarget) * Math.pow(scaleFactor, index)));
}
```

4. **State-derivable predicates / event schema**

```typescript
// Predicates
const isActive    = (l: Level) => !isTargetMet(l);   // still the player's board
const isCleared   = (l: Level) => isTargetMet(l);    // handed off to ParallelBoards
const progressPct = (l: Level) => Number(l.lifetimeCash) / Number(l.cashTarget);  // 0..1

// IMechanic events (defined in 00_SharedInterfaces.md — reference only, do not redefine)
// onLevelStart  — emitted when a new Level becomes the active board
//   payload: { levelId, index, slotCount, layoutRef, cashTarget }
// onLevelComplete — emitted when isTargetMet() first returns true
//   payload: LevelAdvancePayload
// onScoreChanged  — emitted each tick that lifetimeCash changes
//   payload: { levelId, lifetimeCash, cashTarget, progressPct }
```

5. **Theming data hooks** (defer visuals to [Theme.md](Theme.md))

```typescript
// Hooks the Theme layer reads; Core Mechanic populates, Theme decorates.
interface LevelThemeHints {
  layoutRef:   string;   // maps to a visual layout variant in the Theme catalogue
  index:       number;   // Theme may shift palette/intensity by depth
  isCleared:   boolean;  // Theme may apply a "cleared" badge or glow
  progressPct: number;   // 0..1 — Theme may animate the Cash-target progress bar
}
```

## Related Elements

- [Overview.md](Overview.md) — authoritative locked decisions for Level + Parallelism
- [PachinkoField.md](PachinkoField.md) — consumes `layoutRef` to instantiate board geometry
- [PipeSlot.md](PipeSlot.md) — `slotCount` gates how many PipeSlots are available
- [Collection.md](Collection.md) — credits Cash that updates `lifetimeCash` each tick
- [ParallelBoards.md](ParallelBoards.md) — receives `LevelAdvancePayload` on `onAdvance()`
- [NumberFormat.md](NumberFormat.md) — `cashTarget` and `lifetimeCash` must be formatted before display
- [Progression.md](Progression.md) — owns the cashTarget Curve scaling across the level sequence

## Out of Scope

- Board geometry and peg layout (→ PachinkoField, V05 procedural level-gen)
- Visual rendering of the board (→ V01 UI, Theme.md)
- Economy tuning of `cashTarget` coefficient and `scaleFactor` values (→ V04)
- Monetization of level skips or boosts (→ V03)
- Art assets for layout variants (→ V09)
- LiveOps event levels (→ V06)
