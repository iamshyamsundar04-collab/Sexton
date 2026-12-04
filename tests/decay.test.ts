import { describe, it, expect } from 'vitest';
import { stateFor } from '../src/lib/decay/state';
import { fogFor } from '../src/lib/decay/fog';
import { demoCemetery } from '../src/data/demoCemetery';
import { epitaph } from '../src/copy/epitaphs';

describe('stateFor boundaries', () => {
  it('protected → mausoleum', () => expect(stateFor(50, true, false)).toBe('mausoleum'));
  it('default → mausoleum',   () => expect(stateFor(50, false, true)).toBe('mausoleum'));
  it('19 → fresh',      () => expect(stateFor(19, false, false)).toBe('fresh'));
  it('20 → weathered',  () => expect(stateFor(20, false, false)).toBe('weathered'));
  it('49 → weathered',  () => expect(stateFor(49, false, false)).toBe('weathered'));
  it('50 → mossy',      () => expect(stateFor(50, false, false)).toBe('mossy'));
  it('74 → mossy',      () => expect(stateFor(74, false, false)).toBe('mossy'));
  it('75 → failing',    () => expect(stateFor(75, false, false)).toBe('failing'));
  it('94 → failing',    () => expect(stateFor(94, false, false)).toBe('failing'));
  it('95 → collapsed',  () => expect(stateFor(95, false, false)).toBe('collapsed'));
  it('100 → collapsed', () => expect(stateFor(100, false, false)).toBe('collapsed'));
});

describe('fogFor', () => {
  it('empty → 0.15', () => expect(fogFor([])).toBe(0.15));

  it('all protected → 0.15', () => {
    const plots = demoCemetery.plots.map((p) => ({ ...p, isProtected: true, isDefault: false }));
    expect(fogFor(plots)).toBe(0.15);
  });

  it('demo fixture fog matches stored value', () => {
    const fog = fogFor(demoCemetery.plots);
    expect(fog).toBeCloseTo(demoCemetery.fog, 5);
  });

  it('fog bounded [0.15, 0.90]', () => {
    const fog = fogFor(demoCemetery.plots);
    expect(fog).toBeGreaterThanOrEqual(0.15);
    expect(fog).toBeLessThanOrEqual(0.90);
  });
});

describe('epitaph', () => {
  it('never empty for any fixture plot', () => {
    for (const plot of demoCemetery.plots) {
      expect(epitaph(plot).length).toBeGreaterThan(0);
    }
  });

  it('never contains an exclamation mark', () => {
    for (const plot of demoCemetery.plots) {
      expect(epitaph(plot)).not.toContain('!');
    }
  });

  it('mausoleum gets consecrated text', () => {
    const main = demoCemetery.plots.find((p) => p.isDefault)!;
    expect(epitaph(main)).toContain('Consecrated');
  });
});
