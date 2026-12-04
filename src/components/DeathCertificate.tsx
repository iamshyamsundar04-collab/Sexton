import type { BranchPlot } from '../lib/types';
import { epitaph, UI } from '../copy/epitaphs';
import { RiteButtons } from './RiteButtons';
import { Ledger } from './Ledger';

interface Props {
  plot: BranchPlot | null;
  owner: string;
  repo: string;
  defaultBranch: string;
  onInterred: (branch: string, archiveTag: string) => void;
  onTendConflict: (branch: string) => void;
  onReload: () => void;
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex justify-between text-[10px] uppercase tracking-wider text-[#8A8577]">
        <span>{label}</span>
        <span className="font-mono text-[#E8E0CC]">{value.toFixed(1)} / {max}</span>
      </div>
      <div className="h-1 bg-[#1a1915] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            backgroundColor: pct > 70 ? '#7B2026' : pct > 40 ? '#D8A54A' : '#8A8577',
          }}
        />
      </div>
    </div>
  );
}

export function DeathCertificate({
  plot,
  owner,
  repo,
  defaultBranch,
  onInterred,
  onTendConflict,
  onReload,
}: Props) {
  if (!plot) {
    return (
      <div className="flex flex-col h-full gap-4">
        <div className="flex items-center justify-center flex-1 text-[#8A8577] text-sm italic px-4 py-8">
          {UI.noneSelected}
        </div>
        <div className="border-t border-[#E8E0CC]/10 pt-3">
          <p className="text-[9px] uppercase tracking-widest text-[#8A8577] mb-2 px-1">Ledger</p>
          <Ledger />
        </div>
      </div>
    );
  }

  const { parts } = plot;

  return (
    <div className="flex flex-col h-full gap-4 overflow-y-auto">
      {/* Certificate frame */}
      <div className="border border-[#E8E0CC]/30 p-4 rounded relative">
        <div className="absolute inset-1 border border-[#E8E0CC]/10 rounded pointer-events-none" />

        <h2 className="font-['Libre_Caslon_Display'] text-[#D8A54A] text-[10px] uppercase tracking-[0.2em] mb-3">
          {UI.certTitle}
        </h2>

        <p className="font-mono text-[#E8E0CC] text-xs mb-1 break-all">{plot.name}</p>
        <p className="text-[10px] uppercase tracking-wider text-[#8A8577] mb-3">
          {plot.state} · dormant {plot.daysDormant} {UI.dormantLabel}
        </p>

        <div className="text-5xl font-['Libre_Caslon_Display'] text-[#E8E0CC] mb-1">
          {plot.state === 'mausoleum' ? '—' : plot.decay}
        </div>
        {plot.state !== 'mausoleum' && (
          <p className="text-[10px] text-[#8A8577] uppercase tracking-wider mb-4">decay score</p>
        )}

        <p className="text-xs text-[#8A8577] italic mb-4 leading-relaxed">
          {epitaph(plot)}
        </p>

        {plot.state !== 'mausoleum' && (
          <div className="flex flex-col gap-2 mb-4">
            <Bar label={UI.partsLabels.dormancy}  value={parts.dormancy}  max={UI.partsMax.dormancy} />
            <Bar label={UI.partsLabels.divergence} value={parts.divergence} max={UI.partsMax.divergence} />
            <Bar label={UI.partsLabels.pr}         value={parts.pr}        max={UI.partsMax.pr} />
            <Bar label={UI.partsLabels.merge}      value={parts.merge}     max={UI.partsMax.merge} />
          </div>
        )}

        <p className="text-[10px] text-[#8A8577] uppercase tracking-wider">
          Last commit: {plot.lastCommitDate.slice(0, 10)}
        </p>
        {plot.pr && (
          <p className="text-[10px] text-[#8A8577] uppercase tracking-wider">
            PR #{plot.pr.number} · {plot.pr.state}{plot.pr.draft ? ' draft' : ''}
          </p>
        )}

        {/* Rite buttons */}
        <RiteButtons
          plot={plot}
          owner={owner}
          repo={repo}
          defaultBranch={defaultBranch}
          onInterred={onInterred}
          onTendConflict={onTendConflict}
          onReload={onReload}
        />
      </div>

      {/* Ledger */}
      <div className="border-t border-[#E8E0CC]/10 pt-3">
        <p className="text-[9px] uppercase tracking-widest text-[#8A8577] mb-2 px-1">Ledger</p>
        <Ledger />
      </div>
    </div>
  );
}
