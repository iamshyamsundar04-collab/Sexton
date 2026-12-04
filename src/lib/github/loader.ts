import type { Cemetery, BranchPlot } from '../types';
import { ghFetch, batchFetch } from './client';
import { parseRepo, matchPrToBranch } from './parse';
import { computeDecay, section } from '../decay/engine';
import { stateFor } from '../decay/state';
import { fogFor } from '../decay/fog';

const MAX_BRANCHES = 40;
const CONCURRENCY = 5;

interface GhRepo {
  default_branch: string;
  name: string;
  full_name: string;
}

interface GhBranch {
  name: string;
  protected: boolean;
  commit: { sha: string };
}

interface GhCommit {
  commit: {
    committer: { date: string };
  };
}

interface GhCompare {
  ahead_by: number;
  behind_by: number;
  merge_base_commit: { sha: string };
}

interface GhPr {
  number: number;
  head: { ref: string };
  state: string;
  draft: boolean;
  updated_at: string;
  merged_at: string | null;
}

interface GhCiStatus {
  state: 'success' | 'failure' | 'pending';
}

export interface LoadProgress {
  stage: string;
  done: number;
  total: number;
}

export async function loadCemetery(
  repoInput: string,
  onProgress?: (p: LoadProgress) => void
): Promise<Cemetery> {
  const { owner, repo } = parseRepo(repoInput);
  const now = new Date().toISOString();

  onProgress?.({ stage: 'Fetching repository', done: 0, total: 1 });

  const repoData = await ghFetch<GhRepo>(`/repos/${owner}/${repo}`);
  const defaultBranch = repoData.default_branch;

  onProgress?.({ stage: 'Fetching branches', done: 0, total: 1 });

  const branches = await ghFetch<GhBranch[]>(
    `/repos/${owner}/${repo}/branches?per_page=100`
  );

  if (branches.length === 0) {
    throw {
      status: 0,
      message: 'Only the mausoleum stands. This repository has no branches.',
      kind: 'empty_repo',
    };
  }

  // Limit to MAX_BRANCHES, keeping default first
  const ordered = [
    ...branches.filter((b) => b.name === defaultBranch),
    ...branches.filter((b) => b.name !== defaultBranch).slice(0, MAX_BRANCHES - 1),
  ];

  onProgress?.({ stage: 'Fetching pull requests', done: 0, total: 1 });

  const allPrs = await ghFetch<GhPr[]>(
    `/repos/${owner}/${repo}/pulls?state=all&per_page=100`
  );

  // Enrich merged PRs
  const enrichedPrs = allPrs.map((pr) => ({
    ...pr,
    state: pr.merged_at ? 'merged' : pr.state,
  }));

  onProgress?.({ stage: 'Surveying plots', done: 0, total: ordered.length });

  // Fetch commit date + compare for each branch (batched)
  const commitPaths = ordered.map(
    (b) => `/repos/${owner}/${repo}/commits/${b.commit.sha}`
  );
  const comparePaths = ordered.map(
    (b) => `/repos/${owner}/${repo}/compare/${defaultBranch}...${b.name}`
  );

  const commits = await batchFetch<GhCommit>(commitPaths, CONCURRENCY);
  const compares = await batchFetch<GhCompare>(comparePaths, CONCURRENCY);

  onProgress?.({ stage: 'Fetching CI status', done: 0, total: ordered.length });

  // CI status for open PRs only
  const ciStatusMap = new Map<string, 'success' | 'failure' | 'pending' | null>();

  const openPrBranches = ordered.filter((b) => {
    const pr = matchPrToBranch(b.name, enrichedPrs as never);
    return pr?.state === 'open';
  });

  for (let i = 0; i < openPrBranches.length; i += CONCURRENCY) {
    const slice = openPrBranches.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (b) => {
        try {
          const status = await ghFetch<GhCiStatus>(
            `/repos/${owner}/${repo}/commits/${b.commit.sha}/status`
          );
          ciStatusMap.set(b.name, status.state);
        } catch {
          ciStatusMap.set(b.name, null);
        }
      })
    );
    onProgress?.({ stage: 'Fetching CI status', done: i + slice.length, total: openPrBranches.length });
  }

  // Build plots
  const plots: BranchPlot[] = ordered.map((b, i) => {
    const isDefault = b.name === defaultBranch;
    const isProtected = b.protected;
    const committerDate = commits[i]?.commit?.committer?.date ?? now;
    const compare = compares[i] ?? { ahead_by: 0, behind_by: 0 };

    const rawPr = matchPrToBranch(b.name, enrichedPrs as never);
    const prInput = rawPr
      ? {
          state: (rawPr.state === 'merged' ? 'merged' : rawPr.state === 'open' ? 'open' : 'closed') as
            | 'none'
            | 'open'
            | 'closed'
            | 'merged',
          draft: rawPr.draft,
          updatedAt: rawPr.updatedAt,
          ciState: ciStatusMap.get(b.name) ?? null,
        }
      : null;

    const { decay, parts } = computeDecay({
      name: b.name,
      isProtected,
      isDefault,
      lastCommitterDate: committerDate,
      behindBy: isDefault ? 0 : compare.behind_by,
      aheadBy: compare.ahead_by,
      pr: prInput,
      now,
    });

    const nowMs = new Date(now).getTime();
    const lastMs = new Date(committerDate).getTime();
    const daysDormant = Math.max(0, Math.round((nowMs - lastMs) / 864e5));

    return {
      name: b.name,
      section: section(b.name),
      isProtected,
      isDefault,
      lastCommitDate: committerDate,
      daysDormant,
      behindBy: isDefault ? 0 : compare.behind_by,
      aheadBy: compare.ahead_by,
      pr: rawPr
        ? {
            number: rawPr.number,
            state: rawPr.state as 'open' | 'closed' | 'merged',
            draft: rawPr.draft,
            updatedAt: rawPr.updatedAt,
            ciState: ciStatusMap.get(b.name) ?? null,
          }
        : null,
      decay,
      parts,
      state: stateFor(decay, isProtected, isDefault),
    };
  });

  return {
    repo: `${owner}/${repo}`,
    surveyedAt: now.slice(0, 10),
    fog: fogFor(plots),
    plots,
  };
}
