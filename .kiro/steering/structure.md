---
inclusion: always
---
# Structure
src/lib/decay/      pure decay scoring + states + fog (spec: decay-engine)
src/lib/github/     API client, branch facts loader, rate-limit handling
src/lib/rites/      inter, exhume, tend, safety gate (pure gate + thin API calls)
src/lib/inquest/    3-way merge (node-diff3), hunk classification, marker check
src/components/     CemeteryPlan, Headstone, FogCanvas, DeathCertificate, Ledger, Inquest, BurialRegister
src/copy/           all user-facing strings, in the Sexton voice
tests/              *.test.ts and *.property.test.ts
