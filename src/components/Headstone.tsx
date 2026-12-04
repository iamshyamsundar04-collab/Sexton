import type { BranchPlot } from '../lib/types';

interface Props {
  plot: BranchPlot;
  selected: boolean;
  onClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  tabIndex: number;
}

/** Returns hatch density lines for a given decay score */
function HatchLines({ decay }: { decay: number }) {
  if (decay < 20) return null;
  const count = decay < 50 ? 3 : decay < 75 ? 6 : 10;
  const lines = [];
  for (let i = 0; i < count; i++) {
    const y = 10 + i * (38 / count);
    lines.push(
      <line key={i} x1="8" y1={y} x2="42" y2={y + 4} stroke="#8A8577" strokeWidth="0.5" opacity="0.5" />
    );
  }
  return <>{lines}</>;
}

/** Mausoleum SVG for protected / default branches */
function Mausoleum({ selected }: { selected: boolean }) {
  const stroke = selected ? '#D8A54A' : '#E8E0CC';
  return (
    <svg width="60" height="70" viewBox="0 0 60 70" fill="none" aria-hidden="true">
      {/* Columns */}
      <rect x="10" y="20" width="4" height="30" stroke={stroke} strokeWidth="1" />
      <rect x="22" y="20" width="4" height="30" stroke={stroke} strokeWidth="1" />
      <rect x="34" y="20" width="4" height="30" stroke={stroke} strokeWidth="1" />
      <rect x="46" y="20" width="4" height="30" stroke={stroke} strokeWidth="1" />
      {/* Roof pediment */}
      <polygon points="4,20 30,4 56,20" stroke={stroke} strokeWidth="1" fill="none" />
      {/* Base */}
      <rect x="6" y="50" width="48" height="6" stroke={stroke} strokeWidth="1" />
      {/* Door */}
      <path d="M24 50 L24 36 Q30 30 36 36 L36 50" stroke={stroke} strokeWidth="1" fill="none" />
    </svg>
  );
}

/** Headstone SVG with weathering by decay state */
function HeadstoneSvg({ plot, selected }: { plot: BranchPlot; selected: boolean }) {
  const { decay, state } = plot;
  const stroke = selected ? '#D8A54A' : '#E8E0CC';
  const tilt = state === 'failing' ? 'rotate(-6, 25, 50)' : undefined;

  if (state === 'collapsed') {
    return (
      <svg width="60" height="40" viewBox="0 0 60 40" fill="none" aria-hidden="true">
        {/* Fallen slab broken in two */}
        <line x1="2" y1="20" x2="28" y2="22" stroke="#7B2026" strokeWidth="1.2" />
        <line x1="30" y1="22" x2="58" y2="20" stroke="#7B2026" strokeWidth="1.2" />
        <rect x="2" y="16" width="26" height="8" rx="1" stroke="#7B2026" strokeWidth="1" />
        <rect x="30" y="16" width="28" height="8" rx="1" stroke="#7B2026" strokeWidth="1" />
        <line x1="28" y1="16" x2="30" y2="24" stroke="#7B2026" strokeWidth="1.5" />
        <HatchLines decay={decay} />
      </svg>
    );
  }

  return (
    <svg width="50" height="70" viewBox="0 0 50 70" fill="none" aria-hidden="true">
      <g transform={tilt}>
        {/* Body */}
        <rect x="5" y="20" width="40" height="38" rx="2" stroke={stroke} strokeWidth="1.2" />
        {/* Arch top */}
        <path d="M5 20 Q5 6 25 4 Q45 6 45 20" stroke={stroke} strokeWidth="1.2" fill="none" />

        {/* Weathering: cracks at 20+ */}
        {decay >= 20 && (
          <line x1="18" y1="22" x2="20" y2="38" stroke="#8A8577" strokeWidth="0.8" />
        )}
        {decay >= 50 && (
          <line x1="30" y1="24" x2="28" y2="42" stroke="#8A8577" strokeWidth="0.8" />
        )}
        {decay >= 75 && (
          <>
            <line x1="22" y1="8" x2="18" y2="20" stroke="#8A8577" strokeWidth="0.8" />
            {/* Chipped corner */}
            <line x1="43" y1="8" x2="45" y2="20" stroke={stroke} strokeWidth="1.2" strokeDasharray="2,1" />
          </>
        )}

        <HatchLines decay={decay} />

        {/* Verdigris sprig for fresh */}
        {state === 'fresh' && (
          <>
            <line x1="21" y1="58" x2="25" y2="52" stroke="#5F8B78" strokeWidth="1" />
            <line x1="29" y1="58" x2="25" y2="52" stroke="#5F8B78" strokeWidth="1" />
            <circle cx="25" cy="51" r="2" fill="#5F8B78" opacity="0.7" />
          </>
        )}

        {/* Verdigris moss dots for mossy */}
        {(state === 'mossy' || state === 'failing') && (
          <>
            {[22, 26, 30, 24, 28].map((x, i) => (
              <circle key={i} cx={x} cy={56 - i * 3} r="1.2" fill="#5F8B78" opacity="0.6" />
            ))}
          </>
        )}

        {/* Candle flame for failing */}
        {state === 'failing' && (
          <>
            <line x1="25" y1="58" x2="25" y2="50" stroke="#D8A54A" strokeWidth="1" />
            <ellipse cx="25" cy="49" rx="2" ry="3" fill="#D8A54A" opacity="0.8" />
          </>
        )}

        {/* Selected candle */}
        {selected && state !== 'failing' && state !== 'mausoleum' && (
          <>
            <line x1="25" y1="62" x2="25" y2="56" stroke="#D8A54A" strokeWidth="1" />
            <ellipse cx="25" cy="55" rx="1.5" ry="2" fill="#D8A54A" opacity="0.9" />
          </>
        )}
      </g>
    </svg>
  );
}

export function Headstone({ plot, selected, onClick, onKeyDown, tabIndex }: Props) {
  const isMausoleum = plot.state === 'mausoleum';
  const plotNum = plot.pr ? `Plot ${plot.pr.number}` : 'Plot —';
  const shortName = plot.name.length > 22 ? plot.name.slice(0, 20) + '…' : plot.name;

  return (
    <button
      className={`flex flex-col items-center gap-1 p-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A54A] transition-opacity ${selected ? 'opacity-100' : 'opacity-80 hover:opacity-100'}`}
      onClick={onClick}
      onKeyDown={onKeyDown}
      tabIndex={tabIndex}
      aria-label={`${plot.name}, decay ${plot.decay}, ${plot.state}`}
      aria-pressed={selected}
    >
      {isMausoleum ? (
        <Mausoleum selected={selected} />
      ) : (
        <HeadstoneSvg plot={plot} selected={selected} />
      )}
      <span className="font-mono text-[10px] text-[#E8E0CC] text-center leading-tight max-w-[70px] break-all">
        {shortName}
      </span>
      <span className={`text-[9px] uppercase tracking-wider text-[#8A8577] ${selected ? 'text-[#D8A54A]' : ''}`}>
        {plotNum} · {isMausoleum ? 'mausoleum' : `decay ${plot.decay}`}
      </span>
    </button>
  );
}
