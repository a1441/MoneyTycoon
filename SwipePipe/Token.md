# Swipe Pipe — Token

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Token element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Token**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Swipe.md](Swipe.md) — Token is born from a swipe event
- [Split.md](Split.md) — Swipe value is divided into N Tokens before spawn
- [Physics.md](Physics.md) — Token carries velocity and responds to physics
- [MultiplierSlot.md](MultiplierSlot.md) — Token value is mutated on pass-through
- [Collection.md](Collection.md) — Token lifecycle ends on collection or timeout
- [Glossary: Slot](../Docs/SemanticDictionary/Glossary.md) — Slot is a relevant concept

## What This Element Is

A Token is the atomic unit of value in flight. Born at a Pipe's ejection point after a Swipe triggers a Split, it carries a numeric value, a 2D position, a velocity vector, and a physical radius that grows with the log of its value. It falls through the PachinkoField under gravity, bounces off pegs and other Tokens, optionally passes through one or more MultiplierSlots (raising its value), and finally lands in the collector. A Token's lifetime ends by collection or by a timeout despawn if it gets stuck. The Token holds no persistent identity beyond a single fall; it is a short-lived value courier.

## Locked Properties

- Spawned by Split; initial value = (ejected Pipe value) / splitCount.
- Carries a mutable `value` field; value is multiplied in-place on MultiplierSlot pass-through.
- Physical radius scales with magnitude so large Tokens are visually distinct.
- Despawns exactly once: on landing in the collector OR on lifetime timeout.
- No two Tokens share an id within a single Level session.
- Token count in play is bounded by the Capacity cap (see [Capacity.md](Capacity.md)).

## Open Design Questions

1. **Radius scaling law** — Option A: linear (`r = base + k * value`) → huge Tokens quickly dominate the field. Option B: logarithmic (`r = base + k * log(value)`) → radius grows fast early then plateaus; dense fields stay navigable regardless of idle magnitude. Option C: capped linear (`r = min(base + k * value, rMax)`) → capped guarantees a max size but has a hard discontinuity.
   **Recommend Option B (logarithmic).** Swipe Pipe values escalate to bajillions; linear would make late-game Tokens physically absurd and clog the field. Log scaling keeps the many-small-vs-few-big feel consistent across the full number range — many small Tokens remain small, one large Token is noticeably bigger but not a field-blocker. It also softens collision density growth for the performance budget in Physics.

## Output Sections to Produce

1. **TypeScript-style interface:**
   ```typescript
   interface Token {
     readonly id: string;            // unique within session
     value: number;                  // mutable; multiplied on pass-through
     position: Vec2;                 // world-space 2D coords
     velocity: Vec2;                 // pixels/sec at current tick
     radius: number;                 // derived: base + k * Math.log1p(value)
     readonly bornAt: number;        // epoch-ms at spawn
     readonly lifetimeMs: number;    // max allowed alive time before despawn
     despawned: boolean;             // true once collected or timed out
   }
   ```

2. **Invariants list** — radius > 0 at all times; value > 0 at all times; despawned transitions false→true exactly once; id is immutable after construction.

3. **Operations/methods** — `spawnToken(value, position, velocity): Token`; `applyMultiplier(token, factor): void`; `stepPhysics(token, dt): void` (delegated to Physics); `despawn(token, reason: 'collected' | 'timeout'): void`.

4. **State-derivable predicates / event schema:**
   - `isInPlay(token): boolean` — `!token.despawned`
   - `isExpired(token, now): boolean` — `now - token.bornAt > token.lifetimeMs`
   - Event `onTokenDespawned`: `{ tokenId, finalValue, reason, position }`

5. **Theming data hooks** — expose `value`, `radius`, and `velocity.magnitude` so [Theme.md](Theme.md) can drive glow intensity, color tier, and trail length. Defer all visual decisions there.

## Related Elements

- [Split.md](Split.md) — produces the initial batch of Tokens from a single Swipe value
- [Physics.md](Physics.md) — owns gravity integration and collision rules Tokens obey
- [PachinkoField.md](PachinkoField.md) — the spatial context Tokens fall through
- [MultiplierSlot.md](MultiplierSlot.md) — mutates Token.value on pass-through
- [Collection.md](Collection.md) — consumes Token on landing; ends its lifecycle
- [Capacity.md](Capacity.md) — caps total in-play Token count

## Out of Scope

- Visual representation, glow, particle trails → [Theme.md](Theme.md)
- splitCount logic and ejection distribution → [Split.md](Split.md)
- Gravity constant, restitution coefficients → [Physics.md](Physics.md)
- Multiplier factor values and upgrade tiers → [MultiplierSlot.md](MultiplierSlot.md)
- Cash accounting after despawn → [Collection.md](Collection.md)
- Economy tuning of value magnitudes → Vertical 04
- Asset sprites and audio → Vertical 09
