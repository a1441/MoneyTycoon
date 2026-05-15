# Swipe Pipe — Keystone

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Keystone element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Keystone**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Currency.md](Currency.md) — Gold is the only currency for Keystone; its rarity defines Keystone pacing
- [Engine.md](Engine.md) — many Keystones surface as global Engine unlocks
- [Capacity.md](Capacity.md) — Keystone raises structural Capacity ceilings
- [ParallelBoards.md](ParallelBoards.md) — Keystone may unlock parallel-board multiplier tiers
- [Progression.md](Progression.md) — Keystones are permanent: prestige does not reset them
- [Glossary: Sink](../Docs/SemanticDictionary/Glossary.md) — Keystone is the primary Gold sink

## What This Element Is

Keystone is the Gold-gated rare structural upgrade system, entirely distinct from the Cash-funded incremental Upgrade contract. Where Upgrades raise a continuous level curve on a single target, Keystones are singular, permanent, high-impact global unlocks — bought once, never lost, never reset by prestige. A Keystone changes the game's structure rather than nudging a parameter: adding a global split bonus, unlocking token↔token combo scoring, raising all Capacity ceilings, or granting a new parallel-board multiplier tier. Gold is rare (low-probability drop from Collection); spending it on a Keystone is a long-anticipated decision, not a routine action. Keystone is the long-term goal-setting layer that Gold's rarity enforces.

## Locked Properties

- Gold is the ONLY currency that purchases Keystones. Cash never buys a Keystone.
- Every Keystone is permanent: once purchased it cannot be lost, sold, or reset by prestige.
- Keystones are few in number (~10–20 total in the catalog); they are not an infinite level track.
- Each Keystone is purchased exactly once (no levels within a single Keystone entry).
- Keystones have global scope: they apply across all active boards, all Pipes, all Engine tracks.
- Keystone effects are structural (unlock new mechanic behavior, raise hard ceilings) not incremental (not "+5% rate" but "+1 to global splitCount cap" or "unlock token combo bonus").

## Open Design Questions

1. **Should Keystones be structured as a flat list (any Keystone purchasable if Gold is available), a tech-tree with prerequisites (some Keystones gate others), or tiered ranks (Keystones grouped into 3–4 tiers, must clear a tier before the next unlocks)?**
   - Option A: Flat list — all Keystones visible and purchasable at any time given Gold. Maximum player agency. Risk: high-impact late-game Keystones can be purchased before the player has meaningful context for their effect, diluting the "landmark moment" feel. Also trivializes Gold spending decisions early.
   - Option B: Tech-tree with prerequisites — specific Keystones require owning one or more others first. Rich strategic planning; players chart their Gold path. Risk: prerequisites can feel arbitrary ("why does +split require the combo bonus first?") and create frustrating blockers when the player saved up for a specific Keystone and can't buy it yet.
   - Option C: Tiered ranks — Keystones grouped into 3–4 tiers (e.g. Foundation, Accelerant, Structural, Apex); purchasing any N Keystones in tier K unlocks tier K+1. Soft gating that respects player agency within a tier while ensuring late-game Keystones arrive late. Transparent: player always knows how many more to get to unlock the next tier.
   - **Recommend Option C: tiered ranks.** Gold is rare; the Keystone catalog is the primary long-term goal layer. Tiered structure ensures pacing without creating arbitrary dependency chains. Players can freely choose within their current tier (maximizing agency), while tier gates ensure "Apex" Keystones (e.g. +1 parallel-board multiplier tier) only arrive after the player has meaningful board complexity to benefit from them. The tier count and per-tier quantities are Vertical 04 tuning decisions; this page declares the structural tier contract.

## Output Sections to Produce

1. TypeScript-style `IKeystone` interface: `keystoneId`, `tier: KeystoneTier`, `name`, `description`, `goldCost`, `isPurchased`, `effect: KeystoneEffect`, `prerequisites: KeystoneTier` (must own N in prior tier).
2. `KeystoneTier` enum: `FOUNDATION`, `ACCELERANT`, `STRUCTURAL`, `APEX`.
3. `KeystoneEffect` discriminated union: `GlobalSplitBonus`, `TokenComboUnlock`, `CapacityCeilingRaise`, `ParallelBoardMultiplierTier`, `OfflineEarningMultiplier`, `PrestigeMultiplierBonus`.
4. `KeystoneCatalog` — the complete list type; total entries declared but values are Vertical 04 tuning.
5. Invariants: Gold balance decremented before `isPurchased` flips to true; `isPurchased` is permanent (write-once); Keystone effects are applied globally and immediately on purchase.
6. Operations: `canPurchase(keystoneId, goldBalance, ownedKeystones): boolean`, `applyKeystone(keystoneId)`, `getTierProgress(tier): { owned, required }`, `isNextTierUnlocked(tier): boolean`.
7. Event schema: `onKeystonePurchased { keystoneId, tier, goldSpent, effect }`, `onTierUnlocked { tier }`.
8. Theming data hooks: per-Keystone icon slot, purchase celebration trigger — defer visuals to [Theme.md](Theme.md).

## Related Elements

- [Currency.md](Currency.md) — Gold balance decremented; Keystone is the only Gold sink
- [Engine.md](Engine.md) — Keystone structural unlocks surface as Engine-level changes
- [EngineUpgrade.md](EngineUpgrade.md) — Keystone may raise the hard cap on splitCount
- [Capacity.md](Capacity.md) — Keystone raises structural Capacity ceilings (CapacityCeilingRaise effect)
- [ParallelBoards.md](ParallelBoards.md) — ParallelBoardMultiplierTier effect applies here
- [Progression.md](Progression.md) — prestige does not reset Keystones; PrestigeMultiplierBonus is a Keystone effect
- [Upgrade.md](Upgrade.md) — Upgrade is the Cash-funded sibling; Keystone is NOT IUpgradeable
- [Collection.md](Collection.md) — Gold drops here at low probability; determines Keystone pacing

## Out of Scope

- Economy tuning of Gold costs, tier thresholds, effect magnitudes → Vertical 04
- Monetization of Gold bundles or Keystone fast-track offers → Vertical 03
- UI layout of Keystone screen / tech-tree visualization → Vertical 01
- Asset art for Keystone icons and animations → Vertical 09
- LiveOps temporary Keystone discounts or seasonal unlocks → Vertical 06
