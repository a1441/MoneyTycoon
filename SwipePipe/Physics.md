# Swipe Pipe — Physics

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Physics element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Physics**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Token.md](Token.md) — the moving body Physics acts on
- [PachinkoField.md](PachinkoField.md) — the spatial context (pegs, boundaries)
- [Capacity.md](Capacity.md) — caps in-play Token count, bounding worst-case collision work

## What This Element Is

Physics is the simulation layer that moves Tokens through the PachinkoField each tick. It applies gravity, resolves Token-vs-peg collisions (pegs are static immovable circles), and resolves Token-vs-Token collisions (elastic-ish, so tokens bounce off each other). The simulation is arcade-grade: a fixed timestep semi-implicit Euler integration with a tunable restitution coefficient. "Deterministic-enough" means same seed → same outcome on a given device; exact cross-device reproducibility is not required provided the payout distribution feels fair and not punishing. Many small Tokens produce a dense, chaotic bounce field; few large Tokens produce cleaner, faster drops — Physics must preserve both feels without special-casing.

## Locked Properties

- Tokens bounce off pegs AND off each other. Token-pass-through-token is explicitly disallowed by locked decision.
- Integration is fixed-timestep (not variable-dt) for determinism.
- Pegs are static kinematic circles; they never move or deform.
- Token radius scales with log(value) (see [Token.md](Token.md)); collision detection must use the per-token actual radius.
- Capacity cap bounds the maximum simultaneous Token count, capping worst-case O(n²) pairwise work.
- Field boundaries are hard walls (left, right, top gutter). Bottom opening leads to collector.

## Open Design Questions

1. **Token-vs-Token collision strategy** — Option A: full pairwise broadphase + narrowphase every tick → correct but O(n²); safe only if Capacity cap is kept low (≤ 30 tokens). Option B: spatial-hash grid broadphase, check only same-cell neighbors → O(n) average; scales to higher Capacity caps; adds ~50 lines of grid bookkeeping. Option C: tokens pass through each other → disallowed by locked decision; not a valid choice.
   **Recommend Option B (spatial-hash).** The locked decision mandates token-on-token collisions; Option A is acceptable at low Capacity but spatial-hash removes the need to tune Capacity conservatively just for physics budget. It also stays consistent as upgrade tracks raise split count over the game's lifetime. Grid cell size = 2 × max possible token radius; update grid every tick before narrowphase.

## Output Sections to Produce

1. **TypeScript-style interfaces:**
   ```typescript
   interface PhysicsConfig {
     gravity: number;            // px/s² downward, e.g. 980
     restitution: number;        // 0–1 bounce factor for peg collisions, e.g. 0.6
     tokenRestitution: number;   // 0–1 for token-token, e.g. 0.5 (slightly inelastic)
     fixedDt: number;            // seconds per physics tick, e.g. 1/60
     maxSubsteps: number;        // max ticks per frame if frame dt > fixedDt
   }

   interface PegCircle {
     readonly position: Vec2;
     readonly radius: number;
   }

   interface PhysicsWorld {
     config: PhysicsConfig;
     pegs: ReadonlyArray<PegCircle>;
     tokens: Token[];            // mutable list; Physics reads/writes position+velocity
   }
   ```

2. **Invariants** — fixedDt > 0; restitution ∈ [0,1]; tokenRestitution ∈ [0,1]; a Token's position is never outside field bounds after a step (clamped + velocity reflected at walls).

3. **Operations/methods:**
   - `stepWorld(world: PhysicsWorld, framedt: number): void` — runs up to maxSubsteps fixed ticks
   - `integrateToken(token: Token, dt: number, gravity: number): void` — semi-implicit Euler
   - `resolvePegCollision(token: Token, peg: PegCircle, restitution: number): void`
   - `resolveTokenCollision(a: Token, b: Token, restitution: number): void`
   - `buildSpatialHash(tokens: Token[], cellSize: number): Map<string, Token[]>`

4. **State-derivable predicates / event schema:**
   - `hasCrossedBottomLine(token, fieldBottomY): boolean`
   - Event `onTokenExitedField`: `{ tokenId, exitPosition }` — triggers [Collection.md](Collection.md) pickup
   - Event `onPegHit`: `{ tokenId, pegId }` — theming hook for peg flash animation

5. **Theming data hooks** — emit `onPegHit` and provide `impactVelocity` magnitude so [Theme.md](Theme.md) can scale hit sparks. Expose `token.velocity.magnitude` each tick for motion-blur intensity. Defer all visual decisions there.

## Related Elements

- [Token.md](Token.md) — the bodies Physics integrates
- [PachinkoField.md](PachinkoField.md) — supplies peg positions and field bounds
- [Capacity.md](Capacity.md) — caps token count, bounding physics work
- [Collection.md](Collection.md) — triggered when a Token exits the field bottom
- [Split.md](Split.md) — spawns Tokens into the physics world

## Out of Scope

- Peg layout geometry → [PachinkoField.md](PachinkoField.md)
- Procedural peg generation algorithm → Vertical 05
- Token value accounting and currency → [Collection.md](Collection.md)
- Visual effects (sparks, trails, screen-shake) → [Theme.md](Theme.md)
- Audio cues on peg hit → Vertical 09
- Difficulty tuning of gravity values → Vertical 04 / Vertical 05
