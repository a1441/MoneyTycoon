# Swipe Pipe — Currency

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Currency element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Currency**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Collection.md](Collection.md) — primary Cash and rare Gold faucet
- [Upgrade.md](Upgrade.md) — Cash sink: pipe tiers, slot purchases, Engine upgrades
- [Keystone.md](Keystone.md) — Gold-exclusive sink: structural unlocks
- [Boost.md](Boost.md) — Diamond-exclusive sink: temporary effects
- [DailyTask.md](DailyTask.md) — primary Diamond faucet (earned in-game)
- [NumberFormat.md](NumberFormat.md) — mandatory renderer for every displayed value
- [Glossary: Basic Currency](../Docs/SemanticDictionary/Glossary.md) — Cash and Gold roles
- [Glossary: Premium Currency](../Docs/SemanticDictionary/Glossary.md) — Diamonds role
- [Glossary: Faucet](../Docs/SemanticDictionary/Glossary.md) — source of currency entering wallet
- [Glossary: Sink](../Docs/SemanticDictionary/Glossary.md) — destination consuming currency from wallet

## What This Element Is

Currency is the wallet layer of Swipe Pipe: three distinct, non-interchangeable denominations — Cash, Gold, and Diamonds — each with hard-typed faucets and sinks that cannot overlap. Cash is the workhorse earned every time a Token lands and spent on almost every upgrade, including the [Merge](Merge.md) "Add Random Numbers" pull. Gold is a rare drop that gates structural Keystone unlocks **and** is the premium alternate pull for "Add Random Numbers"; its scarcity is the point. Diamonds are the premium denomination, earned at predictable cadence from DailyTasks (and from IAP — handled by Vertical 03), spent exclusively on temporary Boosts. Separately, a **Rewarded Video (RV)** watch is a *no-currency* alternate "Add Random Numbers" pull (a Vertical 03 hook, not a wallet denomination). Every earn and spend operation emits a typed event consumed by analytics and UI.

## Locked Properties

- Three currencies: `cash`, `gold`, `diamonds` — no merging, no cross-spending.
- Cash faucet: Token collection via `Collection` (every Token, always).
- Gold faucet: Rare roll on `Collection` (low probability, defined by `Collection`).
- Diamond faucet: `DailyTask` rewards (in-game); IAP (Vertical 03).
- Gold sink: **Keystone upgrades** and the [Merge](Merge.md) "Add Random Numbers" premium pull — no other Gold spend path exists.
- Diamond sink: **Boosts only** — no other Diamond spend path exists.
- Cash sink: Upgrades, PipeSlots, MultiplierSlots, EngineUpgrades, the [Merge](Merge.md) "Add Random Numbers" base pull.
- Rewarded Video (RV) is a no-currency alternate "Add Random Numbers" pull (Vertical 03 hook), not a wallet denomination.
- All stored values must survive bajillion-scale without precision loss.
- Every render of a Currency value must pass through `NumberFormat.format()`.
- All earn/spend operations emit `onCurrencyEarned` / `onCurrencySpent` from `IMechanic` (defined in `00_SharedInterfaces.md` — reference, never redefine here).

## Faucet / Sink Table

| Currency | Faucet(s) | Sink(s) | Hard Rule |
|---|---|---|---|
| Cash | Token collection (every landing) | Upgrades, PipeSlots, MultiplierSlots, EngineUpgrades, Merge pull | None restricted |
| Gold | Rare drop on Collection | Keystone upgrades; Merge premium pull | **Only** Keystone + Merge pull — no other Gold spend |
| Diamonds | DailyTask rewards; IAP (V03) | Boosts | **Only** Boosts — no other Diamond spend |
| (RV) | — (watch a Rewarded Video) | Merge "Add Random Numbers" pull | No-currency hook; Vertical 03 |

## Open Design Questions

1. **Storage representation for bajillion-scale Cash values** — Option A: `float64` (native JS/engine double) — simple, but loses integer precision above 2^53 (~9 quadrillion), which the game will exceed. Option B: mantissa/exponent pair `{ m: number, e: number }` where `value = m × 10^e`, mantissa kept in [1, 10) — handles arbitrary scale, arithmetic is fast, pairs naturally with suffix formatting. Option C: decimal-string stored and parsed with a bignum library — lossless but CPU-heavy for per-frame arithmetic across parallel boards.
   **Recommend Option B (mantissa/exponent pair).** Idle games perform currency arithmetic every tick across potentially dozens of parallel boards; bignum string parsing is prohibitively slow at that frequency. Float64 breaks silently in the quintillion range. A mantissa/exponent pair is the de facto idle-game standard (AdVenture Capitalist, Egg Inc use this pattern), maps directly to suffix-notation display, and keeps add/multiply operations to a handful of float ops per call. Gold and Diamonds never reach bajillion scale so they may use `float64`, but the `Wallet` interface should expose a uniform `BigNum` type for all three to prevent casting bugs.

## Output Sections to Produce

1. **TypeScript-style interfaces**
```typescript
// Stored as mantissa × 10^exponent; mantissa in [1, 10) or 0
interface BigNum {
  m: number; // mantissa
  e: number; // exponent (integer)
}

interface Wallet {
  cash:     BigNum;
  gold:     BigNum; // conceptually small; BigNum for type uniformity
  diamonds: BigNum; // conceptually small; BigNum for type uniformity
}

type CurrencyKind = 'cash' | 'gold' | 'diamonds';

interface CurrencyEarnEvent {
  kind:   CurrencyKind;
  amount: BigNum;
  source: 'collection' | 'dailyTask' | 'iap' | 'prestige' | 'offlineEarnings';
}

interface CurrencySpendEvent {
  kind:   CurrencyKind;
  amount: BigNum;
  sink:   'upgrade' | 'keystone' | 'boost' | 'pipeSlot' | 'multiplierSlot' | 'engineUpgrade';
}
```

2. **Invariants list**
   - `wallet.cash.m >= 0`, `wallet.gold.m >= 0`, `wallet.diamonds.m >= 0`
   - Gold may only be deducted via a `Keystone` purchase call.
   - Diamonds may only be deducted via a `Boost` activation call.
   - `spend(kind, amount)` must throw (or return error) if `wallet[kind] < amount`.
   - Every earn/spend call emits the corresponding event before returning.
   - No UI code may read raw `BigNum` without passing through `NumberFormat.format()`.

3. **Operations / methods**
```typescript
interface CurrencyService {
  getWallet(): Readonly<Wallet>;
  earn(kind: CurrencyKind, amount: BigNum, source: CurrencyEarnEvent['source']): void;
  canAfford(kind: CurrencyKind, cost: BigNum): boolean;
  spend(kind: CurrencyKind, cost: BigNum, sink: CurrencySpendEvent['sink']): void;
  // BigNum arithmetic helpers (pure, no state mutation)
  add(a: BigNum, b: BigNum): BigNum;
  multiply(a: BigNum, factor: number): BigNum;
  compare(a: BigNum, b: BigNum): -1 | 0 | 1; // -1 = a<b, 0 = equal, 1 = a>b
}
```

4. **State-derivable predicates / event schema**
   - `canAffordUpgrade(cost: BigNum)` → `canAfford('cash', cost)`
   - `canAffordKeystone(cost: BigNum)` → `canAfford('gold', cost)`
   - `canAffordBoost(cost: BigNum)` → `canAfford('diamonds', cost)`
   - Events: `onCurrencyEarned(CurrencyEarnEvent)`, `onCurrencySpent(CurrencySpendEvent)` — interface defined in `00_SharedInterfaces.md`.

5. **Theming / data hooks**
   - `Theme` reads `wallet.cash`, `wallet.gold`, `wallet.diamonds` as display-only inputs.
   - `NumberFormat.format(bignum, { currency: kind })` selects the correct suffix style per denomination.
   - HUD binds to `getWallet()` reactively; no other component reads wallet fields directly.

## Related Elements

- [Collection.md](Collection.md) — calls `earn('cash', ...)` and `earn('gold', ...)` on every Token landing
- [DailyTask.md](DailyTask.md) — calls `earn('diamonds', ...)` on task completion
- [Boost.md](Boost.md) — calls `spend('diamonds', ...)` on activation
- [Keystone.md](Keystone.md) — calls `spend('gold', ...)` on purchase
- [Upgrade.md](Upgrade.md) — calls `spend('cash', ...)` on purchase
- [NumberFormat.md](NumberFormat.md) — renders every BigNum for display
- [Progression.md](Progression.md) — reads aggregate cash/sec; prestige may grant Cash multipliers

## Out of Scope

- Economy curve tuning (earn rates, drop probabilities) → Vertical 04
- IAP pricing and Diamond bundle sizing → Vertical 03
- UI layout of the currency bar → Vertical 01
- Asset art for coin/gem icons → Vertical 09
- LiveOps events that temporarily modify faucet rates → Vertical 06
