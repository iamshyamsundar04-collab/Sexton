import { diff3Merge } from 'node-diff3';

export type HunkKind = 'ok' | 'conflict';

export interface OkHunk {
  kind: 'ok';
  lines: string[];
}

export interface ConflictHunk {
  kind: 'conflict';
  id: number;
  oursLines: string[];   // from default branch (OURS)
  theirsLines: string[]; // from PR branch (THEIRS)
  verdict: 'ours' | 'theirs' | 'both' | 'edit' | null;
  editedLines?: string[];
}

export type Hunk = OkHunk | ConflictHunk;

export interface MergeResult {
  hunks: Hunk[];
  conflictCount: number;
}

/**
 * Run a 3-way merge.
 * @param base   common ancestor lines
 * @param ours   default branch lines
 * @param theirs PR branch lines
 */
export function threeWayMerge(
  base: string[],
  ours: string[],
  theirs: string[]
): MergeResult {
  // diff3Merge return type has 'conflict.a/b' as T[] but bundler-mode tsc
  // sees them as T[] | undefined — cast the whole result to avoid the error.
  const regions = diff3Merge(ours, base, theirs) as Array<{
    ok?: string[];
    conflict?: { a: string[]; b: string[] };
  }>;
  const hunks: Hunk[] = [];
  let conflictId = 0;

  for (const region of regions) {
    if ('ok' in region && region.ok) {
      hunks.push({ kind: 'ok', lines: region.ok });
    } else if ('conflict' in region && region.conflict) {
      const a: string[] = region.conflict.a;
      const b: string[] = region.conflict.b;
      hunks.push({
        kind: 'conflict',
        id: conflictId++,
        oursLines: a,
        theirsLines: b,
        verdict: null,
      });
    }
  }

  return { hunks, conflictCount: conflictId };
}

/** Check whether resolved lines contain conflict markers */
export function hasConflictMarkers(lines: string[]): boolean {
  return lines.some(
    (l) =>
      l.startsWith('<<<<<<<') ||
      l.startsWith('=======') ||
      l.startsWith('>>>>>>>')
  );
}

/** Flatten resolved hunks into final file lines. Returns null if any unresolved. */
export function resolveHunks(hunks: Hunk[]): string[] | null {
  const out: string[] = [];
  for (const h of hunks) {
    if (h.kind === 'ok') {
      out.push(...h.lines);
    } else {
      if (h.verdict === null) return null;
      if (h.verdict === 'ours') out.push(...h.oursLines);
      else if (h.verdict === 'theirs') out.push(...h.theirsLines);
      else if (h.verdict === 'both') out.push(...h.oursLines, ...h.theirsLines);
      else if (h.verdict === 'edit' && h.editedLines) out.push(...h.editedLines);
    }
  }
  return out;
}

/** Try JSON.parse on the content; return error message or null if valid */
export function validateJson(content: string): string | null {
  try {
    JSON.parse(content);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}
