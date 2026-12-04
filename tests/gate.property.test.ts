import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { interGate } from '../src/lib/rites/gate';
import type { BranchPlot, DecayState, Section } from '../src/lib/types';

const plotArb: fc.Arbitrary<BranchPlot> = fc.record({
  name: fc.string({ minLength: 1, maxLength: 60 }),
  section: fc.constantFrom<Section>('A', 'B', 'C', 'D'),
  isProtected: fc.boolean(),
  isDefault: fc.boolean(),
  lastCommitDate: fc.constant('2026-01-01'),
  daysDormant: fc.nat(500),
  behindBy: fc.nat(200),
  aheadBy: fc.nat(50),
  pr: fc.oneof(
    fc.constant(null),
    fc.record({
      number: fc.nat(1000),
      state: fc.constantFrom<'open' | 'closed' | 'merged'>('open', 'closed', 'merged'),
      draft: fc.boolean(),
      updatedAt: fc.constant('2026-01-01'),
      ciState: fc.constant(null),
    })
  ),
  decay: fc.nat(100),
  parts: fc.constant({ dormancy: 0, divergence: 0, pr: 0, merge: 0 }),
  state: fc.constantFrom<DecayState>('fresh', 'weathered', 'mossy', 'failing', 'collapsed', 'mausoleum'),
});

describe('property: interGate', () => {
  it('never allows protected branches', () => {
    fc.assert(
      fc.property(plotArb, (plot) => {
        if (plot.isProtected) {
          expect(interGate(plot).kind).toBe('refuse');
        }
      })
    );
  });

  it('never allows default branches', () => {
    fc.assert(
      fc.property(plotArb, (plot) => {
        if (plot.isDefault) {
          expect(interGate(plot).kind).toBe('refuse');
        }
      })
    );
  });

  it('never allows branches with open PRs', () => {
    fc.assert(
      fc.property(plotArb, (plot) => {
        if (!plot.isProtected && !plot.isDefault && plot.pr?.state === 'open') {
          expect(interGate(plot).kind).toBe('refuse');
        }
      })
    );
  });

  it('requires confirm for aheadBy > 0 (no open PR, not protected)', () => {
    fc.assert(
      fc.property(plotArb, (plot) => {
        if (
          !plot.isProtected &&
          !plot.isDefault &&
          plot.pr?.state !== 'open' &&
          plot.aheadBy > 0
        ) {
          expect(interGate(plot).kind).toBe('confirm');
        }
      })
    );
  });

  it('allows only when safe (not protected, not default, no open PR, aheadBy 0)', () => {
    fc.assert(
      fc.property(plotArb, (plot) => {
        const verdict = interGate(plot);
        if (verdict.kind === 'allow') {
          expect(plot.isProtected).toBe(false);
          expect(plot.isDefault).toBe(false);
          expect(plot.pr?.state).not.toBe('open');
          expect(plot.aheadBy).toBe(0);
        }
      })
    );
  });
});
