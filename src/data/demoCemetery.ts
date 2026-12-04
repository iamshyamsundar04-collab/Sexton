import type { Cemetery, BranchPlot } from '../lib/types';
import { stateFor } from '../lib/decay/state';
import { fogFor } from '../lib/decay/fog';

const SURVEYED = '2026-12-04';

function dateAgo(days: number): string {
  const d = new Date(SURVEYED);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

type RawRow = {
  name: string;
  isProtected: boolean;
  isDefault: boolean;
  daysDormant: number;
  behindBy: number;
  aheadBy: number;
  pr: { number: number; state: 'open' | 'closed' | 'merged'; draft: boolean } | null;
  decay: number;
  parts: { dormancy: number; divergence: number; pr: number; merge: number };
};

const raw: RawRow[] = [
  { name: 'main', isProtected: false, isDefault: true,  daysDormant: 1,   behindBy: 0,  aheadBy: 0, pr: null,                                       decay: 0,  parts: { dormancy: 0,    divergence: 0,    pr: 2,  merge: 15 } },
  { name: 'develop',                     isProtected: false, isDefault: false, daysDormant: 1,   behindBy: 0,  aheadBy: 0, pr: null,                                       decay: 17, parts: { dormancy: 0.4,  divergence: 0,    pr: 2,  merge: 15 } },
  { name: 'hotfix/2025-black-friday',    isProtected: false, isDefault: false, daysDormant: 372, behindBy: 105,aheadBy: 0, pr: null,                                       decay: 82, parts: { dormancy: 40,   divergence: 25,   pr: 2,  merge: 15 } },
  { name: 'chore/upgrade-webpack4',      isProtected: false, isDefault: false, daysDormant: 210, behindBy: 57, aheadBy: 0, pr: null,                                       decay: 82, parts: { dormancy: 40,   divergence: 25,   pr: 2,  merge: 15 } },
  { name: 'feat/graphql-migration',      isProtected: false, isDefault: false, daysDormant: 154, behindBy: 41, aheadBy: 0, pr: null,                                       decay: 78, parts: { dormancy: 40,   divergence: 20.5, pr: 2,  merge: 15 } },
  { name: 'spike/wasm-image-resize',     isProtected: false, isDefault: false, daysDormant: 80,  behindBy: 19, aheadBy: 1, pr: { number: 5, state: 'closed', draft: false }, decay: 70, parts: { dormancy: 35.6, divergence: 9.5,  pr: 20, merge: 4.5 } },
  { name: 'feat/ab-test-banner',         isProtected: false, isDefault: false, daysDormant: 58,  behindBy: 13, aheadBy: 1, pr: { number: 1, state: 'open',   draft: false }, decay: 39, parts: { dormancy: 25.8, divergence: 6.5,  pr: 2,  merge: 4.5 } },
  { name: 'feat/dark-mode',              isProtected: false, isDefault: false, daysDormant: 34,  behindBy: 10, aheadBy: 1, pr: { number: 4, state: 'open',   draft: true  }, decay: 27, parts: { dormancy: 15.1, divergence: 5,    pr: 2,  merge: 4.5 } },
  { name: 'exp/llm-search',              isProtected: false, isDefault: false, daysDormant: 12,  behindBy: 3,  aheadBy: 1, pr: { number: 3, state: 'open',   draft: false }, decay: 13, parts: { dormancy: 5.3,  divergence: 1.5,  pr: 2,  merge: 4.5 } },
  { name: 'fix/checkout-race',           isProtected: false, isDefault: false, daysDormant: 3,   behindBy: 1,  aheadBy: 1, pr: { number: 2, state: 'open',   draft: false }, decay: 8,  parts: { dormancy: 1.3,  divergence: 0.5,  pr: 2,  merge: 4.5 } },
];

function sectionFor(name: string): 'A' | 'B' | 'C' | 'D' {
  if (name.startsWith('feat/')) return 'A';
  if (name.startsWith('fix/') || name.startsWith('hotfix/')) return 'B';
  if (name.startsWith('chore/')) return 'C';
  return 'D';
}

const plots: BranchPlot[] = raw.map((r) => ({
  name: r.name,
  section: sectionFor(r.name),
  isProtected: r.isProtected,
  isDefault: r.isDefault,
  lastCommitDate: dateAgo(r.daysDormant),
  daysDormant: r.daysDormant,
  behindBy: r.behindBy,
  aheadBy: r.aheadBy,
  pr: r.pr,
  decay: r.decay,
  parts: r.parts,
  state: stateFor(r.decay, r.isProtected, r.isDefault),
}));

export const demoCemetery: Cemetery = {
  repo: 'sexton-demo-graveyard',
  surveyedAt: SURVEYED,
  fog: fogFor(plots),
  plots,
};
