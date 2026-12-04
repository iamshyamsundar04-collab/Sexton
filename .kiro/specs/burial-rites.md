# Spec 04 · burial-rites

Build `src/lib/rites/` with a pure safety gate and thin API actions, then wire them to rite buttons.

## Safety gate (pure, property-tested)

Given branch facts, return `allow | refuse(reason) | confirm(reason)`:
- refuse: protected or default branch ("Consecrated ground.")
- refuse: has an open PR ("A service is still being held: PR #n is open.")
- confirm: aheadBy > 0, requiring the user to type the branch name
- allow: aheadBy === 0 and no open PR

Property tests: gate never returns allow for protected/default or open-PR branches, for any generated input.

## Actions

**Inter**: gate → create archive tag `refs/tags/sexton/archive/{branch}-{yyyymmddHHMM}` → only on success, delete branch → burial animation, recompute fog, add Burial Register entry, show Exhume toast for 10s.

**Exhume**: restore branch from archive tag sha.

**Tend**: POST `/merges {base: branch, head: default}`; on 409 conflict send to The Inquest.

**Read-only mode** (no token): rites show dry-run in Ledger, labelled "dry run".

Every step writes a Ledger line, including refusals.
