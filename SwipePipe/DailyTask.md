# Swipe Pipe — DailyTask

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the DailyTask element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **DailyTask**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Currency.md](Currency.md) — Diamonds are the reward; DailyTask is the primary in-game Diamond faucet
- [Swipe.md](Swipe.md) — "swipe N times" task type depends on Swipe event count
- [Collection.md](Collection.md) — "collect X Cash" task type depends on Collection totals
- [Level.md](Level.md) — "clear a level" task type depends on Level advance events
- [Glossary: Premium Currency](../Docs/SemanticDictionary/Glossary.md) — Diamonds are premium currency
- [Glossary: Faucet](../Docs/SemanticDictionary/Glossary.md) — DailyTask is the primary Diamond faucet

## What This Element Is

DailyTask is a small rotating set of short-horizon objectives that resets on a fixed cadence and rewards the player with Diamonds on completion. It exists for one reason: give players a reliable, predictable path to earn Diamonds without paying real money, which keeps the Boost system accessible and session-returning behavior rewarded. The mechanic declares only the data model and hook surface — how many tasks appear, their objective types, their reset cadence, and their Diamond payouts are all tuning concerns owned by LiveOps (Vertical 06) and the Economy (Vertical 04). The mechanic emits progress events so those verticals can observe and react without coupling.

## Locked Properties

- DailyTask is the **primary in-game Diamond faucet**; Diamond earn from no other in-game source except IAP (Vertical 03).
- Completion calls `Currency.earn('diamonds', rewardDiamonds, 'dailyTask')`.
- Each task tracks `progress` against a `target`; completion fires when `progress >= target`.
- Tasks reset at `resetsAt` (UTC epoch ms); the reset cadence is set by LiveOps / economy config — not hardcoded.
- Task types are a closed enum; adding a new type requires a mechanic update (not a tuning-only change).
- Progress increments are driven by existing mechanic events (`onSwipe`, `onCurrencyEarned`, `onLevelAdvanced`) — DailyTask listens; it does not own those counts.

## Open Design Questions

1. **Task set selection strategy** — Option A: fixed daily set (same objectives for all players on a given day, server-defined) — simple, social ("what are your dailies today?"), but no personalization. Option B: weighted random per-player (seeded from player ID + date) — varied, scales without server content, but harder to tune and test. Option C: streak-escalating (day 1 = easy, day 7 = hard, resets on break) — retention-positive but adds significant state complexity to the mechanic layer and belongs mostly in LiveOps.
   **Recommend Option A (fixed daily set) with a thin LiveOps config surface.** From the Core Mechanic's perspective, the mechanic only needs to receive a `DailyTaskConfig[]` payload and track progress against it — the content of that payload is fully owned by LiveOps V06. A fixed daily set keeps the mechanic layer clean and thin (no RNG, no streak state owned here), while LiveOps can deliver personalization, AB variants, or streak escalation entirely through the config payload without any mechanic change. This is the correct separation of concerns for keeping V02 Core-Mechanic-thin.

## Output Sections to Produce

1. **TypeScript-style interface(s)**
```typescript
type DailyTaskType =
  | 'swipeCount'       // swipe N times total
  | 'cashCollected'    // collect X Cash in a session
  | 'levelCleared'     // advance through N levels
  | 'tokensLanded'     // land N tokens in the collector
  | 'multiplierHits';  // pass through MultiplierSlots N times

interface DailyTask {
  id:             string;        // stable identifier for this task instance
  type:           DailyTaskType;
  target:         number;        // integer; what "done" means
  progress:       number;        // integer; current count toward target
  rewardDiamonds: number;        // Diamond amount granted on completion (tuned by V04/V06)
  resetsAt:       number;        // UTC epoch ms; when this task expires and is replaced
  completedAt:    number | null; // UTC epoch ms; null if not yet completed
}

interface DailyTaskSet {
  tasks:      DailyTask[];
  setVersion: string;            // identifies the LiveOps config version that produced this set
}

interface DailyTaskProgressEvent {
  taskId:      string;
  type:        DailyTaskType;
  progress:    number;
  target:      number;
  justCompleted: boolean;
}
```

2. **Invariants list**
   - `progress` is monotonically non-decreasing within a task's lifetime.
   - `progress` is clamped to `target` on completion — never exceeds `target`.
   - A completed task (`completedAt !== null`) does not accept further progress increments.
   - `rewardDiamonds` is granted exactly once per task instance, on the tick when `progress >= target`.
   - No task can be re-completed after completion within the same reset window.
   - On reset (current time ≥ `resetsAt`), the entire `DailyTaskSet` is replaced atomically; partial progress on incomplete tasks is discarded.
   - `DailyTask` never stores or derives Cash/Gold balances — it only emits Diamond earn calls.

3. **Operations / methods**
```typescript
interface DailyTaskService {
  // Called by LiveOps/config layer to install a new task set
  loadTaskSet(config: DailyTaskSet): void;

  // Called by mechanic event handlers to advance progress
  recordSwipe(): void;
  recordCashEarned(amount: BigNum): void;  // accumulates toward cashCollected tasks
  recordLevelCleared(): void;
  recordTokenLanded(): void;
  recordMultiplierHit(): void;

  // Read state
  getActiveTasks(): Readonly<DailyTask[]>;
  isExpired(): boolean;  // true if current time >= resetsAt of any task

  // Emits DailyTaskProgressEvent; internally calls Currency.earn on completion
}
```

4. **State-derivable predicates / event schema**
   - `allTasksComplete()` → `tasks.every(t => t.completedAt !== null)`
   - `anyTaskAvailable()` → `tasks.some(t => t.completedAt === null)`
   - `timeUntilReset()` → `Math.max(0, resetsAt - Date.now())`
   - Events: `onDailyTaskProgress(DailyTaskProgressEvent)` — emitted on every progress increment.
   - Events: `onDailyTaskCompleted(taskId, rewardDiamonds)` — emitted when a task transitions to complete.
   - Events: `onDailyTaskSetReset(newSetVersion)` — emitted when a new task set is loaded.

5. **Theming / data hooks**
   - `DailyTask.type` maps to a display label and icon key (e.g. `'swipeCount'` → label "Swipe {target} times", icon key `dailyTask.swipeCount`).
   - `rewardDiamonds` rendered via `NumberFormat.format()` with Diamond icon (Theme key `currency.diamonds`).
   - Progress bar: `progress / target` as a fraction (0–1) for UI fill; no formatting needed.
   - `resetsAt` exposed as raw epoch ms; UI layer formats as countdown timer (Vertical 01).

## Related Elements

- [Currency.md](Currency.md) — `earn('diamonds', ...)` called on task completion; DailyTask is the primary Diamond faucet
- [Swipe.md](Swipe.md) — `onSwipe` event drives `swipeCount` task progress
- [Collection.md](Collection.md) — `onCurrencyEarned` drives `cashCollected` task progress
- [Level.md](Level.md) — `onLevelAdvanced` drives `levelCleared` task progress
- [Boost.md](Boost.md) — the Diamond sink that DailyTask feeds

## Out of Scope

- Task cadence and reset schedule (daily vs weekly vs event-window) → Vertical 06 LiveOps
- Reward Diamond amounts and difficulty tuning → Vertical 04 Economy
- Streak systems, bonus tasks, event-limited tasks → Vertical 06 LiveOps
- Push notification "your dailies reset!" → Vertical 01 / platform layer
- IAP Diamond bundles → Vertical 03 Monetization
- Asset art for task icons → Vertical 09
