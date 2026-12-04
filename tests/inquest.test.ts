import { describe, it, expect } from 'vitest';
import {
  threeWayMerge,
  resolveHunks,
  hasConflictMarkers,
  validateJson,
} from '../src/lib/inquest/merge';

describe('threeWayMerge', () => {
  it('no conflict when only one side changed', () => {
    const base = ['line1', 'line2', 'line3'];
    const ours = ['line1', 'CHANGED', 'line3'];
    const theirs = ['line1', 'line2', 'line3'];
    const { hunks, conflictCount } = threeWayMerge(base, ours, theirs);
    expect(conflictCount).toBe(0);
    const resolved = resolveHunks(hunks);
    expect(resolved).toEqual(['line1', 'CHANGED', 'line3']);
  });

  it('detects conflict when both sides changed the same line', () => {
    const base = ['a', 'shared', 'b'];
    const ours = ['a', 'ours-version', 'b'];
    const theirs = ['a', 'theirs-version', 'b'];
    const { conflictCount } = threeWayMerge(base, ours, theirs);
    expect(conflictCount).toBeGreaterThan(0);
  });

  it('resolveHunks returns null when any hunk unresolved', () => {
    const base = ['x'];
    const ours = ['a'];
    const theirs = ['b'];
    const { hunks } = threeWayMerge(base, ours, theirs);
    expect(resolveHunks(hunks)).toBeNull();
  });

  it('resolveHunks keeps ours when verdict is ours', () => {
    const base = ['x'];
    const ours = ['ours'];
    const theirs = ['theirs'];
    const { hunks } = threeWayMerge(base, ours, theirs);
    const patched = hunks.map((h) =>
      h.kind === 'conflict' ? { ...h, verdict: 'ours' as const } : h
    );
    expect(resolveHunks(patched)).toContain('ours');
  });

  it('resolveHunks keeps theirs when verdict is theirs', () => {
    const base = ['x'];
    const ours = ['ours'];
    const theirs = ['theirs'];
    const { hunks } = threeWayMerge(base, ours, theirs);
    const patched = hunks.map((h) =>
      h.kind === 'conflict' ? { ...h, verdict: 'theirs' as const } : h
    );
    expect(resolveHunks(patched)).toContain('theirs');
  });

  it('resolveHunks keeps both sides for both verdict', () => {
    const base = ['x'];
    const ours = ['ours'];
    const theirs = ['theirs'];
    const { hunks } = threeWayMerge(base, ours, theirs);
    const patched = hunks.map((h) =>
      h.kind === 'conflict' ? { ...h, verdict: 'both' as const } : h
    );
    const result = resolveHunks(patched)!;
    expect(result).toContain('ours');
    expect(result).toContain('theirs');
  });

  it('identical base/ours/theirs has no conflicts', () => {
    const lines = ['a', 'b', 'c'];
    const { conflictCount } = threeWayMerge(lines, lines, lines);
    expect(conflictCount).toBe(0);
  });
});

describe('hasConflictMarkers', () => {
  it('detects <<<<<', () => expect(hasConflictMarkers(['<<<<<<< HEAD'])).toBe(true));
  it('detects =====',  () => expect(hasConflictMarkers(['======='])).toBe(true));
  it('detects >>>>>',  () => expect(hasConflictMarkers(['>>>>>>> branch'])).toBe(true));
  it('no markers in clean file', () =>
    expect(hasConflictMarkers(['normal line', 'another'])).toBe(false));
});

describe('validateJson', () => {
  it('returns null for valid JSON', () =>
    expect(validateJson('{"a":1}')).toBeNull());
  it('returns error string for invalid JSON', () =>
    expect(validateJson('{bad}')).not.toBeNull());
  it('returns null for empty object', () =>
    expect(validateJson('{}')).toBeNull());
});
