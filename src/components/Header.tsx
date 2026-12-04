import type { Cemetery } from '../lib/types';
import { SextonMark } from './SextonMark';
import { UI } from '../copy/epitaphs';

interface Props {
  cemetery: Cemetery;
}

export function Header({ cemetery }: Props) {
  const restless = cemetery.plots.filter((p) => p.decay >= 50).length;
  const fogPct = Math.round(cemetery.fog * 100);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E0CC]/20 pb-4 mb-6">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <SextonMark size={28} />
        <span className="font-['Libre_Caslon_Display'] text-[#E8E0CC] text-xl tracking-wide">
          Sexton
        </span>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6">
        <Stat label={UI.restlessLabel} value={String(restless)} danger={restless > 0} />
        <Stat label={UI.plotsLabel} value={String(cemetery.plots.length)} />
        <FogStat fog={cemetery.fog} fogPct={fogPct} />
      </div>

      {/* Demo label */}
      <div className="w-full text-[10px] uppercase tracking-[0.2em] text-[#8A8577]">
        {UI.demoLabel} · {cemetery.repo}
      </div>
    </header>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span className={`font-mono text-lg ${danger ? 'text-[#7B2026]' : 'text-[#E8E0CC]'}`}>
        {value}
      </span>
      <span className="text-[9px] uppercase tracking-wider text-[#8A8577]">{label}</span>
    </div>
  );
}

function FogStat({ fog, fogPct }: { fog: number; fogPct: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-baseline gap-1">
        <span className="font-mono text-lg text-[#D8A54A]">{fog.toFixed(2)}</span>
      </div>
      <span className="text-[9px] uppercase tracking-wider text-[#8A8577]">{UI.fogLabel}</span>
      {/* Thin tallow meter */}
      <div className="w-16 h-0.5 bg-[#1a1915] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#D8A54A] rounded-full"
          style={{ width: `${fogPct}%` }}
        />
      </div>
    </div>
  );
}
