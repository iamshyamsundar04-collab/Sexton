import type { BranchPlot } from '../types';

export type GateVerdict =
  | { kind: 'allow' }
  | { kind: 'refuse'; reason: string }
  | { kind: 'confirm'; reason: string; requiredTyped: string };

/**
 * Pure safety gate. Never throws. Returns allow | refuse | confirm.
 * Property invariants:
 * - protected or default → always refuse
 * - open PR → always refuse
 * - aheadBy > 0 → confirm (unmerged work)
 * - else → allow
 */
export function interGate(plot: BranchPlot): GateVerdict {
  if (plot.isProtected || plot.isDefault) {
    return {
      kind: 'refuse',
      reason: 'Consecrated ground. This branch may not be interred.',
    };
  }

  if (plot.pr?.state === 'open') {
    return {
      kind: 'refuse',
      reason: `A service is still being held: PR #${plot.pr.number} is open.`,
    };
  }

  if (plot.aheadBy > 0) {
    return {
      kind: 'confirm',
      reason: `Something still stirs: ${plot.aheadBy} commit${plot.aheadBy === 1 ? '' : 's'} never reached main.`,
      requiredTyped: plot.name,
    };
  }

  return { kind: 'allow' };
}
