# Spec 01 · graveyard-view

Build the core screen of Sexton: an engraved Victorian cemetery survey plan of a git repository, drawn from a built-in demo dataset. Follow .kiro/steering/brand.md for palette, type and voice.

## Requirements

- Display branches as headstone SVGs grouped into sections A–D by prefix (feat/, fix/, chore/, other)
- Six headstone states: fresh (0–19), weathered (20–49), mossy (50–74), failing (75–94), collapsed (95–100), mausoleum (protected/default)
- Each plot is a `<button>` with `aria-label="{branch}, decay {n}, {state}"`
- Arrow key navigation between plots; visible tallow focus ring
- Death Certificate rail: state, days dormant, decay score, four weighted part bars, epitaph in the Sexton voice
- Fog layer (canvas) at opacity = fog Φ; slow 40s drift; static when prefers-reduced-motion
- Header: Sexton wordmark, Restless count, Plots surveyed, Fog Φ with tallow meter
- Data contract: `src/lib/types.ts` exports `BranchPlot`, `Cemetery`, `DecayState`, `Section`
- `stateFor(decay, isProtected, isDefault)` and `fogFor(plots)` as pure functions in `src/lib/decay/`
- Demo fixture in `src/data/demoCemetery.ts` — 10 branches, states computed by the pure functions
- Unit tests: `stateFor` at every boundary; `fogFor` for empty/all-protected/fixture; epitaph never empty, never contains `!`

## Out of scope

GitHub API, repo input, token field, rite buttons, tabs, routing, sound, loading animations.
