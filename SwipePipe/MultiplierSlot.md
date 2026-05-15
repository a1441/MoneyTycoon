# Swipe Pipe — MultiplierSlot

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the MultiplierSlot element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **MultiplierSlot**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [PachinkoField.md](PachinkoField.md) — mount points where slots are installed
- [Merge.md](Merge.md) — the primary source: a placed merged tile becomes this slot (the gear)
- [Token.md](Token.md) — the body whose value a slot mutates
- [Upgrade.md](Upgrade.md) — upgrade cost scaling drives slot tier progression
- [Accumulation.md](Accumulation.md) — a placed gear also contributes to global production speed
- [Collection.md](Collection.md) — final Token value after all multiplications ends here
- [Glossary: Slot](../Docs/SemanticDictionary/Glossary.md) — this element is a Slot in the semantic sense

## What This Element Is

A MultiplierSlot is an upgradeable node installed at a MountPoint on the PachinkoField, rendered as a **gear**. It enters play one of two ways: a **placed merged tile** from [Merge.md](Merge.md) (the primary, growth path — its factor comes from the tile's tier on the `x1.1 … x20` ladder), or a baseline **Cash purchase** at the floor tier (the affordability backstop). When a Token's trajectory passes through or over the slot's trigger zone, the slot multiplies the Token's carried value by the slot's current factor. A placed slot additionally contributes a tier-scaled term to **global production speed** (see [Accumulation.md](Accumulation.md) — this is the "gears increase the speed of production" intent). The slot is always active once installed — no cooldown, no ammo. Cash tier upgrades are priced on the `upgrade_cost_scale` curve (1.1–3×); each tier increment raises the factor. The slot does not track which tokens have passed through it in a single fall; stacking behavior across multiple slots in one fall is the subject of the open question below.

## Locked Properties

- A slot is installed either by placing a merged tile ([Merge.md](Merge.md), factor = tile tier on the `x1.1…x20` ladder) or by a baseline Cash purchase; tiers are then raised in-place with Cash.
- Slot position is fixed to its MountPoint; it does not move after installation.
- Factor is a pure multiplier applied to `token.value` on contact: `token.value *= slot.factor`.
- A placed slot also exposes `speedBonus(tier)` consumed globally by [Accumulation.md](Accumulation.md); the dual effect (Token multiply + production speed) is locked.
- Upgrade cost follows the reusable idle curve: `cost(tier) = baseCost * upgrade_cost_scale ^ tier`.
- A slot at tier 0 is the base purchase; tier increments are subsequent upgrades.
- One MountPoint holds at most one slot instance at a time.

## Open Design Questions

1. **Multi-slot stacking rule** — A Token may pass through several MultiplierSlots in a single fall. Option A: fully multiplicative (each slot multiplies the already-multiplied value) → exponential compounding; a Token threading three high-tier slots can yield enormous values; exciting but potentially economy-breaking. Option B: additive factors (collect all factors hit, apply sum once at exit) → `token.value *= (f1 + f2 + f3 - 2)` normalized so one slot = same result; flatter curve. Option C: once-only (a Token applies only the highest factor it encounters, ignoring subsequent slots) → rewards smart slot placement but removes stacking incentive entirely.
   **Recommend Option A (fully multiplicative).** Swipe Pipe is an idle escalation game; large numbers are a feature, not a bug. The production curve (upgrade_cost_scale) is the check on runaway values, not an artificial stacking cap. Full multiplicative chaining also creates meaningful spatial decisions — players want Tokens to hit as many slots as possible, which feeds field layout interest and MultiplierSlot placement strategy. Economy tuning of baseCost and scale to prevent curve breakage is Vertical 04's job.

## Output Sections to Produce

1. **TypeScript-style interfaces:**
   ```typescript
   interface MultiplierSlotDefinition {
     readonly baseCost: number;          // Cash cost of tier-0 purchase
     readonly upgradeCostScale: number;  // 1.1–3; cost multiplier per tier
     readonly baseFactory: number;       // factor at tier 0, e.g. 1.5
     readonly factorPerTier: number;     // additive increment per tier, e.g. 0.25
   }

   interface MultiplierSlotInstance {
     readonly id: string;
     readonly mountId: string;           // which MountPoint this occupies
     tier: number;                       // 0 = base purchase
     readonly position: Vec2;            // copied from MountPoint, immutable
     triggerRadius: number;             // derived from tier; grows slightly with upgrades
   }

   // Derived read:
   // factor(slot) = slot.def.baseFactory + slot.tier * slot.def.factorPerTier
   // upgradeCost(slot) = slot.def.baseCost * (slot.def.upgradeCostScale ** (slot.tier + 1))
   ```

2. **Invariants** — tier ≥ 0; factor > 1 at all tiers (baseFactory > 1); upgradeCostScale ∈ [1.1, 3]; triggerRadius > 0; position matches MountPoint position and does not change post-install.

3. **Operations/methods:**
   - `buySlot(mountId, def, cashBalance): MultiplierSlotInstance | Error` — validates Cash, installs at mount
   - `upgradeSlot(slot, cashBalance): void | Error` — increments tier, deducts cash
   - `applyToToken(slot, token): void` — `token.value *= factor(slot)`; emits event
   - `getFactor(slot): number` — pure derived accessor
   - `getUpgradeCost(slot): number` — pure derived accessor

4. **State-derivable predicates / event schema:**
   - `isAffordable(slot, cashBalance): boolean` — `cashBalance >= getUpgradeCost(slot)`
   - `isInstalled(mountPoint): boolean` — `mountPoint.occupiedBy !== null`
   - Event `onTokenMultiplied`: `{ slotId, tokenId, factorApplied, valueAfter }`
   - Event `onSlotUpgraded`: `{ slotId, newTier, newFactor }`

5. **Theming data hooks** — expose `tier`, `factor`, and the `onTokenMultiplied` event so [Theme.md](Theme.md) can animate gauge needles, emit number pop-ups, and scale glow with factor magnitude. Defer all visual decisions there.

## Related Elements

- [Merge.md](Merge.md) — placed merged tiles become these slots (the gears); supplies factor + speedBonus
- [PachinkoField.md](PachinkoField.md) — owns the MountPoints slots install into
- [Accumulation.md](Accumulation.md) — receives each placed slot's tier-scaled production-speed term
- [Token.md](Token.md) — the value carrier mutated on pass-through
- [Upgrade.md](Upgrade.md) — slot tier upgrades follow the same cost-scale pattern
- [Collection.md](Collection.md) — receives Token after all multiplications complete
- [Currency.md](Currency.md) — Cash is consumed on buy and upgrade

## Out of Scope

- Economy tuning of baseCost, factorPerTier numerical values → Vertical 04
- Procedural placement of mount points on the field → Vertical 05
- Visual gauge art, animation keyframes → [Theme.md](Theme.md) and Vertical 09
- UI buy/upgrade button layout → Vertical 01
- Monetization (skip-to-tier IAP) → Vertical 03
