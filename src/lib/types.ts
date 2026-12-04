export type Section = 'A' | 'B' | 'C' | 'D';
export type DecayState =
  | 'fresh'
  | 'weathered'
  | 'mossy'
  | 'failing'
  | 'collapsed'
  | 'mausoleum';

/** Weighted points (not raw 0-100) summing to the decay score */
export interface DecayParts {
  dormancy: number;   // weight 0.40 → max 40
  divergence: number; // weight 0.25 → max 25
  pr: number;         // weight 0.20 → max 20
  merge: number;      // weight 0.15 → max 15
}

export interface BranchPlot {
  name: string;
  section: Section;
  isProtected: boolean;
  isDefault: boolean;
  lastCommitDate: string; // ISO
  daysDormant: number;
  behindBy: number;
  aheadBy: number;
  pr: {
    number: number;
    state: 'open' | 'closed' | 'merged';
    draft: boolean;
    updatedAt?: string;
    ciState?: 'success' | 'failure' | 'pending' | null;
  } | null;
  decay: number;
  parts: DecayParts;
  state: DecayState;
}

export interface Cemetery {
  repo: string;
  surveyedAt: string;
  fog: number;
  plots: BranchPlot[];
}
