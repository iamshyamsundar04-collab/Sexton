interface BurialRecord {
  ts: string;
  branch: string;
  archiveTag: string;
  dryRun: boolean;
}

interface Props {
  records: BurialRecord[];
  onExhume: (branch: string, archiveTag: string) => void;
  owner: string;
  repo: string;
}

export function BurialRegister({ records, onExhume, owner, repo }: Props) {
  const _ = { owner, repo }; // kept for future exhume-from-register

  if (records.length === 0) {
    return (
      <div className="font-mono text-[10px] text-[#8A8577] italic px-2 py-6 text-center">
        No burials recorded this session.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {[...records].reverse().map((r, i) => (
        <div
          key={i}
          className="border border-[#E8E0CC]/10 rounded p-3 font-mono text-[10px] space-y-1"
        >
          <div className="flex justify-between items-start gap-2">
            <span className="text-[#E8E0CC] break-all">{r.branch}</span>
            {r.dryRun && (
              <span className="text-[#D8A54A] shrink-0 uppercase tracking-wider">dry run</span>
            )}
          </div>
          <div className="text-[#8A8577]">{r.ts.slice(0, 19).replace('T', ' ')}</div>
          <div className="text-[#5F8B78] break-all">refs/tags/{r.archiveTag}</div>
          <button
            onClick={() => onExhume(r.branch, r.archiveTag)}
            className="mt-1 text-[10px] uppercase tracking-wider border border-[#5F8B78]/40 text-[#5F8B78] rounded px-2 py-0.5 hover:bg-[#5F8B78]/10 transition-colors"
          >
            Exhume
          </button>
        </div>
      ))}
    </div>
  );
}

export type { BurialRecord };
