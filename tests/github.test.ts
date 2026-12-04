import { describe, it, expect } from 'vitest';
import { parseRepo, matchPrToBranch } from '../src/lib/github/parse';

describe('parseRepo', () => {
  it('parses owner/repo', () => {
    expect(parseRepo('torvalds/linux')).toEqual({ owner: 'torvalds', repo: 'linux' });
  });

  it('parses https github.com URL', () => {
    expect(parseRepo('https://github.com/facebook/react')).toEqual({
      owner: 'facebook',
      repo: 'react',
    });
  });

  it('parses github.com URL without protocol', () => {
    expect(parseRepo('github.com/vercel/next.js')).toEqual({
      owner: 'vercel',
      repo: 'next.js',
    });
  });

  it('parses URL with trailing slash', () => {
    expect(parseRepo('https://github.com/owner/repo/')).toEqual({
      owner: 'owner',
      repo: 'repo',
    });
  });

  it('parses URL with .git suffix', () => {
    expect(parseRepo('https://github.com/owner/repo.git')).toEqual({
      owner: 'owner',
      repo: 'repo',
    });
  });

  it('throws on plain repo name', () => {
    expect(() => parseRepo('just-a-repo')).toThrow();
  });

  it('throws on empty string', () => {
    expect(() => parseRepo('')).toThrow();
  });

  it('throws on non-github URL', () => {
    expect(() => parseRepo('https://gitlab.com/owner/repo')).toThrow();
  });
});

describe('matchPrToBranch', () => {
  const prs = [
    { number: 1, head: { ref: 'feat/login' }, state: 'open', draft: false, updated_at: '2026-01-01' },
    { number: 2, head: { ref: 'fix/crash' }, state: 'closed', draft: false, updated_at: '2026-02-01' },
    { number: 3, head: { ref: 'feat/dark-mode' }, state: 'open', draft: true, updated_at: '2026-03-01' },
  ];

  it('matches by head ref', () => {
    const result = matchPrToBranch('feat/login', prs);
    expect(result?.number).toBe(1);
    expect(result?.state).toBe('open');
    expect(result?.draft).toBe(false);
  });

  it('returns null for unmatched branch', () => {
    expect(matchPrToBranch('feat/no-pr', prs)).toBeNull();
  });

  it('marks closed PR as closed', () => {
    expect(matchPrToBranch('fix/crash', prs)?.state).toBe('closed');
  });

  it('preserves draft flag', () => {
    expect(matchPrToBranch('feat/dark-mode', prs)?.draft).toBe(true);
  });

  it('returns null for empty PR list', () => {
    expect(matchPrToBranch('feat/login', [])).toBeNull();
  });
});
