import type { BranchPlot } from '../lib/types';

export function epitaph(plot: BranchPlot): string {
  if (plot.state === 'mausoleum') {
    return 'Consecrated ground. This branch does not decay.';
  }

  const lines: string[] = [];

  // Dormancy
  if (plot.daysDormant >= 90) {
    lines.push(`Dormant ${plot.daysDormant} days.`);
  } else if (plot.daysDormant >= 30) {
    lines.push(`Quiet ${plot.daysDormant} days.`);
  } else {
    lines.push(`Active ${plot.daysDormant} day${plot.daysDormant === 1 ? '' : 's'} ago.`);
  }

  // Divergence
  if (plot.behindBy >= 50) {
    lines.push(`${plot.behindBy} commits behind main.`);
  } else if (plot.behindBy > 0) {
    lines.push(`${plot.behindBy} commit${plot.behindBy === 1 ? '' : 's'} behind main.`);
  }

  // Merge state
  if (plot.aheadBy === 0) {
    lines.push('Every commit already rests in main.');
  } else {
    lines.push(`${plot.aheadBy} commit${plot.aheadBy === 1 ? '' : 's'} never reached main.`);
  }

  // PR state
  if (plot.pr) {
    if (plot.pr.state === 'closed' && plot.aheadBy === 0) {
      lines.push('It can be interred.');
    } else if (plot.pr.state === 'open' && plot.pr.draft) {
      lines.push('A draft service continues.');
    } else if (plot.pr.state === 'open') {
      lines.push(`A service is still being held: PR #${plot.pr.number} is open.`);
    } else if (plot.pr.state === 'closed' && plot.aheadBy > 0) {
      lines.push('The service ended. Some work was not received.');
    }
  } else if (plot.aheadBy === 0 && plot.decay > 50) {
    lines.push('No service was ever held. It can be interred.');
  }

  return lines.join(' ');
}

export const UI = {
  noneSelected: 'Select a stone to read its certificate.',
  certTitle: 'Certificate of Decay',
  fogLabel: 'Fog \u03A6',
  restlessLabel: 'Restless',
  plotsLabel: 'Plots surveyed',
  demoLabel: 'Demo cemetery',
  interLabel: 'Inter',
  exhumeLabel: 'Exhume',
  tendLabel: 'Tend',
  inquestLabel: 'The Inquest',
  dormantLabel: 'days dormant',
  decayLabel: 'Decay',
  stateLabel: 'State',
  branchLabel: 'Branch',
  partsLabels: {
    dormancy: 'Dormancy',
    divergence: 'Divergence',
    pr: 'Pull request',
    merge: 'Merge',
  },
  partsMax: {
    dormancy: 40,
    divergence: 25,
    pr: 20,
    merge: 15,
  },
  sectionNames: {
    A: 'Section A · feat',
    B: 'Section B · fix',
    C: 'Section C · chore',
    D: 'Section D · unconsecrated',
  },
  cartouche: {
    title: 'Survey of the Burial Ground',
    subtitle: 'Taken 4 December 2026',
    scale: 'Scale · one plot to one branch',
  },
} as const;
