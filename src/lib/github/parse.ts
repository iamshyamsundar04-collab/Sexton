/** Parse "owner/repo" or a full github.com URL into { owner, repo } */
export function parseRepo(input: string): { owner: string; repo: string } {
  const trimmed = input.trim().replace(/\/$/, '');

  // Full URL: https://github.com/owner/repo
  const urlMatch = trimmed.match(
    /^(?:https?:\/\/)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/
  );
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }

  // Short form: owner/repo
  const shortMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }

  throw new Error(`Cannot parse "${input}" as owner/repo or github.com URL.`);
}

/** Match pull requests to branches by head ref name */
export function matchPrToBranch(
  branchName: string,
  prs: Array<{ number: number; head: { ref: string }; state: string; draft: boolean; updated_at: string }>
): { number: number; state: 'open' | 'closed' | 'merged'; draft: boolean; updatedAt: string } | null {
  const pr = prs.find((p) => p.head.ref === branchName);
  if (!pr) return null;

  // GitHub REST: merged PRs have state "closed" with merged_at set.
  // We receive merged_at separately; default closed to closed.
  const state: 'open' | 'closed' | 'merged' =
    pr.state === 'open' ? 'open' : 'closed';

  return {
    number: pr.number,
    state,
    draft: pr.draft ?? false,
    updatedAt: pr.updated_at,
  };
}
