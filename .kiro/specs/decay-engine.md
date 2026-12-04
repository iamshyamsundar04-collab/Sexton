# Spec 02 · decay-engine

Build a pure TypeScript decay engine in `src/lib/decay/` for Sexton.

## Requirements

Input per branch: `{ name, isProtected, isDefault, lastCommitterDate, behindBy, aheadBy, pr, now }`

- Protected or default branches always score 0 and have state `mausoleum`
- Use committer date, never author date
- `ageScore = min(100, daysDormant/90*100)` weight 0.40
- `divergenceScore = min(100, behindBy/50*100)` weight 0.25
- `prScore`: closed-unmerged 100; open with CI failure older than 14 days 80; open draft not updated 30+ days 60; otherwise 10. Weight 0.20
- `mergeScore = 100` if `aheadBy === 0` else 30. Weight 0.15
- `decay = round(min(100, weighted sum))`. Return four weighted parts too (the death certificate)
- States: 0–19 fresh, 20–49 weathered, 50–74 mossy, 75–94 failing, 95–100 collapsed
- `fog(branches) = 0.15 + 0.75 * mean(decay/100)` over non-protected branches; 0.15 when none
- `section(name)`: feat/ → A, fix/ or hotfix/ → B, chore/ → C, else D

## Property-based tests (fast-check)

1. decay always integer in [0, 100]
2. protected/default always 0
3. monotonic: increasing daysDormant or behindBy never decreases decay
4. deterministic: same input, same output
5. fog always within [0.15, 0.90]
6. weighted parts sum to unrounded score
