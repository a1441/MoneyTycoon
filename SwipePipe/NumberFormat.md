# Swipe Pipe — NumberFormat

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Core Mechanics agent to expand the NumberFormat element.

## Role

You are the Core Mechanics vertical agent expanding ONE element: **NumberFormat**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions, genre framing; establishes that numbers escalate to bajillions
- [Currency.md](Currency.md) — defines `BigNum { m, e }` storage type that this utility consumes

## What This Element Is

NumberFormat is a pure stateless utility — no game state, no dependencies on runtime — that converts a `BigNum` (mantissa/exponent pair) into a human-readable string suitable for display anywhere in the game. It is a hard dependency of every value rendered in Swipe Pipe: cash balances, Token values, multiplier magnitudes, upgrade costs, production rates. The formatting must be instantaneous, allocate minimally (called every frame across many boards), and be readable at a glance by an idle-game player who expects abbreviations like "1.23aa" rather than scientific notation.

## Locked Properties

- Input is always `BigNum { m: number, e: number }` — never raw float.
- Output is always a short human-readable string (target ≤ 10 characters).
- Formatting is pure: same input → same output, no side effects.
- Thresholds are applied in ascending order; the highest matching threshold wins.
- Significant digits: display exactly 2 decimal places for values ≥ 1 000 (e.g. "1.23K"), no decimals below 1 000.
- The suffix sequence never skips or reorders entries.

## Threshold Scheme

| Exponent range | Example value | Output | Suffix source |
|---|---|---|---|
| e < 3 | 847 | "847" | Raw integer |
| e = 3–5 | 1 234 000 | "1.23M" | Short-scale word |
| e = 6–8 | 1 234 000 000 | "1.23B" | Short-scale word |
| e = 9–11 | 1.23T | "1.23T" | Short-scale word |
| e = 12–13 | 1.23aa | "1.23aa" | Letter-pair sequence |
| e = 14–15 | 1.23ab | "1.23ab" | Letter-pair sequence |
| … | … | … | Continues aa→az, ba→bz, … |
| e ≥ 308 (overflow) | — | Scientific fallback | "1.23e308" |

Short-scale words: K (10³), M (10⁶), B (10⁹), T (10¹²).
Letter-pair sequence after T: aa (10¹⁵), ab (10¹⁸), ac (10²¹) … az, ba, bb … zz, then scientific fallback.
Each letter-pair step covers 3 exponent units (one three-order-of-magnitude tier).

## Open Design Questions

1. **Suffix system past "T"** — Option A: short-scale words extended (quadrillion, quintillion…) — verbose, hard to scan at high numbers. Option B: letter-pair sequence aa/ab/ac… (AdVenture Capitalist style) — compact, genre-familiar, fits ≤ 10-char budget. Option C: pure scientific notation (1.23e15) — unambiguous but breaks idle-game readability convention; players expect abbreviations.
   **Recommend Option B (letter-pair sequence).** AdVenture Capitalist and the majority of the idle genre use exactly this convention; players who play idle games already read "1.23aa" fluently. Short-scale words past "trillion" ("quadrillion", "quintillion") are too long for a currency bar. Scientific notation is accurate but aesthetically cold — it signals a spreadsheet, not a money game. Letter-pairs handle bajillions gracefully within a 10-character budget and require only 676 entries (aa–zz) before a scientific fallback that will never be reached in practice.

## Output Sections to Produce

1. **TypeScript-style interface(s)**
```typescript
interface BigNum {
  m: number; // mantissa in [1, 10) or 0
  e: number; // exponent (integer ≥ 0)
}

interface FormatOptions {
  decimalPlaces?: 0 | 1 | 2;   // default: 2 for e≥3, 0 for e<3
  forceSign?: boolean;           // prefix "+" for positive (used in delta displays)
  currencySymbol?: string;       // prepend "$" etc. (UI layer chooses; default none)
}

interface NumberFormat {
  format(value: BigNum, opts?: FormatOptions): string;
  // Convenience: parse a suffix string back to BigNum (for tests / save-file import)
  parse(s: string): BigNum | null;
}
```

2. **Invariants list**
   - `format` is a pure function: no mutations, no I/O, no randomness.
   - `format({ m: 0, e: 0 })` always returns `"0"`.
   - Negative values: prefix with `"-"` then format the absolute value.
   - Output string length ≤ 12 characters in all normal cases (suffix up to "zz").
   - `parse(format(x))` round-trips to the same display string (not necessarily same BigNum, due to rounding).
   - Suffix table is a compile-time constant array; no dynamic string building at runtime.

3. **Operations / formatting rules**
```typescript
// Pseudocode implementation contract
function format(value: BigNum, opts?: FormatOptions): string {
  if (value.m === 0) return "0";
  const negative = value.m < 0;
  const absM = Math.abs(value.m);
  const e = value.e;

  // Step 1: find tier
  const tier = SUFFIX_TABLE.findLast(t => e >= t.minExp); // e.g. { suffix: "aa", minExp: 15 }

  // Step 2: scale mantissa into tier
  const expOffset = e - tier.minExp;                   // 0, 1, or 2
  const scaled = absM * Math.pow(10, expOffset);       // [1, 1000)

  // Step 3: round to decimalPlaces
  const dp = opts?.decimalPlaces ?? (e < 3 ? 0 : 2);
  const rounded = scaled.toFixed(dp);

  // Step 4: assemble
  const sign = negative ? "-" : (opts?.forceSign ? "+" : "");
  const sym  = opts?.currencySymbol ?? "";
  return `${sign}${sym}${rounded}${tier.suffix}`;
}
```

4. **State-derivable predicates / suffix table contract**
   - `SUFFIX_TABLE: Array<{ suffix: string, minExp: number }>` — sorted ascending by `minExp`.
   - Entries: `{ "", 0 }`, `{ "K", 3 }`, `{ "M", 6 }`, `{ "B", 9 }`, `{ "T", 12 }`, then `{ "aa", 15 }`, `{ "ab", 18 }`, … `{ "zz", 2223 }`, `{ "e", 2226 }` (scientific fallback label).
   - Scientific fallback: when `e ≥ 308` (or past "zz"), emit `"${absM.toFixed(2)}e${e}"`.
   - `parse()` reverses the suffix lookup; returns `null` for unrecognized strings.

5. **Theming / data hooks**
   - `NumberFormat` has no theming hooks itself — it is a pure utility.
   - Callers (Currency HUD, Token value label, Upgrade cost badge) may pass `currencySymbol` to prepend a locale or theme symbol.
   - `Theme` may request a `compact` preset (0 decimal places) for space-constrained badges; this is passed via `FormatOptions.decimalPlaces = 0`.

## Related Elements

- [Currency.md](Currency.md) — defines `BigNum`; `NumberFormat` renders every wallet balance
- [Token.md](Token.md) — Token's carried value is formatted for in-flight label display
- [Upgrade.md](Upgrade.md) — cost badges formatted via `NumberFormat`
- [Collection.md](Collection.md) — payout pop-up text uses `NumberFormat`
- [ParallelBoards.md](ParallelBoards.md) — aggregate cash/sec display uses `NumberFormat`

## Out of Scope

- Font choice, text color, animation of number ticks → Vertical 01
- Locale-specific decimal separators (comma vs period) → Vertical 01 / platform layer
- Asset labels and icon pairing → Vertical 09
- Economy-driven display of "you need X more" → Vertical 04
