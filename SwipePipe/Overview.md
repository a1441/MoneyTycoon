# Swipe Pipe — Overview

> Read this top-to-bottom and you have the whole game. Each element has its own page for deeper detail; links are inline.

---

## What Swipe Pipe Is

**Swipe Pipe** is a mobile, portrait, touch-only game that fuses two well-loved patterns:

- **Pachinko / Plinko physics** — numbered money tokens fall through a field of pegs and multiplier nodes, bouncing off the pegs and off each other, getting multiplied on the way down, and landing in a collector.
- **Idle production tycoon** (think AdVenture Capitalist / Egg Inc) — you continually buy and upgrade producers, the numbers escalate into the bajillions, and the entire game is the satisfaction of *production going up*.

The twist that's uniquely Swipe Pipe: production isn't passive-only. A row of **pipes** sits across the top of the board. Each pipe silently **accumulates a number over time**. The player **swipes a pipe** to eject its entire accumulated value as a single falling **Token** into the pachinko field. This creates the central skill axis:

> **Swipe often** → many small Tokens on screen at once → lots of token-on-token bounce-offs, chaotic spread, lower value per Token.
> **Swipe rarely** → few but huge Tokens → cleaner drops, fewer collisions, much bigger payoff per Token.

There is no "correct" answer — frequency-vs-magnitude is the thing the player is always feeling out. A second screen, the **Engine**, is where the player upgrades *what feeds the pipes*: base input value, how fast pipes accumulate, how much they accumulate, and how many Tokens one swipe splits into.

The game is cut into **Levels**. Each Level is a distinct board layout with a different number of pipe slots and a **Cash target**. Hit the target and you advance — **but the Level you just beat keeps running and keeps generating Cash for you**. Every cleared Level becomes a persistent parallel money factory stacked on top of the next one. You are not progressing through content; you are **parallelizing production**.

The launch skin is an **industrial money foundry**: pipes are brass valves, Tokens are glowing coin-slugs, pegs are rivets, multipliers are pressure gauges. Theme is swappable; the mechanic is theme-agnostic.

---

## Expected Output

This prompt-net is **not** an end in itself. The end deliverable is a **playable mobile game** — installable on iOS and Android, touch-only, portrait — built by the AI Engine pipeline from these prompts plus [GameSpec_SwipePipe.md](GameSpec_SwipePipe.md). Specifically:

- **Form factor:** cross-platform mobile (engine TBD by the pipeline). Portrait, touch input only, the primary gesture being a **swipe across a pipe**.
- **What "playable" means:** the game boots into a Level with a pipe row and a pachinko field, accepts swipes, ejects Tokens that fall under physics and bounce off pegs and each other, routes them through multiplier nodes, collects them as Cash, tracks the Level's Cash target, advances on target reached while keeping the prior board generating, and persists across sessions with capacity-gated offline earnings.
- **Numbers from day one:** values escalate without bound; [NumberFormat](NumberFormat.md) is a hard dependency of every number rendered anywhere.
- **Art on day one:** placeholders only (colored shapes, system beeps). The game must be play-testable before any polished art exists; the foundry skin swaps in later with no code change. See [Theme](Theme.md).
- **Event surface:** the runtime exposes the HUD data listed below and emits the events declared on each element page so the rest of the project's verticals (UI shell, monetization, analytics) plug in cleanly.

Every spec each prompt page produces should be read with this lens: "does the resulting code make a phone-playable idle-pachinko game possible?" If a section drifts into another vertical's territory (UI shell, economy *tuning*, monetization, asset production, LiveOps), it belongs there, not here. This graph is **Core Mechanic only (Vertical 02)**.

---

## How One Swipe Works

Each swipe follows the same atomic sequence. Read this once and the rest of the game falls into place.

1. **Accumulate** — every [Pipe](Pipe.md) in a bought [PipeSlot](PipeSlot.md) silently grows an internal number over time. The growth rate and per-tick amount come from the [Engine](Engine.md); the ceiling comes from [Capacity](Capacity.md). See [Accumulation](Accumulation.md).
2. **Swipe** — the player swipes across a Pipe. The Pipe's entire accumulated value is ejected and its counter resets to zero. See [Swipe](Swipe.md).
3. **Split** — the ejected value is divided into `splitCount` [Tokens](Token.md) (default 1; raised on the Engine). More Tokens = more bounce chaos and lower value each. See [Split](Split.md).
4. **Fall** — Tokens enter the [PachinkoField](PachinkoField.md) and fall under gravity, bouncing off pegs **and off each other** (light arcade [Physics](Physics.md), not a precise simulation). The number of Tokens currently in play is bounded by a [Capacity](Capacity.md) limit.
5. **Multiply** — when a Token passes through a [MultiplierSlot](MultiplierSlot.md) (a buyable, upgradeable node mounted in the field), its carried value is multiplied.
6. **Collect** — the Token lands in the bottom collector. Its final value is added to **Cash**; a rare roll may also drop **Gold**. See [Collection](Collection.md).
7. **Resolve** — running Cash is checked against the active [Level](Level.md)'s target. If met, the player advances to the next Level while this board is registered as a persistent generator in [ParallelBoards](ParallelBoards.md). Otherwise, back to step 1.

The structural pieces are: the [Pipe](Pipe.md) (accumulator in a slot), the [Token](Token.md) (a falling value with light physics), and the [MultiplierSlot](MultiplierSlot.md) (a value transformer in the field). Everything else is action, economy, or progression scaffolding.

---

## The Two Screens

Swipe Pipe has exactly two gameplay screens (UI chrome is Vertical 01, not here):

- **Production / "Upgrade Pipes" screen** — the active [Level](Level.md): the pipe row up top (each [PipeSlot](PipeSlot.md) with its own Cash price tag), the [PachinkoField](PachinkoField.md) of placed multiplier gears below, the collector at the bottom, the Cash-target progress, and a bottom boost tray. The top "Upgrade Pipes" edge is where pipes are bought/upgraded. This is where swiping happens.
- **"Upgrade Multipliers" screen** (the [Engine](Engine.md)) — the meta + merge screen. It hosts: the four [EngineUpgrade](EngineUpgrade.md) tracks governing every pipe on every active board (**base input value**, **spit speed** — shown as *"Speed level N"* — **spit amount**, **split count**); the [Merge](Merge.md) tray with the **"Add Random Numbers"** action; and the pachinko **mount grid** where merged tiles are placed as [MultiplierSlot](MultiplierSlot.md) **gears**. [Keystone](Keystone.md) (Gold) and [Upgrade](Upgrade.md) (Cash) both surface here and on the Production screen.

### The Merge Loop

On the "Upgrade Multipliers" screen, **"Add Random Numbers"** (paid in Cash, or via a Gold / Rewarded-Video pull) drops a random low-tier multiplier tile into a bounded merge tray. Two equal-tier tiles **merge** into the next tier (the digi-merge / "Eleven" family). A tile is then **placed** onto a vacant mount, becoming a [MultiplierSlot](MultiplierSlot.md) **gear** whose tier sets its factor on the `x1.1 … x20` ladder. A placed gear does double duty: it multiplies Tokens passing through it on the Production screen **and** adds a global production-speed term ("the gears increase the speed of production"). Merge is the main growth path for multipliers; raw Cash purchase is only the floor. Full spec: [Merge](Merge.md).

---

## How Levels and Parallelism Work (the meta-loop)

A [Level](Level.md) is the unit of progression, **not** a disposable stage. Each Level declares: its board layout, its number of [PipeSlot](PipeSlot.md)s, its peg/multiplier-mount geometry, and a single **Cash target**.

When the player's Cash reaches the target:

> The player **advances** to the next Level (a new layout with more/different slots). The Level just completed is **not** torn down, paused, or reset. It is handed to [ParallelBoards](ParallelBoards.md), which keeps it running headlessly and folds its ongoing output into the player's aggregate Cash-per-second. Advancing **never** stops or resets a prior board — this is the locked core of the game.

So total production = the active board the player is swiping on **plus** the summed passive output of every board ever cleared. Engine and Keystone upgrades apply globally across all active boards, so investing in the Engine compounds across the entire parallel stack. This is the "just increase production" long arc — see [Progression](Progression.md).

---

## Currencies

Three currencies, defined fully in [Currency](Currency.md):

| Currency | Role | Source | Primary Sink |
|---|---|---|---|
| **Cash** | Primary | Collected Tokens | [Upgrade](Upgrade.md)s, [PipeSlot](PipeSlot.md)s, [MultiplierSlot](MultiplierSlot.md)s, [EngineUpgrade](EngineUpgrade.md)s, [Merge](Merge.md) "Add Random Numbers" |
| **Gold** | Rare secondary | Low-probability roll on [Collection](Collection.md) | [Keystone](Keystone.md) upgrades; alternate [Merge](Merge.md) pull |
| **Diamonds** | Premium | [DailyTask](DailyTask.md)s (and IAP — Vertical 03) | [Boost](Boost.md)s |

---

## The Core Loop, at a Glance

```mermaid
graph TD
    A[Pipes accumulate value over time] --> B[Player swipes a pipe]
    B --> C[Ejected value splits into N Tokens; pipe resets]
    C --> D[Tokens fall: bounce off pegs and each other]
    D --> E[Tokens pass through MultiplierSlots: value x M]
    E --> F[Tokens land in collector: Cash += value, rare Gold]
    F --> G{Cash >= Level target?}
    G -->|No| A
    G -->|Yes| H[Advance to next Level]
    H --> I[Prior Level handed to ParallelBoards: keeps generating]
    I --> A
    A -. spend Cash/Gold/Diamonds .-> J[Upgrades / Engine / Keystone / Boost]
    J -. raises rate, amount, split, multipliers .-> A
```

---

## How Elements Interact (runtime view)

```mermaid
graph TD
    PipeSlot --- Pipe
    Engine -- "rate / amount / base / splitCount" --> Accumulation
    Accumulation -- "grows value, capped by" --> Capacity
    Accumulation --> Pipe
    Swipe -- "ejects accumulated value, resets pipe" --> Pipe
    Swipe --> Split
    Split -- "value / N" --> Token
    Token --> Physics
    Physics -- "bounce off pegs + tokens" --> PachinkoField
    Capacity -. "max tokens in play / swipe-rate cap" .-> Physics
    Token -- "passes through" --> MultiplierSlot
    MultiplierSlot -- "value x M" --> Token
    Token --> Collection
    Collection -- "Cash += value" --> Currency
    Collection -. "rare roll" .-> Currency
    Currency -- "Cash" --> Upgrade
    Currency -- "Gold" --> Keystone
    Currency -- "Diamonds" --> Boost
    Upgrade -. "tiers up" .-> Pipe
    Upgrade -. "tiers up" .-> MultiplierSlot
    EngineUpgrade --- Engine
    Currency -- "Cash / Gold / RV" --> Merge
    Merge -- "Add Random Numbers → merge tiles" --> Merge
    Merge -- "place tile → gear" --> MultiplierSlot
    Merge -. "gear_speed_bonus" .-> Accumulation
    Merge --- Engine
    Keystone -. "structural unlocks" .-> Engine
    Collection -- "Cash >= target" --> Level
    Level -- "on advance" --> ParallelBoards
    ParallelBoards -- "aggregate cash/sec" --> Progression
    Progression -. "prestige, offline" .-> Currency
    DailyTask -- "grants" --> Currency
    Boost -. "temp multiplier / auto-swipe" .-> Accumulation
    Theme -. "skins" .-> Pipe
    Theme -. "skins" .-> Token
    NumberFormat -. "renders every value" .-> Currency
```

---

## Element Index (drill-down pages)

Ordered in the recommended reading sequence — each page's dependencies are covered by the pages above it.

1. [PipeSlot](PipeSlot.md) · 2. [Pipe](Pipe.md) · 3. [Accumulation](Accumulation.md) · 4. [Swipe](Swipe.md) · 5. [Token](Token.md) · 6. [Physics](Physics.md) · 7. [PachinkoField](PachinkoField.md) · 8. [MultiplierSlot](MultiplierSlot.md) · 9. [Merge](Merge.md) · 10. [Collection](Collection.md) · 11. [Level](Level.md) · 12. [ParallelBoards](ParallelBoards.md) · 13. [Engine](Engine.md) · 14. [EngineUpgrade](EngineUpgrade.md) · 15. [Split](Split.md) · 16. [Capacity](Capacity.md) · 17. [Currency](Currency.md) · 18. [Upgrade](Upgrade.md) · 19. [Keystone](Keystone.md) · 20. [Progression](Progression.md) · 21. [NumberFormat](NumberFormat.md) · 22. [DailyTask](DailyTask.md) · 23. [Boost](Boost.md) · 24. [Theme](Theme.md)

Pipeline entry point: [GameSpec_SwipePipe.md](GameSpec_SwipePipe.md).

---

## Locked Decisions (the contract — do not change without consensus)

| Decision | Value |
|---|---|
| Core input | A **swipe across a Pipe** ejects that Pipe's *entire* accumulated value, then resets it to zero |
| Central trade-off | Swipe **frequency vs Token magnitude** — many-small (bouncy, chaotic, low each) vs few-big (clean, high each). No optimal answer by design |
| Pipes | Live in buyable [PipeSlot](PipeSlot.md)s; accumulate over time; tier-upgradeable; ceiling set by [Capacity](Capacity.md) |
| Physics | Tokens bounce off pegs **and off each other**; light/arcade, deterministic-enough, **not** a precise rigid-body sim |
| Screens | Exactly two: **Production / "Upgrade Pipes"** (swipe + field) and **"Upgrade Multipliers"** (the [Engine](Engine.md): tracks + [Merge](Merge.md) + gear mount grid) |
| Multipliers | [MultiplierSlot](MultiplierSlot.md)s are field-mounted **gears**; sourced primarily by placing merged tiles (Cash purchase is the floor); factor ladder **x1.1 → x20**; multiply a Token on pass-through **and** add a global production-speed term |
| Merge | "Add Random Numbers" → random tile → equal-tier tiles merge (digi-merge / "Eleven") → placed on a mount → becomes a gear. The primary multiplier growth path. See [Merge](Merge.md) |
| Engine | The "Upgrade Multipliers" screen: four global tracks (base input value · spit speed = *"Speed level N"* · spit amount · split count) **plus** the Merge tray + gear mount grid |
| Currencies | **Cash** (primary, gameplay) · **Gold** (rare drop, *only* gates [Keystone](Keystone.md); also a "Add Random Numbers" pull) · **Diamonds** (premium, [DailyTask](DailyTask.md), funds [Boost](Boost.md)). **Rewarded Video (RV)** is an alternate free pull (Vertical 03 hook) |
| Levels | Each Level = distinct layout + pipe-slot count + a single **Cash target**; reach target → advance |
| Parallelism | Cleared Levels **persist and keep generating**; aggregate cash/sec stacks across all cleared boards; advancing **never** stops or resets a prior board |
| Numbers | Escalate to bajillions; [NumberFormat](NumberFormat.md) is a hard dependency of every value display |
| Progression | Pure incremental; prestige grants permanent global multipliers; offline earnings are [Capacity](Capacity.md)-gated; built on the [ParallelBoards](ParallelBoards.md) aggregate |
| Dimensionality | 2D, portrait, touch-only, mobile |
| Prompt scope | Core Mechanic only (Vertical 02) |

---

## Genre Framing

| Field | Value |
|---|---|
| Genre | Idle / Incremental |
| Sub-genre | Active-input pachinko idle ("swipe-feeder Plinko tycoon") |
| Closest reference games | AdVenture Capitalist (idle escalation, number scale) + Plinko/Pachinko money games (physics payout) + Egg Inc (parallel-producer prestige feel) |
| Session length | 60–300 s active bursts; runs idle/offline between |
| Complexity | Moderate |
| Target platform | Mobile, 2D, portrait, touch-only |

---

## HUD Elements (data the mechanic exposes)

Visual treatment lives in Vertical 01 UI; the mechanic only exposes the data:

- Cash balance (formatted via [NumberFormat](NumberFormat.md))
- Gold balance, Diamond balance
- Aggregate Cash-per-second (active board + all [ParallelBoards](ParallelBoards.md))
- Current [Level](Level.md) number and Cash-target progress (current / target)
- Per-[Pipe](Pipe.md) accumulated value and fill fraction (value / capacity)
- Tokens currently in play vs the in-play [Capacity](Capacity.md) cap
- Active [Boost](Boost.md)s and their remaining duration
- Engine track levels; available [Upgrade](Upgrade.md)/[Keystone](Keystone.md) affordability flags

---

## Out of Scope

UI shell and screen chrome (Vertical 01), monetization & IAP tuning (03), economy *balancing curves* (04 — pages declare levers, not tuned values), procedural Level generation algorithm (05), LiveOps events (06), AB tests (07), analytics dashboards (08), asset production (09). Each page restates its own out-of-scope boundary.
