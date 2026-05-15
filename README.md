# Money Tycoon — Swipe Pipe

**Swipe Pipe** is a mobile idle/incremental game: a Pachinko + Idle-Tycoon hybrid with
an active swipe mechanic and a digi-merge multiplier system.

> Pipes accumulate money over time. You **swipe** a pipe to eject its value as falling
> tokens that bounce through a pachinko field of multiplier **gears**, get multiplied,
> and land as Cash. On the "Upgrade Multipliers" screen you spend Cash/Gold/Rewarded-Video
> to **Add Random Numbers**, **merge** equal tiles into higher tiers (digi-merge / "Eleven"),
> and **place** them as gears that both multiply tokens and speed up production. Clear a
> Level's Cash target to advance — the cleared board keeps running in parallel forever.
> Total production = the active board + every cleared board, stacked.

## Repository Layout

```
SwipePipe/        The game's prompt-graph — 26 markdown pages + an interactive graph
  Overview.md       ← START HERE. Read top-to-bottom for the whole game.
  GameSpec_SwipePipe.md   Pipeline entry spec
  <Element>.md      24 element prompt pages (Pipe, Swipe, Merge, ParallelBoards, …)
  Graph.html        Interactive dependency-graph visualization (open in a browser)
Docs/             Referenced framework files the prompt pages link to
  SemanticDictionary/Glossary.md
  Verticals/00_SharedInterfaces.md          (the IMechanic contract)
  Verticals/02_CoreMechanics/MechanicCatalog.md
  Templates/GameSpec_Template.md
```

## How to Read This

This is a **prompt-graph**: each `SwipePipe/*.md` page is a self-contained prompt that an
AI agent expands into a full spec for one element. Start at
[`SwipePipe/Overview.md`](SwipePipe/Overview.md) — it contains the core loop, the locked
design decisions, and the element index in recommended reading order.

To see the structure visually, open `SwipePipe/Graph.html` in a browser (or serve the
folder over `http://localhost`), then drag nodes / hover to isolate dependencies.

## Notes

- The `Docs/` files are reference copies of the parent AI Game Engine framework so the
  prompt pages' `../Docs/...` links resolve standalone. Their own deeper cross-links
  (to other framework docs not needed by Swipe Pipe) are intentionally not included.
- Scope of these pages: Core Mechanic design (Vertical 02). UI shell, economy tuning,
  monetization, LiveOps, and asset production are deferred to their respective verticals.
