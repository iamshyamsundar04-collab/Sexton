import { useState } from 'react';
import type { BranchPlot } from '../lib/types';
import { interGate } from '../lib/rites/gate';
import { interBranch, tendBranch } from '../lib/rites/actions';
import { ledgerAppend } from '../lib/rites/ledger';
import { hasToken } from '../lib/github/client';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  plot: BranchPlot;
  owner: string;
  repo: string;
  defaultBranch: string;
  onInterred: (branch: string, archiveTag: string) => void;
  onTendConflict: (branch: string) => void;
  onReload: () => void;
}

type DialogState =
  | { kind: 'idle' }
  | { kind: 'confirm'; reason: string }
  | { kind: 'busy'; action: string }
  | { kind: 'refused'; reason: string };

export function RiteButtons({
  plot,
  owner,
  repo,
  defaultBranch,
  onInterred,
  onTendConflict,
  onReload,
}: Props) {
  const [dialog, setDialog] = useState<DialogState>({ kind: 'idle' });
  const dryRun = !hasToken();

  async function runInter() {
    setDialog({ kind: 'busy', action: 'Interring…' });
    try {
      const sha = ''; // sha comes from the loaded cemetery; placeholder for now
      ledgerAppend('gate', `Gate cleared for ${plot.name}. Proceeding.`);
      const result = await interBranch(owner, repo, plot.name, sha, dryRun);
      setDialog({ kind: 'idle' });
      onInterred(plot.name, result.archiveTag);
    } catch (err) {
      const e = err as { message?: string };
      ledgerAppend('error', `Inter failed: ${e.message ?? String(err)}`);
      setDialog({ kind: 'idle' });
    }
  }

  function handleInter() {
    const verdict = interGate(plot);

    if (verdict.kind === 'refuse') {
      ledgerAppend('gate', `Refused: ${verdict.reason}`);
      setDialog({ kind: 'refused', reason: verdict.reason });
      setTimeout(() => setDialog({ kind: 'idle' }), 4000);
      return;
    }

    if (verdict.kind === 'confirm') {
      ledgerAppend('gate', `Confirm required: ${verdict.reason}`);
      setDialog({ kind: 'confirm', reason: verdict.reason });
      return;
    }

    // allow
    ledgerAppend('gate', `Gate: allow — ${plot.name} cleared for interment`);
    runInter();
  }

  async function handleTend() {
    setDialog({ kind: 'busy', action: 'Tending…' });
    try {
      const outcome = await tendBranch(owner, repo, plot.name, defaultBranch, dryRun);
      setDialog({ kind: 'idle' });
      if (outcome === 'conflict') {
        onTendConflict(plot.name);
      } else {
        onReload();
      }
    } catch (err) {
      const e = err as { message?: string };
      ledgerAppend('error', `Tend failed: ${e.message ?? String(err)}`);
      setDialog({ kind: 'idle' });
    }
  }

  const isMausoleum = plot.state === 'mausoleum';
  const busy = dialog.kind === 'busy';

  return (
    <>
      <div className="flex flex-wrap gap-2 mt-3">
        {/* Inter */}
        <RiteBtn
          label={dryRun ? 'Inter (dry run)' : 'Inter'}
          onClick={handleInter}
          disabled={busy || isMausoleum}
          danger
          title="Delete branch after saving archive tag"
        />

        {/* Tend */}
        {!isMausoleum && (
          <RiteBtn
            label={dryRun ? 'Tend (dry run)' : 'Tend'}
            onClick={handleTend}
            disabled={busy}
            title={`Merge ${defaultBranch} into this branch`}
          />
        )}

        {busy && (
          <span className="text-[10px] text-[#8A8577] self-center uppercase tracking-wider">
            {dialog.action}
          </span>
        )}
      </div>

      {dialog.kind === 'refused' && (
        <p className="text-[10px] text-[#7B2026] mt-2 leading-relaxed">
          {dialog.reason}
        </p>
      )}

      {dialog.kind === 'confirm' && (
        <ConfirmDialog
          branchName={plot.name}
          reason={dialog.reason}
          onConfirm={() => {
            setDialog({ kind: 'idle' });
            runInter();
          }}
          onCancel={() => {
            ledgerAppend('gate', `Interment of ${plot.name} cancelled by user.`);
            setDialog({ kind: 'idle' });
          }}
        />
      )}
    </>
  );
}

function RiteBtn({
  label,
  onClick,
  disabled,
  danger,
  title,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`px-3 py-1.5 text-[10px] uppercase tracking-wider rounded border transition-colors disabled:opacity-30 disabled:cursor-not-allowed
        ${danger
          ? 'border-[#7B2026]/50 text-[#7B2026] hover:bg-[#7B2026]/10'
          : 'border-[#E8E0CC]/20 text-[#8A8577] hover:text-[#E8E0CC] hover:border-[#E8E0CC]/40'
        }`}
    >
      {label}
    </button>
  );
}
