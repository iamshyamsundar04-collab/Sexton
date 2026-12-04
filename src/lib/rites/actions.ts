import { ghFetch } from '../github/client';
import { ledgerAppend } from './ledger';

/** Format: refs/tags/sexton/archive/{branch}-{yyyymmddHHMM} */
function archiveTagName(branch: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp =
    now.getFullYear().toString() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes());
  const safeBranch = branch.replace(/\//g, '-');
  return `sexton/archive/${safeBranch}-${stamp}`;
}

export interface InterResult {
  archiveTag: string;
}

export async function interBranch(
  owner: string,
  repo: string,
  branch: string,
  sha: string,
  dryRun: boolean
): Promise<InterResult> {
  const tagName = archiveTagName(branch);

  if (dryRun) {
    ledgerAppend('rite', `[dry run] Would create archive tag refs/tags/${tagName} at ${sha.slice(0, 7)}`);
    ledgerAppend('rite', `[dry run] Would delete refs/heads/${branch}`);
    return { archiveTag: tagName };
  }

  ledgerAppend('api', `Creating archive tag refs/tags/${tagName}`);
  await ghFetch<unknown>(`/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    body: JSON.stringify({ ref: `refs/tags/${tagName}`, sha }),
  });
  ledgerAppend('rite', `Archive saved: refs/tags/${tagName}`);

  ledgerAppend('api', `Deleting branch refs/heads/${branch}`);
  await ghFetch<unknown>(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
    method: 'DELETE',
  });
  ledgerAppend('rite', `Interred: ${branch}`);

  return { archiveTag: tagName };
}

export async function exhumeBranch(
  owner: string,
  repo: string,
  branch: string,
  archiveTag: string,
  dryRun: boolean
): Promise<void> {
  if (dryRun) {
    ledgerAppend('rite', `[dry run] Would restore ${branch} from refs/tags/${archiveTag}`);
    return;
  }

  ledgerAppend('api', `Fetching archive tag refs/tags/${archiveTag}`);
  const tagRef = await ghFetch<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/refs/tags/${archiveTag}`
  );
  const sha = tagRef.object.sha;

  ledgerAppend('api', `Restoring branch refs/heads/${branch}`);
  await ghFetch<unknown>(`/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha }),
  });
  ledgerAppend('rite', `Exhumed: ${branch} restored from archive`);
}

export async function tendBranch(
  owner: string,
  repo: string,
  branch: string,
  defaultBranch: string,
  dryRun: boolean
): Promise<'merged' | 'conflict' | 'noop'> {
  if (dryRun) {
    ledgerAppend('rite', `[dry run] Would merge ${defaultBranch} into ${branch}`);
    return 'merged';
  }

  ledgerAppend('api', `Tending ${branch} with ${defaultBranch}`);
  try {
    const result = await ghFetch<{ sha: string | null }>(
      `/repos/${owner}/${repo}/merges`,
      {
        method: 'POST',
        body: JSON.stringify({ base: branch, head: defaultBranch }),
      }
    );
    if (result.sha === null) {
      ledgerAppend('rite', `Tend: ${branch} already up to date`);
      return 'noop';
    }
    ledgerAppend('rite', `Tended: ${defaultBranch} merged into ${branch}`);
    return 'merged';
  } catch (err) {
    const e = err as { status?: number };
    if (e.status === 409) {
      ledgerAppend('rite', `Conflict: ${branch} requires The Inquest`);
      return 'conflict';
    }
    throw err;
  }
}
