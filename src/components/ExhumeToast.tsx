import { useEffect, useState } from 'react';

interface Props {
  branchName: string;
  archiveTag: string;
  onExhume: () => void;
  onDismiss: () => void;
}

const DURATION = 10_000;

export function ExhumeToast({ branchName, archiveTag, onExhume, onDismiss }: Props) {
  const [remaining, setRemaining] = useState(DURATION / 1000);

  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const left = Math.max(0, DURATION - (Date.now() - start));
      setRemaining(Math.ceil(left / 1000));
      if (left === 0) {
        clearInterval(interval);
        onDismiss();
      }
    }, 500);
    return () => clearInterval(interval);
  }, [onDismiss]);

  const _ = archiveTag; // used in aria-label

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 bg-[#0F0E0C] border border-[#5F8B78]/50 rounded p-4 max-w-xs space-y-2 shadow-lg"
    >
      <p className="text-xs text-[#5F8B78] uppercase tracking-wider">Interred.</p>
      <p className="font-mono text-[11px] text-[#E8E0CC] break-all">{branchName}</p>
      <p className="text-[10px] text-[#8A8577]">
        Archive saved. Exhume within {remaining}s.
      </p>
      <div className="flex gap-3">
        <button
          onClick={onExhume}
          className="px-3 py-1 text-[10px] uppercase tracking-wider border border-[#5F8B78]/50 text-[#5F8B78] rounded hover:bg-[#5F8B78]/10 transition-colors"
          aria-label={`Exhume ${branchName}`}
        >
          Exhume
        </button>
        <button
          onClick={onDismiss}
          className="px-3 py-1 text-[10px] uppercase tracking-wider text-[#8A8577] hover:text-[#E8E0CC] transition-colors"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
