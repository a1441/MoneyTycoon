# Swipe Pipe — Upgrade

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Upgrade element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Upgrade**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Currency.md](Currency.md) — Cash is the only currency for incremental upgrades here
- [Pipe.md](Pipe.md) — Pipe tier upgrades conform to this contract
- [MultiplierSlot.md](MultiplierSlot.md) — field-mounted multiplier upgrades conform here
- [EngineUpgrade.md](EngineUpgrade.md) — Engine track upgrades conform here
- [NumberFormat.md](NumberFormat.md) — all upgrade costs and effects are rendered through this
- [Glossary: Sink](../Docs/SemanticDictionary/Glossary.md) — upgrades are the primary Cash sink
- [Glossary: Curve](../Docs/SemanticDictionary/Glossary.md) — cost escalation follows a geometric curve
- [Glossary: Basic Currency](../Docs/SemanticDictionary/Glossary.md) — Cash is the Basic Currency spent here

## What This Element Is

Upgrade is the universal Cash-funded upgrade contract. It defines the shared interface that all incrementally upgradeable targets in Swipe Pipe must implement: Pipe tiers, PipeSlot purchases, MultiplierSlot levels, and EngineUpgrade tracks all conform to `IUpgradeable`. The contract specifies that every upgradeable target has an integer level, a cost function `costAt(level)` using a geometric curve (`upgrade_cost_scale`), and an effect function `effectAt(level)` that maps level to the target's output scalar. Cash is the only currency consumed by Upgrade; Gold is exclusively for Keystone structural unlocks and does not touch this contract. Upgrade does not own the targets it operates on — it defines the interface and the cost-curve shape.

## Locked Properties

- Cash is the only currency for all IUpgradeable conformers. Gold never flows through Upgrade.
- Cost curve is always geometric: `costAt(level) = baseCost * upgrade_cost_scale ^ (level - 1)`.
- `upgrade_cost_scale` is in the range 1.1–3.0 (reusable idle param); exact value is a Vertical 04 tuning decision per target type.
- All conformers start at level 1; level 0 means "not yet purchased/unlocked" (a valid pre-purchase state for PipeSlots and MultiplierSlots).
- Effects are monotonically non-decreasing: `effectAt(n+1) >= effectAt(n)` always.
- The generic contract does not specify effect semantics — that belongs to each conforming target's page.

## Open Design Questions

1. **Should upgrade granularity be linear levels (buy one level at a time), milestone tiers (large jumps with visual/structural changes at tier boundaries), or a hybrid (linear levels within a tier, milestone unlocks between tiers)?**
   - Option A: Linear levels only — every upgrade is identical in structure; no visual tier boundary; infinite runway. Simplest to implement. Risk: after ~30 levels, the upgrade screen feels like arbitrary number incrementing with no sense of achievement beats.
   - Option B: Milestone tiers only — upgrades cost more but jump several levels at once; visual/audio change at each tier. Feels rewarding. Risk: misses the "many small steps" satisfaction loop central to the idle genre; too few upgrade moments per session.
   - Option C: Hybrid — levels 1–N within a tier are cheap incremental steps; every K levels a "tier milestone" fires with a visual/structural mark (e.g. Pipe glows brighter, Engine track icon upgrades). Tiers are cosmetic + semantic, not structural barriers; the level curve is continuous underneath.
   - **Recommend Option C: hybrid.** The idle genre derives session satisfaction from the frequency of small upgrades AND the occasional large milestone. Linear-only cheapens milestones; milestone-only starves the session loop. Hybrid provides both. Tier boundaries are data on the IUpgradeable (a `milestoneAt(level): boolean` predicate) — purely cosmetic events that fire without blocking the upgrade contract. Vertical 04 sets the K value; this contract just exposes the hook.

## Output Sections to Produce

1. TypeScript-style `IUpgradeable` interface: `level`, `costAt(level): number`, `effectAt(level): number`, `milestoneAt(level): boolean`, `targetId: string`, `targetType: UpgradeTargetType`.
2. `UpgradeTargetType` enum: `PIPE_TIER`, `PIPE_SLOT`, `MULTIPLIER_SLOT`, `ENGINE_TRACK`, `CAPACITY_LIMIT`.
3. `UpgradeRecord` — serializable snapshot: `targetId`, `targetType`, `level`, `totalCashSpent`.
4. Invariants: level ≥ 0; costAt always > 0 for level ≥ 1; effectAt is monotone; Cash balance decremented by costAt before level increments.
5. Operations: `canUpgrade(target, cashBalance): boolean`, `applyUpgrade(target): UpgradeResult`, `previewNext(target): { cost, effect, isMilestone }`.
6. Event schema: `onUpgradeApplied { targetId, targetType, fromLevel, toLevel, cashSpent, isMilestone }`.
7. Theming data hooks: `isMilestone` flag triggers cosmetic event slot — defer visual treatment to [Theme.md](Theme.md).

## Related Elements

- [Currency.md](Currency.md) — Cash balance is decremented here; Upgrade is the primary Cash sink
- [Pipe.md](Pipe.md) — Pipe tier conforms to IUpgradeable
- [MultiplierSlot.md](MultiplierSlot.md) — field multiplier level conforms to IUpgradeable
- [EngineUpgrade.md](EngineUpgrade.md) — each Engine track conforms to IUpgradeable
- [Capacity.md](Capacity.md) — Capacity limit levels conform to IUpgradeable
- [Keystone.md](Keystone.md) — Gold-gated structural unlocks; NOT IUpgradeable; separate contract
- [NumberFormat.md](NumberFormat.md) — all cost and effect values rendered through this
- [Progression.md](Progression.md) — prestige resets levels; Upgrade contract must support reset pathway

## Out of Scope

- Economy tuning of baseCost, upgrade_cost_scale, effectAt formulas per target → Vertical 04
- UI layout of upgrade panels, buttons, affordability highlights → Vertical 01
- Monetization of upgrade bundles, skip-cost offers → Vertical 03
- Visual and audio milestone effects → Vertical 09
- Keystone (Gold) structural upgrades → [Keystone.md](Keystone.md)
