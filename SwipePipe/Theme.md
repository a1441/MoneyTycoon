# Swipe Pipe — Theme

> Prompt page in the Swipe Pipe semantic net.
> Feed to the Theme/Asset agent to expand the Theme element.

## Role

You are the Theme/Asset vertical agent expanding ONE element: **Theme**. Do not expand sibling elements — they have their own pages.

## Reads First

- [Overview.md](Overview.md) — locked decisions; launch skin is "industrial money foundry"; mechanic is theme-agnostic
- [Pipe.md](Pipe.md) — the accumulator element; Theme skins it
- [Token.md](Token.md) — the falling value unit; Theme skins it (color, size, glow by magnitude tier)
- [PachinkoField.md](PachinkoField.md) — the playfield; Theme skins pegs and background
- [MultiplierSlot.md](MultiplierSlot.md) — the value-transformer node; Theme skins it as a gear/cog
- [Merge.md](Merge.md) — Theme skins merge tiles, the tray grid, and the "Add Random Numbers" lever
- [Collection.md](Collection.md) — the landing/payout moment; Theme triggers collection particle effect

## What This Element Is

Theme is the skinning contract that maps every mechanic element to a set of AssetKeys — sprite identifiers, audio cue identifiers, particle preset identifiers — without any code change to the mechanic. The mechanic emits generic identifiers (Pipe, Token, Peg, MultiplierSlot); Theme resolves them to actual rendered assets through a layered lookup: AB variant → Polish skin → Placeholder fallback. The Placeholder layer is auto-generated from colored shapes and system beeps, making the game fully play-testable from commit zero without any artist involvement. The launch Polish skin is the "industrial money foundry": brass valves, glowing coin-slugs, riveted pegs, pressure-gauge multipliers. A second skin can be dropped in by replacing one Theme data file with no engine or mechanic modification.

## Locked Properties

- Theme resolution uses a strict three-layer fallback: AB variant → Polish → Placeholder.
- Placeholder assets are generated at runtime from deterministic parameters (shape type, color, beep frequency) — never missing, never null.
- AssetKeys are opaque strings; mechanic code never constructs or parses AssetKey values.
- The mechanic exposes `ThemeContext` data hooks; the Theme layer reads them and resolves assets.
- A complete theme definition is a single serializable data file (JSON/YAML); no code change required to add a theme.
- Token visual treatment must encode magnitude tier as a readable visual property (see Open Design Question).

## Launch Skin — Industrial Money Foundry

| Mechanic element | Polish asset description | Placeholder fallback |
|---|---|---|
| Pipe | Brass funnel/valve with ribbed neck, animated fill gauge, and an on-board Cash price tag when buyable | Gray funnel + fill bar + "$N" label |
| Token | Glowing coin-slug; color/size by magnitude tier | Colored circle; radius by magnitude tier |
| Peg | Copper rivet on dark metal plate | Small white circle on dark background |
| MultiplierSlot (gear) | Rotating brass **gear/cog**; label shows "×M"; size/spin scale with factor tier | Yellow cog outline with "×M" text label |
| Merge tile | Numbered stamped-metal chip; tier shown as value + color | Colored rounded square with tier number |
| Merge tray | Riveted tray grid of cells; "Add Random Numbers" lever | Grid of empty boxes + labeled button |
| Collection zone | Conveyor-belt collector with coin landing sound | Dark rectangle; soft beep on Token arrival |
| Background (PachinkoField) | Industrial foundry wall — pipes, steam vents, riveted panels | Solid dark gray |
| Cash earn pop-up text | Stamped-metal number burst | White text with drop shadow |
| Level-complete effect | Steam whistle + coin shower particle | System beep + white flash |

## Token Magnitude Tiers (launch skin)

Mechanic context provides `token.displayTier` (integer 0–4, derived from Token's carried value exponent range). Theme maps each tier to a visual treatment:

| Tier | Exponent range | Polish: color | Polish: glow | Placeholder: color |
|---|---|---|---|---|
| 0 | e < 3 | Copper | None | Gray circle |
| 1 | 3 ≤ e < 6 | Brass/yellow | Soft | Yellow circle |
| 2 | 6 ≤ e < 9 | Bronze/orange | Medium | Orange circle |
| 3 | 9 ≤ e < 12 | Gold | Strong | Red circle |
| 4 | e ≥ 12 | White-hot gold | Pulsing | White circle |

## Open Design Questions

1. **How Token magnitude maps to visual treatment** — Option A: color tiers only (hue shifts across the 5 tiers) — readable from across the screen, colorblind concern. Option B: size scaling (Token radius grows with magnitude) — intuitive but large tokens occlude the field and break physics feel at high tiers. Option C: glow intensity + color together (color tier + additive glow that intensifies with tier) — layered signals, each independently readable, does not inflate the Token's physical footprint.
   **Recommend Option C (glow intensity + color together).** In a Pachinko field with many simultaneous tokens, size-scaling conflicts with gameplay because a huge token blocks sight lines and feels physically inconsistent with the light-arcade physics contract. Color alone is a single channel and fails for colorblind players (about 8% of males). Combining a distinct color per tier with an additive glow that scales smoothly with tier gives two redundant visual signals: players identify tier instantly by hue at low tier and by "brightness" at high tier. This is the pattern used in Peglin and similar Plinko-adjacent games. The Placeholder fallback reproduces the same signal via radius (acceptable in placeholder-only context where colorblindness tooling is not yet applied).

## Output Sections to Produce

1. **TypeScript-style interface(s)**
```typescript
type AssetKey = string; // opaque; resolved by asset loader

interface PlaceholderSpec {
  shape:         'circle' | 'rect' | 'roundRect';
  colorHex:      string;   // e.g. "#FF8800"
  widthPx:       number;
  heightPx:      number;
  label?:        string;   // text drawn on shape, if any
  beepHz?:       number;   // system beep frequency on activation; 0 = silent
}

interface ThemeAssetEntry {
  spriteKey:     AssetKey | null;   // null triggers placeholder
  audioKey:      AssetKey | null;
  particleKey:   AssetKey | null;
  placeholder:   PlaceholderSpec;   // always present; used when spriteKey is null
}

interface TokenTierEntry extends ThemeAssetEntry {
  tier:          number;            // 0–4
  glowIntensity: number;            // 0.0–1.0 for additive glow shader param
}

interface ThemeDefinition {
  id:              string;           // e.g. "foundry", "space", "candy"
  displayName:     string;
  pipe:            ThemeAssetEntry;
  peg:             ThemeAssetEntry;
  multiplierSlot:  ThemeAssetEntry;
  collectionZone:  ThemeAssetEntry;
  background:      ThemeAssetEntry;
  cashPopText:     ThemeAssetEntry;
  levelComplete:   ThemeAssetEntry;
  tokenTiers:      TokenTierEntry[]; // length = 5 (tiers 0–4)
}

interface ThemeContext {
  // Data hooks the mechanic exposes; Theme reads these, never writes them
  tokenDisplayTier(tokenValue: BigNum): number;  // 0–4
  multiplierLabel(multiplier: number): string;   // "×2", "×10", etc.
  pipeFilledFraction(pipe: Pipe): number;         // 0.0–1.0
}
```

2. **Invariants list**
   - Every `ThemeAssetEntry.placeholder` is non-null; the game renders a colored shape if `spriteKey` is null.
   - `tokenTiers` always has exactly 5 entries (tiers 0–4), no gaps.
   - `glowIntensity` is in [0.0, 1.0]; values outside this range are clamped by the renderer.
   - A `ThemeDefinition` with all sprite/audio/particle keys null is a valid Placeholder-only theme.
   - Theme resolution never calls into mechanic state-mutation methods.
   - AB variant theme overrides only specific keys; unoverridden keys fall through to the Polish layer.

3. **Operations / formatting rules**
```typescript
interface ThemeService {
  // Theme management
  loadTheme(def: ThemeDefinition): void;
  loadABOverride(partial: Partial<ThemeDefinition>): void; // overrides specific keys
  getActiveTheme(): Readonly<ThemeDefinition>;

  // Resolution (three-layer fallback: AB → Polish → Placeholder)
  resolveSprite(key: keyof ThemeDefinition | 'tokenTier', tier?: number): AssetKey | PlaceholderSpec;
  resolveAudio(key: keyof ThemeDefinition | 'tokenTier', tier?: number): AssetKey | null;
  resolveParticle(key: keyof ThemeDefinition | 'tokenTier', tier?: number): AssetKey | null;

  // Context helpers
  tokenDisplayTier(tokenValue: BigNum): number;  // maps BigNum exponent to 0–4
}
```

4. **State-derivable predicates / event schema**
   - `isPlaceholderActive(key)` → `resolveSprite(key)` returns a `PlaceholderSpec` (i.e. `spriteKey` is null at all layers)
   - `allAssetsResolved()` → all keys return non-null `AssetKey` (no placeholder active) — used by QA tooling
   - No events emitted by Theme; it is a read-only resolver from the mechanic's perspective.

5. **Theming / data hooks** (this section is the primary deliverable for the Theme/Asset agent)
   - `ThemeContext.tokenDisplayTier(tokenValue)` — call with the Token's `BigNum` carried value; returns 0–4 for visual tier selection.
   - `ThemeContext.pipeFilledFraction(pipe)` — returns 0.0–1.0 for animated fill gauge on the Pipe sprite.
   - `ThemeContext.multiplierLabel(multiplier)` — returns the formatted "×N" string for the MultiplierSlot label overlay.
   - HUD cash balance formatted via `NumberFormat.format(wallet.cash)` — no Theme hook needed; plain text.
   - Audio trigger points: Token landing → `collectionZone.audioKey`; Level complete → `levelComplete.audioKey`; Pipe ejection → `pipe.audioKey`.

## Related Elements

- [Pipe.md](Pipe.md) — skinned by `theme.pipe`; fill gauge driven by `ThemeContext.pipeFilledFraction`
- [Token.md](Token.md) — skinned by `theme.tokenTiers[tier]`; tier from `ThemeContext.tokenDisplayTier`
- [PachinkoField.md](PachinkoField.md) — background and peg skins from `theme.background` and `theme.peg`
- [MultiplierSlot.md](MultiplierSlot.md) — skinned by `theme.multiplierSlot` (gear); label from `ThemeContext.multiplierLabel`
- [Merge.md](Merge.md) — skinned by `theme.mergeTile` / `theme.mergeTray`; tier from `ThemeContext.tileTier`
- [Collection.md](Collection.md) — landing effect from `theme.collectionZone`; cash pop from `theme.cashPopText`
- [Currency.md](Currency.md) — provides `BigNum` values that `ThemeContext.tokenDisplayTier` reads

## Out of Scope

- Actual asset production (sprite sheets, audio files, particle configs) → Vertical 09
- AB test assignment logic (which players see which AB theme variant) → Vertical 07
- UI chrome theming (buttons, currency bar, navigation) → Vertical 01
- Economy-driven visual feedback (e.g. "you can afford this upgrade" highlight) → Vertical 04
- LiveOps seasonal skin deployment and scheduling → Vertical 06
