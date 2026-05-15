# Swipe Pipe — EngineUpgrade

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the EngineUpgrade element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **EngineUpgrade**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Engine.md](Engine.md) — the screen that hosts these four tracks
- [Merge.md](Merge.md) — placed gears add a tier-scaled term on top of the spitSpeed track
- [Accumulation.md](Accumulation.md) — consumes spitSpeed and spitAmount outputs
- [Split.md](Split.md) — consumes splitCount output
- [Upgrade.md](Upgrade.md) — the generic upgradeable contract these tracks conform to
- [Glossary: Curve](../Docs/SemanticDictionary/Glossary.md) — escalating cost/effect progression

## What This Element Is

EngineUpgrade defines the four global upgrade tracks that live on the Engine ("Upgrade Multipliers") screen. Each track is a leveled progression: a current level, a Cash cost that grows geometrically each level (using `upgrade_cost_scale`), and an effect function that maps level → a scalar fed into Accumulation or Split. The four tracks are: `baseInputValue` (the starting magnitude fed into each Pipe), `spitSpeed` (how often a Pipe ticks — maps to `base_earn_rate` / `passive_rate` family; **surfaced to the player as "Speed level N"**, the `2.7k / Speed level 1` box in the wireframe), `spitAmount` (the per-tick delta magnitude), and `splitCount` (how many Tokens one swipe ejects). Placed [Merge.md](Merge.md) gears add a further tier-scaled term on top of the `spitSpeed` track's output — the track is the bought floor, gears are the merged growth. All four are expressed as `ParamDefinition`-compatible entries. Tuning the actual numeric values is Vertical 04's job; this page declares the structural lever shape only.

## Locked Properties

- Exactly four tracks: `baseInputValue`, `spitSpeed`, `spitAmount`, `splitCount`.
- Each track has an integer level starting at 1; level 0 is "not yet unlocked" (Keystone may gate initial access to splitCount or baseInputValue extensions).
- Cost per level follows a geometric curve: `costAt(level) = baseCost * upgrade_cost_scale ^ (level - 1)`.
- Effects are monotonically non-decreasing with level (upgrades never make things worse).
- `splitCount` is an integer track only; fractional splits are not defined.
- All tracks use Cash for incremental levels; Keystone (Gold) handles structural ceiling raises.

## Open Design Questions

1. **Should `splitCount` have a hard integer cap, or be uncapped and rely solely on the max-Tokens Capacity limit as the effective ceiling?**
   - Option A: Hard integer cap on splitCount (e.g., max 8) — explicit design limit; player clearly sees the ceiling; Capacity limit rarely fires as a blocker.
   - Option B: Uncapped splitCount; Capacity's max-Tokens-in-play is the only ceiling — simpler data model; but at high splitCount, a single swipe can attempt to spawn 50 Tokens, slamming into Capacity and producing a confusing partial-eject experience.
   - Option C: Soft cap via diminishing effect — splitCount level keeps rising but each additional Token carries proportionally less value (enforced in Split); still needs a physics/Capacity guard at extremes.
   - **Recommend Option A: hard integer cap, coordinated with Capacity.** The many-small-vs-few-big trade-off only stays meaningful if the player can reason about it. An uncapped splitCount collapses the trade-off at high levels (always split maximum). A hard cap keeps both sides of the axis live throughout the game. The cap value itself (recommend 8–16) is a Vertical 04 tuning decision, but the structural hard-cap belongs here.

## Output Sections to Produce

1. TypeScript-style `ParamDefinition` entries for all four tracks — name, type, min, max, default, description.
2. `IEngineUpgradeTrack` interface: `trackId`, `level`, `costAt(level): number`, `effectAt(level): number`, `description`.
3. `EngineUpgradeState` — serializable snapshot of all four track levels.
4. Invariants: level is always ≥ 1; costAt always > 0; effectAt is monotone; splitCount is always an integer.
5. Operations: `upgradeTrack(trackId)`, `canAfford(trackId, cashBalance)`, `getNextCost(trackId)`, `getComputedEffect(trackId)`.
6. Event schema: `onTrackLevelUp { trackId, fromLevel, toLevel, newEffect, cashSpent }`.
7. Theming data hooks: per-track icon identifier, level-up particle trigger — defer visuals to [Theme.md](Theme.md).

## Related Elements

- [Engine.md](Engine.md) — screen that aggregates and displays these tracks
- [Accumulation.md](Accumulation.md) — receives spitSpeed (base_earn_rate) and spitAmount outputs
- [Split.md](Split.md) — receives splitCount as its N parameter
- [Upgrade.md](Upgrade.md) — generic upgradeable contract; EngineUpgrade tracks conform to it
- [Capacity.md](Capacity.md) — splitCount hard cap must be set ≤ Capacity's max-Tokens-in-play limit
- [Keystone.md](Keystone.md) — Gold upgrades may raise the hard cap ceiling on splitCount
- [NumberFormat.md](NumberFormat.md) — all cost and effect values rendered through this

## Out of Scope

- Economy tuning of baseCost, upgrade_cost_scale values, and effectAt formulas → Vertical 04
- Engine screen layout and UI chrome → Vertical 01
- Monetization of track upgrade bundles → Vertical 03
- Asset icons for each track → Vertical 09
