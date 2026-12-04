export interface LedgerEntry {
  ts: string;        // ISO
  kind: 'api' | 'gate' | 'rite' | 'error' | 'info';
  message: string;
}

/** In-memory append-only ledger; consumer subscribes via callbacks */
const entries: LedgerEntry[] = [];
const listeners: Array<(entries: LedgerEntry[]) => void> = [];

function notify() {
  const snapshot = [...entries];
  listeners.forEach((l) => l(snapshot));
}

export function ledgerAppend(kind: LedgerEntry['kind'], message: string) {
  entries.push({ ts: new Date().toISOString(), kind, message });
  notify();
}

export function ledgerSubscribe(fn: (entries: LedgerEntry[]) => void): () => void {
  listeners.push(fn);
  fn([...entries]);
  return () => {
    const idx = listeners.indexOf(fn);
    if (idx !== -1) listeners.splice(idx, 1);
  };
}

export function ledgerSnapshot(): LedgerEntry[] {
  return [...entries];
}
