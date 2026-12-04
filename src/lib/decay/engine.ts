import type { BranchPlot, DecayParts, Section } from '../types';
import { stateFor } from './state';

interface BranchInput {
  name: string;
  isProtected: boolean;
  isDefault: boolean;
  lastCommitterDate: string; // ISO
  behindBy: number;
  aheadBy: number;
  pr: {
    state: 'none' | 'open' | 'closed' | 'merged';
    draft: boolean;
    updatedAt: string;
    ciState: 'success' | 'failure' | 'pending' | null;
  } | null;
  now: string; // ISO
}

export function section(name: string): Section {
  if (name.startsWith('feat/')) return 'A';
  if (name.startsWith('fix/') || name.startsWith('hotfix/')) return 'B';
  if (name.startsWith('chore/')) return 'C';
  return 'D';
}

export function computeDecay(
  input: BranchInput
): { decay: number; parts: DecayParts } {
  if (input.isProtected || input.isDefault) {
    return { decay: 0, parts: { dormancy: 0, divergence: 0, pr: 0, merge: 0 } };
  }

  const now = new Date(input.now).getTime();
  const last = new Date(input.lastCommitterDate).getTime();
  const daysDormant = Math.max(0, (now - last) / 864e5);

  const ageRaw = Math.min(100, (daysDormant / 90) * 100);
  const divRaw = Math.min(100, (input.behindBy / 50) * 100);

  let prRaw = 10;
  if (input.pr) {
    const { state, draft, updatedAt, ciState } = input.pr;
    if (state === 'closed') {
      prRaw = 100;
    } else if (state === 'open') {
      const daysSinceUpdate =
        (now - new Date(updatedAt).getTime()) / 864e5;
      if (ciState === 'failure' && daysSinceUpdate > 14) prRaw = 80;
      else if (draft && daysSinceUpdate > 30) prRaw = 60;
      else prRaw = 10;
    }
  }

  const mergeRaw = input.aheadBy === 0 ? 100 : 30;

  const dormancy = ageRaw * 0.4;
  const divergence = divRaw * 0.25;
  const pr = prRaw * 0.2;
  const merge = mergeRaw * 0.15;

  const decay = Math.round(Math.min(100, dormancy + divergence + pr + merge));
  return { decay, parts: { dormancy, divergence, pr, merge } };
}

export function branchToBranchPlot(
  input: BranchInput,
  prNumber: number | null
): BranchPlot {
  const { decay, parts } = computeDecay(input);
  const state = stateFor(decay, input.isProtected, input.isDefault);
  const now = new Date(input.now).getTime();
  const last = new Date(input.lastCommitterDate).getTime();
  const daysDormant = Math.max(0, Math.round((now - last) / 864e5));

  return {
    name: input.name,
    section: section(input.name),
    isProtected: input.isProtected,
    isDefault: input.isDefault,
    lastCommitDate: input.lastCommitterDate,
    daysDormant,
    behindBy: input.behindBy,
    aheadBy: input.aheadBy,
    pr: input.pr && prNumber !== null
      ? {
          number: prNumber,
          state: input.pr.state === 'none' ? 'closed' : input.pr.state as 'open' | 'closed' | 'merged',
          draft: input.pr.draft,
          updatedAt: input.pr.updatedAt,
          ciState: input.pr.ciState,
        }
      : null,
    decay,
    parts,
    state,
  };
}
