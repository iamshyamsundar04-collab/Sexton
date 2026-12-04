import { useState } from 'react';

interface Props {
  branchName: string;
  reason: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ branchName, reason, onConfirm, onCancel }: Props) {
  const [typed, setTyped] = useState('');
  const matches = typed === branchName;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm interment"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0E0C]/80 backdrop-blur-sm px-4"
    >
      <div className="bg-[#0F0E0C] border border-[#E8E0CC]/30 rounded p-6 max-w-sm w-full space-y-4">
        <h2 className="font-['Libre_Caslon_Display'] text-[#D8A54A] text-sm uppercase tracking-widest">
          Confirm interment
        </h2>
        <p className="text-xs text-[#8A8577] leading-relaxed">{reason}</p>
        <p className="text-xs text-[#E8E0CC]">
          Type the branch name to proceed:
        </p>
        <code className="block font-mono text-[11px] text-[#D8A54A] break-all">
          {branchName}
        </code>
        <input
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="w-full bg-[#1a1915] border border-[#E8E0CC]/20 rounded px-3 py-2 font-mono text-xs text-[#E8E0CC] focus:outline-none focus:border-[#D8A54A]"
          placeholder="Type branch name…"
          autoFocus
          aria-label="Branch name confirmation"
        />
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs uppercase tracking-wider text-[#8A8577] border border-[#E8E0CC]/20 rounded hover:text-[#E8E0CC] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!matches}
            className="px-4 py-2 text-xs uppercase tracking-wider text-[#E8E0CC] bg-[#7B2026] rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#9b2a31] transition-colors"
          >
            Inter
          </button>
        </div>
      </div>
    </div>
  );
}
