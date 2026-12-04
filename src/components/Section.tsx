import type { BranchPlot, Section as SectionType } from '../lib/types';
import { Headstone } from './Headstone';
import { UI } from '../copy/epitaphs';

interface Props {
  section: SectionType;
  plots: BranchPlot[];
  selectedName: string | null;
  onSelect: (name: string) => void;
  plotRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}

/** L-corner ticks for survey section borders */
function CornerTick({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const size = 8;
  const paths: Record<string, string> = {
    tl: `M${size},0 L0,0 L0,${size}`,
    tr: `M0,0 L${size},0 L${size},${size}`,
    bl: `M0,0 L0,${size} L${size},${size}`,
    br: `M0,${size} L${size},${size} L${size},0`,
  };
  const positions: Record<string, string> = {
    tl: 'top-0 left-0',
    tr: 'top-0 right-0',
    bl: 'bottom-0 left-0',
    br: 'bottom-0 right-0',
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`absolute ${positions[pos]}`}
      aria-hidden="true"
    >
      <path d={paths[pos]} stroke="#E8E0CC" strokeWidth="1" fill="none" opacity="0.5" />
    </svg>
  );
}

export function Section({ section, plots, selectedName, onSelect, plotRefs }: Props) {
  if (plots.length === 0) return null;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const all = Object.values(plotRefs.current).filter(Boolean) as HTMLButtonElement[];
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      all[Math.min(idx + 1, all.length - 1)]?.focus();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      all[Math.max(idx - 1, 0)]?.focus();
    }
  };

  return (
    <div className="relative border border-[#E8E0CC]/20 p-4 rounded">
      <CornerTick pos="tl" />
      <CornerTick pos="tr" />
      <CornerTick pos="bl" />
      <CornerTick pos="br" />

      <h3 className="font-['Libre_Caslon_Text'] text-[10px] uppercase tracking-[0.2em] text-[#8A8577] small-caps mb-3">
        {UI.sectionNames[section]}
      </h3>

      <div className="flex flex-wrap gap-3">
        {plots.map((plot, idx) => (
          <Headstone
            key={plot.name}
            plot={plot}
            selected={selectedName === plot.name}
            onClick={() => onSelect(plot.name)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            tabIndex={selectedName === plot.name ? 0 : -1}
          />
        ))}
      </div>
    </div>
  );
}
