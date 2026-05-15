# Swipe Pipe — Merge

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Merge element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Merge**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing, the two-screen model
- [MultiplierSlot.md](MultiplierSlot.md) — what a placed merged tile becomes
- [PachinkoField.md](PachinkoField.md) — the mount grid a merged tile is placed onto
- [Engine.md](Engine.md) — the "Upgrade Multipliers" screen that hosts the merge tray
- [Accumulation.md](Accumulation.md) — placed gears also feed production speed
- [Currency.md](Currency.md) — Cash / Gold / RV fund "Add Random Numbers"
- [Glossary: Slot](../Docs/SemanticDictionary/Glossary.md) — merge-tray cells and mount points are Slots

## What This Element Is

Merge is the progression loop that lives on the **"Upgrade Multipliers"** screen (the Engine screen — see [Engine.md](Engine.md)). An **"Add Random Numbers"** action is a faucet that drops a random **multiplier tile** of a low tier into a bounded **merge tray**. Two tiles of the **same tier** combine into one tile of the **next tier** (the digi-merge / "Eleven" / 2048 family). A tile, at any tier, can be **placed onto a vacant MountPoint** on the [PachinkoField](PachinkoField.md), where it becomes an installed [MultiplierSlot](MultiplierSlot.md) rendered as a **gear**. The tile's tier maps to the slot's factor (the wireframe's `x1.1 … x1.3 … x2 … x20` discs are placed tiles). Merge is the primary growth path for multipliers; the raw Cash purchase in [MultiplierSlot.md](MultiplierSlot.md) is the floor, Merge is how factors climb. A placed gear both multiplies Tokens on the Production screen **and** contributes to global production speed (see the open question and [Accumulation.md](Accumulation.md)).

## Locked Properties

- "Add Random Numbers" is the only faucet for new merge tiles; it costs Cash (the `2.7k` box) with alternative Gold / Rewarded-Video pulls (the `+2 / 100 gold / RV` box). It never auto-generates for free.
- Merge rule: two tiles of identical tier → one tile of `tier + 1`. Tiles of different tiers never merge.
- The tier→factor mapping is a fixed monotone ladder; tier 0's factor is the floor (`x1.1`), the top defined tier is the ceiling (`x20`+).
- A tile becomes a [MultiplierSlot](MultiplierSlot.md) only when placed on a **vacant** MountPoint; placement consumes the tile.
- The merge tray has a finite cell count — a [Capacity](Capacity.md)-style limit that is upgradeable. A full tray blocks further "Add Random Numbers" until a merge or placement frees a cell.
- Merge state persists across sessions and across Level advances (it belongs to the global Engine screen, not a single board).

## Open Design Questions

1. **Merge ratio and tier ladder.** Option A: 2-into-1 doubling, Eleven/2048-style, with an explicit `tier → factor` table (e.g. t0=x1.1, t1=x1.2, t2=x1.3, t3=x1.5, t4=x2, … t_n=x20). Option B: 3-into-1 (slower, more grind, more tray pressure). Option C: additive Eleven-style where merging adds +1 to a number rather than a tier index.
   **Recommend Option A (2-into-1 with an explicit tier→factor ladder).** It is the pattern players already recognise from the stated references (digi-merge / Eleven), keeps tray math legible, and lets the factor curve be authored independently of the merge depth so Vertical 04 can tune `x1.1→x20` pacing without changing the merge rule.

2. **Distribution of generated tiles.** Option A: always tier 0. Option B: weighted toward low tiers with a small chance of a higher tier (progression-scaled). Option C: uniform across all unlocked tiers.
   **Recommend Option B (weighted-low, rare high, progression-scaled).** A pure tier-0 faucet makes late merges punishing; uniform trivialises early merging. Weighted-low preserves the merge fantasy while occasional high pulls create the dopamine spikes idle players return for. Exact weights are Vertical 04 tuning.

3. **Does a placed gear boost production speed in addition to multiplying Tokens, or only multiply?** Option A: a placed gear ONLY multiplies Token value on the field. Option B: a placed gear multiplies Token value AND its tier adds to a global production-speed term feeding [Accumulation](Accumulation.md). Option C: gears ONLY drive speed; Token multiplication is a separate unbought field property.
   **Recommend Option B.** This matches the stated design intent ("it creates the gears which increase the speed of production") and gives placement a dual payoff — spatial value-multiplication on the Production screen plus a global speed contribution — making merge investment compound across [ParallelBoards](ParallelBoards.md). The speed term's magnitude per tier is Vertical 04 tuning; the dual-effect structure is locked here.

## Output Sections to Produce

1. **TypeScript-style interfaces:**
   ```typescript
   interface MergeTile {
     readonly id: string;
     tier: number;            // 0 = base; merge raises by 1
   }

   interface MergeTray {
     readonly cells: (MergeTile | null)[];   // length = capacity
     capacity: number;                        // upgradeable (Capacity-style)
   }

   interface RandomNumberSource {
     readonly cashCost: number;       // the 2.7k pull
     readonly goldCost: number;       // the 100 gold pull
     readonly rvAvailable: boolean;   // Rewarded-Video pull (V03 hook)
     readonly tierWeights: number[];  // distribution (Q2) — V04 tunes values
   }

   // Derived: factor(tier) via a monotone ladder; speedBonus(tier) for the gear effect
   // factor(tier) = TIER_FACTOR_LADDER[tier]   // x1.1 … x20
   // speedBonus(tier) = tier * SPEED_PER_TIER   // feeds Accumulation (Q3, Option B)
   ```

2. **Invariants** — `0 ≤ filledCells ≤ capacity`; tile tiers are non-negative integers; merge only on equal tier; `factor` and `speedBonus` are monotone non-decreasing in tier; a placed tile is removed from the tray atomically with MountPoint occupation.

3. **Operations/methods:**
   - `addRandomNumber(tray, source, wallet): MergeTray | Error` — charges Cash/Gold/RV, rolls a tier via `tierWeights`, inserts into a free cell; errors if tray full or unaffordable
   - `merge(tray, cellA, cellB): MergeTray | Error` — same-tier only; produces one `tier+1` tile, frees one cell
   - `placeOnMount(tray, cell, mountId): MultiplierSlotInstance` — converts the tile to a [MultiplierSlot](MultiplierSlot.md) at `factor(tier)`, registers its `speedBonus(tier)`
   - `tierToFactor(tier): number`, `tierToSpeedBonus(tier): number` — pure derived accessors
   - `trayCapacityUpgradeCost(tray): number` — uses `upgrade_cost_scale`

4. **State-derivable predicates / event schema:**
   - `isTrayFull(tray): boolean`; `canMerge(tray): boolean`; `canPlace(tray, mountId): boolean`
   - Event `onTileGenerated { tier, sourceCurrency }`
   - Event `onTilesMerged { fromTier, toTier }`
   - Event `onTilePlaced { tier, mountId, factor, speedBonus }` — consumed by [MultiplierSlot](MultiplierSlot.md) and [Accumulation](Accumulation.md)

5. **Theming data hooks** — expose `tile.tier`, tray fill state, and the three events so [Theme.md](Theme.md) can render numbered tiles, the merge "pop", and the gear that appears on placement. Defer all visuals there.

## Related Elements

- [MultiplierSlot.md](MultiplierSlot.md) — a placed tile becomes one (the gear); its factor = `tierToFactor`
- [PachinkoField.md](PachinkoField.md) — supplies the vacant MountPoints tiles are placed onto
- [Engine.md](Engine.md) — the "Upgrade Multipliers" screen that hosts the merge tray and the "Add Random Numbers" action
- [Accumulation.md](Accumulation.md) — receives each placed gear's `speedBonus` (Q3, Option B)
- [Currency.md](Currency.md) — Cash / Gold / Rewarded-Video fund "Add Random Numbers"
- [Capacity.md](Capacity.md) — the merge tray cell count is a Capacity-style upgradeable limit
- [Token.md](Token.md) — the value the resulting MultiplierSlot mutates on the field

## Out of Scope

- Economy tuning of generation cost, tier weights, and the factor/speed ladders → Vertical 04
- Merge-tray UI layout, drag-to-merge gesture chrome → Vertical 01
- Rewarded-Video ad integration for the RV pull → Vertical 03
- Gear / tile art and merge particle effects → [Theme.md](Theme.md) and Vertical 09
- Procedural MountPoint placement on the field → Vertical 05
