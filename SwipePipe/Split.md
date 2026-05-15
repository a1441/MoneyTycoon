# Swipe Pipe — Split

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the Split element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **Split**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing
- [Swipe.md](Swipe.md) — the action that produces the ejected value V fed into Split
- [Token.md](Token.md) — what Split produces: N Token instances each carrying a sub-value
- [Physics.md](Physics.md) — more Tokens = more token↔token collision pressure on the field
- [EngineUpgrade.md](EngineUpgrade.md) — splitCount track is N's source
- [Capacity.md](Capacity.md) — max-Tokens-in-play is the hard limit on N's effect

## What This Element Is

Split is the micro-operation that occurs immediately after a Swipe ejects value V: the ejected value is divided into N Token instances (where N = current splitCount from the Engine) before they enter the PachinkoField. Split defines how V is distributed across N Tokens, the interaction between N and the Capacity limit, and the core asymmetry that is the game's central trade-off: N=1 produces one large clean Token with maximum per-Token value; high N produces many small Tokens with chaotic bounce dynamics and lower value each. Split owns the distribution math only — physics, collection, and the Engine's N source are sibling concerns.

## Locked Properties

- A swipe always produces exactly N Tokens where N = splitCount from EngineUpgrade (integer ≥ 1).
- Total value across all produced Tokens always equals V (value is conserved, never created or destroyed by Split).
- N = 1 is always a valid and coherent state (one Token, value = V, no splitting overhead).
- Split fires synchronously at swipe resolution; Tokens are handed to Physics immediately after.
- If spawning N Tokens would exceed Capacity's max-Tokens-in-play, the Capacity rule governs (see Capacity.md); Split does not make that decision.

## Open Design Questions

1. **How is V distributed across N Tokens: even split (V/N each), jittered split (V/N ± random variance), or one-big-plus-shards (one Token gets the majority, N-1 get fragments)?**
   - Option A: Even split — each Token carries exactly V/N. Predictable, fair, easy to reason about. The trade-off is purely about bounce count and Capacity pressure, not value skew. Risk: feels too deterministic; high-N play converges to guaranteed small payouts with no excitement variance.
   - Option B: Jittered split — each Token carries V/N × (1 + ε) where ε is a small random offset with mean zero and sum-to-V constraint. Adds feel variance without breaking value conservation. Preserves the trade-off cleanly; higher N still means lower-average per-Token, but a lucky Token occasionally punches above average.
   - Option C: One-big-plus-shards — one Token carries ~60–70% of V, remaining N-1 split the rest. High N still floods the field but one Token remains "the important one." This muddies the frequency-vs-magnitude trade-off because even at high N you're still hoping for that one big Token.
   - **Recommend Option B: jittered split.** It preserves value conservation and the core trade-off (high N still means lower per-Token on average) while injecting feel variance that makes big-N play exciting rather than just arithmetically predictable. Option C would undermine the locked trade-off by making N=1 vs N=8 feel less different. Option A is correct but flat — mobile idle games need feel-good moments, and jitter provides them at zero design cost.

## Output Sections to Produce

1. TypeScript-style `SplitResult` interface: `tokens: Token[]`, `totalValue: number`, `splitCount: number`, `distributionMode: SplitDistributionMode`.
2. `SplitDistributionMode` enum: `EVEN`, `JITTERED` (locked recommendation above).
3. `ISplit` interface: `execute(ejectedValue: number, splitCount: number, capacityState: CapacitySnapshot): SplitResult`.
4. Invariants: sum of token values === ejectedValue (within floating-point tolerance); token count === min(splitCount, availableCapacity); each token value > 0.
5. Operations: `computeDistribution(V, N, mode)`, `validateCapacity(N, currentInPlay, maxInPlay)`.
6. Event schema: `onSplitExecuted { ejectedValue, splitCount, tokensSpawned, distribution: number[] }`.
7. Theming data hooks: spawn-burst animation count, per-Token initial velocity seed — defer visuals to [Theme.md](Theme.md).

## Related Elements

- [Swipe.md](Swipe.md) — produces the ejected value V that Split receives
- [Token.md](Token.md) — Split's output; each Token is handed to Physics after creation
- [EngineUpgrade.md](EngineUpgrade.md) — splitCount track sets N
- [Physics.md](Physics.md) — receives the N Tokens; token↔token collisions scale with N
- [Capacity.md](Capacity.md) — max-Tokens-in-play cap interacts with N; Split must query before spawning
- [Collection.md](Collection.md) — each Token's final value after physics eventually lands here

## Out of Scope

- Physics simulation of Token trajectories → [Physics.md](Physics.md)
- How splitCount level is set or upgraded → [EngineUpgrade.md](EngineUpgrade.md)
- Capacity enforcement logic → [Capacity.md](Capacity.md)
- Visual spawning effect → Vertical 01 / Vertical 09
- Economy tuning of jitter magnitude → Vertical 04
