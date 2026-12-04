import { ghFetch } from '../github/client';
import { ledgerAppend } from '../rites/ledger';

export interface ConflictFile {
  path: string;
  baseContent: string;
  oursContent: string;   // default branch
  theirsContent: string; // PR branch
}

export interface InquestCandidate {
  prNumber: number;
  branch: string;
  title: string;
  files: ConflictFile[];
  mergeSha: string; // merge-base sha from compare
}

interface GhPrDetail {
  number: number;
  head: { ref: string; sha: string };
  base: { ref: string; sha: string };
  title: string;
  mergeable_state: string;
}

interface GhCompare {
  merge_base_commit: { sha: string };
  files: Array<{ filename: string; status: string }>;
}

interface GhContent {
  content: string; // base64
  encoding: string;
}

function b64decode(s: string): string {
  // base64 from GitHub may have newlines
  return atob(s.replace(/\s/g, ''));
}

async function fetchContent(
  owner: string,
  repo: string,
  path: string,
  ref: string
): Promise<string> {
  try {
    const data = await ghFetch<GhContent>(
      `/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${ref}`
    );
    if (data.encoding === 'base64') return b64decode(data.content);
    return data.content;
  } catch {
    return '';
  }
}

export async function loadInquestCandidates(
  owner: string,
  repo: string,
  defaultBranch: string,
  openPrNumbers: number[]
): Promise<InquestCandidate[]> {
  ledgerAppend('api', 'The Inquest: checking open PRs for conflicts');
  const candidates: InquestCandidate[] = [];

  for (const num of openPrNumbers) {
    let pr: GhPrDetail;
    try {
      pr = await ghFetch<GhPrDetail>(`/repos/${owner}/${repo}/pulls/${num}`);
    } catch {
      continue;
    }

    if (pr.mergeable_state !== 'dirty') continue;
    ledgerAppend('api', `Inquest: PR #${num} (${pr.head.ref}) has conflicts`);

    let compare: GhCompare;
    try {
      compare = await ghFetch<GhCompare>(
        `/repos/${owner}/${repo}/compare/${defaultBranch}...${pr.head.ref}`
      );
    } catch {
      continue;
    }

    const mergeSha = compare.merge_base_commit.sha;

    // Find files touched on both sides (potential conflicts)
    const files: ConflictFile[] = [];
    for (const f of compare.files) {
      if (f.status === 'modified' || f.status === 'added') {
        const [base, ours, theirs] = await Promise.all([
          fetchContent(owner, repo, f.filename, mergeSha),
          fetchContent(owner, repo, f.filename, defaultBranch),
          fetchContent(owner, repo, f.filename, pr.head.ref),
        ]);
        ledgerAppend('api', `Inquest: fetched ${f.filename} (base/ours/theirs)`);
        files.push({ path: f.filename, baseContent: base, oursContent: ours, theirsContent: theirs });
      }
    }

    if (files.length > 0) {
      candidates.push({
        prNumber: num,
        branch: pr.head.ref,
        title: pr.title,
        files,
        mergeSha,
      });
    }
  }

  return candidates;
}

export async function commitResolution(
  owner: string,
  repo: string,
  branch: string,
  prNumber: number,
  path: string,
  content: string,
  defaultBranch: string
): Promise<string> {
  // 1. Create a new branch sexton/inquest/{branch}
  const newBranch = `sexton/inquest/${branch.replace(/\//g, '-')}`;
  ledgerAppend('api', `Inquest: creating branch ${newBranch}`);

  // Get default branch sha
  const ref = await ghFetch<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/refs/heads/${defaultBranch}`
  );
  const sha = ref.object.sha;

  // Create new branch from default
  try {
    await ghFetch(`/repos/${owner}/${repo}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha }),
    } as never);
  } catch {
    // Branch may already exist — continue
  }

  // 2. Get current file sha on new branch (needed for PUT /contents)
  let fileSha: string | undefined;
  try {
    const existing = await ghFetch<{ sha: string }>(
      `/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${newBranch}`
    );
    fileSha = existing.sha;
  } catch {
    // File may not exist on new branch yet
  }

  // 3. Commit resolved content
  ledgerAppend('api', `Inquest: committing resolution of ${path}`);
  const body: Record<string, unknown> = {
    message: `inquest: resolve ${path}`,
    content: btoa(content),
    branch: newBranch,
  };
  if (fileSha) body.sha = fileSha;

  await ghFetch(`/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  } as never);

  // 4. Open PR against original branch
  ledgerAppend('api', `Inquest: opening PR against ${branch}`);
  const prResult = await ghFetch<{ html_url: string }>(
    `/repos/${owner}/${repo}/pulls`,
    {
      method: 'POST',
      body: JSON.stringify({
        title: `Inquest: resolve ${path}`,
        head: newBranch,
        base: branch,
        body: `Resolution of merge conflict in \`${path}\` from PR #${prNumber}, prepared by Sexton's Inquest.`,
      }),
    } as never
  );

  ledgerAppend('rite', `Inquest: PR opened — ${prResult.html_url}`);
  return prResult.html_url;
}
