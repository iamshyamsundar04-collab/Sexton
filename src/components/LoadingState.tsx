import type { LoadProgress } from '../lib/github/loader';

interface Props {
  progress: LoadProgress;
}

export function LoadingState({ progress }: Props) {
  const pct =
    progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-[#8A8577]">
      <div className="font-['Libre_Caslon_Display'] text-[#E8E0CC] text-lg">
        The survey is being drawn.
      </div>
      <p className="text-xs uppercase tracking-wider">{progress.stage}</p>
      <div className="w-48 h-0.5 bg-[#1a1915] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#D8A54A] rounded-full transition-all duration-300"
          style={{ width: progress.total > 0 ? `${pct}%` : '30%' }}
        />
      </div>
      {progress.total > 0 && (
        <p className="font-mono text-[10px]">
          {progress.done} / {progress.total}
        </p>
      )}
    </div>
  );
}
