import { useEffect, useRef, useState } from 'react';
import { ledgerSubscribe } from '../lib/rites/ledger';
import type { LedgerEntry } from '../lib/rites/ledger';

const KIND_COLOR: Record<LedgerEntry['kind'], string> = {
  api:   '#8A8577',
  gate:  '#D8A54A',
  rite:  '#5F8B78',
  error: '#7B2026',
  info:  '#E8E0CC',
};

export function Ledger() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return ledgerSubscribe((e) => {
      setEntries(e);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries.length]);

  if (entries.length === 0) {
    return (
      <div className="font-mono text-[10px] text-[#8A8577] italic px-2 py-3">
        No entries yet. The ledger records every action.
      </div>
    );
  }

  return (
    <div className="font-mono text-[10px] max-h-48 overflow-y-auto space-y-0.5 px-1">
      {entries.map((e, i) => (
        <div key={i} className="flex gap-2 leading-5">
          <span className="text-[#8A8577] shrink-0">
            {e.ts.slice(11, 19)}
          </span>
          <span style={{ color: KIND_COLOR[e.kind] }}>{e.message}</span>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
