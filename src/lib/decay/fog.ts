import type { BranchPlot } from '../types';

export function fogFor(plots: BranchPlot[]): number {
  const active = plots.filter((p) => !p.isProtected && !p.isDefault);
  if (active.length === 0) return 0.15;
  const mean = active.reduce((s, p) => s + p.decay / 100, 0) / active.length;
  return Math.min(0.90, 0.15 + 0.75 * mean);
}
