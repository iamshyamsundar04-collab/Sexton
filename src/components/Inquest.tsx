import { useState, useCallback } from 'react';
import type { Cemetery } from '../lib/types';
import {
  loadInquestCandidates,
  commitResolution,
  threeWayMerge,
  resolveHunks,
  hasConflictMarkers,
  validateJson,
} from '../lib/inquest';
import type { InquestCandidate, ConflictHunk, Hunk } from '../lib/inquest';
import { ledgerAppend } from '../lib/rites/ledger';
import { hasToken } from '../lib/github/client';

interface Props {
  cemetery: Cemetery;
  owner: string;
  repo: string;
}

type InquestState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'loaded'; candidates: InquestCandidate[] }
  | { kind: 'resolving'; candidate: InquestCandidate; fileIdx: number; hunks: Hunk[] }
  | { kind: 'done'; prUrl: string };

export function Inquest({ cemetery, owner, repo }: Props) {
  const [state, setState] = useState<InquestState>({ kind: 'idle' });
  const defaultBranch = cemetery.plots.find((p) => p.isDefault)?.name ?? 'main';
  const dryRun = !hasToken();

  const openPrNumbers = cemetery.plots
    .filter((p) => p.pr?.state === 'open')
    .map((p) => p.pr!.number);

  const handleScan = useCallback(async () => {
    if (dryRun) {
      ledgerAppend('info', 'Inquest: read-only mode — showing demo conflict view');
      setState({ kind: 'loaded', candidates: [] });
      return;
    }
    setState({ kind: 'loading' });
    ledgerAppend('api', 'Inquest: scanning open PRs for conflicts');
    try {
      const candidates = await loadInquestCandidates(owner, repo, defaultBranch, openPrNumbers);
      ledgerAppend(
        'info',
        candidates.length
          ? `Inquest: ${candidates.length} conflict${candidates.length > 1 ? 's' : ''} found`
          : 'Inquest: no conflicts found'
      );
      setState({ kind: 'loaded', candidates });
    } catch (err) {
      const e = err as { message?: string };
      ledgerAppend('error', `Inquest scan failed: ${e.message ?? String(err)}`);
      setState({ kind: 'idle' });
    }
  }, [dryRun, owner, repo, defaultBranch, openPrNumbers]);

  function openFile(candidate: InquestCandidate, fileIdx: number) {
    const file = candidate.files[fileIdx];
    const base = file.baseContent.split('\n');
    const ours = file.oursContent.split('\n');
    const theirs = file.theirsContent.split('\n');
    const { hunks } = threeWayMerge(base, ours, theirs);
    setState({ kind: 'resolving', candidate, fileIdx, hunks });
  }

  function setVerdict(
    hunkId: number,
    verdict: ConflictHunk['verdict'],
    editedText?: string
  ) {
    if (state.kind !== 'resolving') return;
    setState({
      ...state,
      hunks: state.hunks.map((h) =>
        h.kind === 'conflict' && h.id === hunkId
          ? {
              ...h,
              verdict,
              editedLines: editedText !== undefined ? editedText.split('\n') : h.editedLines,
            }
          : h
      ),
    });
  }

  async function handleVerdict() {
    if (state.kind !== 'resolving') return;
    const resolved = resolveHunks(state.hunks);
    if (!resolved) {
      ledgerAppend('error', 'Inquest: unresolved hunks remain');
      return;
    }
    const content = resolved.join('\n');
    if (hasConflictMarkers(resolved)) {
      ledgerAppend('error', 'Inquest: conflict markers found in resolved output');
      return;
    }
    const file = state.candidate.files[state.fileIdx];
    if (file.path.endsWith('.json')) {
      const err = validateJson(content);
      if (err) {
        ledgerAppend('error', `Inquest: JSON validation failed — ${err}`);
        return;
      }
    }
    if (dryRun) {
      ledgerAppend('rite', `[dry run] Would commit resolution of ${file.path} and open PR`);
      setState({ kind: 'done', prUrl: '' });
      return;
    }
    try {
      const prUrl = await commitResolution(
        owner, repo, state.candidate.branch,
        state.candidate.prNumber, file.path, content, defaultBranch
      );
      setState({ kind: 'done', prUrl });
    } catch (err) {
      const e = err as { message?: string };
      ledgerAppend('error', `Inquest commit failed: ${e.message ?? String(err)}`);
    }
  }

  // ── Render ──

  if (state.kind === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <h2 className="font-['Libre_Caslon_Display'] text-[#E8E0CC] text-lg">
          The Inquest
        </h2>
        <p className="text-xs text-[#8A8577] max-w-sm">
          Find open PRs with merge conflicts. Each overlapping hunk requires a verdict before the resolution is committed as a new PR.
        </p>
        {openPrNumbers.length === 0 && !dryRun ? (
          <p className="text-[10px] text-[#8A8577] italic">No open PRs in this cemetery.</p>
        ) : (
          <button
            onClick={handleScan}
            className="px-5 py-2 text-xs uppercase tracking-wider border border-[#E8E0CC]/30 text-[#E8E0CC] rounded hover:border-[#D8A54A] hover:text-[#D8A54A] transition-colors"
          >
            {dryRun ? 'Scan (dry run — demo)' : `Scan ${openPrNumbers.length} open PR${openPrNumbers.length !== 1 ? 's' : ''}`}
          </button>
        )}
      </div>
    );
  }

  if (state.kind === 'loading') {
    return (
      <div className="flex items-center justify-center py-16 text-[#8A8577] text-xs uppercase tracking-wider">
        Scanning for conflicts…
      </div>
    );
  }

  if (state.kind === 'loaded') {
    if (state.candidates.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <p className="font-['Libre_Caslon_Display'] text-[#5F8B78] text-lg">No conflicts found.</p>
          <p className="text-xs text-[#8A8577]">Every open PR is clean.</p>
          <button onClick={() => setState({ kind: 'idle' })} className="text-[10px] text-[#8A8577] underline mt-2">Back</button>
        </div>
      );
    }

    return (
      <div className="space-y-4 max-w-2xl">
        <h2 className="font-['Libre_Caslon_Display'] text-[#D8A54A] text-sm uppercase tracking-widest mb-2">
          The Inquest · {state.candidates.length} conflict{state.candidates.length !== 1 ? 's' : ''}
        </h2>
        {state.candidates.map((c) => (
          <div key={c.prNumber} className="border border-[#E8E0CC]/20 rounded p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-mono text-xs text-[#E8E0CC]">{c.branch}</p>
                <p className="text-[10px] text-[#8A8577]">PR #{c.prNumber} · {c.title}</p>
              </div>
              <span className="text-[9px] uppercase tracking-wider text-[#7B2026] border border-[#7B2026]/40 rounded px-2 py-0.5">
                {c.files.length} file{c.files.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="space-y-1">
              {c.files.map((f, i) => (
                <button
                  key={f.path}
                  onClick={() => openFile(c, i)}
                  className="w-full text-left px-3 py-2 font-mono text-[10px] text-[#8A8577] border border-[#E8E0CC]/10 rounded hover:text-[#E8E0CC] hover:border-[#E8E0CC]/30 transition-colors"
                >
                  {f.path}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button onClick={() => setState({ kind: 'idle' })} className="text-[10px] text-[#8A8577] underline">Back</button>
      </div>
    );
  }

  if (state.kind === 'done') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <p className="font-['Libre_Caslon_Display'] text-[#5F8B78] text-lg">Resolution recorded.</p>
        {state.prUrl ? (
          <a href={state.prUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-[#D8A54A] underline break-all">
            {state.prUrl}
          </a>
        ) : (
          <p className="text-[10px] text-[#8A8577]">Dry run — no PR opened.</p>
        )}
        <button onClick={() => setState({ kind: 'idle' })} className="mt-2 text-[10px] text-[#8A8577] underline">New inquest</button>
      </div>
    );
  }

  // Resolving state
  const { candidate, fileIdx, hunks } = state;
  const file = candidate.files[fileIdx];
  const conflicts = hunks.filter((h): h is ConflictHunk => h.kind === 'conflict');
  const unresolved = conflicts.filter((h) => h.verdict === null).length;
  const allResolved = unresolved === 0 && conflicts.length > 0;

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-['Libre_Caslon_Display'] text-[#D8A54A] text-sm uppercase tracking-widest">
            The Inquest
          </h2>
          <p className="font-mono text-[10px] text-[#8A8577]">{file.path} · PR #{candidate.prNumber}</p>
        </div>
        <span className={`text-[10px] uppercase tracking-wider ${unresolved > 0 ? 'text-[#7B2026]' : 'text-[#5F8B78]'}`}>
          {unresolved > 0 ? `${unresolved} hunk${unresolved !== 1 ? 's' : ''} pending` : 'All verdicts given'}
        </span>
      </div>

      {/* Testimony cards */}
      <div className="space-y-3">
        {hunks.map((hunk, i) => {
          if (hunk.kind === 'ok') {
            return (
              <div key={i} className="font-mono text-[10px] text-[#8A8577] bg-[#1a1915] rounded px-3 py-2 max-h-20 overflow-y-auto">
                {hunk.lines.slice(0, 6).join('\n')}{hunk.lines.length > 6 ? '\n…' : ''}
              </div>
            );
          }
          return (
            <TestimonyCard
              key={hunk.id}
              hunk={hunk}
              onVerdict={(v, text) => setVerdict(hunk.id, v, text)}
            />
          );
        })}
      </div>

      {/* Verdict button */}
      <div className="flex gap-3 items-center pt-2">
        <button
          onClick={handleVerdict}
          disabled={!allResolved}
          className="px-5 py-2 text-xs uppercase tracking-wider text-[#E8E0CC] border border-[#E8E0CC]/30 rounded hover:border-[#D8A54A] hover:text-[#D8A54A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          {dryRun ? 'Record verdict (dry run)' : 'Commit resolution & open PR'}
        </button>
        <button
          onClick={() => setState({ kind: 'idle' })}
          className="text-[10px] text-[#8A8577] underline"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function TestimonyCard({
  hunk,
  onVerdict,
}: {
  hunk: ConflictHunk;
  onVerdict: (v: ConflictHunk['verdict'], text?: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(
    () => [...hunk.oursLines, ...hunk.theirsLines].join('\n')
  );

  const verdicts: { label: string; value: ConflictHunk['verdict'] }[] = [
    { label: 'Keep main', value: 'ours' },
    { label: 'Keep branch', value: 'theirs' },
    { label: 'Keep both', value: 'both' },
    { label: 'Edit', value: 'edit' },
  ];

  return (
    <div className={`border rounded p-3 space-y-2 ${hunk.verdict ? 'border-[#5F8B78]/40' : 'border-[#7B2026]/40'}`}>
      <div className="flex justify-between items-center">
        <span className="text-[9px] uppercase tracking-wider text-[#8A8577]">
          Hunk {hunk.id + 1}
        </span>
        {hunk.verdict && (
          <span className="text-[9px] uppercase tracking-wider text-[#5F8B78]">
            {hunk.verdict}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-[9px] uppercase tracking-wider text-[#5F8B78] mb-1">Main ({hunk.oursLines.length} lines)</p>
          <pre className="font-mono text-[9px] text-[#E8E0CC] bg-[#1a1915] rounded p-2 overflow-x-auto max-h-24 whitespace-pre-wrap break-all">
            {hunk.oursLines.join('\n') || '(empty)'}
          </pre>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-wider text-[#D8A54A] mb-1">Branch ({hunk.theirsLines.length} lines)</p>
          <pre className="font-mono text-[9px] text-[#E8E0CC] bg-[#1a1915] rounded p-2 overflow-x-auto max-h-24 whitespace-pre-wrap break-all">
            {hunk.theirsLines.join('\n') || '(empty)'}
          </pre>
        </div>
      </div>

      {editing ? (
        <div className="space-y-2">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full font-mono text-[10px] text-[#E8E0CC] bg-[#1a1915] border border-[#E8E0CC]/20 rounded p-2 h-24 resize-y focus:outline-none focus:border-[#D8A54A]"
            aria-label="Edit resolution"
          />
          <div className="flex gap-2">
            <button
              onClick={() => { onVerdict('edit', editText); setEditing(false); }}
              className="px-3 py-1 text-[10px] uppercase tracking-wider border border-[#5F8B78]/50 text-[#5F8B78] rounded hover:bg-[#5F8B78]/10 transition-colors"
            >
              Apply edit
            </button>
            <button
              onClick={() => setEditing(false)}
              className="px-3 py-1 text-[10px] text-[#8A8577] underline"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {verdicts.map((v) => (
            <button
              key={v.value}
              onClick={() => {
                if (v.value === 'edit') { setEditing(true); return; }
                onVerdict(v.value);
              }}
              className={`px-3 py-1 text-[10px] uppercase tracking-wider border rounded transition-colors
                ${hunk.verdict === v.value
                  ? 'border-[#5F8B78] text-[#5F8B78] bg-[#5F8B78]/10'
                  : 'border-[#E8E0CC]/20 text-[#8A8577] hover:text-[#E8E0CC] hover:border-[#E8E0CC]/40'
                }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
