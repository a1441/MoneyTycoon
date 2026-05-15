# Swipe Pipe — Collection

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Collection element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Collection**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Token.md](Token.md) — the body Collection consumes
- [Currency.md](Currency.md) — Cash and Gold are the outputs of collection
- [Level.md](Level.md) — Cash accumulation drives Level target progress
- [NumberFormat.md](NumberFormat.md) — hard dependency; every value emitted must be format-ready
- [Glossary: Faucet](../Docs/SemanticDictionary/Glossary.md) — Collection is the primary Cash Faucet
- [Glossary: Basic Currency](../Docs/SemanticDictionary/Glossary.md) — Cash is the Basic Currency

## What This Element Is

Collection is the terminal step of every Token's lifecycle. When Physics reports a Token has exited the field's bottom boundary and entered the collector mouth, Collection reads the Token's final value, adds it to the player's Cash balance, runs a rare-roll to determine whether a Gold coin is also awarded, then despawns the Token. Collection is the game's sole Cash Faucet during active play and its only Gold Faucet (outside the none-by-default passive route). It emits `onCurrencyEarned` (mapping to IMechanic's contract) and `onScoreChanged` so that Level target progress and all upstream analytics subscribers receive the update in a single event. NumberFormat is called on every value before it exits this system.

## Locked Properties

- `cash += token.value` on every collection; value is never discarded silently.
- Gold is the ONLY additional currency collectible from this step; Diamonds are not dropped here.
- Gold drop is rare by design; the probability must feel like a pleasant surprise, not a grind metric.
- `onCurrencyEarned` and `onScoreChanged` map directly to IMechanic's event interface — see [00_SharedInterfaces.md](../Docs/Verticals/00_SharedInterfaces.md).
- NumberFormat must be applied to every value passed to events or UI-facing fields.
- Token is despawned immediately after collection (reason: `'collected'`).

## Open Design Questions

1. **Gold drop model** — Option A: flat tiny probability per Token (e.g. 0.1–0.5%) → simple, stateless; high-value Token and low-value Token have the same Gold chance; feels arbitrary when a bajillion-value Token drops no Gold. Option B: pity timer — a guaranteed Gold drop every N tokens collected, where N is tunable (e.g. 50–200) → predictable, player can feel the rhythm; risks feeling mechanical. Option C: value-scaled probability — `p(gold) = clamp(k * log(token.value), p_min, p_max)` → larger Tokens have meaningfully higher Gold chance; supports the few-big playstyle; aligns Gold income with player engagement depth.
   **Recommend Option C (value-scaled).** The "rare and meaningful" intent requires Gold to feel earned, not random noise. A flat rate makes Gold cheap when split count is high (many small Tokens each rolling). Value-scaling ties Gold income to the few-big side of the central trade-off, rewarding patience without making Gold farmable by split-spamming. `p_min` prevents total drought for new players; `p_max` prevents Gold from inflating to triviality at late-game magnitudes. Exact clamp bounds are economy tuning (Vertical 04).

## Output Sections to Produce

1. **TypeScript-style interfaces:**
   ```typescript
   interface CollectionConfig {
     goldDropProbabilityMin: number;     // e.g. 0.001 (0.1%)
     goldDropProbabilityMax: number;     // e.g. 0.05  (5%)
     goldScalingFactor: number;          // k in: p = k * log1p(value), clamped
   }

   interface CollectionResult {
     readonly tokenId: string;
     readonly cashEarned: number;        // == token.value at collection time
     readonly goldEarned: number;        // 0 or 1
     readonly formattedCash: string;     // NumberFormat applied
   }

   interface CollectionSystem {
     config: CollectionConfig;
     totalCashCollected: number;         // running session total
     totalGoldCollected: number;         // running session total
   }
   ```

2. **Invariants** — cashEarned > 0; goldEarned ∈ {0, 1}; goldDropProbabilityMin ≤ goldDropProbabilityMax; formattedCash is always a valid NumberFormat output string.

3. **Operations/methods:**
   - `collectToken(system, token, rng): CollectionResult` — main entry; adds to balances; despawns token; emits events
   - `computeGoldProbability(config, tokenValue): number` — pure; returns clamped value-scaled probability
   - `rollGold(probability, rng): boolean` — isolated RNG call; injectable for testing
   - `formatValue(value): string` — delegates to NumberFormat; called before any event emission

4. **State-derivable predicates / event schema — mapping to IMechanic:**
   - `onCurrencyEarned`: `{ tokenId, cashEarned, goldEarned, formattedCash }` — maps to IMechanic.onCurrencyEarned
   - `onScoreChanged`: `{ newCashBalance, cashPerSecondEstimate, formattedBalance }` — maps to IMechanic.onScoreChanged
   - `onGoldDropped`: `{ tokenId, tokenValue }` — sub-event for analytics / theming

5. **Theming data hooks** — emit `onGoldDropped` with `tokenValue` so [Theme.md](Theme.md) can trigger coin-burst animation. Expose `cashEarned` magnitude for collector flash intensity. Defer all visual decisions there.

## Related Elements

- [Token.md](Token.md) — the input body; despawned by this system
- [Physics.md](Physics.md) — signals Token exit via `onTokenExitedField`
- [PachinkoField.md](PachinkoField.md) — collector mouth geometry (position only)
- [Currency.md](Currency.md) — Cash and Gold balances mutated here
- [Level.md](Level.md) — `onScoreChanged` drives target progress check
- [NumberFormat.md](NumberFormat.md) — mandatory formatter for all emitted values

## Out of Scope

- Gold spend / Keystone gating → [Keystone.md](Keystone.md) and Vertical 04
- Diamond drops → not from Collection (see [Currency.md](Currency.md) and [DailyTask.md](DailyTask.md))
- Economy tuning of goldScalingFactor, probability bounds → Vertical 04
- Visual collector animation, particle burst → [Theme.md](Theme.md) and Vertical 09
- Analytics dashboards, funnel tracking → Vertical 08
- Monetization (Gold IAP) → Vertical 03
