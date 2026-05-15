# Swipe Pipe — Engine

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Engine element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Engine**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing, the two-screen model
- [EngineUpgrade.md](EngineUpgrade.md) — the four tracks this screen hosts (Speed = "Speed level N")
- [Merge.md](Merge.md) — the merge tray + "Add Random Numbers" action this screen also hosts
- [MultiplierSlot.md](MultiplierSlot.md) — gears placed onto this screen's mount grid
- [Accumulation.md](Accumulation.md) — how Engine values + placed gears feed Pipe growth
- [ParallelBoards.md](ParallelBoards.md) — why Engine effects are global across all boards
- [Keystone.md](Keystone.md) — Gold-gated structural unlocks surfaced alongside Engine tracks

## What This Element Is

The Engine is the **"Upgrade Multipliers"** screen — the second of the two gameplay screens (the Production / "Upgrade Pipes" screen is the other). It is both a meta-upgrade aggregator and the home of the merge loop. It houses: (a) four global upgrade tracks (baseInputValue, spitSpeed surfaced to the player as "Speed level N", spitAmount, splitCount); (b) the [Merge.md](Merge.md) tray and the "Add Random Numbers" action; (c) the pachinko **mount grid** where merged tiles are placed as [MultiplierSlot](MultiplierSlot.md) gears; (d) Keystone slot unlocks. The Engine does not run physics itself — it is the screen-level contract that reads current track levels from EngineUpgrade, aggregates the placed gears' factor and speed contributions, renders the combined effect, and pushes those computed values into Accumulation for every Pipe on every active board simultaneously. Investing here (tracks + merged gears) is the primary lever for compounding production across the entire parallel-board stack.

## Locked Properties

- Exactly two gameplay screens exist; Engine = the "Upgrade Multipliers" screen (Production / "Upgrade Pipes" is the other).
- Engine owns exactly four upgrade tracks — no more, no fewer — and additionally hosts the Merge tray, the "Add Random Numbers" action, and the gear mount grid.
- The spitSpeed track is presented to the player as "Speed level N"; placed gears add to effective production speed on top of it.
- Engine effects apply globally: every Pipe on every active/parallel board receives the same derived values.
- Engine tracks are upgraded with Cash (incremental levels) or Gold (Keystone structural unlocks).
- Engine tracks delegate their data model to EngineUpgrade; Engine is the screen/aggregator only.
- Engine screen does not own physics, board layout, or per-pipe tier state.

## Open Design Questions

1. **Are Engine effects purely multiplicative on top of per-Pipe tier, or do they provide an additive base with Pipe-tier supplying a multiplier?**
   - Option A: Purely multiplicative — `effectivePipeRate = pipeBaseTier * engineSpitSpeedMultiplier`. Clean, but late-game Engine levels produce astronomical runaway curves.
   - Option B: Additive base + Pipe-tier multiplier — `effectivePipeRate = (engineBaseRate + pipeTierBonus) * 1`. Easier to balance; Engine and Pipe upgrades remain meaningful at all stages.
   - Option C: Separate stacking layers — Engine multiplies a "global base," Pipe tier multiplies a "local base," final value is their product. Most expressive, hardest to communicate to the player.
   - **Recommend Option B.** Additive base from Engine prevents the Engine alone from bypassing Pipe-tier investment. Each layer stays on its own production curve; no vertical collapses to irrelevance. This is the healthiest pattern for long-running incremental games (ref: Egg Inc's ship-multiplier + farm-capacity split).

## Output Sections to Produce

1. TypeScript-style interface for `IEngine` — screen-level aggregator contract.
2. `EngineState` — serializable snapshot of all four track levels plus computed output values.
3. Invariants list: what must always be true when the Engine screen is open and when it is closed.
4. Operations: `getComputedValues()`, `onTrackUpgraded(track, newLevel)`, `applyToBoard(boardId)`, `getAffordability(currency)`.
5. Event schema: `onEngineUpgraded { track, fromLevel, toLevel, newComputedValues }`, `onEngineScreenOpened`, `onEngineScreenClosed`.
6. Theming data hooks: track icon slots, upgrade animation trigger points — defer visual treatment to [Theme.md](Theme.md).

## Related Elements

- [EngineUpgrade.md](EngineUpgrade.md) — owns the data model for each of the four tracks
- [Merge.md](Merge.md) — the merge tray + "Add Random Numbers" action hosted on this screen
- [MultiplierSlot.md](MultiplierSlot.md) — gears placed onto this screen's mount grid
- [Accumulation.md](Accumulation.md) — consumes Engine computed values + placed-gear speed to drive per-Pipe growth
- [ParallelBoards.md](ParallelBoards.md) — Engine pushes global values to all boards here
- [Keystone.md](Keystone.md) — structural unlocks displayed on Engine screen alongside tracks
- [Upgrade.md](Upgrade.md) — generic Cash-cost curve that Engine tracks conform to
- [Currency.md](Currency.md) — Cash and Gold sourced here for Engine spending
- [Split.md](Split.md) — splitCount from Engine feeds this element
- [NumberFormat.md](NumberFormat.md) — all Engine values rendered through this

## Out of Scope

- Per-track data and cost curves → [EngineUpgrade.md](EngineUpgrade.md)
- Screen chrome, tab navigation, button layout → Vertical 01 (UI)
- Economy tuning of track values → Vertical 04
- Monetization of Engine upgrade speed → Vertical 03
- Asset art for Engine screen → Vertical 09
- Level difficulty curve interaction → Vertical 05
