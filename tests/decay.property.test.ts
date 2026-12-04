import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { computeDecay } from '../src/lib/decay/engine';
import { fogFor } from '../src/lib/decay/fog';
import { stateFor } from '../src/lib/decay/state';
import type { BranchPlot } from '../src/lib/types';

// Generate a date string by picking a random day offset
const dateStringArb = fc
  .integer({ min: 0, max: 2000 })
  .map((daysAgo) => {
    const d = new Date('2026-12-04');
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString();
  });

const prStateArb = fc.oneof(
  fc.constant(null),
  fc.record({
    state: fc.constantFrom('none', 'open', 'closed', 'merged') as fc.Arbitrary<'none' | 'open' | 'closed' | 'merged'>,
    draft: fc.boolean(),
    updatedAt: dateStringArb,
    ciState: fc.oneof(fc.constantFrom('success', 'failure', 'pending'), fc.constant(null)) as fc.Arbitrary<'success' | 'failure' | 'pending' | null>,
  })
);

const branchInputArb = fc.record({
  name: fc.string({ minLength: 1, maxLength: 60 }),
  isProtected: fc.boolean(),
  isDefault: fc.boolean(),
  lastCommitterDate: dateStringArb,
  behindBy: fc.nat(500),
  aheadBy: fc.nat(100),
  pr: prStateArb,
  now: fc.constant('2026-12-04T00:00:00.000Z'),
});

describe('property: computeDecay', () => {
  it('always returns integer in [0, 100]', () => {
    fc.assert(fc.property(branchInputArb, (input) => {
      const { decay } = computeDecay(input);
      expect(Number.isInteger(decay)).toBe(true);
      expect(decay).toBeGreaterThanOrEqual(0);
      expect(decay).toBeLessThanOrEqual(100);
    }));
  });

  it('protected or default always decay 0', () => {
    fc.assert(fc.property(branchInputArb, (input) => {
      if (input.isProtected || input.isDefault) {
        const { decay } = computeDecay(input);
        expect(decay).toBe(0);
      }
    }));
  });

  it('deterministic: same input → same output', () => {
    fc.assert(fc.property(branchInputArb, (input) => {
      const a = computeDecay(input);
      const b = computeDecay(input);
      expect(a.decay).toBe(b.decay);
    }));
  });

  it('weighted parts sum to unrounded score (within floating point)', () => {
    fc.assert(fc.property(branchInputArb, (input) => {
      const { decay, parts } = computeDecay(input);
      if (!input.isProtected && !input.isDefault) {
        const sum = parts.dormancy + parts.divergence + parts.pr + parts.merge;
        expect(Math.abs(Math.round(Math.min(100, sum)) - decay)).toBeLessThanOrEqual(1);
      }
    }));
  });
});

describe('property: stateFor', () => {
  it('protected/default always mausoleum for any decay', () => {
    fc.assert(fc.property(fc.nat(100), fc.boolean(), (decay, isDefault) => {
      expect(stateFor(decay, true, false)).toBe('mausoleum');
      expect(stateFor(decay, false, true)).toBe('mausoleum');
      expect(stateFor(decay, true, isDefault)).toBe('mausoleum');
    }));
  });
});

describe('property: fogFor', () => {
  const plotArb: fc.Arbitrary<BranchPlot> = fc.record({
    name: fc.string({ minLength: 1 }),
    section: fc.constantFrom('A', 'B', 'C', 'D') as fc.Arbitrary<'A' | 'B' | 'C' | 'D'>,
    isProtected: fc.boolean(),
    isDefault: fc.boolean(),
    lastCommitDate: fc.constant('2026-01-01'),
    daysDormant: fc.nat(500),
    behindBy: fc.nat(200),
    aheadBy: fc.nat(50),
    pr: fc.constant(null),
    decay: fc.nat(100),
    parts: fc.constant({ dormancy: 0, divergence: 0, pr: 0, merge: 0 }),
    state: fc.constantFrom('fresh', 'weathered', 'mossy', 'failing', 'collapsed', 'mausoleum') as fc.Arbitrary<import('../src/lib/types').DecayState>,
  });

  it('fog always in [0.15, 0.90]', () => {
    fc.assert(fc.property(fc.array(plotArb), (plots) => {
      const fog = fogFor(plots);
      expect(fog).toBeGreaterThanOrEqual(0.15);
      expect(fog).toBeLessThanOrEqual(0.90);
    }));
  });
});
