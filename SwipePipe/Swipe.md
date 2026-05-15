# Swipe Pipe — Swipe

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Swipe element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Swipe**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing; the swipe is the locked core input
- [Pipe.md](Pipe.md) — the swipe reads `accumulatedValue` and calls `eject()`; Pipe is the target
- [Split.md](Split.md) — receives the ejected value and divides it into Tokens
- [Token.md](Token.md) — produced by Split after a swipe; enters the pachinko field
- [Capacity.md](Capacity.md) — may impose a swipe-rate cap (max in-play Tokens before new swipes are blocked)

## What This Element Is

Swipe is the core input event of Swipe Pipe. The player performs a directional swipe gesture across a Pipe's body — on a touch screen, this is a finger drag that crosses over the Pipe's hit area. On contact, the Pipe's entire `accumulatedValue` is ejected: the value is passed to Split, the Pipe resets to `0`, and `lastSwipeAt` is stamped. A single drag gesture may cross multiple Pipe hit areas in sequence; each crossed Pipe is ejected in order of contact. Swipe does not fire `onScoreChanged` or `onCurrencyEarned` directly — those events fire downstream through Collection after Tokens complete their fall. Swipe's only concern is: detect gesture, validate target, call `eject()`, forward ejected value to Split.

## Locked Properties

- A swipe ejects the **entire** `accumulatedValue` — partial ejects are not supported.
- The Pipe resets to exactly `0` immediately on eject; there is no delay.
- Swipe direction is any direction that crosses the Pipe's hit area (left-to-right, right-to-left, diagonal); a tap that does not cross counts as a mis-input and is ignored silently.
- Multi-pipe swipe: a continuous drag that crosses N Pipe hit areas ejects each in order of contact, without lifting the finger.
- Swipe does not trigger `onScoreChanged` or `onCurrencyEarned`; those events are Collection's responsibility.
- The `IMechanic` input surface is defined in [00_SharedInterfaces.md](../Docs/Verticals/00_SharedInterfaces.md); Swipe emits `onSwipePerformed` which the mechanic layer maps to the downstream IMechanic event chain.

## Open Design Questions

1. **Does an empty pipe (or near-empty pipe) accept a swipe — producing a wasted gesture and an empty/trivial Token — or is the swipe blocked?**
   — Option A: Always accept. Any swipe on any pipe (including `accumulatedValue === 0n`) ejects whatever is there (0 or near-0), fires a Split with value 0, and produces Tokens worth nothing. The player can "waste" swipes with no penalty other than opportunity cost.
   — Option B: Block below threshold. Swipes on a Pipe with `accumulatedValue < minimumSwipeThreshold` (a small constant, e.g. 1) are silently rejected. The pipe does not eject, no Token is spawned, and no feedback is given beyond the gesture failing.
   — Option C: Block with feedback. Same as B but the Pipe gives a brief visual/haptic "not ready" cue (a shake or color flash) — no eject, but the player is informed.

   **Recommendation: Option C — block with feedback.** Blocking empty swipes prevents the player from flooding the pachinko field with zero-value Tokens, which would be visually confusing, computationally wasteful, and would trivially circumvent the in-play Token capacity limit. Silent blocking (Option B) is correct mechanically but creates a dead input with no response, which feels like a bug on a touch device. Option C gives tactile confirmation that the pipe isn't ready, which reinforces the "wait vs swipe" tension: the player learns quickly that swiping early has a consequence (denied + feedback), nudging them toward the frequency-vs-magnitude decision intentionally. Option A (always accept) lets zero-value ejects pollute the field and dilute the Capacity cap without meaningful gameplay reward — it obscures the trade-off rather than clarifying it.

## Output Sections to Produce

1. **TypeScript-style interfaces:**

```typescript
interface ISwipeGesture {
  touchPath: { x: number; y: number }[];   // screen-space points of the drag
  startTime: number;                        // Unix ms
  endTime: number;                          // Unix ms
}

interface ISwipeTarget {
  pipeId: string;
  slotId: string;
  contactTime: number;                      // Unix ms when drag crossed this pipe's hit area
}

interface ISwipeResult {
  targets: ISwipeTarget[];                  // pipes contacted in order
  ejections: IEjection[];                   // one per pipe that successfully ejected
  blocked: ISwipeTarget[];                  // pipes that rejected the swipe (empty/near-empty)
}

interface IEjection {
  pipeId: string;
  ejectedValue: bigint;
  timestamp: number;
}

const MINIMUM_SWIPE_THRESHOLD: bigint = 1n; // swipe blocked below this value
```

2. **Invariants:**
   - A single swipe gesture produces at most one `IEjection` per Pipe (no double-eject).
   - `ejectedValue` in each ejection equals the Pipe's `accumulatedValue` at the moment of contact (before reset).
   - Ejections are processed in contact order; each `eject()` call mutates only its own Pipe (immutable update returning new Pipe).
   - A Pipe with `accumulatedValue < MINIMUM_SWIPE_THRESHOLD` is added to `blocked`, not `ejections`.
   - Swipe input is ignored if the in-play Token count equals the Capacity cap (see [Capacity.md](Capacity.md)).

3. **Operations:**
   - `resolveSwipeTargets(gesture: ISwipeGesture, pipes: IPipe[]): ISwipeTarget[]` — hit-test each active Pipe against the touch path; return contacts in order.
   - `processSwipe(gesture: ISwipeGesture, pipes: IPipe[], capacityState: ICapacityState): ISwipeResult` — validate targets, call `eject()` on eligible pipes, return result.
   - `isSwipeBlocked(pipe: IPipe): boolean` — `pipe.accumulatedValue < MINIMUM_SWIPE_THRESHOLD`.
   - `isFieldFull(capacityState: ICapacityState): boolean` — true when in-play Token count equals cap; entire swipe gesture is rejected if true.

4. **State-derivable predicates / events:**
   - `canSwipe(pipe, capacityState)` — `!isSwipeBlocked(pipe) && !isFieldFull(capacityState)`
   - Event `onSwipePerformed(result: ISwipeResult)` — fires after a gesture completes; consumed by Split (for each ejection), HUD, and Analytics.
   - Event `onSwipeBlocked(pipeId, reason: 'empty' | 'fieldFull')` — fires when a swipe is denied; consumed by Theme (feedback cue) and optionally Analytics.
   - Event `onPipeEjected(pipeId, ejectedValue)` — fires per pipe in the result (re-emitted from Pipe element); consumed by Split.
   - These map upstream to `IMechanic` events via the chain: Swipe → Split → Token → Collection → `onCurrencyEarned` / `onScoreChanged` per [00_SharedInterfaces.md](../Docs/Verticals/00_SharedInterfaces.md).

5. **Frequency-vs-magnitude trade-off (explicit):**
   The design tension is expressed through Swipe's relationship with Accumulation and Split:
   - **High frequency:** player swipes at low fill — small `ejectedValue`, small Tokens, more Tokens in play simultaneously, higher chaos, lower per-Token value.
   - **Low frequency:** player waits for high fill — large `ejectedValue`, large Tokens, fewer in play, cleaner trajectories, higher per-Token value.
   Neither is optimal; Capacity (in-play Token cap) ensures a full field is a hard brake on frequency, and the stall mechanic in Accumulation ensures idle waiting has a visible upper bound.

6. **Theming data hooks:** expose `onSwipeBlocked` reason and `ISwipeResult.ejections` for the Theme layer to drive directional eject animations, blocked-pipe shake, and per-pipe ripple effects. Defer all visual detail to [Theme.md](Theme.md).

## Related Elements

- [Pipe.md](Pipe.md) — primary target; `eject()` is called here
- [Split.md](Split.md) — receives `ejectedValue` and divides it into Tokens
- [Token.md](Token.md) — produced downstream; Swipe does not construct Tokens directly
- [Capacity.md](Capacity.md) — can block swipe when in-play Token count is at cap
- [Accumulation.md](Accumulation.md) — governs the fill state that Swipe reads
- [Collection.md](Collection.md) — downstream; fires `onCurrencyEarned` / `onScoreChanged` after Token lands

## Out of Scope

- Gesture recognition implementation details (Vertical 01 / engine layer)
- Visual and haptic feedback assets for swipe and block states (Vertical 01, Vertical 09)
- Auto-swipe Boost mechanics (Vertical 03 / Boost element)
- Economy tuning of `MINIMUM_SWIPE_THRESHOLD` (Vertical 04)
- Analytics event schemas for swipe frequency telemetry (Vertical 08)
