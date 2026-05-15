# Swipe Pipe — PachinkoField

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the PachinkoField element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **PachinkoField**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Physics.md](Physics.md) — PachinkoField provides the static geometry Physics operates on
- [MultiplierSlot.md](MultiplierSlot.md) — mount points are declared on the field
- [Collection.md](Collection.md) — the bottom collector mouth is part of the field boundary
- [Level.md](Level.md) — a Level supplies a concrete field layout to this contract
- [Glossary: Slot](../Docs/SemanticDictionary/Glossary.md) — mount points are Slots in the semantic sense

## What This Element Is

The PachinkoField is the 2D spatial container through which Tokens fall. It defines a coordinate space (origin at top-left, y increasing downward), a rectangular boundary with hard walls on three sides and an open collector mouth at the bottom, a peg lattice (static circle obstacles), lane dividers (optional vertical guides), and a set of MultiplierSlot mount points at declared positions. A Level provides a concrete `FieldLayout` that satisfies the field's schema; the field element does not own the procedural generation algorithm — it only declares the parameter surface that layout data must populate. This separation lets Vertical 05 own level generation while Vertical 02 owns the runtime contract.

## Locked Properties

- Coordinate space: 2D portrait, origin top-left, y-down.
- Field is rectangular; width and height are Level-declared in world units.
- Left, right, and top edges are solid walls; bottom edge is open to the collector.
- Pegs are static immovable circles; positions and radii are read-only at runtime.
- MultiplierSlot mount points are declared positions with an orientation hint; the slot is either vacant or occupied by an installed MultiplierSlot.
- Lane dividers, if present, are vertical line segments — also static.
- All geometry is loaded once at Level start and does not mutate during play.

## Open Design Questions

1. **Peg lattice source** — Option A: fixed lattice (rows of alternating offset circles, offset-grid classic Plinko) — trivially deterministic, easy to tune, but every Level at the same size looks similar. Option B: Level-authored (the Level data file supplies explicit peg positions) — full creative control per Level, authored by Vertical 05; this file just validates the schema. Option C: procedurally seeded at runtime from a seed value in Level data — field is regenerated each session from the seed; generation algorithm lives in Vertical 05.
   **Recommend Option B (Level-authored explicit positions).** This keeps the PachinkoField contract clean: it accepts and validates geometry, it does not generate it. Option C's runtime generation is owned entirely by Vertical 05; declaring the seed as one field in `FieldLayout` (below) is sufficient to support it without muddying this vertical's scope. The field element never generates pegs itself.

## Output Sections to Produce

1. **TypeScript-style interfaces:**
   ```typescript
   interface PegDefinition {
     readonly id: string;
     readonly position: Vec2;     // world-space, immutable
     readonly radius: number;
   }

   interface LaneDivider {
     readonly x: number;          // world-space x position
     readonly yTop: number;
     readonly yBottom: number;
   }

   interface MountPoint {
     readonly mountId: string;
     readonly position: Vec2;
     readonly orientation: 'horizontal' | 'vertical';
     occupiedBy: string | null;   // MultiplierSlot id, or null if vacant
   }

   interface FieldLayout {
     readonly layoutId: string;
     readonly widthPx: number;
     readonly heightPx: number;
     readonly pegs: ReadonlyArray<PegDefinition>;
     readonly laneDividers: ReadonlyArray<LaneDivider>;
     readonly mountPoints: ReadonlyArray<MountPoint>;
     readonly collectorMouthWidthPx: number;  // centered at bottom
     readonly layoutSeed: number | null;      // non-null if V05 generated
   }

   interface PachinkoField {
     layout: FieldLayout;
     installedSlots: Map<string, MultiplierSlotInstance>; // mountId → slot
   }
   ```

2. **Invariants** — all peg positions within `[0, widthPx] × [0, heightPx]`; no two pegs overlap (circles non-intersecting); all mountPoints within field bounds; collectorMouthWidthPx ≤ widthPx.

3. **Operations/methods:**
   - `loadField(layout: FieldLayout): PachinkoField` — validates invariants, initializes slot map
   - `installSlot(field, mountId, slot): void` — places a MultiplierSlot at a mount point
   - `removeSlot(field, mountId): void` — vacates a mount point
   - `queryMountPoint(field, mountId): MountPoint` — read accessor
   - `isInsideField(field, pos): boolean` — boundary check
   - `getPegsNear(field, pos, radius): PegDefinition[]` — spatial query for Physics broadphase

4. **State-derivable predicates / event schema:**
   - `hasMountVacancy(field): boolean` — any mountPoints with occupiedBy === null
   - `slotCount(field): number` — count of occupied mount points
   - Event `onSlotInstalled`: `{ mountId, slotId }`
   - Event `onSlotRemoved`: `{ mountId }`

5. **Theming data hooks** — expose `layout.layoutId` and each `mountPoint.position` so [Theme.md](Theme.md) can place background rivet art and pressure-gauge overlays. Defer all visual decisions there.

## Related Elements

- [Physics.md](Physics.md) — consumes peg list and field bounds each tick
- [MultiplierSlot.md](MultiplierSlot.md) — installs into mount points on this field
- [Collection.md](Collection.md) — collector mouth position is derived from field width
- [Level.md](Level.md) — supplies concrete `FieldLayout` on level start
- [Token.md](Token.md) — falls through this field; checked against boundaries

## Out of Scope

- Procedural peg generation algorithm → Vertical 05
- Difficulty tuning of peg density → Vertical 04 / Vertical 05
- Visual art for pegs, background, walls → [Theme.md](Theme.md) and Vertical 09
- Collector Cash accounting → [Collection.md](Collection.md)
- UI overlays, buy/upgrade buttons on field → Vertical 01
