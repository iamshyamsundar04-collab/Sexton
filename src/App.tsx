import { useState, useCallback } from 'react';
import type { Cemetery } from './lib/types';
import { demoCemetery } from './data/demoCemetery';
import { loadCemetery } from './lib/github/loader';
import { getRateLimit } from './lib/github/client';
import { exhumeBranch } from './lib/rites/actions';
import { ledgerAppend } from './lib/rites/ledger';
import { hasToken } from './lib/github/client';
import type { GithubError } from './lib/github/client';
import type { LoadProgress } from './lib/github/loader';
import { Header } from './components/Header';
import { RepoInput } from './components/RepoInput';
import { CemeteryPlan } from './components/CemeteryPlan';
import { DeathCertificate } from './components/DeathCertificate';
import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';
import { ExhumeToast } from './components/ExhumeToast';
import { BurialRegister } from './components/BurialRegister';
import { Inquest } from './components/Inquest';
import type { BurialRecord } from './components/BurialRegister';

type AppState =
  | { kind: 'demo' }
  | { kind: 'loading'; progress: LoadProgress }
  | { kind: 'loaded'; cemetery: Cemetery; owner: string; repo: string }
  | { kind: 'error'; error: GithubError | Error };

type TabId = 'cemetery' | 'inquest' | 'register';

interface ExhumeToastData {
  branch: string;
  archiveTag: string;
}

function highestDecay(cemetery: Cemetery): string | null {
  const plots = cemetery.plots.filter((p) => p.state !== 'mausoleum');
  if (!plots.length) return null;
  return plots.reduce((a, b) => (a.decay >= b.decay ? a : b)).name;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>({ kind: 'demo' });
  const [selectedName, setSelectedName] = useState<string | null>(
    () => highestDecay(demoCemetery)
  );
  const [rateLimit, setRateLimit] = useState(getRateLimit);
  const [lastRepo, setLastRepo] = useState('');
  const [tab, setTab] = useState<TabId>('cemetery');
  const [toast, setToast] = useState<ExhumeToastData | null>(null);
  const [burials, setBurials] = useState<BurialRecord[]>([]);

  const cemetery: Cemetery =
    appState.kind === 'loaded' ? appState.cemetery : demoCemetery;

  const owner =
    appState.kind === 'loaded' ? appState.owner : 'demo';
  const repo =
    appState.kind === 'loaded' ? appState.repo : 'sexton-demo-graveyard';
  const defaultBranch =
    cemetery.plots.find((p) => p.isDefault)?.name ?? 'main';

  const handleLoad = useCallback(async (repoInput: string) => {
    setLastRepo(repoInput);
    setAppState({
      kind: 'loading',
      progress: { stage: 'Starting survey', done: 0, total: 0 },
    });

    try {
      // Parse owner/repo from input
      const parts = repoInput.replace(/^https?:\/\/github\.com\//, '').split('/');
      const o = parts[0] ?? 'owner';
      const r = parts[1]?.replace(/\.git$/, '') ?? 'repo';

      const result = await loadCemetery(repoInput, (p) => {
        setAppState({ kind: 'loading', progress: p });
        setRateLimit(getRateLimit());
      });
      setRateLimit(getRateLimit());
      setSelectedName(highestDecay(result));
      setAppState({ kind: 'loaded', cemetery: result, owner: o, repo: r });
      setTab('cemetery');
    } catch (err) {
      setRateLimit(getRateLimit());
      setAppState({ kind: 'error', error: err as GithubError | Error });
    }
  }, []);

  const handleDemo = useCallback(() => {
    setSelectedName(highestDecay(demoCemetery));
    setAppState({ kind: 'demo' });
    setTab('cemetery');
  }, []);

  const handleInterred = useCallback((branch: string, archiveTag: string) => {
    ledgerAppend('info', `Burial recorded: ${branch}`);
    setBurials((prev) => [
      ...prev,
      { ts: new Date().toISOString(), branch, archiveTag, dryRun: !hasToken() },
    ]);
    setToast({ branch, archiveTag });
    // Remove interred branch from view
    if (appState.kind === 'loaded') {
      setAppState({
        ...appState,
        cemetery: {
          ...appState.cemetery,
          plots: appState.cemetery.plots.filter((p) => p.name !== branch),
        },
      });
    }
  }, [appState]);

  const handleExhume = useCallback(async (branch: string, archiveTag: string) => {
    setToast(null);
    try {
      await exhumeBranch(owner, repo, branch, archiveTag, !hasToken());
      // Reload to show restored branch
      if (lastRepo) await handleLoad(lastRepo);
    } catch (err) {
      const e = err as { message?: string };
      ledgerAppend('error', `Exhume failed: ${e.message ?? String(err)}`);
    }
  }, [owner, repo, lastRepo, handleLoad]);

  const handleTendConflict = useCallback((branch: string) => {
    ledgerAppend('info', `${branch} sent to The Inquest — conflicts detected.`);
    // Future: switch to inquest tab
  }, []);

  const handleReload = useCallback(() => {
    if (lastRepo) handleLoad(lastRepo);
  }, [lastRepo, handleLoad]);

  const selectedPlot = cemetery.plots.find((p) => p.name === selectedName) ?? null;
  const showPlan = appState.kind === 'demo' || appState.kind === 'loaded';

  return (
    <div className="min-h-screen bg-[#0F0E0C] text-[#E8E0CC] font-['Libre_Caslon_Text']">
      <div className="max-w-[1280px] mx-auto px-4 py-6">
        <Header cemetery={cemetery} />

        <RepoInput
          onLoad={handleLoad}
          onDemo={handleDemo}
          loading={appState.kind === 'loading'}
          rateLimit={rateLimit}
        />

        {/* Tabs */}
        {showPlan && (
          <div className="flex gap-1 border-b border-[#E8E0CC]/10 mb-6">
            <TabBtn id="cemetery" active={tab === 'cemetery'} label="Cemetery" onClick={setTab} />
            <TabBtn
              id="inquest"
              active={tab === 'inquest'}
              label={`The Inquest${cemetery.plots.filter(p => p.pr?.state === 'open').length ? ` (${cemetery.plots.filter(p => p.pr?.state === 'open').length})` : ''}`}
              onClick={setTab}
            />
            <TabBtn
              id="register"
              active={tab === 'register'}
              label={`Burial Register${burials.length ? ` (${burials.length})` : ''}`}
              onClick={setTab}
            />
          </div>
        )}

        {appState.kind === 'loading' && (
          <LoadingState progress={appState.progress} />
        )}

        {appState.kind === 'error' && (
          <ErrorState
            error={appState.error}
            onRetry={lastRepo ? () => handleLoad(lastRepo) : undefined}
          />
        )}

        {showPlan && tab === 'cemetery' && (
          <div className="flex flex-col lg:flex-row gap-6">
            <main className="flex-1 min-w-0">
              <CemeteryPlan
                cemetery={cemetery}
                selectedName={selectedName}
                onSelect={setSelectedName}
              />
            </main>
            <aside className="lg:w-72 xl:w-80 shrink-0">
              <DeathCertificate
                plot={selectedPlot}
                owner={owner}
                repo={repo}
                defaultBranch={defaultBranch}
                onInterred={handleInterred}
                onTendConflict={handleTendConflict}
                onReload={handleReload}
              />
            </aside>
          </div>
        )}

        {showPlan && tab === 'inquest' && (
          <Inquest cemetery={cemetery} owner={owner} repo={repo} />
        )}

        {showPlan && tab === 'register' && (
          <div className="max-w-xl">
            <BurialRegister
              records={burials}
              onExhume={handleExhume}
              owner={owner}
              repo={repo}
            />
          </div>
        )}
      </div>

      {toast && (
        <ExhumeToast
          branchName={toast.branch}
          archiveTag={toast.archiveTag}
          onExhume={() => handleExhume(toast.branch, toast.archiveTag)}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}

function TabBtn({
  id,
  active,
  label,
  onClick,
}: {
  id: TabId;
  active: boolean;
  label: string;
  onClick: (id: TabId) => void;
}) {
  return (
    <button
      onClick={() => onClick(id)}
      className={`px-4 py-2 text-[10px] uppercase tracking-wider transition-colors border-b-2 -mb-px
        ${active
          ? 'border-[#D8A54A] text-[#D8A54A]'
          : 'border-transparent text-[#8A8577] hover:text-[#E8E0CC]'
        }`}
    >
      {label}
    </button>
  );
}
