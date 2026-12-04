import { useRef } from 'react';
import type { Cemetery } from '../lib/types';
import { Section } from './Section';
import { FogLayer } from './FogLayer';
import { UI } from '../copy/epitaphs';

interface Props {
  cemetery: Cemetery;
  selectedName: string | null;
  onSelect: (name: string) => void;
}

export function CemeteryPlan({ cemetery, selectedName, onSelect }: Props) {
  const plotRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const sections = (['A', 'B', 'C', 'D'] as const).map((s) => ({
    id: s,
    plots: cemetery.plots.filter((p) => p.section === s),
  }));

  return (
    <div className="relative">
      {/* Map header furniture */}
      <div className="flex justify-between items-start mb-4 opacity-50">
        {/* North arrow + scale */}
        <div className="flex flex-col items-center gap-1">
          <svg width="20" height="28" viewBox="0 0 20 28" fill="none" aria-hidden="true">
            <line x1="10" y1="0" x2="10" y2="24" stroke="#E8E0CC" strokeWidth="1" />
            <polygon points="10,0 7,10 10,8 13,10" fill="#E8E0CC" />
            <text x="10" y="28" textAnchor="middle" fill="#E8E0CC" fontSize="7" fontFamily="'IBM Plex Mono'">N</text>
          </svg>
          <span className="font-mono text-[8px] text-[#8A8577] uppercase tracking-wider">
            {UI.cartouche.scale}
          </span>
        </div>
      </div>

      {/* Section grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {sections.map(({ id, plots }) => (
          <Section
            key={id}
            section={id}
            plots={plots}
            selectedName={selectedName}
            onSelect={onSelect}
            plotRefs={plotRefs}
          />
        ))}
      </div>

      {/* Title cartouche */}
      <div className="border border-[#E8E0CC]/30 p-3 text-center max-w-xs ml-auto opacity-70">
        <div className="font-['Libre_Caslon_Display'] text-[#E8E0CC] text-xs leading-tight">
          Survey of the Burial Ground<br />
          <span className="font-mono text-[9px]">of {cemetery.repo}</span>
        </div>
        <div className="font-['Libre_Caslon_Text'] text-[9px] uppercase tracking-widest text-[#8A8577] mt-1">
          {UI.cartouche.subtitle}
        </div>
      </div>

      {/* Fog layer — pointer-events-none so clicks pass through */}
      <FogLayer fog={cemetery.fog} />
    </div>
  );
}
