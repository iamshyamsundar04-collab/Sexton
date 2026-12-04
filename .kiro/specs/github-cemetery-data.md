# Spec 03 · github-cemetery-data

Build `src/lib/github/`: load a repo's branches as decay-engine inputs from the GitHub REST API (browser fetch).

## Requirements

- Parse "owner/repo" or a github.com URL
- Optional token from sessionStorage (`Authorization: Bearer`). Never logged, never sent anywhere except api.github.com
- `GET /repos/{o}/{r}` for default_branch
- `GET /repos/{o}/{r}/branches?per_page=100`
- For each branch (max 40, concurrency 5): commit date via `/commits/{sha}`; ahead/behind via `/compare/{default}...{branch}`
- `GET /repos/{o}/{r}/pulls?state=all&per_page=100` once; match by `head.ref`; CI status for open PRs
- Track `x-ratelimit-remaining`; expose to UI; on 403/429 show "out of API calls, add a token"
- Error states: repo not found, private without token, empty repo — each with its own UI message
- Built-in offline demo dataset behind "Try the demo cemetery" button
- Unit tests: URL parser, PR-to-branch matching with fixtures
