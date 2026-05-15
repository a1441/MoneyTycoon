# Swipe Pipe — PipeSlot

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the PipeSlot element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **PipeSlot**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Pipe.md](Pipe.md) — a PipeSlot's only occupant; slot state is derived from whether a Pipe is present
- [Level.md](Level.md) — declares the total slot count and layout geometry for each board
- [Upgrade.md](Upgrade.md) — Cash-gated purchase action that transitions a slot from locked to filled
- [Glossary: Slot](../Docs/SemanticDictionary/Glossary.md) — an interface boundary where a module plugs in

## What This Element Is

A PipeSlot is a purchasable mounting position in the horizontal row that sits at the top of a Level's board. The Level declares how many PipeSlots its layout contains; the player buys them one at a time with Cash on an escalating cost curve. An empty (unlocked-but-bought) slot renders as a vacant mount and contributes nothing until a Pipe is placed. A filled slot holds exactly one Pipe and exposes that Pipe's accumulated value and fill-fraction to the HUD. Slots themselves do not accumulate or transform values — they are pure mounting infrastructure.

## Locked Properties

- Each PipeSlot is in exactly one of three states: `locked`, `empty`, or `filled`.
- A locked slot cannot be interacted with; it must be purchased (Cash) to become `empty`.
- A filled slot holds exactly one Pipe — no stacking, no sharing.
- Slot purchase cost scales by `upgrade_cost_scale` (range 1.1–3.0) from the base cost declared by the Level.
- The total slot count for a board is set by the Level and cannot be exceeded at runtime.
- Advancing to a new Level does not unlock or reset slots on prior boards; those boards retain their state.

## Open Design Questions

1. **Do PipeSlots carry a slot-level bonus (e.g., +N% to the hosted Pipe's capacity or accumulation rate), or are they pure containers with no intrinsic bonus?**
   — Option A: Pure containers. All power comes from Pipe tier and Engine tracks; the slot is just a mount.
   — Option B: Slot-level bonus. Each slot can be upgraded independently, adding a local multiplier on top of the hosted Pipe's output.
   — Option C: Slot-position bonus. Slots at certain positions (e.g., center) have a fixed structural multiplier baked into the Level layout.

   **Recommendation: Option A — pure containers.** Slot-level bonuses (Option B) create a secondary upgrade axis that competes with Pipe tier upgrades for player attention and Cash budget without adding meaningful decision depth. Since the Pipe already has a tier upgrade path and the Engine provides global levers, adding per-slot upgrades bloats the purchase surface. Option C introduces layout-dependent asymmetry that complicates Level authoring. Pure containers keep the production curve clean: Cash goes to unlocking more slots (breadth) or upgrading Pipe tiers (depth), two orthogonal choices that are easy to balance.

## Output Sections to Produce

1. **TypeScript-style interface:**

```typescript
type PipeSlotState = 'locked' | 'empty' | 'filled';

interface IPipeSlot {
  id: string;                    // unique within its Level board
  levelId: string;               // owning Level
  positionIndex: number;         // 0-based left-to-right order in the row
  state: PipeSlotState;
  purchaseCost: bigint;          // Cash cost to unlock; 0 if already unlocked
  pipe: IPipe | null;            // non-null only when state === 'filled'
}
```

2. **Invariants:**
   - `state === 'locked'` ⟹ `pipe === null`
   - `state === 'empty'` ⟹ `pipe === null`
   - `state === 'filled'` ⟹ `pipe !== null`
   - `purchaseCost` for slot at index `i` = `baseCost × upgrade_cost_scale^i`
   - `positionIndex` values within a Level are contiguous from 0 and never change after Level init.

3. **Operations:**
   - `purchase(slot: IPipeSlot, cashBalance: bigint): Result<IPipeSlot>` — transitions `locked → empty`; deducts cost; errors if insufficient Cash or already unlocked.
   - `mountPipe(slot: IPipeSlot, pipe: IPipe): Result<IPipeSlot>` — transitions `empty → filled`; errors if slot not `empty`.
   - `dismountPipe(slot: IPipeSlot): Result<IPipeSlot>` — transitions `filled → empty`; returns evicted Pipe reference.

4. **State-derivable predicates / events:**
   - `isPurchasable(slot, cashBalance)` — `state === 'locked' && cashBalance >= purchaseCost`
   - `isActive(slot)` — `state === 'filled'`
   - Event `onSlotPurchased(slotId, levelId)` — fires when `locked → empty`
   - Event `onPipeMounted(slotId, pipeId)` — fires when `empty → filled`

5. **Theming data hooks:** expose `positionIndex` and `state` for the Theme layer to render the correct visual mount (empty bracket vs. filled brass valve housing). Defer all visual detail to [Theme.md](Theme.md).

## Related Elements

- [Pipe.md](Pipe.md) — the entity that occupies a filled PipeSlot
- [Level.md](Level.md) — declares slot count and base purchase cost for the board
- [Upgrade.md](Upgrade.md) — the Cash transaction that purchases a slot
- [ParallelBoards.md](ParallelBoards.md) — retains filled slots and their Pipes after Level completion

## Out of Scope

- Visual rendering of the slot row (Vertical 01)
- Economy tuning of `baseCost` values or `upgrade_cost_scale` constants (Vertical 04)
- IAP or premium unlock of slots (Vertical 03)
- Procedural slot layout within a Level (Vertical 05)
- Asset production for slot visuals (Vertical 09)
