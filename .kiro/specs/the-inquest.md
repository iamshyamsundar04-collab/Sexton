# Spec 05 · the-inquest

Build The Inquest tab: find and resolve merge conflicts between open PR branches and the default branch.

## Requirements

- Find candidates: open PRs whose `mergeable_state` is "dirty"
- For each conflicted file fetch BASE, OURS (default), THEIRS (branch) contents
- Run 3-way merge with node-diff3. Non-overlapping changes merge automatically
- Each overlapping hunk becomes a testimony card: keep main's / keep branch's / keep both / edit
- Never drop a side silently. Verdict button disabled until every hunk has a decision
- Before committing: verify no conflict markers remain; if `.json`, JSON.parse must pass
- Commit resolved file to new branch `sexton/inquest/{branch}` via PUT /contents
- Open PR "Inquest: resolve {file}" against the original branch. Never write to the original branch
- Without token: show resolution as downloadable patch
- Log every step in the Ledger
