# Sexton

*Every dead branch deserves a headstone, a death certificate and a decent burial.*

Sexton turns your GitHub repository into a Victorian cemetery survey plan. Every branch becomes a headstone that weathers with neglect, the fog thickens with your repo's tech debt, and a careful parish gravedigger helps you inter what's dead and revive what isn't — without ever losing work.

**Live app:** https://sexton-eosin.vercel.app/ 
**Demo video:** https://youtu.be/g-3OPANkGjw?si=vyaZtYw6WpB_zy3I
**Built for Kiroween 2026 · Costume Contest**

---

## Features

- **Cemetery plan.** Branches are grouped by prefix into sections A–D (feat, fix, chore, other). Plot numbers are PR numbers. Protected branches stand as mausoleums that never decay.
- **Decay you can read.** Each headstone weathers by a 0–100 score built from four facts: dormancy, divergence from main, PR state and merge state. Cracks, moss, a failing candle and a collapsed slab are the score, not decoration. The Death Certificate shows the full breakdown.
- **Fog of tech debt.** Fog density is the repo-wide mean decay. Cleaning up branches literally clears the air.
- **Rites, safely.** *Inter* deletes a branch only after saving an archive tag. *Exhume* restores it from the archive. *Tend* merges main into a branch. Protected branches and branches with open PRs are refused outright.
- **The Inquest.** Three-way merge for conflicted PRs. Every overlapping hunk needs an explicit verdict (keep main, keep branch, keep both, or edit). The resolution lands on a new branch as a PR — never written to yours.
- **Burial Register and Ledger.** Every API call, refusal and burial is logged in the Ledger. Every burial is recorded in the Register with an Exhume button.
- **Works without a token** in read-only mode. Includes a built-in demo cemetery for instant preview.

---

## Try it

1. Open the live app and click **Demo cemetery**, or enter any public `owner/repo`.
2. To perform rites (Inter, Exhume, Tend, The Inquest), add a fine-grained GitHub token with *Contents: read & write* and *Pull requests: read & write* on that repo. It stays in your browser session only — never logged, never sent anywhere except `api.github.com`.

---

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 56 tests (Vitest + fast-check)
```

---

## Project structure

```
src/lib/decay/      pure decay scoring, states, fog
src/lib/github/     API client, branch loader, rate-limit handling
src/lib/rites/      inter, exhume, tend, safety gate, ledger
src/lib/inquest/    3-way merge (node-diff3), hunk classification, marker check
src/components/     CemeteryPlan, Headstone, FogLayer, DeathCertificate,
                    RiteButtons, ConfirmDialog, ExhumeToast,
                    Ledger, BurialRegister, Inquest, RepoInput, Header
src/copy/           all user-facing strings, in the Sexton voice
src/data/           built-in demo cemetery fixture
tests/              *.test.ts and *.property.test.ts
.kiro/steering/     product, tech, structure, brand
.kiro/hooks/        decay-guardian, gate-keeper, voice-check, readme-sync
```

---

## How it was built with Kiro

**Spec-driven.** Five Kiro specs in dependency order: `graveyard-view`, `decay-engine`, `github-cemetery-data`, `burial-rites`, `the-inquest`. For each, rules and invariants were written as a prompt; Kiro generated EARS-style requirements, then a design, then a task list. Safety rules lived in the requirements from the start, so later specs couldn't quietly break them.

**Steering.** Four steering files in `.kiro/steering/`: `product.md` (every spooky element must carry information), `tech.md` (frontend-only, token in sessionStorage, fast-check), `structure.md` (pure logic in `src/lib`) and `brand.md`. `brand.md` is scoped with `fileMatch` to components and copy — it kept the look away from the generic neon-and-pumpkins aesthetic and held all copy to one consistent voice without repeating instructions in every prompt.

**Agent hooks.** *Decay guardian* runs the decay test suite on every save in `src/lib/decay` and fixes code without weakening tests. *Gate keeper* reviews every change to the rites module and verifies that deletion always creates an archive tag first and never touches protected or open-PR branches. *Voice check* rewrites off-brand strings. *README sync* keeps docs aligned with the specs.

**Property-based testing.** `fast-check` was used for the decay engine (always 0–100, protected always 0, monotonic, fog bounded) and the safety gate (never allows deleting a protected, default or open-PR branch for any generated input). 56 tests total across 5 test files.

**Tech:** React 18, TypeScript (strict), Vite, Tailwind CSS v4, Vitest, fast-check, node-diff3, GitHub REST API, Vercel.

---

## License

MIT
