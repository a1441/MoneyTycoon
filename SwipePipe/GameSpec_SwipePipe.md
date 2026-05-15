# Game Spec — Swipe Pipe

> Pipeline entry document for **Swipe Pipe**. Filled from [GameSpec_Template](../Docs/Templates/GameSpec_Template.md). The mechanic detail lives in the prompt-graph rooted at [Overview.md](Overview.md); downstream verticals read this spec first, then drill into the graph.

---

### Metadata

| Field | Value |
|-------|-------|
| **Spec Version** | 1.0 |
| **Author** | FruitBasket |
| **Date Created** | 2026-05-15 |
| **Last Updated** | 2026-05-15 |
| **Status** | draft |

### Core Identity

| Field | Value |
|-------|-------|
| **Game Name** | Swipe Pipe |
| **Genre** | idle / incremental |
| **Mechanic Type** | `idle` |
| **Theme Description** | An industrial money foundry. Brass pipes line the top of the board, swelling with pressure until the player swipes them to blast glowing coin-slugs down through a field of rivets and pressure-gauge multipliers into a cash collector. Loud, satisfying, escalating to absurd numbers. Theme is swappable; the mechanic is theme-agnostic. |
| **Art Style** | stylized 2D, chunky industrial cartoon, heavy juice (screen shake, particles, sparks) |

### Audience

| Field | Value |
|-------|-------|
| **Target Age Range** | 13-45 |
| **Player Type** | casual |
| **Primary Platform** | both |

### Monetization

| Field | Value |
|-------|-------|
| **Monetization Tier** | hybrid |
| **Session Length Target** | 180 |
| **Sessions Per Day Target** | 6 |

### Reference Games

| # | Game Title | What to Borrow |
|---|------------|----------------|
| 1 | AdVenture Capitalist | Idle escalation, exponential upgrade cost curves, bajillion-scale number formatting, "production always going up" loop |
| 2 | Plinko / Pachinko money games | Physics payout — tokens falling, bouncing off pegs and each other, multiplied through nodes into a collector |
| 3 | Egg, Inc. | Parallel-producer feel and prestige: every cleared board keeps producing; global upgrades compound across the whole stack |

### Special Requirements

```
- Active + idle hybrid: core input is a SWIPE across a pipe (ejects its full
  accumulated value, then resets it). Swipe frequency vs token magnitude is the
  central skill trade-off and must not be balanced into a single dominant strategy.
- Levels are NON-disposable: clearing a Level's Cash target advances the player but
  the prior board keeps running and folds into aggregate cash/sec. Advancing must
  NEVER stop or reset a prior board. This parallel-persistence is the locked core.
- All displayed numbers scale without bound — a NumberFormat utility (K/M/B/T then
  aa/ab/... or scientific) is a hard dependency of every value render.
- Capacity-gated offline earnings: pipes accumulate while the app is closed up to a
  per-pipe cap; offline aggregate is bounded by an upgradeable offline cap.
- Three currencies with strict roles: Cash (gameplay), Gold (rare drop, ONLY gates
  Keystone upgrades), Diamonds (premium, from daily tasks, funds Boosts).
- Must be play-testable with placeholder art (colored shapes + system beeps) before
  any polished art exists.
- Two screens only: Play (the active board) and Engine (global upgrade tracks).
```

---

## Validation Self-Check

| Rule | Status |
|------|--------|
| Game Name non-empty, ≤ 40 chars | "Swipe Pipe" = 10 chars ✓ |
| Mechanic Type recognized | `idle` ✓ |
| Target Age Range valid (min < max, positive ints) | 13 < 45 ✓ |
| Session Length 30–1800 s | 180 ✓ |
| Monetization Tier allowed value | `hybrid` ✓ |
| ≥ 1 Reference Game with title + note | 3 provided ✓ |
| Theme Description 20–500 chars | within range ✓ |
| Art Style non-empty | provided ✓ |

---

## Related Documents

- [Overview.md](Overview.md) — the Swipe Pipe semantic net (read this next)
- [Shared Interfaces](../Docs/Verticals/00_SharedInterfaces.md) — `IMechanic` the mechanic implements
- [Mechanic Catalog](../Docs/Verticals/02_CoreMechanics/MechanicCatalog.md) — idle parameter family reused by this game
- [Game Spec Template](../Docs/Templates/GameSpec_Template.md) — source template
